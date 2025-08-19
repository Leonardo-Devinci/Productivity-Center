/**
 * Enhanced API Service Layer Foundation Example
 * Demonstrates the improved error handling and re-authentication capabilities
 */

import {
	BaseAPIService,
	serviceRegistry,
	APIErrorHandler,
	AuthenticationError,
	RateLimitError,
	NetworkError,
	type APIServiceConfig,
	type AuthResult,
	type ServiceData,
} from "../services";

// Example service implementation with enhanced error handling
class EnhancedExampleService extends BaseAPIService {
	constructor(config: APIServiceConfig) {
		super(config);
	}

	async authenticate(): Promise<AuthResult> {
		// Simulate authentication
		console.log(`Authenticating with ${this.getServiceName()}...`);
		return { success: true };
	}

	async refreshToken(): Promise<string | null> {
		console.log(`Refreshing token for ${this.getServiceName()}...`);
		return "refreshed-token";
	}

	async fetchData(): Promise<ServiceData> {
		// Simulate API call with potential errors
		const response = await this.makeRequest(this.buildURL("/data"));
		return response.json();
	}

	async isAuthenticated(): Promise<boolean> {
		return true;
	}

	async signOut(): Promise<void> {
		console.log(`Signing out from ${this.getServiceName()}...`);
	}
}

/**
 * Demonstrate enhanced error handling capabilities
 */
export async function demonstrateEnhancedErrorHandling() {
	console.log("=== Enhanced API Service Layer Foundation Demo ===\n");

	// Create service instance
	const service = new EnhancedExampleService({
		baseURL: "https://api.example.com",
		service: "enhanced-example",
		defaultTimeout: 5000,
		maxRetries: 3,
		retryDelay: 1000,
	});

	// Register with service registry
	serviceRegistry.registerService("enhanced-example", service);

	console.log("1. Demonstrating Error Handler Capabilities:");
	console.log("=".repeat(50));

	// Test different error types
	const errors = [
		new AuthenticationError("Token expired", "enhanced-example"),
		new RateLimitError("Too many requests", 60, "enhanced-example"),
		new NetworkError("Connection failed", "enhanced-example"),
		new Error("Generic error"),
	];

	errors.forEach((error, index) => {
		console.log(`\nError ${index + 1}: ${error.constructor.name}`);
		const errorInfo = APIErrorHandler.handleError(error, "enhanced-example");

		console.log(`  Message: ${errorInfo.message}`);
		console.log(`  Can Retry: ${errorInfo.canRetry}`);
		console.log(`  Requires Reauth: ${errorInfo.requiresReauth}`);

		if (errorInfo.retryAfter) {
			console.log(`  Retry After: ${errorInfo.retryAfter} seconds`);
		}

		if (errorInfo.canRetry) {
			const retryDelay = APIErrorHandler.getRetryDelay(error, 1);
			console.log(`  Suggested Retry Delay: ${retryDelay}ms`);
		}
	});

	console.log("\n2. Demonstrating Service Registry Integration:");
	console.log("=".repeat(50));

	try {
		// Initialize services
		await serviceRegistry.initializeServices();
		console.log("✓ Services initialized");

		// Get service status
		const status = serviceRegistry.getServiceStatus("enhanced-example");
		console.log(`Service Status:`, status);

		// Demonstrate error info retrieval
		const testError = new AuthenticationError(
			"Auth failed",
			"enhanced-example"
		);
		const errorInfo = serviceRegistry.getErrorInfo(
			"enhanced-example",
			testError
		);
		console.log(`Error Info:`, errorInfo);
	} catch (error) {
		console.error("Demo error:", error);
	} finally {
		// Clean up
		serviceRegistry.destroy();
		console.log("✓ Service registry cleaned up");
	}

	console.log("\n3. Re-authentication Flow Example:");
	console.log("=".repeat(50));

	// Simulate a re-authentication scenario
	const authError = new AuthenticationError(
		"Session expired",
		"enhanced-example"
	);

	if (APIErrorHandler.requiresReauth(authError)) {
		console.log("🔐 Authentication required - redirecting to login...");

		// In a real app, this would trigger the authentication flow
		console.log("  → Opening authentication popup");
		console.log("  → Waiting for user to complete OAuth flow");
		console.log("  → Storing new tokens securely");
		console.log("  → Retrying original request");
		console.log("✓ Re-authentication flow completed");
	}

	console.log("\n=== Demo Complete ===");
}

/**
 * Demonstrate service registry error handling
 */
export async function demonstrateServiceRegistryErrorHandling() {
	console.log("\n=== Service Registry Error Handling Demo ===\n");

	const registry = serviceRegistry;
	const service = new EnhancedExampleService({
		baseURL: "https://api.example.com",
		service: "registry-demo",
		defaultTimeout: 5000,
	});

	registry.registerService("registry-demo", service);

	try {
		// Simulate various error scenarios
		const scenarios = [
			{
				name: "Authentication Error",
				error: new AuthenticationError("Invalid token", "registry-demo"),
			},
			{
				name: "Rate Limit Error",
				error: new RateLimitError("Rate exceeded", 30, "registry-demo"),
			},
			{
				name: "Network Error",
				error: new NetworkError("Connection timeout", "registry-demo"),
			},
		];

		scenarios.forEach(({ name, error }) => {
			console.log(`\n${name}:`);
			console.log("-".repeat(30));

			const errorInfo = registry.getErrorInfo("registry-demo", error);
			console.log(`Message: ${errorInfo.message}`);
			console.log(`Can Retry: ${errorInfo.canRetry ? "Yes" : "No"}`);
			console.log(
				`Requires Reauth: ${errorInfo.requiresReauth ? "Yes" : "No"}`
			);

			if (errorInfo.retryAfter) {
				console.log(`Retry After: ${errorInfo.retryAfter}s`);
			}
		});
	} finally {
		registry.destroy();
	}
}

// Run the demo if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
	demonstrateEnhancedErrorHandling()
		.then(() => demonstrateServiceRegistryErrorHandling())
		.catch(console.error);
}
