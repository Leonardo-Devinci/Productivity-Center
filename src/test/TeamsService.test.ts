/**
 * TeamsService Integration Tests
 * Tests Microsoft Teams API integration and authentication flow
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { TeamsService } from "../services/TeamsService";
import { tokenManager } from "../services/TokenManager";

// Mock the tokenManager
vi.mock("../services/TokenManager", () => ({
	tokenManager: {
		storeToken: vi.fn(),
		getToken: vi.fn(),
		removeToken: vi.fn(),
		hasValidToken: vi.fn(),
	},
}));

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock window.open
Object.defineProperty(window, "open", {
	writable: true,
	value: vi.fn(),
});

// Mock crypto.getRandomValues
Object.defineProperty(global, "crypto", {
	value: {
		getRandomValues: vi.fn((arr) => {
			for (let i = 0; i < arr.length; i++) {
				arr[i] = Math.floor(Math.random() * 256);
			}
			return arr;
		}),
		subtle: {
			digest: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
		},
	},
});

describe("TeamsService", () => {
	let teamsService: TeamsService;
	const mockClientId = "test-client-id";
	const mockRedirectUri = "http://localhost:3000/auth/callback";

	beforeEach(() => {
		teamsService = new TeamsService(mockClientId, mockRedirectUri);
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	describe("Authentication", () => {
		it("should start authentication flow", async () => {
			const mockOpen = vi.fn().mockReturnValue({
				closed: false,
				close: vi.fn(),
			});
			window.open = mockOpen;

			// Mock sessionStorage
			const mockSessionStorage = {
				setItem: vi.fn(),
				getItem: vi.fn(),
				removeItem: vi.fn(),
			};
			Object.defineProperty(window, "sessionStorage", {
				value: mockSessionStorage,
			});

			const result = await teamsService.authenticate();

			expect(mockOpen).toHaveBeenCalledWith(
				expect.stringContaining("login.microsoftonline.com"),
				"teams-auth",
				"width=600,height=700,scrollbars=yes,resizable=yes"
			);

			expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
				"oauth_teams_pkce",
				expect.any(String)
			);
		});

		it("should handle popup blocked", async () => {
			window.open = vi.fn().mockReturnValue(null);

			const result = await teamsService.authenticate();

			expect(result.success).toBe(false);
			expect(result.error).toContain("Failed to open authentication popup");
		});

		it("should handle authentication success", async () => {
			const mockPopup = {
				closed: false,
				close: vi.fn(),
			};
			window.open = vi.fn().mockReturnValue(mockPopup);

			const mockSessionStorage = {
				setItem: vi.fn(),
				getItem: vi.fn().mockReturnValue(
					JSON.stringify({
						codeVerifier: "test-verifier",
						codeChallenge: "test-challenge",
						state: "test-state",
					})
				),
				removeItem: vi.fn(),
			};
			Object.defineProperty(window, "sessionStorage", {
				value: mockSessionStorage,
			});

			// Mock successful token exchange
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () =>
					Promise.resolve({
						access_token: "test-access-token",
						refresh_token: "test-refresh-token",
						expires_in: 3600,
					}),
			});

			// Start authentication
			const authPromise = teamsService.authenticate();

			// Simulate successful auth message
			setTimeout(() => {
				window.dispatchEvent(
					new MessageEvent("message", {
						data: {
							type: "TEAMS_AUTH_SUCCESS",
							url: "http://localhost:3000/auth/callback?code=test-code&state=test-state",
						},
						origin: window.location.origin,
					})
				);
			}, 100);

			const result = await authPromise;

			expect(result.success).toBe(true);
			expect(tokenManager.storeToken).toHaveBeenCalledWith(
				"teams",
				expect.objectContaining({
					accessToken: "test-access-token",
					refreshToken: "test-refresh-token",
				})
			);
		});

		it("should handle authentication error", async () => {
			const mockPopup = {
				closed: false,
				close: vi.fn(),
			};
			window.open = vi.fn().mockReturnValue(mockPopup);

			// Start authentication
			const authPromise = teamsService.authenticate();

			// Simulate auth error message
			setTimeout(() => {
				window.dispatchEvent(
					new MessageEvent("message", {
						data: {
							type: "TEAMS_AUTH_ERROR",
							error: "access_denied",
						},
						origin: window.location.origin,
					})
				);
			}, 100);

			const result = await authPromise;

			expect(result.success).toBe(false);
			expect(result.error).toContain("access_denied");
		});
	});

	describe("Data Fetching", () => {
		beforeEach(() => {
			// Mock authenticated state
			vi.mocked(tokenManager.hasValidToken).mockResolvedValue(true);
			vi.mocked(tokenManager.getToken).mockResolvedValue({
				accessToken: "test-access-token",
				refreshToken: "test-refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "teams",
			});
		});

		it("should fetch Teams data successfully", async () => {
			const mockChatsResponse = {
				value: [
					{
						id: "chat1",
						topic: "Test Chat 1",
						createdDateTime: "2024-01-01T10:00:00Z",
						lastUpdatedDateTime: "2024-01-01T11:00:00Z",
						chatType: "oneOnOne",
						members: [],
					},
					{
						id: "chat2",
						topic: "Test Chat 2",
						createdDateTime: "2024-01-01T09:00:00Z",
						lastUpdatedDateTime: "2024-01-01T10:30:00Z",
						chatType: "group",
						members: [],
					},
				],
			};

			const mockMessagesResponse = {
				value: [
					{
						id: "msg1",
						messageType: "message",
						createdDateTime: "2024-01-01T11:00:00Z",
						lastModifiedDateTime: "2024-01-01T11:00:00Z",
						importance: "normal",
						from: {
							user: {
								id: "user1",
								displayName: "Test User",
								userIdentityType: "aadUser",
							},
						},
						body: {
							contentType: "text",
							content: "Hello, this is a test message",
						},
					},
				],
			};

			// Mock API responses
			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockChatsResponse),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockMessagesResponse),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockMessagesResponse),
				});

			const data = await teamsService.fetchData();

			expect(data).toEqual({
				unreadMessageCount: expect.any(Number),
				totalChats: 2,
				recentMessages: expect.any(Array),
			});

			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/me/chats"),
				expect.objectContaining({
					headers: expect.objectContaining({
						Authorization: "Bearer test-access-token",
					}),
				})
			);
		});

		it("should handle authentication errors", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 401,
			});

			await expect(teamsService.fetchData()).rejects.toThrow(
				"Teams authentication expired"
			);
		});

		it("should handle rate limiting", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 429,
				headers: {
					get: vi.fn().mockReturnValue("60"),
				},
			});

			await expect(teamsService.fetchData()).rejects.toThrow(
				"Teams API rate limit exceeded"
			);
		});

		it("should handle API errors gracefully", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
			});

			await expect(teamsService.fetchData()).rejects.toThrow(
				"Teams API error: 500"
			);
		});

		it("should handle network errors", async () => {
			mockFetch.mockRejectedValueOnce(new TypeError("Network error"));

			await expect(teamsService.fetchData()).rejects.toThrow(
				"Failed to fetch Teams data"
			);
		});
	});

	describe("Token Management", () => {
		it("should check authentication status", async () => {
			vi.mocked(tokenManager.hasValidToken).mockResolvedValue(true);

			const isAuthenticated = await teamsService.isAuthenticated();

			expect(isAuthenticated).toBe(true);
			expect(tokenManager.hasValidToken).toHaveBeenCalledWith("teams");
		});

		it("should refresh token", async () => {
			const mockTokenData = {
				accessToken: "new-access-token",
				refreshToken: "new-refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "teams",
			};

			vi.mocked(tokenManager.getToken).mockResolvedValue({
				accessToken: "old-access-token",
				refreshToken: "test-refresh-token",
				expiresAt: Date.now() - 1000,
				service: "teams",
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () =>
					Promise.resolve({
						access_token: "new-access-token",
						refresh_token: "new-refresh-token",
						expires_in: 3600,
					}),
			});

			const newToken = await teamsService.refreshToken();

			expect(newToken).toBe("new-access-token");
			expect(tokenManager.storeToken).toHaveBeenCalledWith(
				"teams",
				expect.objectContaining({
					accessToken: "new-access-token",
					refreshToken: "new-refresh-token",
				})
			);
		});

		it("should handle refresh token failure", async () => {
			vi.mocked(tokenManager.getToken).mockResolvedValue({
				accessToken: "old-access-token",
				refreshToken: "test-refresh-token",
				expiresAt: Date.now() - 1000,
				service: "teams",
			});

			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
			});

			const newToken = await teamsService.refreshToken();

			expect(newToken).toBeNull();
			expect(tokenManager.removeToken).toHaveBeenCalledWith("teams");
		});

		it("should sign out user", async () => {
			await teamsService.signOut();

			expect(tokenManager.removeToken).toHaveBeenCalledWith("teams");
		});
	});

	describe("Additional API Methods", () => {
		beforeEach(() => {
			vi.mocked(tokenManager.hasValidToken).mockResolvedValue(true);
			vi.mocked(tokenManager.getToken).mockResolvedValue({
				accessToken: "test-access-token",
				refreshToken: "test-refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "teams",
			});
		});

		it("should get user profile", async () => {
			const mockProfile = {
				id: "user123",
				displayName: "Test User",
				mail: "test@example.com",
				userPrincipalName: "test@example.com",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockProfile),
			});

			const profile = await teamsService.getUserProfile();

			expect(profile).toEqual(mockProfile);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/me"),
				expect.objectContaining({
					headers: expect.objectContaining({
						Authorization: "Bearer test-access-token",
					}),
				})
			);
		});

		it("should get specific chat", async () => {
			const mockChat = {
				id: "chat123",
				topic: "Test Chat",
				createdDateTime: "2024-01-01T10:00:00Z",
				lastUpdatedDateTime: "2024-01-01T11:00:00Z",
				chatType: "oneOnOne",
				members: [],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockChat),
			});

			const chat = await teamsService.getChat("chat123");

			expect(chat).toEqual(mockChat);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/me/chats/chat123"),
				expect.objectContaining({
					headers: expect.objectContaining({
						Authorization: "Bearer test-access-token",
					}),
				})
			);
		});

		it("should get chat messages", async () => {
			const mockMessages = {
				value: [
					{
						id: "msg1",
						messageType: "message",
						createdDateTime: "2024-01-01T11:00:00Z",
						lastModifiedDateTime: "2024-01-01T11:00:00Z",
						importance: "normal",
						from: {
							user: {
								id: "user1",
								displayName: "Test User",
								userIdentityType: "aadUser",
							},
						},
						body: {
							contentType: "text",
							content: "Hello, this is a test message",
						},
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockMessages),
			});

			const messages = await teamsService.getChatMessages("chat123", 10);

			expect(messages).toEqual(mockMessages.value);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/me/chats/chat123/messages?$top=10"),
				expect.objectContaining({
					headers: expect.objectContaining({
						Authorization: "Bearer test-access-token",
					}),
				})
			);
		});
	});
});
