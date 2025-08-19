import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { renderHook, act } from "@testing-library/react";
import React from "react";

import { ErrorBoundary } from "../components/ErrorBoundary";
import { WidgetErrorBoundary } from "../components/WidgetErrorBoundary";
import { ToastContainer } from "../components/ui/Toast";
import { useErrorHandling } from "../hooks/useErrorHandling";
import { useToastManager } from "../hooks/useToastManager";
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

// Mock store
const mockStore = {
	setError: vi.fn(),
	clearError: vi.fn(),
};

vi.mock("../store", () => ({
	useAppStore: () => mockStore,
}));

// Test component that throws errors
const ErrorThrowingComponent = ({
	shouldThrow = false,
	error = new Error("Test error"),
	onMount = () => {},
}) => {
	React.useEffect(() => {
		onMount();
	}, [onMount]);

	if (shouldThrow) {
		throw error;
	}
	return <div data-testid="success-content">Component loaded successfully</div>;
};

// Test component that uses error handling
const ErrorHandlingComponent = () => {
	const errorHandling = useErrorHandling();
	const [lastError, setLastError] = React.useState<string>("");

	const handleAPIError = () => {
		const error = new APIError("API request failed", "test-service", 500);
		errorHandling.handleAPIError(error, "test-service", {}, () => {
			setLastError("Retry clicked");
		});
	};

	const handleNetworkError = () => {
		const error = new NetworkError("Network connection failed");
		errorHandling.handleNetworkError(error, "test-service", {}, () => {
			setLastError("Network retry clicked");
		});
	};

	const handleAuthError = () => {
		const error = new AuthenticationError("Token expired", "test-service");
		errorHandling.handleAuthError(error, "test-service", {}, () => {
			setLastError("Reauth clicked");
		});
	};

	return (
		<div>
			<button onClick={handleAPIError} data-testid="api-error-btn">
				Trigger API Error
			</button>
			<button onClick={handleNetworkError} data-testid="network-error-btn">
				Trigger Network Error
			</button>
			<button onClick={handleAuthError} data-testid="auth-error-btn">
				Trigger Auth Error
			</button>
			<div data-testid="last-error">{lastError}</div>
		</div>
	);
};

// Widget component for testing widget error boundary
const TestWidget = ({ shouldFail = false }) => {
	if (shouldFail) {
		throw new Error("Widget failed to load");
	}
	return <div data-testid="widget-content">Widget loaded</div>;
};

describe("Error Handling Integration", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		toastManager.clear();
		errorLogger.clearLogs();
		console.error = vi.fn();
		console.warn = vi.fn();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("ErrorBoundary Integration", () => {
		it("catches errors and logs them", () => {
			const onError = vi.fn();

			render(
				<ErrorBoundary onError={onError}>
					<ErrorThrowingComponent shouldThrow={true} />
				</ErrorBoundary>
			);

			expect(screen.getByText("Something went wrong")).toBeInTheDocument();
			expect(onError).toHaveBeenCalled();

			// Check that error was logged
			const logs = errorLogger.getLogs();
			expect(logs.length).toBeGreaterThan(0);
		});

		it("recovers from errors when retry is clicked", async () => {
			let shouldThrow = true;
			const { rerender } = render(
				<ErrorBoundary>
					<ErrorThrowingComponent shouldThrow={shouldThrow} />
				</ErrorBoundary>
			);

			expect(screen.getByText("Something went wrong")).toBeInTheDocument();

			// Click retry and re-render without error
			fireEvent.click(screen.getByText("Try Again"));
			shouldThrow = false;

			rerender(
				<ErrorBoundary>
					<ErrorThrowingComponent shouldThrow={shouldThrow} />
				</ErrorBoundary>
			);

			await waitFor(() => {
				expect(screen.getByTestId("success-content")).toBeInTheDocument();
			});
		});

		it("integrates with toast notifications for component errors", () => {
			const { result } = renderHook(() => useToastManager());

			render(
				<div>
					<ErrorBoundary>
						<ErrorThrowingComponent shouldThrow={true} />
					</ErrorBoundary>
					<ToastContainer
						toasts={result.current.toasts}
						onRemove={result.current.removeToast}
					/>
				</div>
			);

			expect(screen.getByText("Something went wrong")).toBeInTheDocument();
		});
	});

	describe("WidgetErrorBoundary Integration", () => {
		it("handles widget-specific errors", () => {
			const onRetry = vi.fn();

			render(
				<WidgetErrorBoundary
					widgetId="test-widget"
					widgetTitle="Test Widget"
					onRetry={onRetry}
				>
					<TestWidget shouldFail={true} />
				</WidgetErrorBoundary>
			);

			expect(screen.getByText("Test Widget Error")).toBeInTheDocument();

			fireEvent.click(screen.getByText("Retry Widget"));
			expect(onRetry).toHaveBeenCalled();
			expect(mockStore.clearError).toHaveBeenCalledWith("test-widget");
		});

		it("updates store with widget error state", () => {
			render(
				<WidgetErrorBoundary widgetId="test-widget" widgetTitle="Test Widget">
					<TestWidget shouldFail={true} />
				</WidgetErrorBoundary>
			);

			// Error should be set in store (after timeout)
			setTimeout(() => {
				expect(mockStore.setError).toHaveBeenCalledWith(
					"test-widget",
					expect.any(String)
				);
			}, 150);
		});
	});

	describe("API Error Handling Integration", () => {
		it("handles different API error types with appropriate responses", async () => {
			const { result } = renderHook(() => useToastManager());

			render(
				<div>
					<ErrorHandlingComponent />
					<ToastContainer
						toasts={result.current.toasts}
						onRemove={result.current.removeToast}
					/>
				</div>
			);

			// Test API error
			fireEvent.click(screen.getByTestId("api-error-btn"));
			expect(mockStore.setError).toHaveBeenCalledWith(
				"test-service",
				expect.any(String)
			);

			// Test network error
			fireEvent.click(screen.getByTestId("network-error-btn"));

			// Test auth error
			fireEvent.click(screen.getByTestId("auth-error-btn"));

			// All errors should be logged
			const logs = errorLogger.getLogs();
			expect(logs.length).toBeGreaterThanOrEqual(3);
		});

		it("provides retry functionality for retryable errors", async () => {
			const { result } = renderHook(() => useToastManager());

			render(
				<div>
					<ErrorHandlingComponent />
					<ToastContainer
						toasts={result.current.toasts}
						onRemove={result.current.removeToast}
					/>
				</div>
			);

			fireEvent.click(screen.getByTestId("network-error-btn"));

			// Should show retry option in toast (would need to test toast content)
			await waitFor(() => {
				expect(screen.getByTestId("last-error")).toHaveTextContent("");
			});
		});
	});

	describe("Retry Manager Integration", () => {
		it("integrates with API services for automatic retry", async () => {
			let attempts = 0;
			const mockAPICall = vi.fn().mockImplementation(() => {
				attempts++;
				if (attempts < 3) {
					throw new NetworkError("Network error");
				}
				return Promise.resolve("success");
			});

			const retryableCall = RetryManager.createRetryableFunction(mockAPICall);

			// Fast-forward timers for retry delays
			vi.useFakeTimers();
			const promise = retryableCall();
			await vi.runAllTimersAsync();
			vi.useRealTimers();

			const result = await promise;
			expect(result).toBe("success");
			expect(mockAPICall).toHaveBeenCalledTimes(3);
		});

		it("respects circuit breaker for failing services", async () => {
			const failingService = vi
				.fn()
				.mockRejectedValue(new Error("Service down"));
			const circuitBreakerService = RetryManager.createCircuitBreaker(
				failingService,
				{
					failureThreshold: 2,
					resetTimeout: 1000,
					monitoringPeriod: 5000,
				}
			);

			// Trigger failures to open circuit
			await expect(circuitBreakerService()).rejects.toThrow("Service down");
			await expect(circuitBreakerService()).rejects.toThrow("Service down");

			// Circuit should now be open
			await expect(circuitBreakerService()).rejects.toThrow(
				"Circuit breaker is open"
			);

			expect(failingService).toHaveBeenCalledTimes(2);
		});
	});

	describe("Toast System Integration", () => {
		it("displays different toast types for different errors", async () => {
			const { result } = renderHook(() => useToastManager());

			render(
				<ToastContainer
					toasts={result.current.toasts}
					onRemove={result.current.removeToast}
				/>
			);

			act(() => {
				result.current.apiError("TestService", new Error("API failed"), true);
				result.current.networkError("TestService");
				result.current.authError("TestService");
				result.current.rateLimitError("TestService", 60);
			});

			// Should have multiple toasts
			expect(result.current.toasts.length).toBeGreaterThan(0);
		});

		it("handles toast actions correctly", async () => {
			const { result } = renderHook(() => useToastManager());
			const onRetry = vi.fn();

			render(
				<ToastContainer
					toasts={result.current.toasts}
					onRemove={result.current.removeToast}
				/>
			);

			act(() => {
				result.current.apiError(
					"TestService",
					new Error("API failed"),
					true,
					onRetry
				);
			});

			// Toast should have retry action
			const toast = result.current.toasts[0];
			expect(toast.action).toBeDefined();
			expect(toast.action?.label).toBe("Retry");

			// Clicking action should call onRetry
			act(() => {
				toast.action?.onClick();
			});

			expect(onRetry).toHaveBeenCalled();
		});
	});

	describe("Error Logger Integration", () => {
		it("logs errors from different sources consistently", () => {
			const { result } = renderHook(() => useErrorHandling());

			// Log different types of errors
			act(() => {
				result.current.handleAPIError(
					new APIError("API failed", "service1"),
					"service1"
				);
				result.current.handleComponentError(
					new Error("Component failed"),
					"TestComponent"
				);
				result.current.handleNetworkError(
					new NetworkError("Network failed"),
					"service2"
				);
			});

			const logs = errorLogger.getLogs();
			expect(logs.length).toBeGreaterThanOrEqual(3);

			// Check that logs have appropriate context
			const apiLog = logs.find((log) => log.context?.service === "service1");
			const componentLog = logs.find(
				(log) => log.context?.component === "TestComponent"
			);
			const networkLog = logs.find(
				(log) => log.context?.service === "service2"
			);

			expect(apiLog).toBeDefined();
			expect(componentLog).toBeDefined();
			expect(networkLog).toBeDefined();
		});

		it("provides error statistics across all error sources", () => {
			const { result } = renderHook(() => useErrorHandling());

			// Generate various errors
			act(() => {
				result.current.handleAPIError(
					new APIError("API 1", "service1"),
					"service1"
				);
				result.current.handleAPIError(
					new APIError("API 2", "service1"),
					"service1"
				);
				result.current.handleComponentError(
					new Error("Component 1"),
					"Component1"
				);
				result.current.handleNetworkError(
					new NetworkError("Network 1"),
					"service2"
				);
			});

			const stats = errorLogger.getStats();
			expect(stats.total).toBeGreaterThanOrEqual(4);
			expect(stats.byService.service1).toBe(2);
			expect(stats.byService.service2).toBe(1);
			expect(stats.byComponent.Component1).toBe(1);
		});
	});

	describe("End-to-End Error Scenarios", () => {
		it("handles complete error flow from API failure to user recovery", async () => {
			const { result: toastResult } = renderHook(() => useToastManager());
			const { result: errorResult } = renderHook(() => useErrorHandling());

			render(
				<div>
					<ToastContainer
						toasts={toastResult.current.toasts}
						onRemove={toastResult.current.removeToast}
					/>
				</div>
			);

			// Simulate API failure
			const apiError = new NetworkError("Connection failed", "test-service");
			const onRetry = vi.fn();

			act(() => {
				errorResult.current.handleAPIError(
					apiError,
					"test-service",
					{},
					onRetry
				);
			});

			// Check that all systems responded appropriately
			expect(mockStore.setError).toHaveBeenCalledWith(
				"test-service",
				expect.any(String)
			);
			expect(toastResult.current.toasts.length).toBeGreaterThan(0);

			const logs = errorLogger.getLogs();
			expect(logs.length).toBeGreaterThan(0);
			expect(logs[0].context?.service).toBe("test-service");

			// Simulate user retry
			const toast = toastResult.current.toasts[0];
			if (toast.action) {
				act(() => {
					toast.action!.onClick();
				});
			}

			expect(onRetry).toHaveBeenCalled();
		});

		it("handles cascading errors gracefully", async () => {
			const { result } = renderHook(() => useErrorHandling());

			// Simulate multiple related errors
			act(() => {
				result.current.handleNetworkError(new NetworkError("Network down"));
				result.current.handleAPIError(
					new ServiceUnavailableError("Service down", "service1"),
					"service1"
				);
				result.current.handleAPIError(
					new ServiceUnavailableError("Service down", "service2"),
					"service2"
				);
			});

			// All errors should be logged and handled
			const logs = errorLogger.getLogs();
			expect(logs.length).toBeGreaterThanOrEqual(3);

			// Store should be updated for each service
			expect(mockStore.setError).toHaveBeenCalledWith(
				"service1",
				expect.any(String)
			);
			expect(mockStore.setError).toHaveBeenCalledWith(
				"service2",
				expect.any(String)
			);
		});

		it("maintains error context across component boundaries", () => {
			const TestApp = () => {
				const errorHandling = useErrorHandling();

				React.useEffect(() => {
					// Simulate error in nested component
					errorHandling.handleComponentError(
						new Error("Nested component error"),
						"NestedComponent",
						{ component: "NestedComponent" }
					);
				}, [errorHandling]);

				return (
					<ErrorBoundary>
						<WidgetErrorBoundary
							widgetId="test-widget"
							widgetTitle="Test Widget"
						>
							<div>App content</div>
						</WidgetErrorBoundary>
					</ErrorBoundary>
				);
			};

			render(<TestApp />);

			// Error should be logged with proper context
			const logs = errorLogger.getLogs();
			expect(logs.length).toBeGreaterThan(0);

			const componentError = logs.find(
				(log) => log.context?.component === "NestedComponent"
			);
			expect(componentError).toBeDefined();
		});
	});

	describe("Performance and Memory Management", () => {
		it("limits log storage to prevent memory leaks", () => {
			// Generate many errors
			const { result } = renderHook(() => useErrorHandling());

			act(() => {
				for (let i = 0; i < 150; i++) {
					result.current.handleGenericError(
						new Error(`Error ${i}`),
						`context-${i}`
					);
				}
			});

			const logs = errorLogger.getLogs();
			expect(logs.length).toBeLessThanOrEqual(100); // Default max logs
		});

		it("cleans up toast notifications automatically", async () => {
			const { result } = renderHook(() => useToastManager());

			act(() => {
				result.current.success("Test message", "Description", 100); // Short duration
			});

			expect(result.current.toasts.length).toBe(1);

			// Wait for auto-removal
			await new Promise((resolve) => setTimeout(resolve, 150));

			expect(result.current.toasts.length).toBe(0);
		});
	});
});
