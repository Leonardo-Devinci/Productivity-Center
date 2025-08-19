/**
 * GmailService - Gmail API integration with OAuth 2.0 authentication
 * Implements the Gmail API for fetching unread message counts
 */

import {
	BaseAPIService,
	type AuthResult,
	type ServiceData,
	AuthenticationError,
	APIError,
} from "./APIService";
import { OAuthService, type OAuthConfig } from "./OAuthService";

export interface GmailMessage {
	id: string;
	threadId: string;
	labelIds: string[];
	snippet: string;
	historyId: string;
	internalDate: string;
	payload: {
		partId: string;
		mimeType: string;
		filename: string;
		headers: Array<{
			name: string;
			value: string;
		}>;
		body: {
			size: number;
			data?: string;
		};
	};
	sizeEstimate: number;
}

export interface GmailServiceData extends ServiceData {
	unreadCount: number;
	totalMessages: number;
}

export class GmailService extends BaseAPIService {
	private oauthService: OAuthService;
	private static readonly GMAIL_BASE_URL =
		"https://gmail.googleapis.com/gmail/v1";
	private static readonly GOOGLE_AUTH_URL =
		"https://accounts.google.com/o/oauth2/v2/auth";
	private static readonly GOOGLE_TOKEN_URL =
		"https://oauth2.googleapis.com/token";

	constructor(clientId: string, redirectUri: string) {
		super({
			baseURL: GmailService.GMAIL_BASE_URL,
			service: "gmail",
			defaultTimeout: 10000,
			maxRetries: 3,
			retryDelay: 1000,
		});

		// Initialize OAuth service
		const oauthConfig: OAuthConfig = {
			clientId,
			redirectUri,
			authorizationEndpoint: GmailService.GOOGLE_AUTH_URL,
			tokenEndpoint: GmailService.GOOGLE_TOKEN_URL,
			scopes: ["https://www.googleapis.com/auth/gmail.readonly"],
			service: "gmail",
		};

		this.oauthService = new OAuthService(oauthConfig);
	}

	/**
	 * Start OAuth 2.0 authentication flow
	 */
	async authenticate(): Promise<AuthResult> {
		try {
			const authUrl = await this.oauthService.startAuthFlow();

			// Open popup window for authentication
			const popup = window.open(
				authUrl,
				"gmail-auth",
				"width=600,height=700,scrollbars=yes,resizable=yes"
			);

			if (!popup) {
				return {
					success: false,
					error:
						"Failed to open authentication popup. Please allow popups for this site.",
				};
			}

			// Wait for authentication to complete
			return new Promise((resolve) => {
				const checkClosed = setInterval(() => {
					if (popup.closed) {
						clearInterval(checkClosed);
						resolve({
							success: false,
							error: "Authentication was cancelled by user",
						});
					}
				}, 1000);

				// Listen for message from popup
				const messageHandler = async (event: MessageEvent) => {
					if (event.origin !== window.location.origin) {
						return;
					}

					if (event.data.type === "GMAIL_AUTH_SUCCESS") {
						clearInterval(checkClosed);
						window.removeEventListener("message", messageHandler);
						popup.close();

						try {
							const result = await this.oauthService.handleCallback(
								event.data.url
							);
							resolve(result);
						} catch (error) {
							resolve({
								success: false,
								error: `Authentication failed: ${error}`,
							});
						}
					} else if (event.data.type === "GMAIL_AUTH_ERROR") {
						clearInterval(checkClosed);
						window.removeEventListener("message", messageHandler);
						popup.close();
						resolve({
							success: false,
							error: event.data.error || "Authentication failed",
						});
					}
				};

				window.addEventListener("message", messageHandler);
			});
		} catch (error) {
			return {
				success: false,
				error: `Failed to start authentication: ${error}`,
			};
		}
	}

	/**
	 * Refresh access token
	 */
	async refreshToken(): Promise<string | null> {
		try {
			const tokenData = await this.oauthService.refreshToken();
			return tokenData?.accessToken || null;
		} catch (error) {
			console.error("Failed to refresh Gmail token:", error);
			return null;
		}
	}

	/**
	 * Check if user is authenticated
	 */
	async isAuthenticated(): Promise<boolean> {
		return await this.oauthService.isAuthenticated();
	}

	/**
	 * Sign out user
	 */
	async signOut(): Promise<void> {
		await this.oauthService.signOut();
	}

	/**
	 * Fetch Gmail data including unread message count
	 */
	async fetchData(): Promise<GmailServiceData> {
		try {
			const unreadCount = await this.fetchUnreadCount();
			const totalMessages = await this.fetchTotalMessageCount();

			return {
				unreadCount,
				totalMessages,
			};
		} catch (error) {
			if (error instanceof AuthenticationError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch Gmail data: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch unread message count from Gmail API
	 */
	async fetchUnreadCount(): Promise<number> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL("/users/me/messages?q=is:unread&maxResults=1"),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				if (response.status === 401) {
					throw new AuthenticationError(
						"Gmail authentication expired",
						this.getServiceName()
					);
				}
				throw new APIError(
					`Gmail API error: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			const data = await response.json();
			return data.resultSizeEstimate || 0;
		} catch (error) {
			if (error instanceof AuthenticationError || error instanceof APIError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch unread count: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch total message count for statistics
	 */
	private async fetchTotalMessageCount(): Promise<number> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL("/users/me/messages?maxResults=1"),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				throw new APIError(
					`Failed to fetch total message count: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			const data = await response.json();
			return data.resultSizeEstimate || 0;
		} catch (error) {
			console.error("Failed to fetch total message count:", error);
			return 0;
		}
	}

	/**
	 * Get user profile information
	 */
	async getUserProfile(): Promise<{
		emailAddress: string;
		messagesTotal: number;
		threadsTotal: number;
	} | null> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL("/users/me/profile"),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				return null;
			}

			const profile = await response.json();
			return {
				emailAddress: profile.emailAddress,
				messagesTotal: profile.messagesTotal,
				threadsTotal: profile.threadsTotal,
			};
		} catch (error) {
			console.error("Failed to get user profile:", error);
			return null;
		}
	}

	/**
	 * Get unread messages with details (for future use)
	 */
	async getUnreadMessages(maxResults = 10): Promise<GmailMessage[]> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL(
					`/users/me/messages?q=is:unread&maxResults=${maxResults}`
				),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				return [];
			}

			const data = await response.json();
			const messages: GmailMessage[] = data.messages || [];

			// Fetch full message details for each message
			const detailedMessages = await Promise.all(
				messages.map(async (message) => {
					try {
						const messageResponse =
							await this.oauthService.makeAuthenticatedRequest(
								this.buildURL(`/users/me/messages/${message.id}`),
								{
									method: "GET",
									headers: {
										"Content-Type": "application/json",
									},
								}
							);

						if (messageResponse.ok) {
							return await messageResponse.json();
						}
						return message;
					} catch (error) {
						console.error(`Failed to fetch message ${message.id}:`, error);
						return message;
					}
				})
			);

			return detailedMessages;
		} catch (error) {
			console.error("Failed to get unread messages:", error);
			return [];
		}
	}
}
