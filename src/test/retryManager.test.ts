import { describe, it, expect, vi, beforeEach } from "vitest";
import { RetryManager } from "../utils/retryManager";
import {
	NetworkError,
	RateLimitError,
	AuthenticationError,
	ServiceUnavailableError,
} from "../services/APIService";

describe("RetryManager", () => {
	beforeEach(() => {
		vi.clearAllTimers();
	});

	describe("withRetry", () => {
		it("succeeds on first attempt", async () => {
			const mockFn = vi.fn().mockResolvedValue("success");

			const result = await RetryManager.withRetry(mockFn);

			expect(result).toBe("success");
			expect(mockFn).toHaveBeenCalledTimes(1);
		});

		it("retries on retryable errors", async () => {
			let attempts = 0;
			const mockFn = vi.fn().mockImplementation(() => {
				attempts++;
				if (attempts < 3) {
					throw new NetworkError("Network error");
				}
				return "success";
			});

			const promise = RetryManager.withRetry(mockFn, { maxRetries: 3 });

			// Fast-forward through retry delays
			await vi.runAllTimersAsync();

			const result = await promise;
			expect(result).toBe("success");
			expect(mockFn).toHaveBeenCalledTimes(3);
		});

		it("respects maxRetries limit", async () => {
			const mockFn = vi
				.fn()
				.mockRejectedValue(new NetworkError("Persistent error"));

			const promise = RetryManager.withRetry(mockFn, { maxRetries: 2 });

			await vi.runAllTimersAsync();

			await expect(promise).rejects.toThrow("Persistent error");
			expect(mockFn).toHaveBeenCalledTimes(3); // Initial + 2 retries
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

		it("uses exponential backoff", async () => {
			let attempts = 0;
			const delays: number[] = [];
			const originalSetTimeout = global.setTimeout;

			global.setTimeout = vi.fn().mockImplementation((callback, delay) => {
				delays.push(delay);
				return originalSetTimeout(callback, 0); // Execute immediately for test
			});

			const mockFn = vi.fn().mockImplementation(() => {
				attempts++;
				if (attempts < 4) {
					throw new NetworkError("Network error");
				}
				return "success";
			});

			await RetryManager.withRetry(mockFn, {
				maxRetries: 3,
				baseDelay: 1000,
				backoffFactor: 2,
				jitter: false,
			});

			expect(delays).toHaveLength(3);
			expect(delays[0]).toBe(1000); // 1000 * 2^0
			expect(delays[1]).toBe(2000); // 1000 * 2^1
			expect(delays[2]).toBe(4000); // 1000 * 2^2

			global.setTimeout = originalSetTimeout;
		});

		it("respects retry-after header for rate limit errors", async () => {
			const delays: number[] = [];
			const originalSetTimeout = global.setTimeout;

			global.setTimeout = vi.fn().mockImplementation((callback, delay) => {
				delays.push(delay);
				return originalSetTimeout(callback, 0);
			});

			const mockFn = vi
				.fn()
				.mockRejectedValueOnce(new RateLimitError("Rate limited", 5))
				.mockResolvedValueOnce("success");

			await RetryManager.withRetry(mockFn);

			expect(delays).toHaveLength(1);
			expect(delays[0]).toBe(5000); // 5 seconds from retry-after

			global.setTimeout = originalSetTimeout;
		});

		it("applies jitter to delays", async () => {
			const delays: number[] = [];
			const originalSetTimeout = global.setTimeout;
			const originalMathRandom = Math.random;

			Math.random = vi.fn().mockReturnValue(0.5); // Fixed random for predictable test

			global.setTimeout = vi.fn().mockImplementation((callback, delay) => {
				delays.push(delay);
				return originalSetTimeout(callback, 0);
			});

			let attempts = 0;
			const mockFn = vi.fn().mockImplementation(() => {
				attempts++;
				if (attempts < 3) {
					throw new NetworkError("Network error");
				}
				return "success";
			});

			await RetryManager.withRetry(mockFn, {
				maxRetries: 2,
				baseDelay: 1000,
				jitter: true,
			});

			// With jitter and Math.random = 0.5, delays should be 75% of base
			expect(delays[0]).toBe(750); // 1000 * (0.5 + 0.5 * 0.5)
			expect(delays[1]).toBe(1500); // 2000 * (0.5 + 0.5 * 0.5)

			Math.random = originalMathRandom;
			global.setTimeout = originalSetTimeout;
		});

		it("respects maxDelay limit", async () => {
			const delays: number[] = [];
			const originalSetTimeout = global.setTimeout;

			global.setTimeout = vi.fn().mockImplementation((callback, delay) => {
				delays.push(delay);
				return originalSetTimeout(callback, 0);
			});

			let attempts = 0;
			const mockFn = vi.fn().mockImplementation(() => {
				attempts++;
				if (attempts < 4) {
					throw new NetworkError("Network error");
				}
				return "success";
			});

			await RetryManager.withRetry(mockFn, {
				maxRetries: 3,
				baseDelay: 1000,
				backoffFactor: 10,
				maxDelay: 5000,
				jitter: false,
			});

			expect(delays).toHaveLength(3);
			expect(delays[0]).toBe(1000); // 1000 * 10^0
			expect(delays[1]).toBe(5000); // min(10000, 5000)
			expect(delays[2]).toBe(5000); // min(100000, 5000)

			global.setTimeout = originalSetTimeout;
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
			let attempts = 0;
			const originalFn = vi
				.fn()
				.mockImplementation((arg1: string, arg2: number) => {
					attempts++;
					if (attempts < 2) {
						throw new NetworkError("Network error");
					}
					return `${arg1}-${arg2}`;
				});

			const retryableFn = RetryManager.createRetryableFunction(originalFn);

			const promise = retryableFn("test", 123);
			await vi.runAllTimersAsync();

			const result = await promise;
			expect(result).toBe("test-123");
			expect(originalFn).toHaveBeenCalledTimes(2);
			expect(originalFn).toHaveBeenCalledWith("test", 123);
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

		it("transitions to half-open after reset timeout", async () => {
			const mockFn = vi
				.fn()
				.mockRejectedValueOnce(new Error("Failure 1"))
				.mockRejectedValueOnce(new Error("Failure 2"))
				.mockResolvedValueOnce("Success");

			const circuitBreakerFn = RetryManager.createCircuitBreaker(mockFn, {
				failureThreshold: 2,
				resetTimeout: 1000,
				monitoringPeriod: 10000,
			});

			// Trigger failures to open circuit
			await expect(circuitBreakerFn()).rejects.toThrow("Failure 1");
			await expect(circuitBreakerFn()).rejects.toThrow("Failure 2");

			// Circuit should be open
			await expect(circuitBreakerFn()).rejects.toThrow(
				"Circuit breaker is open"
			);

			// Fast-forward past reset timeout
			vi.advanceTimersByTime(1001);

			// Should now be half-open and allow one call
			const result = await circuitBreakerFn();
			expect(result).toBe("Success");
			expect(mockFn).toHaveBeenCalledTimes(3);
		});

		it("resets failure count after monitoring period", async () => {
			const mockFn = vi
				.fn()
				.mockRejectedValueOnce(new Error("Failure 1"))
				.mockResolvedValueOnce("Success");

			const circuitBreakerFn = RetryManager.createCircuitBreaker(mockFn, {
				failureThreshold: 2,
				resetTimeout: 5000,
				monitoringPeriod: 1000,
			});

			// First failure
			await expect(circuitBreakerFn()).rejects.toThrow("Failure 1");

			// Fast-forward past monitoring period
			vi.advanceTimersByTime(1001);

			// Should succeed (failure count reset)
			const result = await circuitBreakerFn();
			expect(result).toBe("Success");
		});

		it("closes circuit after successful call in half-open state", async () => {
			const mockFn = vi
				.fn()
				.mockRejectedValueOnce(new Error("Failure 1"))
				.mockRejectedValueOnce(new Error("Failure 2"))
				.mockResolvedValue("Success");

			const circuitBreakerFn = RetryManager.createCircuitBreaker(mockFn, {
				failureThreshold: 2,
				resetTimeout: 1000,
				monitoringPeriod: 10000,
			});

			// Open circuit
			await expect(circuitBreakerFn()).rejects.toThrow("Failure 1");
			await expect(circuitBreakerFn()).rejects.toThrow("Failure 2");

			// Wait for reset timeout
			vi.advanceTimersByTime(1001);

			// Successful call should close circuit
			await expect(circuitBreakerFn()).resolves.toBe("Success");

			// Subsequent calls should work normally
			await expect(circuitBreakerFn()).resolves.toBe("Success");
			await expect(circuitBreakerFn()).resolves.toBe("Success");
		});
	});

	describe("default retry logic", () => {
		it("identifies retryable errors correctly", async () => {
			const retryableErrors = [
				new NetworkError("Network error"),
				new ServiceUnavailableError("Service unavailable", "test"),
				new Error("timeout"),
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

				const promise = RetryManager.withRetry(mockFn, { maxRetries: 1 });
				await vi.runAllTimersAsync();

				const result = await promise;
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

		it("handles rate limit errors with retry-after", async () => {
			const rateLimitError = new RateLimitError("Rate limited", 3);
			const mockFn = vi
				.fn()
				.mockRejectedValueOnce(rateLimitError)
				.mockResolvedValueOnce("success");

			const delays: number[] = [];
			const originalSetTimeout = global.setTimeout;

			global.setTimeout = vi.fn().mockImplementation((callback, delay) => {
				delays.push(delay);
				return originalSetTimeout(callback, 0);
			});

			await RetryManager.withRetry(mockFn);

			expect(delays).toHaveLength(1);
			expect(delays[0]).toBe(3000); // 3 seconds from retry-after
			expect(mockFn).toHaveBeenCalledTimes(2);

			global.setTimeout = originalSetTimeout;
		});
	});
});
