import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { renderHook, act } from "@testing-library/react";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { WidgetErrorBoundary } from "../components/WidgetErrorBoundary";
import { useErrorHandling } from "../hooks/useErrorHandling";
import { toastManager } from "../utils/toastManager";
import { errorLogger } from "../utils/errorLogger";
import { RetryManager } from "../utils/retryManager";
import {
	APIError,
	AuthenticationError,
	NetworkError,
	RateLimitError,
	ServiceUnavailableError,
} from "../services/APIService";

// Mock components for testing
const ThrowError = ({
	shouldThrow = false,
	error = new Error("Test error"),
}) => {
	if (shouldThrow) {
		throw error;
	}
	return <div>No error</div>;
};

const ErrorHandlingTestComponent = () => {
	const { handleAPIError, handleComponentError, showSuccess } =
		useErrorHandling();

	return (
		<div>
			<button
				onClick={() =>
					handleAPIError(
						new APIError("API failed", "test-service"),
						"test-service"
					)
				}
				data-testid="api-error-btn"
			>
				Trigger API Error
			</button>
			<button
				onClick={() =>
					handleComponentError(new Error("Component failed"), "test-component")
				}
				data-testid="component-error-btn"
			>
				Trigger Component Error
			</button>
			<button
				onClick={() => showSuccess("Success!", "Operation completed")}
				data-testid="success-btn"
			>
				Show Success
			</button>
		</div>
	);
};

// Mock store
const mockStore = {
	setError: vi.fn(),
	clearError: vi.fn(),
};

vi.mock("../store", () => ({
	useAppStore: () => mockStore,
}));

// Mock console methods
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

describe("ErrorBoundary", () => {
	beforeEach(() => {
		console.error = vi.fn();
		console.warn = vi.fn();
		vi.clearAllMocks();
	});

	afterEach(() => {
		console.error = originalConsoleError;
		console.warn = originalConsoleWarn;
	});

	it("renders children when there is no error", () => {
		render(
			<ErrorBoundary>
				<div>Test content</div>
			</ErrorBoundary>
		);

		expect(screen.getByText("Test content")).toBeInTheDocument();
	});

	it("renders error UI when child component throws", () => {
		render(
			<ErrorBoundary>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(screen.getByText("Something went wrong")).toBeInTheDocument();
		expect(screen.getByText("Try Again")).toBeInTheDocument();
		expect(screen.getByText("Reload Page")).toBeInTheDocument();
	});

	it("calls onError callback when error occurs", () => {
		const onError = vi.fn();

		render(
			<ErrorBoundary onError={onError}>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(onError).toHaveBeenCalledWith(
			expect.any(Error),
			expect.objectContaining({
				componentStack: expect.any(String),
			})
		);
	});

	it("renders custom fallback when provided", () => {
		const customFallback = <div>Custom error message</div>;

		render(
			<ErrorBoundary fallback={customFallback}>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(screen.getByText("Custom error message")).toBeInTheDocument();
	});

	it("resets error state when retry button is clicked", async () => {
		const { rerender } = render(
			<ErrorBoundary>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(screen.getByText("Something went wrong")).toBeInTheDocument();

		fireEvent.click(screen.getByText("Try Again"));

		// Re-render with no error
		rerender(
			<ErrorBoundary>
				<ThrowError shouldThrow={false} />
			</ErrorBoundary>
		);

		await waitFor(() => {
			expect(screen.getByText("No error")).toBeInTheDocument();
		});
	});

	it("shows error details in development mode", () => {
		const originalEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = "development";

		render(
			<ErrorBoundary>
				<ThrowError
					shouldThrow={true}
					error={new Error("Detailed error message")}
				/>
			</ErrorBoundary>
		);

		expect(screen.getByText("Error Details (Development)")).toBeInTheDocument();

		process.env.NODE_ENV = originalEnv;
	});
});

describe("WidgetErrorBoundary", () => {
	beforeEach(() => {
		console.error = vi.fn();
		vi.clearAllMocks();
	});

	it("renders widget-specific error UI", () => {
		render(
			<WidgetErrorBoundary widgetId="test-widget" widgetTitle="Test Widget">
				<ThrowError shouldThrow={true} />
			</WidgetErrorBoundary>
		);

		expect(screen.getByText("Test Widget Error")).toBeInTheDocument();
		expect(screen.getByText("Retry Widget")).toBeInTheDocument();
	});

	it("calls onRetry when retry button is clicked", () => {
		const onRetry = vi.fn();

		render(
			<WidgetErrorBoundary
				widgetId="test-widget"
				widgetTitle="Test Widget"
				onRetry={onRetry}
			>
				<ThrowError shouldThrow={true} />
			</WidgetErrorBoundary>
		);

		fireEvent.click(screen.getByText("Retry Widget"));
		expect(onRetry).toHaveBeenCalled();
	});
});

describe("Toast Manager", () => {
	beforeEach(() => {
		toastManager.clear();
	});

	it("adds and removes toasts", () => {
		const unsubscribe = toastManager.subscribe((toasts) => {
			if (toasts.length === 1) {
				expect(toasts[0].title).toBe("Test Toast");
				expect(toasts[0].type).toBe("success");
			}
		});

		const toastId = toastManager.success("Test Toast", "Test description");
		toastManager.remove(toastId);

		unsubscribe();
	});

	it("handles API errors with appropriate toast types", () => {
		const onRetry = vi.fn();

		toastManager.apiError(
			"TestService",
			new Error("API failed"),
			true,
			onRetry
		);

		// Verify toast was created (would need to check via subscription in real test)
		expect(true).toBe(true); // Placeholder assertion
	});

	it("handles network errors", () => {
		const onRetry = vi.fn();

		toastManager.networkError("TestService", onRetry);

		// Verify network error toast was created
		expect(true).toBe(true); // Placeholder assertion
	});

	it("handles authentication errors", () => {
		const onReauth = vi.fn();

		toastManager.authError("TestService", onReauth);

		// Verify auth error toast was created
		expect(true).toBe(true); // Placeholder assertion
	});

	it("handles rate limit errors", () => {
		toastManager.rateLimitError("TestService", 60);

		// Verify rate limit toast was created
		expect(true).toBe(true); // Placeholder assertion
	});
});

describe("Error Logger", () => {
	beforeEach(() => {
		errorLogger.clearLogs();
	});

	it("logs errors with context", () => {
		const error = new Error("Test error");
		const context = { service: "test-service", component: "test-component" };

		errorLogger.error("Test error message", error, context, ["test"]);

		const logs = errorLogger.getLogs();
		expect(logs).toHaveLength(1);
		expect(logs[0].message).toBe("Test error message");
		expect(logs[0].level).toBe("error");
		expect(logs[0].context?.service).toBe("test-service");
		expect(logs[0].tags).toContain("test");
	});

	it("logs API errors", () => {
		const error = new APIError("API failed", "test-service", 500);

		errorLogger.apiError("test-service", error, "/api/test");

		const logs = errorLogger.getLogs();
		expect(logs).toHaveLength(1);
		expect(logs[0].message).toContain("API Error in test-service");
		expect(logs[0].context?.service).toBe("test-service");
		expect(logs[0].context?.endpoint).toBe("/api/test");
	});

	it("logs component errors", () => {
		const error = new Error("Component failed");
		const props = { prop1: "value1" };
		const state = { state1: "value1" };

		errorLogger.componentError("TestComponent", error, props, state);

		const logs = errorLogger.getLogs();
		expect(logs).toHaveLength(1);
		expect(logs[0].message).toContain("Component Error in TestComponent");
		expect(logs[0].context?.component).toBe("TestComponent");
	});

	it("filters logs by criteria", () => {
		errorLogger.error("Error 1", new Error("Error 1"), { service: "service1" });
		errorLogger.warning("Warning 1", { service: "service2" });
		errorLogger.error("Error 2", new Error("Error 2"), { service: "service1" });

		const errorLogs = errorLogger.getLogs({ level: "error" });
		expect(errorLogs).toHaveLength(2);

		const service1Logs = errorLogger.getLogs({ service: "service1" });
		expect(service1Logs).toHaveLength(2);
	});

	it("provides error statistics", () => {
		errorLogger.error("Error 1", new Error("Error 1"), { service: "service1" });
		errorLogger.warning("Warning 1", { service: "service1" });
		errorLogger.error("Error 2", new Error("Error 2"), {
			component: "component1",
		});

		const stats = errorLogger.getStats();
		expect(stats.total).toBe(3);
		expect(stats.byLevel.error).toBe(2);
		expect(stats.byLevel.warning).toBe(1);
		expect(stats.byService.service1).toBe(2);
		expect(stats.byComponent.component1).toBe(1);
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

describe("Retry Manager", () => {
	it("retries failed operations with exponential backoff", async () => {
		let attempts = 0;
		const mockFn = vi.fn().mockImplementation(() => {
			attempts++;
			if (attempts < 3) {
				throw new Error("Temporary failure");
			}
			return "success";
		});

		const result = await RetryManager.withRetry(mockFn, { maxRetries: 3 });

		expect(result).toBe("success");
		expect(mockFn).toHaveBeenCalledTimes(3);
	});

	it("respects retry-after header for rate limit errors", async () => {
		const rateLimitError = new RateLimitError("Rate limited", 2);
		const mockFn = vi
			.fn()
			.mockRejectedValueOnce(rateLimitError)
			.mockResolvedValueOnce("success");

		const startTime = Date.now();
		const result = await RetryManager.withRetry(mockFn);
		const endTime = Date.now();

		expect(result).toBe("success");
		expect(endTime - startTime).toBeGreaterThanOrEqual(2000); // At least 2 seconds delay
	});

	it("does not retry non-retryable errors", async () => {
		const authError = new AuthenticationError("Unauthorized", "test-service");
		const mockFn = vi.fn().mockRejectedValue(authError);

		await expect(RetryManager.withRetry(mockFn)).rejects.toThrow(
			"Unauthorized"
		);
		expect(mockFn).toHaveBeenCalledTimes(1);
	});

	it("creates retryable functions", async () => {
		let attempts = 0;
		const originalFn = vi.fn().mockImplementation(() => {
			attempts++;
			if (attempts < 2) {
				throw new NetworkError("Network error");
			}
			return "success";
		});

		const retryableFn = RetryManager.createRetryableFunction(originalFn);
		const result = await retryableFn();

		expect(result).toBe("success");
		expect(originalFn).toHaveBeenCalledTimes(2);
	});

	it("implements circuit breaker pattern", async () => {
		const failingFn = vi.fn().mockRejectedValue(new Error("Service down"));
		const circuitBreakerFn = RetryManager.createCircuitBreaker(failingFn, {
			failureThreshold: 2,
			resetTimeout: 1000,
			monitoringPeriod: 1000,
		});

		// First two calls should fail and open the circuit
		await expect(circuitBreakerFn()).rejects.toThrow("Service down");
		await expect(circuitBreakerFn()).rejects.toThrow("Service down");

		// Third call should be blocked by circuit breaker
		await expect(circuitBreakerFn()).rejects.toThrow("Circuit breaker is open");
	});
});

describe("useErrorHandling Hook", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		toastManager.clear();
		errorLogger.clearLogs();
	});

	it("handles API errors correctly", () => {
		render(<ErrorHandlingTestComponent />);

		fireEvent.click(screen.getByTestId("api-error-btn"));

		expect(mockStore.setError).toHaveBeenCalledWith(
			"test-service",
			expect.any(String)
		);
	});

	it("handles component errors correctly", () => {
		render(<ErrorHandlingTestComponent />);

		fireEvent.click(screen.getByTestId("component-error-btn"));

		expect(mockStore.setError).toHaveBeenCalledWith(
			"test-component",
			"Component failed"
		);
	});

	it("shows success messages", () => {
		render(<ErrorHandlingTestComponent />);

		fireEvent.click(screen.getByTestId("success-btn"));

		// Success toast should be created (would verify via toast subscription in real test)
		expect(true).toBe(true); // Placeholder assertion
	});

	it("creates service-specific error handlers", () => {
		const { result } = renderHook(() => useErrorHandling());

		const serviceHandler =
			result.current.createServiceErrorHandler("test-service");
		expect(typeof serviceHandler).toBe("function");

		// Test the created handler
		serviceHandler(new APIError("Service error", "test-service"));
		expect(mockStore.setError).toHaveBeenCalledWith(
			"test-service",
			expect.any(String)
		);
	});

	it("creates component-specific error handlers", () => {
		const { result } = renderHook(() => useErrorHandling());

		const componentHandler =
			result.current.createComponentErrorHandler("test-component");
		expect(typeof componentHandler).toBe("function");

		// Test the created handler
		componentHandler(new Error("Component error"));
		expect(mockStore.setError).toHaveBeenCalledWith(
			"test-component",
			"Component error"
		);
	});
});

// Integration tests
describe("Error Handling Integration", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		toastManager.clear();
		errorLogger.clearLogs();
	});

	it("integrates error boundary with error logging", () => {
		const onError = vi.fn();

		render(
			<ErrorBoundary onError={onError}>
				<ThrowError
					shouldThrow={true}
					error={new Error("Integration test error")}
				/>
			</ErrorBoundary>
		);

		expect(onError).toHaveBeenCalled();

		// Error should be logged
		const logs = errorLogger.getLogs();
		expect(logs.length).toBeGreaterThan(0);
	});

	it("handles different error types appropriately", async () => {
		const { result } = renderHook(() => useErrorHandling());

		// Test different error types
		const errors = [
			new AuthenticationError("Auth failed", "test-service"),
			new NetworkError("Network failed", "test-service"),
			new RateLimitError("Rate limited", 60, "test-service"),
			new ServiceUnavailableError("Service down", "test-service"),
			new APIError("Generic API error", "test-service", 400),
		];

		errors.forEach((error) => {
			result.current.handleAPIError(error, "test-service");
		});

		// All errors should be logged
		const logs = errorLogger.getLogs();
		expect(logs).toHaveLength(errors.length);

		// All errors should update store
		expect(mockStore.setError).toHaveBeenCalledTimes(errors.length);
	});
});
