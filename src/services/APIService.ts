/**
 * APIService - Base interface and abstract class for API service implementations
 * Provides common functionality for all external API integrations
 */

import type { TokenData } from "./TokenManager";
import { serviceWorkerManager } from "../utils/serviceWorker";

export interface ServiceData {
	[key: string]: any;
}

export interface APIServiceConfig {
	baseURL: string;
	service: string;
	defaultTimeout?: number;
	maxRetries?: number;
	retryDelay?: number;
}

export interface APIService {
	authenticate(): Promise<AuthResult>;
	refreshToken(): Promise<string | null>;
	fetchData(): Promise<ServiceData>;
	isAuthenticated(): Promise<boolean>;
	signOut(): Promise<void>;
}

export interface AuthResult {
	success: boolean;
	error?: string;
	tokenData?: TokenData;
}

export abstract class BaseAPIService implements APIService {
	protected config: APIServiceConfig;
	protected static readonly DEFAULT_TIMEOUT = 10000; // 10 seconds
	protected static readonly DEFAULT_MAX_RETRIES = 3;
	protected static readonly DEFAULT_RETRY_DELAY = 1000; // 1 second

	constructor(config: APIServiceConfig) {
		this.config = {
			defaultTimeout: BaseAPIService.DEFAULT_TIMEOUT,
			maxRetries: BaseAPIService.DEFAULT_MAX_RETRIES,
			retryDelay: BaseAPIService.DEFAULT_RETRY_DELAY,
			...config,
		};
	}

	// Abstract methods that must be implemented by concrete services
	abstract authenticate(): Promise<AuthResult>;
	abstract refreshToken(): Promise<string | null>;
	abstract fetchData(): Promise<ServiceData>;
	abstract isAuthenticated(): Promise<boolean>;
	abstract signOut(): Promise<void>;

	/**
	 * Make HTTP request with retry logic and error handling
	 */
	protected async makeRequest(
		url: string,
		options: RequestInit = {},
		retryCount = 0
	): Promise<Response> {
		const controller = new AbortController();
		const timeoutId = setTimeout(
			() => controller.abort(),
			this.config.defaultTimeout
		);

		try {
			const response = await fetch(url, {
				...options,
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			// Handle rate limiting
			if (response.status === 429) {
				const retryAfter = this.getRetryAfterDelay(response);
				throw new RateLimitError(
					`Rate limit exceeded for ${this.config.service}`,
					retryAfter
				);
			}

			// Handle server errors with retry
			if (response.status >= 500 && retryCount < this.config.maxRetries!) {
				await this.delay(this.calculateRetryDelay(retryCount));
				return this.makeRequest(url, options, retryCount + 1);
			}

			return response;
		} catch (error) {
			clearTimeout(timeoutId);

			// Handle network errors with retry
			if (
				(error instanceof TypeError || error.name === "AbortError") &&
				retryCount < this.config.maxRetries!
			) {
				await this.delay(this.calculateRetryDelay(retryCount));
				return this.makeRequest(url, options, retryCount + 1);
			}

			// Re-throw rate limit errors without retry
			if (error instanceof RateLimitError) {
				throw error;
			}

			// Convert to appropriate error type
			if (error.name === "AbortError") {
				throw new NetworkError(`Request timeout for ${this.config.service}`);
			}

			if (error instanceof TypeError) {
				// Add to offline queue if it's a network error and not a GET request
				if (!navigator.onLine && options.method && options.method !== "GET") {
					this.addToOfflineQueue(url, options);
				}
				throw new NetworkError(
					`Network error for ${this.config.service}: ${error.message}`
				);
			}

			throw error;
		}
	}

	/**
	 * Add failed request to offline queue for retry when online
	 */
	protected addToOfflineQueue(url: string, options: RequestInit) {
		try {
			const headers: Record<string, string> = {};
			if (options.headers) {
				if (options.headers instanceof Headers) {
					options.headers.forEach((value, key) => {
						// Don't store sensitive headers in offline queue
						if (!key.toLowerCase().includes("authorization")) {
							headers[key] = value;
						}
					});
				} else if (typeof options.headers === "object") {
					Object.entries(options.headers).forEach(([key, value]) => {
						// Don't store sensitive headers in offline queue
						if (
							!key.toLowerCase().includes("authorization") &&
							typeof value === "string"
						) {
							headers[key] = value;
						}
					});
				}
			}

			serviceWorkerManager.addToOfflineQueue({
				url,
				method: options.method || "GET",
				headers,
				body: typeof options.body === "string" ? options.body : undefined,
			});
		} catch (error) {
			console.error("Failed to add request to offline queue:", error);
		}
	}

	/**
	 * Get retry delay from rate limit response headers
	 */
	private getRetryAfterDelay(response: Response): number {
		const retryAfter = response.headers.get("Retry-After");
		if (retryAfter) {
			const delay = parseInt(retryAfter, 10);
			return isNaN(delay) ? 60 : delay; // Default to 60 seconds if invalid
		}
		return 60; // Default retry after 60 seconds
	}

	/**
	 * Calculate exponential backoff delay
	 */
	private calculateRetryDelay(retryCount: number): number {
		const baseDelay = this.config.retryDelay!;
		return baseDelay * Math.pow(2, retryCount) + Math.random() * 1000;
	}

	/**
	 * Delay execution for specified milliseconds
	 */
	private delay(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	/**
	 * Build full URL from base URL and endpoint
	 */
	protected buildURL(endpoint: string): string {
		const baseURL = this.config.baseURL.endsWith("/")
			? this.config.baseURL.slice(0, -1)
			: this.config.baseURL;
		const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
		return `${baseURL}${cleanEndpoint}`;
	}

	/**
	 * Get service name
	 */
	getServiceName(): string {
		return this.config.service;
	}
}

// Error classes for different types of API errors
export class APIError extends Error {
	public readonly service: string;
	public readonly statusCode?: number;

	constructor(message: string, service: string, statusCode?: number) {
		super(message);
		this.name = "APIError";
		this.service = service;
		this.statusCode = statusCode;
	}
}

export class AuthenticationError extends APIError {
	constructor(message: string, service: string) {
		super(message, service, 401);
		this.name = "AuthenticationError";
	}
}

export class NetworkError extends APIError {
	constructor(message: string, service?: string) {
		super(message, service || "unknown");
		this.name = "NetworkError";
	}
}

export class RateLimitError extends APIError {
	public readonly retryAfter: number;

	constructor(message: string, retryAfter: number, service?: string) {
		super(message, service || "unknown", 429);
		this.name = "RateLimitError";
		this.retryAfter = retryAfter;
	}
}

export class ServiceUnavailableError extends APIError {
	constructor(message: string, service: string) {
		super(message, service, 503);
		this.name = "ServiceUnavailableError";
	}
}

/**
 * Error handler utility for providing consistent error handling across services
 */
export class APIErrorHandler {
	/**
	 * Handle API errors and provide appropriate user-friendly messages
	 */
	static handleError(
		error: any,
		serviceName: string
	): {
		message: string;
		canRetry: boolean;
		requiresReauth: boolean;
		retryAfter?: number;
	} {
		if (error instanceof AuthenticationError) {
			return {
				message: `Authentication failed for ${serviceName}. Please sign in again.`,
				canRetry: false,
				requiresReauth: true,
			};
		}

		if (error instanceof RateLimitError) {
			return {
				message: `${serviceName} rate limit exceeded. Please try again in ${error.retryAfter} seconds.`,
				canRetry: true,
				requiresReauth: false,
				retryAfter: error.retryAfter,
			};
		}

		if (error instanceof NetworkError) {
			return {
				message: `Network error connecting to ${serviceName}. Please check your connection and try again.`,
				canRetry: true,
				requiresReauth: false,
			};
		}

		if (error instanceof ServiceUnavailableError) {
			return {
				message: `${serviceName} is temporarily unavailable. Please try again later.`,
				canRetry: true,
				requiresReauth: false,
			};
		}

		if (error instanceof APIError) {
			const isAuthError = error.statusCode === 401 || error.statusCode === 403;
			return {
				message: isAuthError
					? `Authentication error with ${serviceName}. Please sign in again.`
					: `${serviceName} error: ${error.message}`,
				canRetry: !isAuthError,
				requiresReauth: isAuthError,
			};
		}

		// Generic error handling
		return {
			message: `An unexpected error occurred with ${serviceName}. Please try again.`,
			canRetry: true,
			requiresReauth: false,
		};
	}

	/**
	 * Check if an error indicates that re-authentication is needed
	 */
	static requiresReauth(error: any): boolean {
		return (
			error instanceof AuthenticationError ||
			(error instanceof APIError &&
				(error.statusCode === 401 || error.statusCode === 403))
		);
	}

	/**
	 * Get retry delay for retryable errors
	 */
	static getRetryDelay(error: any, attempt: number = 1): number {
		if (error instanceof RateLimitError) {
			return error.retryAfter * 1000; // Convert to milliseconds
		}

		// Exponential backoff for other retryable errors
		return Math.min(1000 * Math.pow(2, attempt - 1), 30000); // Max 30 seconds
	}
}
