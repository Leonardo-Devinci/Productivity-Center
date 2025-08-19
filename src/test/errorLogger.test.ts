import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { errorLogger } from "../utils/errorLogger";

// Mock localStorage
const localStorageMock = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
};

Object.defineProperty(window, "localStorage", {
	value: localStorageMock,
});

// Mock fetch for remote logging
global.fetch = vi.fn();

describe("ErrorLogger", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		errorLogger.clearLogs();
		console.error = vi.fn();
		console.warn = vi.fn();
		console.info = vi.fn();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("basic logging", () => {
		it("logs error messages", () => {
			const error = new Error("Test error");
			const context = { service: "test-service" };
			const tags = ["test", "error"];

			errorLogger.error("Test error message", error, context, tags);

			const logs = errorLogger.getLogs();
			expect(logs).toHaveLength(1);

			const log = logs[0];
			expect(log.level).toBe("error");
			expect(log.message).toBe("Test error message");
			expect(log.stack).toBe(error.stack);
			expect(log.context?.service).toBe("test-service");
			expect(log.tags).toEqual(["test", "error"]);
			expect(log.timestamp).toBeDefined();
			expect(log.id).toBeDefined();
		});

		it("logs warning messages", () => {
			const context = { component: "test-component" };
			const tags = ["warning"];

			errorLogger.warning("Test warning", context, tags);

			const logs = errorLogger.getLogs();
			expect(logs).toHaveLength(1);

			const log = logs[0];
			expect(log.level).toBe("warning");
			expect(log.message).toBe("Test warning");
			expect(log.stack).toBeUndefined();
			expect(log.context?.component).toBe("test-component");
			expect(log.tags).toEqual(["warning"]);
		});

		it("logs info messages", () => {
			const context = { action: "test-action" };

			errorLogger.info("Test info", context);

			const logs = errorLogger.getLogs();
			expect(logs).toHaveLength(1);

			const log = logs[0];
			expect(log.level).toBe("info");
			expect(log.message).toBe("Test info");
			expect(log.context?.action).toBe("test-action");
		});
	});

	describe("specialized logging methods", () => {
		it("logs API errors", () => {
			const error = new Error("API failed");
			const endpoint = "/api/test";
			const requestData = { param: "value" };

			errorLogger.apiError("test-service", error, endpoint, requestData);

			const logs = errorLogger.getLogs();
			expect(logs).toHaveLength(1);

			const log = logs[0];
			expect(log.message).toContain("API Error in test-service");
			expect(log.context?.service).toBe("test-service");
			expect(log.context?.endpoint).toBe(endpoint);
			expect(log.context?.requestData).toBe(JSON.stringify(requestData));
			expect(log.tags).toContain("api");
			expect(log.tags).toContain("test-service");
		});

		it("logs component errors", () => {
			const error = new Error("Component failed");
			const props = { prop1: "value1" };
			const state = { state1: "value1" };

			errorLogger.componentError("TestComponent", error, props, state);

			const logs = errorLogger.getLogs();
			expect(logs).toHaveLength(1);

			const log = logs[0];
			expect(log.message).toContain("Component Error in TestComponent");
			expect(log.context?.component).toBe("TestComponent");
			expect(log.context?.props).toBe(JSON.stringify(props));
			expect(log.context?.state).toBe(JSON.stringify(state));
			expect(log.tags).toContain("component");
			expect(log.tags).toContain("TestComponent");
		});

		it("logs authentication errors", () => {
			const error = new Error("Auth failed");
			const action = "login";

			errorLogger.authError("test-service", error, action);

			const logs = errorLogger.getLogs();
			expect(logs).toHaveLength(1);

			const log = logs[0];
			expect(log.message).toContain("Auth Error in test-service");
			expect(log.context?.service).toBe("test-service");
			expect(log.context?.action).toBe(action);
			expect(log.tags).toContain("auth");
			expect(log.tags).toContain("test-service");
		});
	});

	describe("log filtering", () => {
		beforeEach(() => {
			// Add test logs
			errorLogger.error("Error 1", new Error("Error 1"), {
				service: "service1",
			});
			errorLogger.warning("Warning 1", { service: "service2" });
			errorLogger.error("Error 2", new Error("Error 2"), {
				service: "service1",
			});
			errorLogger.info("Info 1", { component: "component1" });
			errorLogger.error("Error 3", new Error("Error 3"), {
				component: "component1",
			});
		});

		it("filters by level", () => {
			const errorLogs = errorLogger.getLogs({ level: "error" });
			expect(errorLogs).toHaveLength(3);
			expect(errorLogs.every((log) => log.level === "error")).toBe(true);

			const warningLogs = errorLogger.getLogs({ level: "warning" });
			expect(warningLogs).toHaveLength(1);
			expect(warningLogs[0].level).toBe("warning");
		});

		it("filters by service", () => {
			const service1Logs = errorLogger.getLogs({ service: "service1" });
			expect(service1Logs).toHaveLength(2);
			expect(
				service1Logs.every((log) => log.context?.service === "service1")
			).toBe(true);

			const service2Logs = errorLogger.getLogs({ service: "service2" });
			expect(service2Logs).toHaveLength(1);
			expect(service2Logs[0].context?.service).toBe("service2");
		});

		it("filters by component", () => {
			const component1Logs = errorLogger.getLogs({ component: "component1" });
			expect(component1Logs).toHaveLength(2);
			expect(
				component1Logs.every((log) => log.context?.component === "component1")
			).toBe(true);
		});

		it("filters by tags", () => {
			// Add logs with specific tags
			errorLogger.error("Tagged error", new Error("Tagged"), {}, [
				"tag1",
				"tag2",
			]);
			errorLogger.warning("Tagged warning", {}, ["tag1"]);

			const tag1Logs = errorLogger.getLogs({ tags: ["tag1"] });
			expect(tag1Logs).toHaveLength(2);

			const tag2Logs = errorLogger.getLogs({ tags: ["tag2"] });
			expect(tag2Logs).toHaveLength(1);
		});

		it("filters by date", () => {
			const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
			const recentLogs = errorLogger.getLogs({ since: oneHourAgo });

			// All logs should be recent since they were just created
			expect(recentLogs.length).toBeGreaterThan(0);
		});

		it("combines multiple filters", () => {
			const filteredLogs = errorLogger.getLogs({
				level: "error",
				service: "service1",
			});

			expect(filteredLogs).toHaveLength(2);
			expect(
				filteredLogs.every(
					(log) => log.level === "error" && log.context?.service === "service1"
				)
			).toBe(true);
		});

		it("sorts logs by timestamp descending", () => {
			const logs = errorLogger.getLogs();

			for (let i = 1; i < logs.length; i++) {
				const currentTime = new Date(logs[i].timestamp).getTime();
				const previousTime = new Date(logs[i - 1].timestamp).getTime();
				expect(currentTime).toBeLessThanOrEqual(previousTime);
			}
		});
	});

	describe("statistics", () => {
		beforeEach(() => {
			// Clear and add test data
			errorLogger.clearLogs();

			errorLogger.error("Error 1", new Error("Error 1"), {
				service: "service1",
			});
			errorLogger.error("Error 2", new Error("Error 2"), {
				service: "service1",
			});
			errorLogger.warning("Warning 1", { service: "service2" });
			errorLogger.info("Info 1", { component: "component1" });
			errorLogger.error("Error 3", new Error("Error 3"), {
				component: "component1",
			});
		});

		it("provides correct statistics", () => {
			const stats = errorLogger.getStats();

			expect(stats.total).toBe(5);
			expect(stats.byLevel.error).toBe(3);
			expect(stats.byLevel.warning).toBe(1);
			expect(stats.byLevel.info).toBe(1);
			expect(stats.byService.service1).toBe(2);
			expect(stats.byService.service2).toBe(1);
			expect(stats.byComponent.component1).toBe(2);
		});

		it("counts recent errors correctly", () => {
			const stats = errorLogger.getStats();

			// All errors should be recent since they were just created
			expect(stats.recentErrors).toBe(3);
		});
	});

	describe("log management", () => {
		it("trims logs when exceeding max limit", () => {
			// Create logger with small max limit for testing
			const testLogger = new (errorLogger.constructor as any)({ maxLogs: 3 });

			// Add more logs than the limit
			testLogger.error("Error 1", new Error("1"));
			testLogger.error("Error 2", new Error("2"));
			testLogger.error("Error 3", new Error("3"));
			testLogger.error("Error 4", new Error("4"));
			testLogger.error("Error 5", new Error("5"));

			const logs = testLogger.getLogs();
			expect(logs).toHaveLength(3);

			// Should keep the most recent logs (sorted by timestamp descending)
			const messages = logs.map((log) => log.message);
			expect(messages).toContain("Error 3");
			expect(messages).toContain("Error 4");
			expect(messages).toContain("Error 5");
		});

		it("clears all logs", () => {
			errorLogger.error("Test error", new Error("Test"));
			expect(errorLogger.getLogs()).toHaveLength(1);

			errorLogger.clearLogs();
			expect(errorLogger.getLogs()).toHaveLength(0);
			expect(localStorageMock.removeItem).toHaveBeenCalledWith("error_logs");
		});

		it("exports logs as JSON", () => {
			errorLogger.error("Test error", new Error("Test"));

			const exported = errorLogger.exportLogs();
			const parsed = JSON.parse(exported);

			expect(Array.isArray(parsed)).toBe(true);
			expect(parsed).toHaveLength(1);
			expect(parsed[0].message).toBe("Test error");
		});
	});

	describe("localStorage integration", () => {
		it("saves logs to localStorage", () => {
			errorLogger.error("Test error", new Error("Test"));

			expect(localStorageMock.setItem).toHaveBeenCalledWith(
				"error_logs",
				expect.any(String)
			);
		});

		it("loads logs from localStorage on initialization", () => {
			const existingLogs = [
				{
					id: "test-1",
					timestamp: new Date().toISOString(),
					level: "error",
					message: "Existing error",
				},
			];

			localStorageMock.getItem.mockReturnValue(JSON.stringify(existingLogs));

			// Create new logger instance to trigger loading
			const newLogger = new (errorLogger.constructor as any)({
				enableLocalStorage: true,
			});

			expect(localStorageMock.getItem).toHaveBeenCalledWith("error_logs");
			expect(newLogger.getLogs()).toHaveLength(1);
		});

		it("handles localStorage errors gracefully", () => {
			localStorageMock.setItem.mockImplementation(() => {
				throw new Error("Storage quota exceeded");
			});

			// Should not throw error
			expect(() => {
				errorLogger.error("Test error", new Error("Test"));
			}).not.toThrow();
		});
	});

	describe("remote logging", () => {
		it("sends logs to remote endpoint when enabled", async () => {
			const mockFetch = vi.mocked(fetch);
			mockFetch.mockResolvedValue(new Response("OK"));

			const remoteLogger = new (errorLogger.constructor as any)({
				enableRemoteLogging: true,
				remoteEndpoint: "https://api.example.com/logs",
			});

			remoteLogger.error("Remote error", new Error("Test"));

			await new Promise((resolve) => setTimeout(resolve, 0)); // Wait for async call

			expect(mockFetch).toHaveBeenCalledWith(
				"https://api.example.com/logs",
				expect.objectContaining({
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: expect.any(String),
				})
			);
		});

		it("handles remote logging errors gracefully", async () => {
			const mockFetch = vi.mocked(fetch);
			mockFetch.mockRejectedValue(new Error("Network error"));

			const remoteLogger = new (errorLogger.constructor as unknown)({
				enableRemoteLogging: true,
				remoteEndpoint: "https://api.example.com/logs",
			});

			// Should not throw error
			expect(() => {
				remoteLogger.error("Remote error", new Error("Test"));
			}).not.toThrow();
		});
	});

	describe("console logging", () => {
		it("logs to console when enabled", () => {
			errorLogger.error("Console error", new Error("Test"));

			expect(console.error).toHaveBeenCalledWith(
				expect.stringContaining("Console error"),
				expect.objectContaining({
					context: expect.any(Object),
					stack: expect.any(String),
				})
			);
		});

		it("uses appropriate console methods for different levels", () => {
			errorLogger.error("Error message", new Error("Test"));
			errorLogger.warning("Warning message");
			errorLogger.info("Info message");

			expect(console.error).toHaveBeenCalled();
			expect(console.warn).toHaveBeenCalled();
			expect(console.info).toHaveBeenCalled();
		});
	});

	describe("context enrichment", () => {
		it("adds default context to all logs", () => {
			errorLogger.error("Test error", new Error("Test"));

			const logs = errorLogger.getLogs();
			const log = logs[0];

			expect(log.context?.sessionId).toBeDefined();
			expect(log.context?.url).toBe(window.location.href);
			expect(log.context?.userAgent).toBe(navigator.userAgent);
		});

		it("merges custom context with default context", () => {
			const customContext = { service: "test-service", userId: "123" };

			errorLogger.error("Test error", new Error("Test"), customContext);

			const logs = errorLogger.getLogs();
			const log = logs[0];

			expect(log.context?.service).toBe("test-service");
			expect(log.context?.userId).toBe("123");
			expect(log.context?.sessionId).toBeDefined();
			expect(log.context?.url).toBeDefined();
		});
	});
});
