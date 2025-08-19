/**
 * Unit tests for APIService base class and error handling
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
	BaseAPIService,
	APIError,
	AuthenticationError,
	NetworkError,
	RateLimitError,
	ServiceUnavailableError,
	APIErrorHandler,
	type APIServiceConfig,
	type AuthResult,
	type ServiceData,
} from "../services/APIService";

// Mock implementation for testing
class TestAPIService extends BaseAPIService {
	constructor(config: APIServiceConfig) {
		super(config);
	}

	async authenticate(): Promise<AuthResult> {
		return { success: true };
	}

	async refreshToken(): Promise<string | null> {
		return "mock-token";
	}

	async fetchData(): Promise<ServiceData> {
		const response = await this.makeRequest(this.buildURL("/data"));
		return response.json();
	}

	async isAuthenticated(): Promise<boolean> {
		return true;
	}

	async signOut(): Promise<void> {
		// Mock implementation
	}

	// Expose protected methods for testing
	public testMakeRequest(url: string, options?: RequestInit) {
		return this.makeRequest(url, options);
	}

	public testBuildURL(endpoint: string) {
		return this.buildURL(endpoint);
	}
}

describe("BaseAPIService", () => {
	let service: TestAPIService;
	let mockFetch: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		mockFetch = vi.fn();
		global.fetch = mockFetch;

		service = new TestAPIService({
			baseURL: "https://api.example.com",
			service: "test-service",
			defaultTimeout: 5000,
			maxRetries: 2,
			retryDelay: 100,
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("URL building", () => {
		it("should build URLs correctly with trailing slash in base URL", () => {
			const serviceWithSlash = new TestAPIService({
				baseURL: "https://api.example.com/",
				service: "test",
			});
			expect(serviceWithSlash.testBuildURL("/endpoint")).toBe(
				"https://api.example.com/endpoint"
			);
		});

		it("should build URLs correctly without trailing slash in base URL", () => {
			expect(service.testBuildURL("/endpoint")).toBe(
				"https://api.example.com/endpoint"
			);
		});

		it("should build URLs correctly with endpoint without leading slash", () => {
			expect(service.testBuildURL("endpoint")).toBe(
				"https://api.example.com/endpoint"
			);
		});
	});

	describe("HTTP requests", () => {
		it("should make successful requests", async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({ data: "test" }),
			};
			mockFetch.mockResolvedValue(mockResponse);

			const response = await service.testMakeRequest(
				"https://api.example.com/test"
			);

			expect(mockFetch).toHaveBeenCalledWith(
				"https://api.example.com/test",
				expect.objectContaining({
					signal: expect.any(AbortSignal),
				})
			);
			expect(response).toBe(mockResponse);
		});

		it("should handle rate limiting (429) errors", async () => {
			const mockResponse = {
				ok: false,
				status: 429,
				headers: new Map([["Retry-After", "60"]]),
			};
			mockResponse.headers.get = vi.fn().mockReturnValue("60");
			mockFetch.mockResolvedValue(mockResponse);

			await expect(
				service.testMakeRequest("https://api.example.com/test")
			).rejects.toThrow(RateLimitError);
		});

		it("should retry on server errors (5xx)", async () => {
			const mockErrorResponse = {
				ok: false,
				status: 500,
			};
			const mockSuccessResponse = {
				ok: true,
				status: 200,
			};

			mockFetch
				.mockResolvedValueOnce(mockErrorResponse)
				.mockResolvedValueOnce(mockSuccessResponse);

			const response = await service.testMakeRequest(
				"https://api.example.com/test"
			);

			expect(mockFetch).toHaveBeenCalledTimes(2);
			expect(response).toBe(mockSuccessResponse);
		});

		it("should retry on network errors", async () => {
			const networkError = new TypeError("Network error");
			const mockSuccessResponse = {
				ok: true,
				status: 200,
			};

			mockFetch
				.mockRejectedValueOnce(networkError)
				.mockResolvedValueOnce(mockSuccessResponse);

			const response = await service.testMakeRequest(
				"https://api.example.com/test"
			);

			expect(mockFetch).toHaveBeenCalledTimes(2);
			expect(response).toBe(mockSuccessResponse);
		});

		it("should throw NetworkError after max retries exceeded", async () => {
			const networkError = new TypeError("Network error");
			mockFetch.mockRejectedValue(networkError);

			await expect(
				service.testMakeRequest("https://api.example.com/test")
			).rejects.toThrow(NetworkError);

			expect(mockFetch).toHaveBeenCalledTimes(3); // Initial + 2 retries
		});

		it("should handle request timeout", async () => {
			mockFetch.mockImplementation(
				() =>
					new Promise((_, reject) => {
						setTimeout(
							() => reject(new DOMException("AbortError", "AbortError")),
							100
						);
					})
			);

			await expect(
				service.testMakeRequest("https://api.example.com/test")
			).rejects.toThrow(NetworkError);
		});
	});

	describe("service configuration", () => {
		it("should use default configuration values", () => {
			const defaultService = new TestAPIService({
				baseURL: "https://api.example.com",
				service: "test",
			});

			expect(defaultService.getServiceName()).toBe("test");
		});

		it("should return correct service name", () => {
			expect(service.getServiceName()).toBe("test-service");
		});
	});
});

describe("Error classes", () => {
	describe("APIError", () => {
		it("should create APIError with correct properties", () => {
			const error = new APIError("Test error", "test-service", 400);

			expect(error.name).toBe("APIError");
			expect(error.message).toBe("Test error");
			expect(error.service).toBe("test-service");
			expect(error.statusCode).toBe(400);
		});
	});

	describe("AuthenticationError", () => {
		it("should create AuthenticationError with correct properties", () => {
			const error = new AuthenticationError("Auth failed", "test-service");

			expect(error.name).toBe("AuthenticationError");
			expect(error.message).toBe("Auth failed");
			expect(error.service).toBe("test-service");
			expect(error.statusCode).toBe(401);
		});
	});

	describe("NetworkError", () => {
		it("should create NetworkError with correct properties", () => {
			const error = new NetworkError("Network failed", "test-service");

			expect(error.name).toBe("NetworkError");
			expect(error.message).toBe("Network failed");
			expect(error.service).toBe("test-service");
		});

		it("should use unknown service when not provided", () => {
			const error = new NetworkError("Network failed");

			expect(error.service).toBe("unknown");
		});
	});

	describe("RateLimitError", () => {
		it("should create RateLimitError with correct properties", () => {
			const error = new RateLimitError("Rate limited", 60, "test-service");

			expect(error.name).toBe("RateLimitError");
			expect(error.message).toBe("Rate limited");
			expect(error.service).toBe("test-service");
			expect(error.statusCode).toBe(429);
			expect(error.retryAfter).toBe(60);
		});
	});

	describe("ServiceUnavailableError", () => {
		it("should create ServiceUnavailableError with correct properties", () => {
			const error = new ServiceUnavailableError("Service down", "test-service");

			expect(error.name).toBe("ServiceUnavailableError");
			expect(error.message).toBe("Service down");
			expect(error.service).toBe("test-service");
			expect(error.statusCode).toBe(503);
		});
	});
});

describe("APIErrorHandler", () => {
	describe("handleError", () => {
		it("should handle AuthenticationError correctly", () => {
			const error = new AuthenticationError("Auth failed", "test-service");
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe(
				"Authentication failed for test-service. Please sign in again."
			);
			expect(result.canRetry).toBe(false);
			expect(result.requiresReauth).toBe(true);
		});

		it("should handle RateLimitError correctly", () => {
			const error = new RateLimitError("Rate limited", 60, "test-service");
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe(
				"test-service rate limit exceeded. Please try again in 60 seconds."
			);
			expect(result.canRetry).toBe(true);
			expect(result.requiresReauth).toBe(false);
			expect(result.retryAfter).toBe(60);
		});

		it("should handle NetworkError correctly", () => {
			const error = new NetworkError("Network failed", "test-service");
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe(
				"Network error connecting to test-service. Please check your connection and try again."
			);
			expect(result.canRetry).toBe(true);
			expect(result.requiresReauth).toBe(false);
		});

		it("should handle ServiceUnavailableError correctly", () => {
			const error = new ServiceUnavailableError("Service down", "test-service");
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe(
				"test-service is temporarily unavailable. Please try again later."
			);
			expect(result.canRetry).toBe(true);
			expect(result.requiresReauth).toBe(false);
		});

		it("should handle APIError with 401 status correctly", () => {
			const error = new APIError("Unauthorized", "test-service", 401);
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe(
				"Authentication error with test-service. Please sign in again."
			);
			expect(result.canRetry).toBe(false);
			expect(result.requiresReauth).toBe(true);
		});

		it("should handle generic APIError correctly", () => {
			const error = new APIError("Generic error", "test-service", 500);
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe("test-service error: Generic error");
			expect(result.canRetry).toBe(true);
			expect(result.requiresReauth).toBe(false);
		});

		it("should handle unknown errors correctly", () => {
			const error = new Error("Unknown error");
			const result = APIErrorHandler.handleError(error, "test-service");

			expect(result.message).toBe(
				"An unexpected error occurred with test-service. Please try again."
			);
			expect(result.canRetry).toBe(true);
			expect(result.requiresReauth).toBe(false);
		});
	});

	describe("requiresReauth", () => {
		it("should return true for AuthenticationError", () => {
			const error = new AuthenticationError("Auth failed", "test-service");
			expect(APIErrorHandler.requiresReauth(error)).toBe(true);
		});

		it("should return true for APIError with 401 status", () => {
			const error = new APIError("Unauthorized", "test-service", 401);
			expect(APIErrorHandler.requiresReauth(error)).toBe(true);
		});

		it("should return true for APIError with 403 status", () => {
			const error = new APIError("Forbidden", "test-service", 403);
			expect(APIErrorHandler.requiresReauth(error)).toBe(true);
		});

		it("should return false for other errors", () => {
			const error = new NetworkError("Network failed", "test-service");
			expect(APIErrorHandler.requiresReauth(error)).toBe(false);
		});
	});

	describe("getRetryDelay", () => {
		it("should return rate limit delay for RateLimitError", () => {
			const error = new RateLimitError("Rate limited", 60, "test-service");
			expect(APIErrorHandler.getRetryDelay(error)).toBe(60000); // 60 seconds in ms
		});

		it("should return exponential backoff for other errors", () => {
			const error = new NetworkError("Network failed", "test-service");
			expect(APIErrorHandler.getRetryDelay(error, 1)).toBe(1000); // 1 second
			expect(APIErrorHandler.getRetryDelay(error, 2)).toBe(2000); // 2 seconds
			expect(APIErrorHandler.getRetryDelay(error, 3)).toBe(4000); // 4 seconds
		});

		it("should cap retry delay at 30 seconds", () => {
			const error = new NetworkError("Network failed", "test-service");
			expect(APIErrorHandler.getRetryDelay(error, 10)).toBe(30000); // Max 30 seconds
		});
	});
});
