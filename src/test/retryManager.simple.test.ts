import { describe, it, expect, vi, beforeEach } from "vitest";
import { RetryManager } from "../utils/retryManager";
import {
	NetworkError,
	RateLimitError,
	AuthenticationError,
	ServiceUnavailableError,
} from "../services/APIService";

describe("RetryManager - Simple Tests", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("withRetry", () => {
		it("succeeds on first attempt", async () => {
			const mockFn = vi.fn().mockResolvedValue("success");

			const result = await RetryManager.withRetry(mockFn);

			expect(result).toBe("success");
			expect(mockFn).toHaveBeenCalledTimes(1);
		});

		it("does not retry non-retryable errors", async () => {
			const mockFn = vi
				.fn()
				.mockRejectedValue(new AuthenticationError("Unauthorized", "test"));

			await expect(RetryManager.withRetry(mockFn)).rejects.toThrow(
				"Unauthorized"
			);
			expect(mockFn).toHaveBeenCalledTimes(1);
		});

		it("uses custom retry logic", async () => {
			const customRetryCheck = vi.fn().mockReturnValue({ isRetryable: false });
			const mockFn = vi.fn().mockRejectedValue(new Error("Custom error"));

			await expect(
				RetryManager.withRetry(mockFn, {}, customRetryCheck)
			).rejects.toThrow("Custom error");

			expect(customRetryCheck).toHaveBeenCalledWith(expect.any(Error));
			expect(mockFn).toHaveBeenCalledTimes(1);
		});
	});

	describe("createRetryableFunction", () => {
		it("creates a retryable version of a function", async () => {
			const originalFn = vi.fn().mockResolvedValue("test-result");
			const retryableFn = RetryManager.createRetryableFunction(originalFn);

			const result = await retryableFn("arg1", 123);

			expect(result).toBe("test-result");
			expect(originalFn).toHaveBeenCalledWith("arg1", 123);
		});
	});

	describe("createCircuitBreaker", () => {
		it("opens circuit after failure threshold", async () => {
			const failingFn = vi.fn().mockRejectedValue(new Error("Service down"));
			const circuitBreakerFn = RetryManager.createCircuitBreaker(failingFn, {
				failureThreshold: 2,
				resetTimeout: 5000,
				monitoringPeriod: 10000,
			});

			// First failure
			await expect(circuitBreakerFn()).rejects.toThrow("Service down");
			expect(failingFn).toHaveBeenCalledTimes(1);

			// Second failure - should open circuit
			await expect(circuitBreakerFn()).rejects.toThrow("Service down");
			expect(failingFn).toHaveBeenCalledTimes(2);

			// Third call - circuit should be open
			await expect(circuitBreakerFn()).rejects.toThrow(
				"Circuit breaker is open"
			);
			expect(failingFn).toHaveBeenCalledTimes(2); // No additional call
		});
	});

	describe("default retry logic", () => {
		it("identifies retryable errors correctly", async () => {
			const retryableErrors = [
				new NetworkError("Network error"),
				new ServiceUnavailableError("Service unavailable", "test"),
				{ statusCode: 500, message: "Internal server error" },
				{ statusCode: 502, message: "Bad gateway" },
				{ statusCode: 503, message: "Service unavailable" },
				{ statusCode: 504, message: "Gateway timeout" },
			];

			for (const error of retryableErrors) {
				const mockFn = vi
					.fn()
					.mockRejectedValueOnce(error)
					.mockResolvedValueOnce("success");

				// Use very short delays for testing
				const result = await RetryManager.withRetry(mockFn, {
					maxRetries: 1,
					baseDelay: 1,
				});

				expect(result).toBe("success");
				expect(mockFn).toHaveBeenCalledTimes(2);

				mockFn.mockClear();
			}
		});

		it("identifies non-retryable errors correctly", async () => {
			const nonRetryableErrors = [
				new AuthenticationError("Unauthorized", "test"),
				{ statusCode: 400, message: "Bad request" },
				{ statusCode: 401, message: "Unauthorized" },
				{ statusCode: 403, message: "Forbidden" },
				{ statusCode: 404, message: "Not found" },
				{ statusCode: 422, message: "Unprocessable entity" },
				new Error("Unknown error"),
			];

			for (const error of nonRetryableErrors) {
				const mockFn = vi.fn().mockRejectedValue(error);

				await expect(RetryManager.withRetry(mockFn)).rejects.toThrow();
				expect(mockFn).toHaveBeenCalledTimes(1);

				mockFn.mockClear();
			}
		});
	});
});
