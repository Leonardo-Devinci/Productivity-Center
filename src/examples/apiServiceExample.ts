/**
 * Example usage of the API service layer foundation
 * Demonstrates how to create custom API services using the base classes
 */

import {
	BaseAPIService,
	serviceRegistry,
	APIError,
	NetworkError,
	RateLimitError,
} from "../services";
import type { APIServiceConfig, AuthResult, ServiceData } from "../services";

// Example implementation of a custom API service
class ExampleAPIService extends BaseAPIService {
	constructor() {
		super({
			baseURL: "https://api.example.com",
			service: "example-service",
			defaultTimeout: 8000,
			maxRetries: 3,
			retryDelay: 1000,
		});
	}

	async authenticate(): Promise<AuthResult> {
		try {
			// Example authentication logic
			const response = await this.makeRequest(this.buildURL("/auth/login"), {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					username: "user@example.com",
					password: "password123",
				}),
			});

			if (!response.ok) {
				return {
					success: false,
					error: `Authentication failed: ${response.status}`,
				};
			}

			const tokenData = await response.json();
			return {
				success: true,
				tokenData: {
					accessToken: tokenData.access_token,
					refreshToken: tokenData.refresh_token,
					expiresAt: Date.now() + tokenData.expires_in * 1000,
					service: this.getServiceName(),
				},
			};
		} catch (error) {
			return {
				success: false,
				error: error instanceof Error ? error.message : "Authentication failed",
			};
		}
	}

	async refreshToken(): Promise<string | null> {
		try {
			// Example token refresh logic
			const response = await this.makeRequest(this.buildURL("/auth/refresh"), {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
			});

			if (!response.ok) {
				return null;
			}

			const tokenData = await response.json();
			return tokenData.access_token;
		} catch (error) {
			console.error("Token refresh failed:", error);
			return null;
		}
	}

	async fetchData(): Promise<ServiceData> {
		try {
			const response = await this.makeRequest(this.buildURL("/api/data"));

			if (!response.ok) {
				throw new APIError(
					`Failed to fetch data: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			return response.json();
		} catch (error) {
			if (error instanceof APIError) {
				throw error;
			}
			throw new APIError(
				`Data fetch failed: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	async isAuthenticated(): Promise<boolean> {
		// Example authentication check
		try {
			const response = await this.makeRequest(this.buildURL("/auth/verify"));
			return response.ok;
		} catch {
			return false;
		}
	}

	async signOut(): Promise<void> {
		try {
			await this.makeRequest(this.buildURL("/auth/logout"), {
				method: "POST",
			});
		} catch (error) {
			console.error("Sign out failed:", error);
		}
	}
}

// Example usage of the service registry
export async function demonstrateAPIServiceLayer() {
	console.log("=== API Service Layer Demo ===");

	// Create service instances
	const exampleService = new ExampleAPIService();

	// Register services with the registry
	serviceRegistry.registerService("example", exampleService);

	console.log("Registered services:", serviceRegistry.getRegisteredServices());

	try {
		// Initialize all services
		console.log("Initializing services...");
		await serviceRegistry.initializeServices();

		// Check service statuses
		const statuses = serviceRegistry.getAllServiceStatuses();
		console.log("Service statuses:", statuses);

		// Authenticate a service
		console.log("Authenticating example service...");
		const authSuccess = await serviceRegistry.authenticateService("example");
		console.log("Authentication result:", authSuccess);

		// Fetch data from authenticated service
		if (authSuccess) {
			console.log("Fetching data...");
			const data = await serviceRegistry.fetchServiceData("example");
			console.log("Fetched data:", data);
		}

		// Refresh all services
		console.log("Refreshing all services...");
		const refreshResults = await serviceRegistry.refreshAllServices();
		console.log("Refresh results:", refreshResults);
	} catch (error) {
		console.error("Demo error:", error);

		// Handle different error types
		if (error instanceof RateLimitError) {
			console.log(`Rate limited! Retry after ${error.retryAfter} seconds`);
		} else if (error instanceof NetworkError) {
			console.log("Network error - check your connection");
		} else if (error instanceof APIError) {
			console.log(`API error from ${error.service}: ${error.message}`);
		}
	} finally {
		// Clean up
		serviceRegistry.destroy();
		console.log("Service registry cleaned up");
	}
}

// Example of creating a service with custom error handling
class RobustAPIService extends BaseAPIService {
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
		try {
			const response = await this.makeRequest(this.buildURL("/data"));

			// Handle different response statuses
			switch (response.status) {
				case 200:
					return response.json();
				case 401:
					throw new APIError("Unauthorized", this.getServiceName(), 401);
				case 403:
					throw new APIError("Forbidden", this.getServiceName(), 403);
				case 404:
					throw new APIError("Not found", this.getServiceName(), 404);
				case 429:
					const retryAfter = parseInt(
						response.headers.get("Retry-After") || "60"
					);
					throw new RateLimitError(
						"Rate limited",
						retryAfter,
						this.getServiceName()
					);
				case 500:
				case 502:
				case 503:
					throw new APIError(
						"Server error",
						this.getServiceName(),
						response.status
					);
				default:
					throw new APIError(
						`Unexpected status: ${response.status}`,
						this.getServiceName(),
						response.status
					);
			}
		} catch (error) {
			// Re-throw known errors
			if (error instanceof APIError || error instanceof RateLimitError) {
				throw error;
			}

			// Convert unknown errors to NetworkError
			throw new NetworkError(
				`Network request failed: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	async isAuthenticated(): Promise<boolean> {
		return true;
	}

	async signOut(): Promise<void> {
		// Mock sign out
	}
}

// Example of service registry configuration
export function setupServiceRegistry() {
	// Create registry with custom configuration
	const registry = new ServiceRegistry({
		maxConcurrentRequests: 10,
		globalRateLimit: 120, // 120 requests per minute
		retryFailedServices: true,
	});

	// Register multiple services
	const services = [
		new RobustAPIService({
			baseURL: "https://api.service1.com",
			service: "service1",
			maxRetries: 5,
		}),
		new RobustAPIService({
			baseURL: "https://api.service2.com",
			service: "service2",
			defaultTimeout: 15000,
		}),
		new RobustAPIService({
			baseURL: "https://api.service3.com",
			service: "service3",
			retryDelay: 2000,
		}),
	];

	services.forEach((service) => {
		registry.registerService(service.getServiceName(), service);
	});

	return registry;
}

// Example error handling patterns
export function handleAPIErrors(error: unknown) {
	if (error instanceof RateLimitError) {
		console.warn(
			`Rate limited by ${error.service}. Retry after ${error.retryAfter}s`
		);
		// Schedule retry or show user message
		return {
			type: "rate_limit",
			message: `Too many requests. Please wait ${error.retryAfter} seconds.`,
			retryAfter: error.retryAfter,
		};
	}

	if (error instanceof NetworkError) {
		console.error(`Network error: ${error.message}`);
		// Show offline indicator or retry prompt
		return {
			type: "network",
			message: "Connection problem. Please check your internet connection.",
			canRetry: true,
		};
	}

	if (error instanceof APIError) {
		console.error(`API error from ${error.service}: ${error.message}`);

		switch (error.statusCode) {
			case 401:
				return {
					type: "auth",
					message: "Please sign in again.",
					requiresAuth: true,
				};
			case 403:
				return {
					type: "permission",
					message: "You don't have permission to access this resource.",
				};
			case 404:
				return {
					type: "not_found",
					message: "The requested resource was not found.",
				};
			default:
				return {
					type: "api",
					message: "Something went wrong. Please try again later.",
					canRetry: true,
				};
		}
	}

	// Unknown error
	console.error("Unknown error:", error);
	return {
		type: "unknown",
		message: "An unexpected error occurred.",
		canRetry: false,
	};
}
