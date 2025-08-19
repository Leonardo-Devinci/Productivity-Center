/**
 * GmailService Tests
 * Tests for Gmail API integration and authentication
 */

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { GmailService } from "../services/GmailService";

// Mock the OAuthService
vi.mock("../services/OAuthService", () => ({
	OAuthService: vi.fn().mockImplementation(() => ({
		startAuthFlow: vi.fn(),
		handleCallback: vi.fn(),
		refreshToken: vi.fn(),
		isAuthenticated: vi.fn(),
		signOut: vi.fn(),
		makeAuthenticatedRequest: vi.fn(),
	})),
}));

describe("GmailService", () => {
	let gmailService: GmailService;
	let mockOAuthService: any;

	const mockClientId = "test-client-id";
	const mockRedirectUri = "http://localhost:3000/auth/callback/gmail";

	beforeEach(() => {
		// Reset all mocks
		vi.clearAllMocks();

		// Create mock OAuth service methods
		mockOAuthService = {
			startAuthFlow: vi.fn(),
			handleCallback: vi.fn(),
			refreshToken: vi.fn(),
			isAuthenticated: vi.fn(),
			signOut: vi.fn(),
			makeAuthenticatedRequest: vi.fn(),
		};

		// Create service instance
		gmailService = new GmailService(mockClientId, mockRedirectUri);

		// Replace the OAuth service instance with our mock
		(gmailService as any).oauthService = mockOAuthService;
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("Authentication", () => {
		it("should start authentication flow successfully", async () => {
			const mockAuthUrl = "https://accounts.google.com/oauth/authorize?...";
			mockOAuthService.startAuthFlow.mockResolvedValue(mockAuthUrl);

			// Mock window.open
			const mockPopup = {
				closed: false,
				close: vi.fn(),
			};
			const mockOpen = vi.fn().mockReturnValue(mockPopup);
			Object.defineProperty(window, "open", { value: mockOpen });

			// Mock addEventListener and removeEventListener
			const mockAddEventListener = vi.fn();
			const mockRemoveEventListener = vi.fn();
			Object.defineProperty(window, "addEventListener", {
				value: mockAddEventListener,
			});
			Object.defineProperty(window, "removeEventListener", {
				value: mockRemoveEventListener,
			});

			// Start authentication (this will create a promise that waits for popup)
			const authPromise = gmailService.authenticate();

			// Simulate successful authentication message
			setTimeout(() => {
				const messageHandler = mockAddEventListener.mock.calls.find(
					(call) => call[0] === "message"
				)?.[1];

				if (messageHandler) {
					const mockEvent = {
						origin: window.location.origin,
						data: {
							type: "GMAIL_AUTH_SUCCESS",
							url: "http://localhost:3000/auth/callback/gmail?code=test-code&state=test-state",
						},
					};

					mockOAuthService.handleCallback.mockResolvedValue({
						success: true,
						tokenData: { accessToken: "test-token" },
					});

					messageHandler(mockEvent);
				}
			}, 10);

			const result = await authPromise;

			expect(mockOAuthService.startAuthFlow).toHaveBeenCalled();
			expect(mockOpen).toHaveBeenCalledWith(
				mockAuthUrl,
				"gmail-auth",
				"width=600,height=700,scrollbars=yes,resizable=yes"
			);
			expect(result.success).toBe(true);
		});

		it("should handle popup blocked scenario", async () => {
			const mockAuthUrl = "https://accounts.google.com/oauth/authorize?...";
			mockOAuthService.startAuthFlow.mockResolvedValue(mockAuthUrl);

			// Mock window.open returning null (popup blocked)
			const mockOpen = vi.fn().mockReturnValue(null);
			Object.defineProperty(window, "open", { value: mockOpen });

			const result = await gmailService.authenticate();

			expect(result.success).toBe(false);
			expect(result.error).toContain("Failed to open authentication popup");
		});

		it("should handle authentication cancellation", async () => {
			const mockAuthUrl = "https://accounts.google.com/oauth/authorize?...";
			mockOAuthService.startAuthFlow.mockResolvedValue(mockAuthUrl);

			const mockPopup = {
				closed: true, // Popup is closed immediately
				close: vi.fn(),
			};
			const mockOpen = vi.fn().mockReturnValue(mockPopup);
			Object.defineProperty(window, "open", { value: mockOpen });

			const mockAddEventListener = vi.fn();
			Object.defineProperty(window, "addEventListener", {
				value: mockAddEventListener,
			});

			const result = await gmailService.authenticate();

			expect(result.success).toBe(false);
			expect(result.error).toContain("Authentication was cancelled by user");
		});

		it("should refresh token successfully", async () => {
			const mockTokenData = {
				accessToken: "new-access-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "gmail",
			};

			mockOAuthService.refreshToken.mockResolvedValue(mockTokenData);

			const result = await gmailService.refreshToken();

			expect(mockOAuthService.refreshToken).toHaveBeenCalled();
			expect(result).toBe(mockTokenData.accessToken);
		});

		it("should handle refresh token failure", async () => {
			mockOAuthService.refreshToken.mockRejectedValue(
				new Error("Refresh failed")
			);

			const result = await gmailService.refreshToken();

			expect(result).toBeNull();
		});

		it("should check authentication status", async () => {
			mockOAuthService.isAuthenticated.mockResolvedValue(true);

			const result = await gmailService.isAuthenticated();

			expect(mockOAuthService.isAuthenticated).toHaveBeenCalled();
			expect(result).toBe(true);
		});

		it("should sign out successfully", async () => {
			mockOAuthService.signOut.mockResolvedValue(undefined);

			await gmailService.signOut();

			expect(mockOAuthService.signOut).toHaveBeenCalled();
		});
	});

	describe("Data Fetching", () => {
		beforeEach(() => {
			// Mock successful authentication
			mockOAuthService.isAuthenticated.mockResolvedValue(true);
		});

		it("should fetch Gmail data successfully", async () => {
			const mockUnreadResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue({
					resultSizeEstimate: 5,
				}),
			};

			const mockTotalResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue({
					resultSizeEstimate: 150,
				}),
			};

			mockOAuthService.makeAuthenticatedRequest
				.mockResolvedValueOnce(mockUnreadResponse) // First call for unread count
				.mockResolvedValueOnce(mockTotalResponse); // Second call for total count

			const result = await gmailService.fetchData();

			expect(mockOAuthService.makeAuthenticatedRequest).toHaveBeenCalledTimes(
				2
			);
			expect(result).toEqual({
				unreadCount: 5,
				totalMessages: 150,
			});
		});

		it("should handle authentication error during data fetch", async () => {
			const mockResponse = {
				ok: false,
				status: 401,
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			await expect(gmailService.fetchData()).rejects.toThrow(
				"Gmail authentication expired"
			);
		});

		it("should handle API error during data fetch", async () => {
			const mockResponse = {
				ok: false,
				status: 500,
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			await expect(gmailService.fetchData()).rejects.toThrow(
				"Gmail API error: 500"
			);
		});

		it("should fetch unread count successfully", async () => {
			const mockResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue({
					resultSizeEstimate: 3,
				}),
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			const result = await gmailService.fetchUnreadCount();

			expect(mockOAuthService.makeAuthenticatedRequest).toHaveBeenCalledWith(
				expect.stringContaining("/users/me/messages?q=is:unread&maxResults=1"),
				expect.objectContaining({
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				})
			);
			expect(result).toBe(3);
		});

		it("should return 0 for unread count when no unread messages", async () => {
			const mockResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue({
					resultSizeEstimate: 0,
				}),
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			const result = await gmailService.fetchUnreadCount();

			expect(result).toBe(0);
		});

		it("should get user profile successfully", async () => {
			const mockProfile = {
				emailAddress: "test@gmail.com",
				messagesTotal: 1000,
				threadsTotal: 500,
			};

			const mockResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue(mockProfile),
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			const result = await gmailService.getUserProfile();

			expect(mockOAuthService.makeAuthenticatedRequest).toHaveBeenCalledWith(
				expect.stringContaining("/users/me/profile"),
				expect.objectContaining({
					method: "GET",
				})
			);
			expect(result).toEqual(mockProfile);
		});

		it("should handle profile fetch failure gracefully", async () => {
			const mockResponse = {
				ok: false,
				status: 404,
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			const result = await gmailService.getUserProfile();

			expect(result).toBeNull();
		});

		it("should get unread messages successfully", async () => {
			const mockMessages = [
				{ id: "msg1", threadId: "thread1" },
				{ id: "msg2", threadId: "thread2" },
			];

			const mockListResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue({
					messages: mockMessages,
				}),
			};

			const mockMessageResponse = {
				ok: true,
				json: vi.fn().mockResolvedValue({
					id: "msg1",
					snippet: "Test message",
					payload: { headers: [] },
				}),
			};

			mockOAuthService.makeAuthenticatedRequest
				.mockResolvedValueOnce(mockListResponse)
				.mockResolvedValue(mockMessageResponse);

			const result = await gmailService.getUnreadMessages(2);

			expect(mockOAuthService.makeAuthenticatedRequest).toHaveBeenCalledWith(
				expect.stringContaining("/users/me/messages?q=is:unread&maxResults=2"),
				expect.objectContaining({
					method: "GET",
				})
			);
			expect(result).toHaveLength(2);
		});
	});

	describe("Error Handling", () => {
		it("should handle network errors gracefully", async () => {
			mockOAuthService.makeAuthenticatedRequest.mockRejectedValue(
				new Error("Network error")
			);

			await expect(gmailService.fetchData()).rejects.toThrow(
				"Failed to fetch Gmail data"
			);
		});

		it("should handle malformed API responses", async () => {
			const mockResponse = {
				ok: true,
				json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
			};

			mockOAuthService.makeAuthenticatedRequest.mockResolvedValue(mockResponse);

			await expect(gmailService.fetchUnreadCount()).rejects.toThrow(
				"Failed to fetch unread count"
			);
		});
	});
});
