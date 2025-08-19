/**
 * Unit tests for OAuthService class
 * Tests PKCE flow, token exchange, and authentication logic
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
	OAuthService,
	OAuthConfig,
	AuthResult,
} from "../services/OAuthService";
import { tokenManager } from "../services/TokenManager";

// Mock tokenManager
vi.mock("../services/TokenManager", () => ({
	tokenManager: {
		storeToken: vi.fn(),
		getToken: vi.fn(),
		hasValidToken: vi.fn(),
		removeToken: vi.fn(),
	},
}));

// Mock fetch
global.fetch = vi.fn();

// Mock Web Crypto API
const mockCrypto = {
	subtle: {
		digest: vi.fn(),
	},
	getRandomValues: vi.fn(),
};

Object.defineProperty(global, "crypto", {
	value: mockCrypto,
	writable: true,
});

// Mock sessionStorage
const mockSessionStorage = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
};

Object.defineProperty(global, "sessionStorage", {
	value: mockSessionStorage,
	writable: true,
});

// Mock btoa
global.btoa = vi.fn((str: string) =>
	Buffer.from(str, "binary").toString("base64")
);

// Test implementation of OAuthService
class TestOAuthService extends OAuthService {
	constructor(config: OAuthConfig) {
		super(config);
	}
}

describe("OAuthService", () => {
	let oauthService: TestOAuthService;
	let mockConfig: OAuthConfig;

	beforeEach(() => {
		mockConfig = {
			clientId: "test-client-id",
			redirectUri: "http://localhost:3000/callback",
			authorizationEndpoint: "https://auth.example.com/oauth/authorize",
			tokenEndpoint: "https://auth.example.com/oauth/token",
			scopes: ["read", "write"],
			service: "test-service",
		};

		oauthService = new TestOAuthService(mockConfig);

		// Reset all mocks
		vi.clearAllMocks();

		// Setup default mock implementations
		mockCrypto.getRandomValues.mockImplementation((array: Uint8Array) => {
			for (let i = 0; i < array.length; i++) {
				array[i] = Math.floor(Math.random() * 256);
			}
			return array;
		});

		mockCrypto.subtle.digest.mockResolvedValue(new ArrayBuffer(32));
		mockSessionStorage.getItem.mockReturnValue(null);
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describe("startAuthFlow", () => {
		it("should generate PKCE challenge and return authorization URL", async () => {
			const authUrl = await oauthService.startAuthFlow();

			expect(authUrl).toContain(mockConfig.authorizationEndpoint);
			expect(authUrl).toContain(`client_id=${mockConfig.clientId}`);
			expect(authUrl).toContain(
				`redirect_uri=${encodeURIComponent(mockConfig.redirectUri)}`
			);
			expect(authUrl).toContain("response_type=code");
			expect(authUrl).toContain("scope=read+write"); // URL encoding uses + for spaces
			expect(authUrl).toContain("code_challenge=");
			expect(authUrl).toContain("code_challenge_method=S256");
			expect(authUrl).toContain("state=");

			expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
				"oauth_test-service_pkce",
				expect.stringContaining("codeVerifier")
			);
		});

		it("should throw error when PKCE generation fails", async () => {
			mockCrypto.subtle.digest.mockRejectedValue(new Error("Crypto error"));

			await expect(oauthService.startAuthFlow()).rejects.toThrow(
				"Failed to start auth flow for test-service"
			);
		});
	});

	describe("handleCallback", () => {
		const mockPKCE = {
			codeVerifier: "test-verifier",
			codeChallenge: "test-challenge",
			state: "test-state",
		};

		beforeEach(() => {
			mockSessionStorage.getItem.mockReturnValue(JSON.stringify(mockPKCE));
		});

		it("should handle successful OAuth callback", async () => {
			const callbackUrl =
				"http://localhost:3000/callback?code=test-code&state=test-state";
			const mockTokenResponse = {
				access_token: "test-access-token",
				refresh_token: "test-refresh-token",
				expires_in: 3600,
			};

			(fetch as any).mockResolvedValue({
				ok: true,
				json: () => Promise.resolve(mockTokenResponse),
			});

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(true);
			expect(result.tokenData).toEqual({
				accessToken: "test-access-token",
				refreshToken: "test-refresh-token",
				expiresAt: expect.any(Number),
				service: "test-service",
			});
			expect(tokenManager.storeToken).toHaveBeenCalled();
			expect(mockSessionStorage.removeItem).toHaveBeenCalledWith(
				"oauth_test-service_pkce"
			);
		});

		it("should handle OAuth error in callback", async () => {
			const callbackUrl =
				"http://localhost:3000/callback?error=access_denied&error_description=User%20denied";

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(false);
			expect(result.error).toContain("OAuth error: access_denied");
		});

		it("should handle missing authorization code", async () => {
			const callbackUrl = "http://localhost:3000/callback?state=test-state";

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(false);
			expect(result.error).toContain(
				"Missing authorization code or state parameter"
			);
		});

		it("should handle missing PKCE data (CSRF protection)", async () => {
			mockSessionStorage.getItem.mockReturnValue(null);
			const callbackUrl =
				"http://localhost:3000/callback?code=test-code&state=test-state";

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(false);
			expect(result.error).toContain(
				"Missing PKCE data - possible CSRF attack"
			);
		});

		it("should handle invalid state parameter (CSRF protection)", async () => {
			const callbackUrl =
				"http://localhost:3000/callback?code=test-code&state=invalid-state";

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(false);
			expect(result.error).toContain(
				"Invalid state parameter - possible CSRF attack"
			);
		});

		it("should handle token exchange failure", async () => {
			const callbackUrl =
				"http://localhost:3000/callback?code=test-code&state=test-state";

			(fetch as any).mockResolvedValue({
				ok: false,
				status: 400,
				text: () => Promise.resolve("Bad Request"),
			});

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(false);
			expect(result.error).toContain("Token exchange failed");
		});

		it("should handle token response error", async () => {
			const callbackUrl =
				"http://localhost:3000/callback?code=test-code&state=test-state";
			const mockErrorResponse = {
				error: "invalid_grant",
				error_description: "Invalid authorization code",
			};

			(fetch as any).mockResolvedValue({
				ok: true,
				json: () => Promise.resolve(mockErrorResponse),
			});

			const result = await oauthService.handleCallback(callbackUrl);

			expect(result.success).toBe(false);
			expect(result.error).toContain(
				"Token exchange error: Invalid authorization code"
			);
		});
	});

	describe("refreshToken", () => {
		it("should refresh token successfully", async () => {
			const mockCurrentToken = {
				accessToken: "old-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 1000,
				service: "test-service",
			};
			const mockRefreshResponse = {
				access_token: "new-access-token",
				refresh_token: "new-refresh-token",
				expires_in: 3600,
			};

			(tokenManager.getToken as any).mockResolvedValue(mockCurrentToken);
			(fetch as any).mockResolvedValue({
				ok: true,
				json: () => Promise.resolve(mockRefreshResponse),
			});

			const result = await oauthService.refreshToken();

			expect(result).toEqual({
				accessToken: "new-access-token",
				refreshToken: "new-refresh-token",
				expiresAt: expect.any(Number),
				service: "test-service",
			});
			expect(tokenManager.storeToken).toHaveBeenCalled();
		});

		it("should return null when no refresh token available", async () => {
			(tokenManager.getToken as any).mockResolvedValue(null);

			const result = await oauthService.refreshToken();

			expect(result).toBeNull();
		});

		it("should handle refresh token failure", async () => {
			const mockCurrentToken = {
				accessToken: "old-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 1000,
				service: "test-service",
			};

			(tokenManager.getToken as any).mockResolvedValue(mockCurrentToken);
			(fetch as any).mockResolvedValue({
				ok: false,
				status: 400,
			});

			const result = await oauthService.refreshToken();

			expect(result).toBeNull();
			expect(tokenManager.removeToken).toHaveBeenCalledWith("test-service");
		});
	});

	describe("getValidToken", () => {
		it("should return valid token without refresh", async () => {
			const mockToken = {
				accessToken: "valid-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000, // 1 hour from now
				service: "test-service",
			};

			(tokenManager.getToken as any).mockResolvedValue(mockToken);

			const result = await oauthService.getValidToken();

			expect(result).toBe("valid-token");
		});

		it("should refresh token when about to expire", async () => {
			const mockToken = {
				accessToken: "expiring-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 60000, // 1 minute from now (within 5 minute threshold)
				service: "test-service",
			};
			const mockRefreshResponse = {
				access_token: "refreshed-token",
				expires_in: 3600,
			};

			(tokenManager.getToken as any).mockResolvedValue(mockToken);
			(fetch as any).mockResolvedValue({
				ok: true,
				json: () => Promise.resolve(mockRefreshResponse),
			});

			const result = await oauthService.getValidToken();

			expect(result).toBe("refreshed-token");
		});

		it("should return null when no token available", async () => {
			(tokenManager.getToken as any).mockResolvedValue(null);

			const result = await oauthService.getValidToken();

			expect(result).toBeNull();
		});
	});

	describe("isAuthenticated", () => {
		it("should return authentication status", async () => {
			(tokenManager.hasValidToken as any).mockResolvedValue(true);

			const result = await oauthService.isAuthenticated();

			expect(result).toBe(true);
			expect(tokenManager.hasValidToken).toHaveBeenCalledWith("test-service");
		});
	});

	describe("signOut", () => {
		it("should remove token", async () => {
			await oauthService.signOut();

			expect(tokenManager.removeToken).toHaveBeenCalledWith("test-service");
		});
	});

	describe("makeAuthenticatedRequest", () => {
		it("should make request with valid token", async () => {
			const mockToken = {
				accessToken: "valid-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "test-service",
			};
			const mockResponse = { ok: true, status: 200 };

			(tokenManager.getToken as any).mockResolvedValue(mockToken);
			(fetch as any).mockResolvedValue(mockResponse);

			const result = await (oauthService as any).makeAuthenticatedRequest(
				"https://api.example.com/data"
			);

			expect(fetch).toHaveBeenCalledWith("https://api.example.com/data", {
				headers: {
					Authorization: "Bearer valid-token",
				},
			});
			expect(result).toBe(mockResponse);
		});

		it("should retry with refreshed token on 401", async () => {
			const mockToken = {
				accessToken: "expired-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "test-service",
			};
			const mockRefreshResponse = {
				access_token: "new-token",
				expires_in: 3600,
			};

			(tokenManager.getToken as any).mockResolvedValue(mockToken);
			(fetch as any)
				.mockResolvedValueOnce({ ok: false, status: 401 }) // First request fails
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockRefreshResponse),
				}) // Refresh succeeds
				.mockResolvedValueOnce({ ok: true, status: 200 }); // Retry succeeds

			const result = await (oauthService as any).makeAuthenticatedRequest(
				"https://api.example.com/data"
			);

			expect(fetch).toHaveBeenCalledTimes(3);
			expect(result.ok).toBe(true);
		});

		it("should throw error when no valid token available", async () => {
			(tokenManager.getToken as any).mockResolvedValue(null);

			await expect(
				(oauthService as any).makeAuthenticatedRequest(
					"https://api.example.com/data"
				)
			).rejects.toThrow("No valid token available for test-service");
		});
	});
});
