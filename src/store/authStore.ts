/**
 * Authentication Store - Zustand store for managing authentication state
 * Handles OAuth flows, token management, and automatic refresh logic
 */

import React from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { tokenManager } from "../services/TokenManager";
import { OAuthService } from "../services/OAuthService";

export interface AuthStatus {
	isAuthenticated: boolean;
	isLoading: boolean;
	error: string | null;
	lastRefresh: number | null;
}

export interface AuthState {
	// Authentication status for each service
	services: Record<string, AuthStatus>;

	// Global auth state
	isInitialized: boolean;

	// Actions
	initializeAuth: () => Promise<void>;
	authenticateService: (
		service: string,
		oauthService: OAuthService
	) => Promise<boolean>;
	handleOAuthCallback: (
		service: string,
		callbackUrl: string,
		oauthService: OAuthService
	) => Promise<boolean>;
	refreshServiceToken: (
		service: string,
		oauthService: OAuthService
	) => Promise<boolean>;
	signOutService: (service: string) => Promise<void>;
	signOutAll: () => Promise<void>;
	setServiceLoading: (service: string, loading: boolean) => void;
	setServiceError: (service: string, error: string | null) => void;
	clearServiceError: (service: string) => void;
}

const initialAuthStatus: AuthStatus = {
	isAuthenticated: false,
	isLoading: false,
	error: null,
	lastRefresh: null,
};

export const useAuthStore = create<AuthState>()(
	persist(
		(set, get) => ({
			services: {},
			isInitialized: false,

			/**
			 * Initialize authentication system and check existing tokens
			 */
			initializeAuth: async () => {
				try {
					await tokenManager.initialize();

					const storedServices = tokenManager.getStoredServices();
					const services: Record<string, AuthStatus> = {};

					// Check authentication status for each stored service
					for (const service of storedServices) {
						const hasValidToken = await tokenManager.hasValidToken(service);
						services[service] = {
							...initialAuthStatus,
							isAuthenticated: hasValidToken,
							lastRefresh: hasValidToken ? Date.now() : null,
						};
					}

					set({ services, isInitialized: true });
				} catch (error) {
					console.error("Failed to initialize auth:", error);
					set({ isInitialized: true });
				}
			},

			/**
			 * Start OAuth authentication flow for a service
			 */
			authenticateService: async (
				service: string,
				oauthService: OAuthService
			): Promise<boolean> => {
				const { setServiceLoading, setServiceError } = get();

				try {
					setServiceLoading(service, true);
					setServiceError(service, null);

					// Check if already authenticated
					if (await oauthService.isAuthenticated()) {
						set((state) => ({
							services: {
								...state.services,
								[service]: {
									...initialAuthStatus,
									isAuthenticated: true,
									lastRefresh: Date.now(),
								},
							},
						}));
						return true;
					}

					// Start OAuth flow
					const authUrl = await oauthService.startAuthFlow();

					// Open popup window for OAuth
					const popup = window.open(
						authUrl,
						`oauth_${service}`,
						"width=500,height=600,scrollbars=yes,resizable=yes"
					);

					if (!popup) {
						throw new Error(
							"Failed to open OAuth popup. Please allow popups for this site."
						);
					}

					// Wait for OAuth completion
					return new Promise((resolve) => {
						const checkClosed = setInterval(() => {
							if (popup.closed) {
								clearInterval(checkClosed);
								setServiceLoading(service, false);
								resolve(false);
							}
						}, 1000);

						// Listen for OAuth completion message
						const messageListener = (event: MessageEvent) => {
							if (event.origin !== window.location.origin) return;

							if (
								event.data.type === "oauth_success" &&
								event.data.service === service
							) {
								clearInterval(checkClosed);
								popup.close();
								window.removeEventListener("message", messageListener);

								set((state) => ({
									services: {
										...state.services,
										[service]: {
											...initialAuthStatus,
											isAuthenticated: true,
											lastRefresh: Date.now(),
										},
									},
								}));

								resolve(true);
							} else if (
								event.data.type === "oauth_error" &&
								event.data.service === service
							) {
								clearInterval(checkClosed);
								popup.close();
								window.removeEventListener("message", messageListener);
								setServiceError(service, event.data.error);
								resolve(false);
							}
						};

						window.addEventListener("message", messageListener);
					});
				} catch (error) {
					setServiceError(
						service,
						error instanceof Error ? error.message : "Authentication failed"
					);
					return false;
				} finally {
					setServiceLoading(service, false);
				}
			},

			/**
			 * Handle OAuth callback (typically called from popup window)
			 */
			handleOAuthCallback: async (
				service: string,
				callbackUrl: string,
				oauthService: OAuthService
			): Promise<boolean> => {
				try {
					const result = await oauthService.handleCallback(callbackUrl);

					if (result.success) {
						// Notify parent window of success
						if (window.opener) {
							window.opener.postMessage(
								{
									type: "oauth_success",
									service,
								},
								window.location.origin
							);
						}
						return true;
					} else {
						// Notify parent window of error
						if (window.opener) {
							window.opener.postMessage(
								{
									type: "oauth_error",
									service,
									error: result.error,
								},
								window.location.origin
							);
						}
						return false;
					}
				} catch (error) {
					const errorMessage =
						error instanceof Error ? error.message : "OAuth callback failed";
					if (window.opener) {
						window.opener.postMessage(
							{
								type: "oauth_error",
								service,
								error: errorMessage,
							},
							window.location.origin
						);
					}
					return false;
				}
			},

			/**
			 * Refresh token for a specific service
			 */
			refreshServiceToken: async (
				service: string,
				oauthService: OAuthService
			): Promise<boolean> => {
				try {
					const tokenData = await oauthService.refreshToken();

					if (tokenData) {
						set((state) => ({
							services: {
								...state.services,
								[service]: {
									...state.services[service],
									isAuthenticated: true,
									lastRefresh: Date.now(),
									error: null,
								},
							},
						}));
						return true;
					} else {
						// Refresh failed, mark as unauthenticated
						set((state) => ({
							services: {
								...state.services,
								[service]: {
									...state.services[service],
									isAuthenticated: false,
									error: "Token refresh failed",
								},
							},
						}));
						return false;
					}
				} catch (error) {
					const errorMessage =
						error instanceof Error ? error.message : "Token refresh failed";
					set((state) => ({
						services: {
							...state.services,
							[service]: {
								...state.services[service],
								isAuthenticated: false,
								error: errorMessage,
							},
						},
					}));
					return false;
				}
			},

			/**
			 * Sign out from a specific service
			 */
			signOutService: async (service: string): Promise<void> => {
				try {
					await tokenManager.removeToken(service);

					set((state) => ({
						services: {
							...state.services,
							[service]: {
								...initialAuthStatus,
								isAuthenticated: false,
							},
						},
					}));
				} catch (error) {
					console.error(`Failed to sign out from ${service}:`, error);
				}
			},

			/**
			 * Sign out from all services
			 */
			signOutAll: async (): Promise<void> => {
				try {
					await tokenManager.clearAllTokens();
					tokenManager.destroy();

					set((state) => {
						const services: Record<string, AuthStatus> = {};
						Object.keys(state.services).forEach((service) => {
							services[service] = {
								...initialAuthStatus,
								isAuthenticated: false,
							};
						});
						return { services };
					});
				} catch (error) {
					console.error("Failed to sign out from all services:", error);
				}
			},

			/**
			 * Set loading state for a service
			 */
			setServiceLoading: (service: string, loading: boolean): void => {
				set((state) => ({
					services: {
						...state.services,
						[service]: {
							...state.services[service],
							isLoading: loading,
						},
					},
				}));
			},

			/**
			 * Set error for a service
			 */
			setServiceError: (service: string, error: string | null): void => {
				set((state) => ({
					services: {
						...state.services,
						[service]: {
							...state.services[service],
							error,
						},
					},
				}));
			},

			/**
			 * Clear error for a service
			 */
			clearServiceError: (service: string): void => {
				set((state) => ({
					services: {
						...state.services,
						[service]: {
							...state.services[service],
							error: null,
						},
					},
				}));
			},
		}),
		{
			name: "auth-store",
			partialize: (state) => ({
				// Only persist service authentication status, not sensitive data
				services: Object.fromEntries(
					Object.entries(state.services).map(([service, status]) => [
						service,
						{
							isAuthenticated: status.isAuthenticated,
							isLoading: false, // Reset loading state on reload
							error: null, // Reset errors on reload
							lastRefresh: status.lastRefresh,
						},
					])
				),
			}),
		}
	)
);

/**
 * Hook for automatic token refresh
 * Should be used in the main App component
 */
export const useAutoTokenRefresh = (
	oauthServices: Record<string, OAuthService>
) => {
	const { services, refreshServiceToken } = useAuthStore();

	// Set up automatic token refresh
	React.useEffect(() => {
		const refreshInterval = setInterval(async () => {
			const now = Date.now();
			const refreshThreshold = 10 * 60 * 1000; // 10 minutes

			for (const [service, status] of Object.entries(services)) {
				if (
					status.isAuthenticated &&
					status.lastRefresh &&
					now - status.lastRefresh > refreshThreshold &&
					oauthServices[service]
				) {
					console.log(`Auto-refreshing token for ${service}`);
					await refreshServiceToken(service, oauthServices[service]);
				}
			}
		}, 5 * 60 * 1000); // Check every 5 minutes

		return () => clearInterval(refreshInterval);
	}, [services, refreshServiceToken, oauthServices]);
};
