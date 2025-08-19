/**
 * UntisService Integration Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { UntisService } from "../services/UntisService";
import { tokenManager } from "../services/TokenManager";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock tokenManager
vi.mock("../services/TokenManager", () => ({
	tokenManager: {
		storeToken: vi.fn(),
		getToken: vi.fn(),
		removeToken: vi.fn(),
		hasValidToken: vi.fn(),
	},
}));

describe("UntisService", () => {
	let untisService: UntisService;
	const mockServer = "test.webuntis.com";
	const mockSchool = "TestSchool";
	const mockCredentials = {
		username: "testuser",
		password: "testpass",
	};

	beforeEach(() => {
		untisService = new UntisService(mockServer, mockSchool);
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	describe("Authentication", () => {
		it("should authenticate successfully with valid credentials", async () => {
			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			const result = await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			expect(result.success).toBe(true);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining(`school=${mockSchool}`),
				expect.objectContaining({
					method: "POST",
					headers: {
						"Content-Type": "application/json",
					},
					body: expect.stringContaining("authenticate"),
				})
			);
			expect(tokenManager.storeToken).toHaveBeenCalledWith(
				"untis",
				expect.objectContaining({
					accessToken: expect.stringContaining(mockCredentials.username),
					service: "untis",
				})
			);
		});

		it("should handle authentication failure", async () => {
			const mockErrorResponse = {
				error: {
					code: -8504,
					message: "Invalid username or password",
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockErrorResponse),
			});

			const result = await untisService.authenticate(
				mockCredentials.username,
				"wrongpassword"
			);

			expect(result.success).toBe(false);
			expect(result.error).toContain("Invalid username or password");
			expect(tokenManager.storeToken).not.toHaveBeenCalled();
		});

		it("should handle network errors during authentication", async () => {
			mockFetch.mockRejectedValueOnce(new Error("Network error"));

			const result = await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			expect(result.success).toBe(false);
			expect(result.error).toContain("Network error");
		});

		it("should authenticate with stored credentials", async () => {
			const mockStoredToken = {
				accessToken: JSON.stringify({
					username: mockCredentials.username,
					password: mockCredentials.password,
				}),
				refreshToken: "",
				expiresAt: Date.now() + 24 * 60 * 60 * 1000,
				service: "untis",
			};

			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			(tokenManager.getToken as any).mockResolvedValueOnce(mockStoredToken);
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			const result = await untisService.authenticate();

			expect(result.success).toBe(true);
			expect(mockFetch).toHaveBeenCalled();
		});
	});

	describe("Data Fetching", () => {
		beforeEach(async () => {
			// Mock successful authentication
			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			vi.clearAllMocks();
		});

		it("should fetch today's schedule successfully", async () => {
			const mockTimetableResponse = {
				result: [
					{
						id: 1,
						date: 20241216,
						startTime: 800,
						endTime: 850,
						kl: [{ id: 1, name: "10A", longname: "Class 10A" }],
						te: [{ id: 1, name: "DOE", longname: "John Doe" }],
						su: [{ id: 1, name: "MATH", longname: "Mathematics" }],
						ro: [{ id: 1, name: "101", longname: "Room 101" }],
						lstext: "Complete exercises 1-5",
					},
					{
						id: 2,
						date: 20241216,
						startTime: 900,
						endTime: 950,
						kl: [{ id: 1, name: "10A", longname: "Class 10A" }],
						te: [{ id: 2, name: "SMI", longname: "Jane Smith" }],
						su: [{ id: 2, name: "ENG", longname: "English" }],
						ro: [{ id: 2, name: "102", longname: "Room 102" }],
					},
				],
			};

			const mockHomeworkResponse = {
				result: [],
			};

			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockTimetableResponse),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockHomeworkResponse),
				});

			const data = await untisService.fetchData();

			expect(data.schedule).toHaveLength(2);
			expect(data.schedule[0]).toEqual({
				id: "1",
				subject: "Mathematics",
				startTime: "08:00",
				endTime: "08:50",
				room: "101",
				homework: "Complete exercises 1-5",
			});
			expect(data.schedule[1]).toEqual({
				id: "2",
				subject: "English",
				startTime: "09:00",
				endTime: "09:50",
				room: "102",
				homework: undefined,
			});
			expect(data.totalLessons).toBe(2);
		});

		it("should handle empty schedule", async () => {
			const mockTimetableResponse = {
				result: [],
			};

			const mockHomeworkResponse = {
				result: [],
			};

			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockTimetableResponse),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockHomeworkResponse),
				});

			const data = await untisService.fetchData();

			expect(data.schedule).toHaveLength(0);
			expect(data.totalLessons).toBe(0);
			expect(data.homeworkCount).toBe(0);
		});

		it("should handle API errors when fetching schedule", async () => {
			const mockErrorResponse = {
				error: {
					code: -8520,
					message: "No rights for getTimetable",
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockErrorResponse),
			});

			await expect(untisService.fetchData()).rejects.toThrow(
				"Failed to fetch timetable"
			);
		});

		it("should handle network errors when fetching data", async () => {
			mockFetch.mockRejectedValueOnce(new Error("Network timeout"));

			await expect(untisService.fetchData()).rejects.toThrow(
				"Failed to fetch Untis data"
			);
		});

		it("should handle homework API not being available", async () => {
			const mockTimetableResponse = {
				result: [
					{
						id: 1,
						date: 20241216,
						startTime: 800,
						endTime: 850,
						kl: [{ id: 1, name: "10A", longname: "Class 10A" }],
						te: [{ id: 1, name: "DOE", longname: "John Doe" }],
						su: [{ id: 1, name: "MATH", longname: "Mathematics" }],
						ro: [{ id: 1, name: "101", longname: "Room 101" }],
					},
				],
			};

			const mockHomeworkErrorResponse = {
				error: {
					code: -8500,
					message: "Method not supported",
				},
			};

			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockTimetableResponse),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockHomeworkErrorResponse),
				});

			const data = await untisService.fetchData();

			expect(data.schedule).toHaveLength(1);
			expect(data.homeworkCount).toBe(0);
		});
	});

	describe("Authentication State", () => {
		it("should return false for isAuthenticated when not authenticated", async () => {
			const isAuth = await untisService.isAuthenticated();
			expect(isAuth).toBe(false);
		});

		it("should return true for isAuthenticated when authenticated", async () => {
			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			const isAuth = await untisService.isAuthenticated();
			expect(isAuth).toBe(true);
		});
	});

	describe("Sign Out", () => {
		it("should sign out successfully", async () => {
			// First authenticate
			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			// Mock logout response
			const mockLogoutResponse = {
				result: {},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockLogoutResponse),
			});

			await untisService.signOut();

			expect(tokenManager.removeToken).toHaveBeenCalledWith("untis");
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("school=TestSchool"),
				expect.objectContaining({
					method: "POST",
					body: expect.stringContaining("logout"),
				})
			);
		});

		it("should handle logout errors gracefully", async () => {
			// First authenticate
			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			// Mock logout error
			mockFetch.mockRejectedValueOnce(new Error("Logout failed"));

			await expect(untisService.signOut()).resolves.not.toThrow();
			expect(tokenManager.removeToken).toHaveBeenCalledWith("untis");
		});
	});

	describe("Date Range Schedule", () => {
		beforeEach(async () => {
			// Mock successful authentication
			const mockAuthResponse = {
				result: {
					sessionId: "test-session-id",
					personType: 5,
					personId: 12345,
					klasseId: 67890,
				},
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockAuthResponse),
			});

			await untisService.authenticate(
				mockCredentials.username,
				mockCredentials.password
			);

			vi.clearAllMocks();
		});

		it("should fetch schedule for date range", async () => {
			const startDate = new Date("2024-12-16");
			const endDate = new Date("2024-12-20");

			const mockTimetableResponse = {
				result: [
					{
						id: 1,
						date: 20241216,
						startTime: 800,
						endTime: 850,
						kl: [{ id: 1, name: "10A", longname: "Class 10A" }],
						te: [{ id: 1, name: "DOE", longname: "John Doe" }],
						su: [{ id: 1, name: "MATH", longname: "Mathematics" }],
						ro: [{ id: 1, name: "101", longname: "Room 101" }],
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockTimetableResponse),
			});

			const schedule = await untisService.getScheduleForDateRange(
				startDate,
				endDate
			);

			expect(schedule).toHaveLength(1);
			expect(schedule[0].subject).toBe("Mathematics");
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("school=TestSchool"),
				expect.objectContaining({
					method: "POST",
					body: expect.stringContaining("20241216"),
				})
			);
		});
	});

	describe("Utility Functions", () => {
		it("should format Untis time correctly", () => {
			// This tests the private formatUntisTime method indirectly through data fetching
			const mockTimetableResponse = {
				result: [
					{
						id: 1,
						date: 20241216,
						startTime: 800,
						endTime: 1350,
						kl: [{ id: 1, name: "10A", longname: "Class 10A" }],
						te: [{ id: 1, name: "DOE", longname: "John Doe" }],
						su: [{ id: 1, name: "MATH", longname: "Mathematics" }],
						ro: [{ id: 1, name: "101", longname: "Room 101" }],
					},
				],
			};

			const mockHomeworkResponse = { result: [] };

			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () =>
						Promise.resolve({
							result: {
								sessionId: "test-session-id",
								personType: 5,
								personId: 12345,
								klasseId: 67890,
							},
						}),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockTimetableResponse),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockHomeworkResponse),
				});

			return untisService
				.authenticate(mockCredentials.username, mockCredentials.password)
				.then(() => untisService.fetchData())
				.then((data) => {
					expect(data.schedule[0].startTime).toBe("08:00");
					expect(data.schedule[0].endTime).toBe("13:50");
				});
		});
	});
});
