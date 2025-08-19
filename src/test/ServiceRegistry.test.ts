/**
 * Unit tests for ServiceRegistry
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ServiceRegistry } from "../services/ServiceRegistry";
import {
	RateLimitError,
	NetworkError,
	AuthenticationError,
} from "../services/APIService";
import type {
	APIService,
	AuthResult,
	ServiceData,
} from "../services/APIService";

// Mock API service for testing
class MockAPIService implements APIService {
	private authenticated = false;
	private shouldFail = false;
	private failureType: string | null = null;

	constructor(private serviceName: string, authenticated = false) {
		this.authenticated = authenticated;
	}

	async authenticate(): Promise<AuthResult> {
		if (this.shouldFail && this.failureType === "auth") {
			return { success: false, error: "Authentication failed" };
		}
		this.authenticated = true;
		return { success: true };
	}

	async refreshToken(): Promise<string | null> {
		return this.authenticated ? "mock-token" : null;
	}

	async fetchData(): Promise<ServiceData> {
		if (this.shouldFail) {
			switch (this.failureType) {
				case "rate-limit":
					throw new RateLimitError("Rate limited", 60, this.serviceName);
				case "network":
					throw new NetworkError("Network error", this.serviceName);
				case "auth-error":
					throw new AuthenticationError("Auth error", this.serviceName);
				default:
					throw new Error("Generic error");
			}
		}
		return { data: `mock-data-${this.serviceName}` };
	}

	async isAuthenticated(): Promise<boolean> {
		return this.authenticated;
	}

	async signOut(): Promise<void> {
		this.authenticated = false;
	}

	// Test helpers
	setAuthenticated(auth: boolean) {
		this.authenticated = auth;
	}

	setShouldFail(fail: boolean, type?: string) {
		this.shouldFail = fail;
		this.failureType = type || null;
	}
}

describe("ServiceRegistry", () => {
	let registry: ServiceRegistry;
	let mockService1: MockAPIService;
	let mockService2: MockAPIService;

	beforeEach(() => {
		registry = new ServiceRegistry({
			maxConcurrentRequests: 3,
			globalRateLimit: 30,
			retryFailedServices: true,
		});

		mockService1 = new MockAPIService("service1");
		mockService2 = new MockAPIService("service2", true);
	});

	afterEach(() => {
		registry.destroy();
		vi.restoreAllMocks();
	});

	describe("Service registration", () => {
		it("should register services correctly", () => {
			registry.registerService("service1", mockService1);
			registry.registerService("service2", mockService2);

			expect(registry.getRegisteredServices()).toEqual([
				"service1",
				"service2",
			]);
			expect(registry.getService("service1")).toBe(mockService1);
			expect(registry.getService("service2")).toBe(mockService2);
		});

		it("should unregister services correctly", () => {
			registry.registerService("service1", mockService1);
			registry.unregisterService("service1");

			expect(registry.getRegisteredServices()).toEqual([]);
			expect(registry.getService("service1")).toBeUndefined();
		});

		it("should return undefined for non-existent services", () => {
			expect(registry.getService("non-existent")).toBeUndefined();
		});
	});

	describe("Service status management", () => {
		beforeEach(() => {
			registry.registerService("service1", mockService1);
		});

		it("should initialize service status correctly", () => {
			const status = registry.getServiceStatus("service1");

			expect(status).toEqual({
				isAuthenticated: false,
				isLoading: false,
			});
		});

		it("should return all service statuses", () => {
			registry.registerService("service2", mockService2);

			const allStatuses = registry.getAllServiceStatuses();

			expect(Object.keys(allStatuses)).toEqual(["service1", "service2"]);
			expect(allStatuses.service1.isAuthenticated).toBe(false);
			expect(allStatuses.service2.isAuthenticated).toBe(false);
		});
	});

	describe("Service authentication", () => {
		beforeEach(() => {
			registry.registerService("service1", mockService1);
		});

		it("should authenticate service successfully", async () => {
			const result = await registry.authenticateService("service1");

			expect(result).toBe(true);

			const status = registry.getServiceStatus("service1");
			expect(status?.isAuthenticated).toBe(true);
			expect(status?.isLoading).toBe(false);
			expect(status?.error).toBeUndefined();
		});

		it("should handle authentication failure", async () => {
			mockService1.setShouldFail(true, "auth");

			const result = await registry.authenticateService("service1");

			expect(result).toBe(false);

			const status = registry.getServiceStatus("service1");
			expect(status?.isAuthenticated).toBe(false);
			expect(status?.error).toBe("Authentication failed");
		});

		it("should prevent concurrent authentication attempts", async () => {
			const authSpy = vi.spyOn(mockService1, "authenticate");

			// Start two authentication attempts simultaneously
			const promise1 = registry.authenticateService("service1");
			const promise2 = registry.authenticateService("service1");

			const [result1, result2] = await Promise.all([promise1, promise2]);

			expect(result1).toBe(true);
			expect(result2).toBe(false); // Second attempt should be rejected
			expect(authSpy).toHaveBeenCalledTimes(1);
		});

		it("should throw error for non-existent service", async () => {
			await expect(
				registry.authenticateService("non-existent")
			).rejects.toThrow("Service non-existent not registered");
		});
	});

	describe("Service sign out", () => {
		beforeEach(() => {
			registry.registerService("service1", mockService1);
		});

		it("should sign out service successfully", async () => {
			// First authenticate
			await registry.authenticateService("service1");
			expect(registry.getServiceStatus("service1")?.isAuthenticated).toBe(true);

			// Then sign out
			await registry.signOutService("service1");

			const status = registry.getServiceStatus("service1");
			expect(status?.isAuthenticated).toBe(false);
			expect(status?.error).toBeUndefined();
		});

		it("should throw error for non-existent service", async () => {
			await expect(registry.signOutService("non-existent")).rejects.toThrow(
				"Service non-existent not registered"
			);
		});
	});

	describe("Data fetching", () => {
		beforeEach(() => {
			registry.registerService("service1", mockService1);
			mockService1.setAuthenticated(true);
		});

		it("should fetch data successfully", async () => {
			const data = await registry.fetchServiceData("service1");

			expect(data).toEqual({ data: "mock-data-service1" });

			const status = registry.getServiceStatus("service1");
			expect(status?.lastFetch).toBeInstanceOf(Date);
			expect(status?.error).toBeUndefined();
		});

		it("should handle rate limiting", async () => {
			mockService1.setShouldFail(true, "rate-limit");

			await expect(registry.fetchServiceData("service1")).rejects.toThrow(
				RateLimitError
			);

			const status = registry.getServiceStatus("service1");
			expect(status?.error).toContain("rate limit exceeded");
			expect(status?.rateLimitedUntil).toBeInstanceOf(Date);
		});

		it("should handle network errors", async () => {
			mockService1.setShouldFail(true, "network");

			await expect(registry.fetchServiceData("service1")).rejects.toThrow(
				NetworkError
			);

			const status = registry.getServiceStatus("service1");
			expect(status?.error).toContain("Network error connecting to");
		});

		it("should handle authentication errors", async () => {
			mockService1.setShouldFail(true, "auth-error");

			await expect(registry.fetchServiceData("service1")).rejects.toThrow(
				AuthenticationError
			);

			const status = registry.getServiceStatus("service1");
			expect(status?.isAuthenticated).toBe(false);
		});

		it("should prevent concurrent requests to same service", async () => {
			const fetchSpy = vi.spyOn(mockService1, "fetchData");

			// Start two fetch attempts simultaneously
			const promise1 = registry.fetchServiceData("service1");
			const promise2 = registry.fetchServiceData("service1");

			const [result1, result2] = await Promise.all([promise1, promise2]);

			expect(result1).toEqual({ data: "mock-data-service1" });
			expect(result2).toEqual({ data: "mock-data-service1" });
			expect(fetchSpy).toHaveBeenCalledTimes(1);
		});

		it("should throw error for unauthenticated service", async () => {
			mockService1.setAuthenticated(false);

			await expect(registry.fetchServiceData("service1")).rejects.toThrow(
				"Service service1 is not authenticated"
			);
		});
	});

	describe("Service initialization", () => {
		it("should initialize all services", async () => {
			registry.registerService("service1", mockService1);
			registry.registerService("service2", mockService2);

			await registry.initializeServices();

			const status1 = registry.getServiceStatus("service1");
			const status2 = registry.getServiceStatus("service2");

			expect(status1?.isAuthenticated).toBe(false);
			expect(status2?.isAuthenticated).toBe(true);
		});

		it("should handle initialization errors gracefully", async () => {
			const errorService = new MockAPIService("error-service");
			errorService.setShouldFail(true);
			vi.spyOn(errorService, "isAuthenticated").mockRejectedValue(
				new Error("Init error")
			);

			registry.registerService("error-service", errorService);

			await registry.initializeServices();

			const status = registry.getServiceStatus("error-service");
			expect(status?.isAuthenticated).toBe(false);
			expect(status?.error).toBe("Init error");
		});
	});

	describe("Refresh all services", () => {
		beforeEach(async () => {
			registry.registerService("service1", mockService1);
			registry.registerService("service2", mockService2);

			// Authenticate services through the registry to set proper status
			await registry.authenticateService("service1");
			await registry.authenticateService("service2");
		});

		it("should refresh all authenticated services", async () => {
			const results = await registry.refreshAllServices();

			expect(results).toEqual({
				service1: { data: "mock-data-service1" },
				service2: { data: "mock-data-service2" },
			});
		});

		it("should handle refresh errors gracefully", async () => {
			mockService1.setShouldFail(true, "network");

			const results = await registry.refreshAllServices();

			expect(results.service1.error).toBe("Network error");
			expect(results.service2).toEqual({ data: "mock-data-service2" });
		});
	});

	describe("Error handling", () => {
		it("should provide error information for service errors", () => {
			const authError = new AuthenticationError("Auth failed", "service1");
			const errorInfo = registry.getErrorInfo("service1", authError);

			expect(errorInfo.message).toBe(
				"Authentication failed for service1. Please sign in again."
			);
			expect(errorInfo.canRetry).toBe(false);
			expect(errorInfo.requiresReauth).toBe(true);
		});

		it("should provide error information for rate limit errors", () => {
			const rateLimitError = new RateLimitError("Rate limited", 60, "service1");
			const errorInfo = registry.getErrorInfo("service1", rateLimitError);

			expect(errorInfo.message).toBe(
				"service1 rate limit exceeded. Please try again in 60 seconds."
			);
			expect(errorInfo.canRetry).toBe(true);
			expect(errorInfo.requiresReauth).toBe(false);
			expect(errorInfo.retryAfter).toBe(60);
		});
	});

	describe("Cleanup", () => {
		it("should clean up resources on destroy", () => {
			registry.registerService("service1", mockService1);

			expect(registry.getRegisteredServices()).toHaveLength(1);

			registry.destroy();

			expect(registry.getRegisteredServices()).toHaveLength(0);
		});
	});
});
