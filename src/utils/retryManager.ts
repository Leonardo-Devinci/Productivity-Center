export interface RetryConfig {
	maxRetries: number;
	baseDelay: number;
	maxDelay: number;
	backoffFactor: number;
	jitter: boolean;
}

export interface RetryableError {
	isRetryable: boolean;
	retryAfter?: number;
}

export class RetryManager {
	private static readonly DEFAULT_CONFIG: RetryConfig = {
		maxRetries: 3,
		baseDelay: 1000,
		maxDelay: 30000,
		backoffFactor: 2,
		jitter: true,
	};

	/**
	 * Execute a function with exponential backoff retry logic
	 */
	static async withRetry<T>(
		fn: () => Promise<T>,
		config: Partial<RetryConfig> = {},
		isRetryableError: (
			error: any
		) => RetryableError = RetryManager.defaultRetryableCheck
	): Promise<T> {
		const finalConfig = { ...RetryManager.DEFAULT_CONFIG, ...config };
		let lastError: any;

		for (let attempt = 0; attempt <= finalConfig.maxRetries; attempt++) {
			try {
				return await fn();
			} catch (error) {
				lastError = error;
				const retryInfo = isRetryableError(error);

				// Don't retry if error is not retryable or we've exhausted attempts
				if (!retryInfo.isRetryable || attempt === finalConfig.maxRetries) {
					throw error;
				}

				// Calculate delay for next attempt
				const delay = retryInfo.retryAfter
					? retryInfo.retryAfter * 1000
					: RetryManager.calculateDelay(attempt, finalConfig);

				console.warn(
					`Attempt ${attempt + 1} failed, retrying in ${delay}ms:`,
					error.message || error
				);

				await RetryManager.delay(delay);
			}
		}

		throw lastError;
	}

	/**
	 * Calculate exponential backoff delay with optional jitter
	 */
	private static calculateDelay(attempt: number, config: RetryConfig): number {
		let delay = config.baseDelay * Math.pow(config.backoffFactor, attempt);

		// Apply maximum delay limit
		delay = Math.min(delay, config.maxDelay);

		// Add jitter to prevent thundering herd
		if (config.jitter) {
			delay = delay * (0.5 + Math.random() * 0.5);
		}

		return Math.floor(delay);
	}

	/**
	 * Default retry logic for common error types
	 */
	private static defaultRetryableCheck(error: any): RetryableError {
		// Network errors are generally retryable
		if (error.name === "NetworkError" || error instanceof TypeError) {
			return { isRetryable: true };
		}

		// Rate limit errors with retry-after header
		if (error.name === "RateLimitError" && error.retryAfter) {
			return { isRetryable: true, retryAfter: error.retryAfter };
		}

		// Server errors (5xx) are retryable
		if (error.statusCode >= 500 && error.statusCode < 600) {
			return { isRetryable: true };
		}

		// Timeout errors are retryable
		if (error.name === "AbortError" || error.message?.includes("timeout")) {
			return { isRetryable: true };
		}

		// Authentication errors are not retryable
		if (error.statusCode === 401 || error.statusCode === 403) {
			return { isRetryable: false };
		}

		// Client errors (4xx except 401/403) are generally not retryable
		if (error.statusCode >= 400 && error.statusCode < 500) {
			return { isRetryable: false };
		}

		// Unknown errors - be conservative and don't retry
		return { isRetryable: false };
	}

	/**
	 * Delay execution for specified milliseconds
	 */
	private static delay(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	/**
	 * Create a retry-enabled version of an async function
	 */
	static createRetryableFunction<T extends any[], R>(
		fn: (...args: T) => Promise<R>,
		config: Partial<RetryConfig> = {},
		isRetryableError?: (error: any) => RetryableError
	) {
		return (...args: T): Promise<R> => {
			return RetryManager.withRetry(
				() => fn(...args),
				config,
				isRetryableError
			);
		};
	}

	/**
	 * Circuit breaker pattern for failing services
	 */
	static createCircuitBreaker<T extends any[], R>(
		fn: (...args: T) => Promise<R>,
		options: {
			failureThreshold: number;
			resetTimeout: number;
			monitoringPeriod: number;
		} = {
			failureThreshold: 5,
			resetTimeout: 60000,
			monitoringPeriod: 60000,
		}
	) {
		let failures = 0;
		let lastFailureTime = 0;
		let state: "closed" | "open" | "half-open" = "closed";

		return async (...args: T): Promise<R> => {
			const now = Date.now();

			// Reset failure count if monitoring period has passed
			if (now - lastFailureTime > options.monitoringPeriod) {
				failures = 0;
			}

			// If circuit is open, check if we should try again
			if (state === "open") {
				if (now - lastFailureTime < options.resetTimeout) {
					throw new Error(
						"Circuit breaker is open - service temporarily unavailable"
					);
				}
				state = "half-open";
			}

			try {
				const result = await fn(...args);

				// Success - reset circuit breaker
				if (state === "half-open") {
					state = "closed";
					failures = 0;
				}

				return result;
			} catch (error) {
				failures++;
				lastFailureTime = now;

				// Open circuit if failure threshold exceeded
				if (failures >= options.failureThreshold) {
					state = "open";
				}

				throw error;
			}
		};
	}
}
