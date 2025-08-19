/**
 * Integration tests for TodoistService
 * Tests OAuth authentication, API calls, and error handling
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from "vitest";
import { TodoistService, TodoistTask } from "../services/TodoistService";
import { tokenManager } from "../services/TokenManager";
import { AuthenticationError, APIError } from "../services/APIService";

// Mock the tokenManager
vi.mock("../services/TokenManager", () => ({
	tokenManager: {
		initialize: vi.fn(),
		storeToken: vi.fn(),
		getToken: vi.fn(),
		hasValidToken: vi.fn(),
		removeToken: vi.fn(),
	},
}));

// Mock fetch globally
const mockFetch = vi.fn() as Mock;
global.fetch = mockFetch;

// Mock window.open for OAuth tests
const mockWindowOpen = vi.fn();
Object.defineProperty(window, "open", {
	value: mockWindowOpen,
	writable: true,
});

// Mock crypto for OAuth
Object.defineProperty(global, "crypto", {
	value: {
		getRandomValues: vi.fn((arr) => {
			for (let i = 0; i < arr.length; i++) {
				arr[i] = Math.floor(Math.random() * 256);
			}
			return arr;
		}),
		subtle: {
			digest: vi.fn(() => Promise.resolve(new ArrayBuffer(32))),
		},
	},
	writable: true,
});

const mockTodoistTasks: TodoistTask[] = [
	{
		id: "1",
		content: "Test task 1",
		description: "Test description",
		is_completed: false,
		labels: [],
		order: 1,
		priority: 2,
		project_id: "project-1",
		url: "https://todoist.com/task/1",
		comment_count: 0,
		created_at: "2024-01-01T10:00:00Z",
		due: {
			date: new Date().toISOString().split("T")[0], // Today
			string: "Today",
			is_recurring: false,
		},
	},
	{
		id: "2",
		content: "Test task 2",
		description: "Test description 2",
		is_completed: false,
		labels: [],
		order: 2,
		priority: 4,
		project_id: "project-1",
		url: "https://todoist.com/task/2",
		comment_count: 1,
		created_at: "2024-01-01T11:00:00Z",
		due: {
			date: new Date().toISOString().split("T")[0], // Today
			datetime: new Date().toISOString(),
			string: "Today at 2:00 PM",
			is_recurring: false,
		},
	},
	{
		id: "3",
		content: "Completed task",
		description: "Completed description",
		is_completed: true,
		labels: [],
		order: 3,
		priority: 1,
		project_id: "project-1",
		url: "https://todoist.com/task/3",
		comment_count: 0,
		created_at: "2024-01-01T09:00:00Z",
	},
];

describe("TodoistService", () => {
	let todoistService: TodoistService;
	const mockClientId = "test-client-id";
	const mockRedirectUri = "http://localhost:3000/auth/callback";

	beforeEach(() => {
		todoistService = new TodoistService(mockClientId, mockRedirectUri);
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	describe("Authentication", () => {
		it("should handle popup blocked error", async () => {
			mockWindowOpen.mockReturnValue(null);

			const result = await todoistService.authenticate();

			expect(result.success).toBe(false);
			expect(result.error).toContain("Failed to open authentication popup");
		});

		it("should handle authentication cancellation", async () => {
			const mockPopup = {
				closed: true,
				close: vi.fn(),
			};
			mockWindowOpen.mockReturnValue(mockPopup);

			const result = await todoistService.authenticate();

			expect(result.success).toBe(false);
			expect(result.error).toContain("Authentication was cancelled");
		});
	});

	describe("Token Management", () => {
		it("should check authentication status", async () => {
			(tokenManager.hasValidToken as Mock).mockResolvedValue(true);

			const isAuth = await todoistService.isAuthenticated();

			expect(isAuth).toBe(true);
			expect(tokenManager.hasValidToken).toHaveBeenCalledWith("todoist");
		});

		it("should handle sign out", async () => {
			await todoistService.signOut();

			expect(tokenManager.removeToken).toHaveBeenCalledWith("todoist");
		});
	});

	describe("Data Fetching", () => {
		beforeEach(() => {
			// Mock authenticated request
			(tokenManager.getToken as Mock).mockResolvedValue({
				accessToken: "valid-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "todoist",
			});
		});

		it("should fetch today's tasks successfully", async () => {
			// Mock both API calls - today's tasks and all tasks
			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () =>
						Promise.resolve(mockTodoistTasks.filter((t) => !t.is_completed)),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve(mockTodoistTasks),
				});

			const data = await todoistService.fetchData();

			expect(data.tasks).toHaveLength(2); // Only non-completed tasks due today
			expect(data.tasks[0].content).toBe("Test task 1");
			expect(data.tasks[1].content).toBe("Test task 2");
			expect(data.totalCount).toBe(3);
		});

		it("should handle empty task list", async () => {
			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve([]),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve([]),
				});

			const data = await todoistService.fetchData();

			expect(data.tasks).toHaveLength(0);
			expect(data.totalCount).toBe(0);
			expect(data.completedToday).toBe(0);
		});

		it("should handle authentication error", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 401,
			});

			await expect(todoistService.fetchData()).rejects.toThrow(
				AuthenticationError
			);
		});

		it("should handle API error", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
			});

			await expect(todoistService.fetchData()).rejects.toThrow(APIError);
		});

		it("should handle network error", async () => {
			mockFetch.mockRejectedValueOnce(new TypeError("Network error"));

			await expect(todoistService.fetchData()).rejects.toThrow(APIError);
		});

		it("should convert Todoist task format correctly", async () => {
			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve([mockTodoistTasks[0]]),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: () => Promise.resolve([mockTodoistTasks[0]]),
				});

			const data = await todoistService.fetchData();
			const task = data.tasks[0];

			expect(task.id).toBe("1");
			expect(task.content).toBe("Test task 1");
			expect(task.priority).toBe(2);
			expect(task.completed).toBe(false);
			expect(task.due).toEqual({
				date: expect.any(String),
				string: "Today",
			});
		});
	});

	describe("Task Operations", () => {
		beforeEach(() => {
			(tokenManager.getToken as Mock).mockResolvedValue({
				accessToken: "valid-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
				service: "todoist",
			});
		});

		it("should complete a task successfully", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
			});

			const result = await todoistService.completeTask("task-1");

			expect(result).toBe(true);
		});

		it("should handle task completion failure", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 404,
			});

			const result = await todoistService.completeTask("invalid-task");

			expect(result).toBe(false);
		});

		it("should get task details", async () => {
			const mockTask = mockTodoistTasks[0];
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockTask),
			});

			const task = await todoistService.getTask("1");

			expect(task).not.toBeNull();
			expect(task!.id).toBe("1");
			expect(task!.content).toBe("Test task 1");
		});

		it("should handle task not found", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 404,
			});

			const task = await todoistService.getTask("invalid-id");

			expect(task).toBeNull();
		});
	});

	describe("Error Handling", () => {
		it("should handle rate limiting", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 429,
				headers: new Map([["Retry-After", "60"]]),
			});

			await expect(todoistService.fetchData()).rejects.toThrow();
		});

		it("should handle service unavailable", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 503,
			});

			await expect(todoistService.fetchData()).rejects.toThrow(APIError);
		});

		it("should handle malformed response", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.reject(new Error("Invalid JSON")),
			});

			await expect(todoistService.fetchData()).rejects.toThrow(APIError);
		});
	});
});
