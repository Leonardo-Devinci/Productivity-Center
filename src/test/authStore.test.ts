/**
 * Unit tests for authentication store
 * Tests Zustand store functionality, OAuth flows, and state management
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAuthStore } from "../store/authStore";
import { tokenManager } from "../services/TokenManager";
import { OAuthService } from "../services/OAuthService";

// Mock dependencies
vi.mock("../services/TokenManager", () => ({
	tokenManager: {
		initialize: vi.fn(),
		getStoredServices: vi.fn(),
		hasValidToken: vi.fn(),
		removeToken: vi.fn(),
		clearAllTokens: vi.fn(),
		destroy: vi.fn(),
	},
}));

vi.mock("../services/OAuthService");

// Mock window.open and window.postMessage
const mockWindow = {
	open: vi.fn(),
	addEventListener: vi.fn(),
	removeEventListener: vi.fn(),
	postMessage: vi.fn(),
	location: { origin: "http://localhost:3000" },
	opener: null,
};

Object.defineProperty(global, "window", {
	value: mockWindow,
	writable: true,
});

describe("useAuthStore", () => {
	let mockOAuthService: any;

	beforeEach(() => {
		// Reset store state
		useAuthStore.setState({
			services: {},
			isInitialized: false,
		});

		// Reset all mocks
		vi.clearAllMocks();

		// Setup mock OAuth service
		mockOAuthService = {
			isAuthenticated: vi.fn(),
			startAuthFlow: vi.fn(),
			handleCallback: vi.fn(),
			refreshToken: vi.fn(),
		};

		// Setup default mock implementations
		(tokenManager.initialize as any).mockResolvedValue(undefined);
		(tokenManager.getStoredServices as any).mockReturnValue([]);
		(tokenManager.hasValidToken as any).mockResolvedValue(false);
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describe("initializeAuth", () => {
		it("should initialize token manager and check stored services", async () => {
			(tokenManager.getStoredServices as any).mockReturnValue([
				"service1",
				"service2",
			]);
			(tokenManager.hasValidToken as any)
				.mockResolvedValueOnce(true) // service1 has valid token
				.mockResolvedValueOnce(false); // service2 has invalid token

			const { result } = renderHook(() => useAuthStore());

			await act(async () => {
				await result.current.initializeAuth();
			});

			expect(tokenManager.initialize).toHaveBeenCalled();
			expect(tokenManager.getStoredServices).toHaveBeenCalled();
			expect(tokenManager.hasValidToken).toHaveBeenCalledWith("service1");
			expect(tokenManager.hasValidToken).toHaveBeenCalledWith("service2");

			expect(result.current.isInitialized).toBe(true);
			expect(result.current.services.service1.isAuthenticated).toBe(true);
			expect(result.current.services.service2.isAuthenticated).toBe(false);
		});

		it("should handle initialization errors gracefully", async () => {
			(tokenManager.initialize as any).mockRejectedValue(
				new Error("Init failed")
			);

			const { result } = renderHook(() => useAuthStore());

			await act(async () => {
				await result.current.initializeAuth();
			});

			expect(result.current.isInitialized).toBe(true);
			expect(Object.keys(result.current.services)).toHaveLength(0);
		});
	});

	describe("authenticateService", () => {
		it("should return true if already authenticated", async () => {
			mockOAuthService.isAuthenticated.mockResolvedValue(true);

			const { result } = renderHook(() => useAuthStore());

			let authResult: boolean;
			await act(async () => {
				authResult = await result.current.authenticateService(
					"test-service",
					mockOAuthService
				);
			});

			expect(authResult!).toBe(true);
			expect(result.current.services["test-service"].isAuthenticated).toBe(
				true
			);
			expect(mockOAuthService.startAuthFlow).not.toHaveBeenCalled();
		});

		it("should start OAuth flow when not authenticated", async () => {
			mockOAuthService.isAuthenticated.mockResolvedValue(false);
			mockOAuthService.startAuthFlow.mockResolvedValue(
				"https://auth.example.com/oauth"
			);

			const mockPopup = {
				closed: false,
				close: vi.fn(),
			};
			mockWindow.open.mockReturnValue(mockPopup);

			const { result } = renderHook(() => useAuthStore());

			let authPromise: Promise<boolean>;
			await act(async () => {
				authPromise = result.current.authenticateService(
					"test-service",
					mockOAuthService
				);

				// Simulate successful OAuth message
				setTimeout(() => {
					const messageEvent = new MessageEvent("message", {
						data: { type: "oauth_success", service: "test-service" },
						origin: "http://localhost:3000",
					});
					mockWindow.addEventListener.mock.calls[0][1](messageEvent);
				}, 100);
			});

			const authResult = await authPromise!;
			expect(authResult).toBe(true);
			expect(mockWindow.open).toHaveBeenCalledWith(
				"https://auth.example.com/oauth",
				"oauth_test-service",
				"width=500,height=600,scrollbars=yes,resizable=yes"
			);
		});

		it("should handle OAuth errors", async () => {
			mockOAuthService.isAuthenticated.mockResolvedValue(false);
			mockOAuthService.startAuthFlow.mockResolvedValue(
				"https://auth.example.com/oauth"
			);

			const mockPopup = {
				closed: false,
				close: vi.fn(),
			};
			mockWindow.open.mockReturnValue(mockPopup);

			const { result } = renderHook(() => useAuthStore());

			let authPromise: Promise<boolean>;
			await act(async () => {
				authPromise = result.current.authenticateService(
					"test-service",
					mockOAuthService
				);

				// Simulate OAuth error message
				setTimeout(() => {
					const messageEvent = new MessageEvent("message", {
						data: {
							type: "oauth_error",
							service: "test-service",
							error: "Access denied",
						},
						origin: "http://localhost:3000",
					});
					mockWindow.addEventListener.mock.calls[0][1](messageEvent);
				}, 100);
			});

			const authResult = await authPromise!;
			expect(authResult).toBe(false);
			expect(result.current.services["test-service"].error).toBe(
				"Access denied"
			);
		});

		it("should handle popup blocked", async () => {
			mockOAuthService.isAuthenticated.mockResolvedValue(false);
			mockOAuthService.startAuthFlow.mockResolvedValue(
				"https://auth.example.com/oauth"
			);
			mockWindow.open.mockReturnValue(null); // Popup blocked

			const { result } = renderHook(() => useAuthStore());

			let authResult: boolean;
			await act(async () => {
				authResult = await result.current.authenticateService(
					"test-service",
					mockOAuthService
				);
			});

			expect(authResult!).toBe(false);
			expect(result.current.services["test-service"].error).toContain(
				"Failed to open OAuth popup"
			);
		});
	});

	describe("handleOAuthCallback", () => {
		beforeEach(() => {
			// Mock window.opener for callback handling
			mockWindow.opener = {
				postMessage: vi.fn(),
			};
		});

		it("should handle successful OAuth callback", async () => {
			mockOAuthService.handleCallback.mockResolvedValue({
				success: true,
				tokenData: { accessToken: "token" },
			});

			const { result } = renderHook(() => useAuthStore());

			let callbackResult: boolean;
			await act(async () => {
				callbackResult = await result.current.handleOAuthCallback(
					"test-service",
					"http://localhost:3000/callback?code=123",
					mockOAuthService
				);
			});

			expect(callbackResult!).toBe(true);
			expect(mockWindow.opener.postMessage).toHaveBeenCalledWith(
				{ type: "oauth_success", service: "test-service" },
				"http://localhost:3000"
			);
		});

		it("should handle OAuth callback errors", async () => {
			mockOAuthService.handleCallback.mockResolvedValue({
				success: false,
				error: "Invalid code",
			});

			const { result } = renderHook(() => useAuthStore());

			let callbackResult: boolean;
			await act(async () => {
				callbackResult = await result.current.handleOAuthCallback(
					"test-service",
					"http://localhost:3000/callback?error=access_denied",
					mockOAuthService
				);
			});

			expect(callbackResult!).toBe(false);
			expect(mockWindow.opener.postMessage).toHaveBeenCalledWith(
				{ type: "oauth_error", service: "test-service", error: "Invalid code" },
				"http://localhost:3000"
			);
		});
	});

	describe("refreshServiceToken", () => {
		it("should refresh token successfully", async () => {
			mockOAuthService.refreshToken.mockResolvedValue({
				accessToken: "new-token",
				expiresAt: Date.now() + 3600000,
			});

			const { result } = renderHook(() => useAuthStore());

			let refreshResult: boolean;
			await act(async () => {
				refreshResult = await result.current.refreshServiceToken(
					"test-service",
					mockOAuthService
				);
			});

			expect(refreshResult!).toBe(true);
			expect(result.current.services["test-service"].isAuthenticated).toBe(
				true
			);
			expect(result.current.services["test-service"].error).toBeNull();
		});

		it("should handle refresh failure", async () => {
			mockOAuthService.refreshToken.mockResolvedValue(null);

			const { result } = renderHook(() => useAuthStore());

			let refreshResult: boolean;
			await act(async () => {
				refreshResult = await result.current.refreshServiceToken(
					"test-service",
					mockOAuthService
				);
			});

			expect(refreshResult!).toBe(false);
			expect(result.current.services["test-service"].isAuthenticated).toBe(
				false
			);
			expect(result.current.services["test-service"].error).toBe(
				"Token refresh failed"
			);
		});
	});

	describe("signOutService", () => {
		it("should sign out from specific service", async () => {
			// Set initial authenticated state
			useAuthStore.setState({
				services: {
					"test-service": {
						isAuthenticated: true,
						isLoading: false,
						error: null,
						lastRefresh: Date.now(),
					},
				},
				isInitialized: true,
			});

			const { result } = renderHook(() => useAuthStore());

			await act(async () => {
				await result.current.signOutService("test-service");
			});

			expect(tokenManager.removeToken).toHaveBeenCalledWith("test-service");
			expect(result.current.services["test-service"].isAuthenticated).toBe(
				false
			);
		});
	});

	describe("signOutAll", () => {
		it("should sign out from all services", async () => {
			// Set initial state with multiple services
			useAuthStore.setState({
				services: {
					service1: {
						isAuthenticated: true,
						isLoading: false,
						error: null,
						lastRefresh: Date.now(),
					},
					service2: {
						isAuthenticated: true,
						isLoading: false,
						error: null,
						lastRefresh: Date.now(),
					},
				},
				isInitialized: true,
			});

			const { result } = renderHook(() => useAuthStore());

			await act(async () => {
				await result.current.signOutAll();
			});

			expect(tokenManager.clearAllTokens).toHaveBeenCalled();
			expect(tokenManager.destroy).toHaveBeenCalled();
			expect(result.current.services.service1.isAuthenticated).toBe(false);
			expect(result.current.services.service2.isAuthenticated).toBe(false);
		});
	});

	describe("utility actions", () => {
		it("should set service loading state", () => {
			const { result } = renderHook(() => useAuthStore());

			act(() => {
				result.current.setServiceLoading("test-service", true);
			});

			expect(result.current.services["test-service"].isLoading).toBe(true);
		});

		it("should set service error", () => {
			const { result } = renderHook(() => useAuthStore());

			act(() => {
				result.current.setServiceError("test-service", "Test error");
			});

			expect(result.current.services["test-service"].error).toBe("Test error");
		});

		it("should clear service error", () => {
			// Set initial error state
			useAuthStore.setState({
				services: {
					"test-service": {
						isAuthenticated: false,
						isLoading: false,
						error: "Some error",
						lastRefresh: null,
					},
				},
				isInitialized: true,
			});

			const { result } = renderHook(() => useAuthStore());

			act(() => {
				result.current.clearServiceError("test-service");
			});

			expect(result.current.services["test-service"].error).toBeNull();
		});
	});
});
