/**
 * GoogleCalendarService Integration Tests
 * Tests the Google Calendar API service implementation
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from "vitest";
import { GoogleCalendarService } from "../services/GoogleCalendarService";
import { tokenManager } from "../services/TokenManager";
import type { CalendarEvent } from "../types/store";

// Mock the token manager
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

// Mock window.open and related popup functionality
const mockPopup = {
	close: vi.fn(),
	closed: false,
};

Object.defineProperty(window, "open", {
	writable: true,
	value: vi.fn(() => mockPopup),
});

// Mock crypto.subtle for PKCE
Object.defineProperty(global, "crypto", {
	value: {
		subtle: {
			digest: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
		},
		getRandomValues: vi.fn((arr) => {
			for (let i = 0; i < arr.length; i++) {
				arr[i] = Math.floor(Math.random() * 256);
			}
			return arr;
		}),
	},
});

// Mock sessionStorage
const mockSessionStorage = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
};
Object.defineProperty(window, "sessionStorage", {
	value: mockSessionStorage,
});

describe("GoogleCalendarService", () => {
	let service: GoogleCalendarService;
	const mockClientId = "test-client-id";
	const mockRedirectUri = "http://localhost:3000/auth/callback/google";

	beforeEach(() => {
		service = new GoogleCalendarService(mockClientId, mockRedirectUri);
		vi.clearAllMocks();
		mockPopup.closed = false;
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describe("Authentication", () => {
		it("should start OAuth flow and return auth URL", async () => {
			// Mock PKCE data storage
			mockSessionStorage.setItem.mockImplementation(() => {});

			// Mock popup closing immediately to avoid timeout
			mockPopup.closed = true;

			const result = await service.authenticate();

			// Since we're testing with a popup that closes immediately,
			// we expect the authentication to be cancelled
			expect(window.open).toHaveBeenCalledWith(
				expect.stringContaining("https://accounts.google.com/o/oauth2/v2/auth"),
				"google-calendar-auth",
				"width=600,height=700,scrollbars=yes,resizable=yes"
			);
			expect(result.success).toBe(false);
			expect(result.error).toContain("cancelled by user");
		});

		it("should handle popup blocked scenario", async () => {
			(window.open as Mock).mockReturnValue(null);

			const result = await service.authenticate();

			expect(result.success).toBe(false);
			expect(result.error).toContain("Failed to open authentication popup");
		});

		it("should check authentication status", async () => {
			(tokenManager.hasValidToken as Mock).mockResolvedValue(true);

			const isAuth = await service.isAuthenticated();

			expect(isAuth).toBe(true);
			expect(tokenManager.hasValidToken).toHaveBeenCalledWith(
				"google-calendar"
			);
		});

		it("should sign out user", async () => {
			await service.signOut();

			expect(tokenManager.removeToken).toHaveBeenCalledWith("google-calendar");
		});
	});

	describe("Data Fetching", () => {
		const mockGoogleEvents = [
			{
				id: "event1",
				summary: "Team Meeting",
				start: {
					dateTime: "2024-01-15T10:00:00Z",
					timeZone: "UTC",
				},
				end: {
					dateTime: "2024-01-15T11:00:00Z",
					timeZone: "UTC",
				},
				status: "confirmed",
				location: "Conference Room A",
			},
			{
				id: "event2",
				summary: "Lunch Break",
				start: {
					dateTime: "2024-01-15T12:00:00Z",
					timeZone: "UTC",
				},
				end: {
					dateTime: "2024-01-15T13:00:00Z",
					timeZone: "UTC",
				},
				status: "confirmed",
			},
		];

		beforeEach(() => {
			// Mock successful token retrieval
			(tokenManager.getToken as Mock).mockResolvedValue({
				accessToken: "valid-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "google-calendar",
			});

			(tokenManager.hasValidToken as Mock).mockResolvedValue(true);
		});

		it("should fetch today's events successfully", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					items: mockGoogleEvents,
				}),
			});

			const events = await service.fetchTodaysEvents();

			expect(events).toHaveLength(2);
			expect(events[0]).toMatchObject({
				id: "event1",
				summary: "Team Meeting",
				location: "Conference Room A",
			});
			expect(events[0].start.dateTime).toBe("2024-01-15T10:00:00Z");
		});

		it("should handle all-day events", async () => {
			const allDayEvent = {
				id: "event3",
				summary: "Holiday",
				start: {
					date: "2024-01-15",
				},
				end: {
					date: "2024-01-16",
				},
				status: "confirmed",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					items: [allDayEvent],
				}),
			});

			const events = await service.fetchTodaysEvents();

			expect(events).toHaveLength(1);
			expect(events[0].start.dateTime).toBe("2024-01-15T00:00:00");
			expect(events[0].end.dateTime).toBe("2024-01-16T23:59:59");
		});

		it("should filter cancelled events", async () => {
			const eventsWithCancelled = [
				...mockGoogleEvents,
				{
					id: "event3",
					summary: "Cancelled Meeting",
					start: {
						dateTime: "2024-01-15T14:00:00Z",
						timeZone: "UTC",
					},
					end: {
						dateTime: "2024-01-15T15:00:00Z",
						timeZone: "UTC",
					},
					status: "cancelled",
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					items: eventsWithCancelled,
				}),
			});

			const events = await service.fetchTodaysEvents();

			expect(events).toHaveLength(2);
			expect(
				events.find((e) => e.summary === "Cancelled Meeting")
			).toBeUndefined();
		});

		it("should handle API errors", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
			});

			await expect(service.fetchTodaysEvents()).rejects.toThrow(
				"Google Calendar API error: 500"
			);
		});

		it("should handle authentication errors", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 401,
			});

			await expect(service.fetchTodaysEvents()).rejects.toThrow(
				"Google Calendar authentication expired"
			);
		});

		it("should fetch service data with statistics", async () => {
			// Mock today's events
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					items: mockGoogleEvents,
				}),
			});

			// Mock upcoming events with proper structure
			const upcomingEvents = [
				...mockGoogleEvents,
				{
					id: "event3",
					summary: "Future Event",
					start: {
						dateTime: "2024-01-16T10:00:00Z",
						timeZone: "UTC",
					},
					end: {
						dateTime: "2024-01-16T11:00:00Z",
						timeZone: "UTC",
					},
					status: "confirmed",
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					items: upcomingEvents,
				}),
			});

			const data = await service.fetchData();

			expect(data.events).toHaveLength(2);
			expect(data.totalCount).toBe(2);
			expect(data.upcomingCount).toBe(3);
		});
	});

	describe("Event Management", () => {
		beforeEach(() => {
			(tokenManager.getToken as Mock).mockResolvedValue({
				accessToken: "valid-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "google-calendar",
			});
		});

		it("should get event by ID", async () => {
			const mockEvent = {
				id: "event1",
				summary: "Test Event",
				start: {
					dateTime: "2024-01-15T10:00:00Z",
					timeZone: "UTC",
				},
				end: {
					dateTime: "2024-01-15T11:00:00Z",
					timeZone: "UTC",
				},
				status: "confirmed",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockEvent,
			});

			const event = await service.getEvent("event1");

			expect(event).toMatchObject({
				id: "event1",
				summary: "Test Event",
			});
		});

		it("should return null for non-existent event", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 404,
			});

			const event = await service.getEvent("non-existent");

			expect(event).toBeNull();
		});

		it("should get calendar list", async () => {
			const mockCalendars = {
				items: [
					{
						id: "primary",
						summary: "Primary Calendar",
						primary: true,
					},
					{
						id: "calendar2",
						summary: "Work Calendar",
						primary: false,
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockCalendars,
			});

			const calendars = await service.getCalendarList();

			expect(calendars).toHaveLength(2);
			expect(calendars[0]).toMatchObject({
				id: "primary",
				summary: "Primary Calendar",
				primary: true,
			});
		});
	});

	describe("Token Management", () => {
		it("should refresh token when needed", async () => {
			const mockTokenData = {
				accessToken: "new-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "google-calendar",
			};

			// Mock current token (expired)
			(tokenManager.getToken as Mock).mockResolvedValue({
				accessToken: "old-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() - 1000, // Expired
				service: "google-calendar",
			});

			// Mock token refresh
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					access_token: "new-token",
					refresh_token: "refresh-token",
					expires_in: 3600,
				}),
			});

			const newToken = await service.refreshToken();

			expect(newToken).toBe("new-token");
			expect(tokenManager.storeToken).toHaveBeenCalledWith(
				"google-calendar",
				expect.objectContaining({
					accessToken: "new-token",
				})
			);
		});

		it("should handle refresh token failure", async () => {
			(tokenManager.getToken as Mock).mockResolvedValue({
				accessToken: "old-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() - 1000,
				service: "google-calendar",
			});

			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
			});

			const newToken = await service.refreshToken();

			expect(newToken).toBeNull();
			expect(tokenManager.removeToken).toHaveBeenCalledWith("google-calendar");
		});
	});
});
