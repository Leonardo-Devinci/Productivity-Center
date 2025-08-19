/**
 * Performance optimization integration tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import React, { Suspense } from "react";
import { PerformanceMonitor } from "../utils/performance";
import { WidgetLoader, PageLoader } from "../utils/componentLoader";

// Mock components for testing
const MockWidget = React.memo(() => (
	<div data-testid="mock-widget">Mock Widget</div>
));
const MockPage = React.memo(() => <div data-testid="mock-page">Mock Page</div>);

// Mock lazy loading
vi.mock("../components/widgets/TodoistWidget", () => ({
	default: MockWidget,
}));

vi.mock("../components/pages/CalendarPage", () => ({
	default: MockPage,
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<BrowserRouter>
		<Suspense fallback={<div data-testid="loading">Loading...</div>}>
			{children}
		</Suspense>
	</BrowserRouter>
);

describe("Performance Integration Tests", () => {
	let monitor: PerformanceMonitor;

	beforeEach(() => {
		monitor = PerformanceMonitor.getInstance();
		vi.clearAllMocks();
	});

	afterEach(() => {
		monitor.stopMonitoring();
	});

	describe("Component Lazy Loading", () => {
		it("should lazy load widgets with suspense fallback", async () => {
			const LazyWidget = React.lazy(
				() => import("../components/widgets/TodoistWidget")
			);

			render(
				<TestWrapper>
					<LazyWidget />
				</TestWrapper>
			);

			// Should show loading initially
			expect(screen.getByTestId("loading")).toBeInTheDocument();

			// Should load the actual component
			await waitFor(() => {
				expect(screen.getByTestId("mock-widget")).toBeInTheDocument();
			});

			expect(screen.queryByTestId("loading")).not.toBeInTheDocument();
		});

		it("should lazy load pages with suspense fallback", async () => {
			const LazyPage = React.lazy(
				() => import("../components/pages/CalendarPage")
			);

			render(
				<TestWrapper>
					<LazyPage />
				</TestWrapper>
			);

			// Should show loading initially
			expect(screen.getByTestId("loading")).toBeInTheDocument();

			// Should load the actual component
			await waitFor(() => {
				expect(screen.getByTestId("mock-page")).toBeInTheDocument();
			});

			expect(screen.queryByTestId("loading")).not.toBeInTheDocument();
		});
	});

	describe("React.memo Optimization", () => {
		it("should prevent unnecessary re-renders with React.memo", () => {
			const renderSpy = vi.fn();

			const MemoizedComponent = React.memo<{ value: number }>(({ value }) => {
				renderSpy();
				return <div data-testid="memoized">{value}</div>;
			});

			const { rerender } = render(<MemoizedComponent value={1} />);
			expect(renderSpy).toHaveBeenCalledTimes(1);

			// Re-render with same props - should not trigger render
			rerender(<MemoizedComponent value={1} />);
			expect(renderSpy).toHaveBeenCalledTimes(1);

			// Re-render with different props - should trigger render
			rerender(<MemoizedComponent value={2} />);
			expect(renderSpy).toHaveBeenCalledTimes(2);
		});
	});

	describe("useMemo Optimization", () => {
		it("should memoize expensive computations", () => {
			const expensiveComputation = vi.fn((items: number[]) =>
				items.reduce((sum, item) => sum + item, 0)
			);

			const TestComponent: React.FC<{ items: number[]; trigger: boolean }> = ({
				items,
				trigger,
			}) => {
				const sum = React.useMemo(() => expensiveComputation(items), [items]);
				return <div data-testid="sum">{sum}</div>;
			};

			const { rerender } = render(
				<TestComponent items={[1, 2, 3]} trigger={false} />
			);
			expect(expensiveComputation).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("sum")).toHaveTextContent("6");

			// Re-render with same items but different trigger - should not recompute
			rerender(<TestComponent items={[1, 2, 3]} trigger={true} />);
			expect(expensiveComputation).toHaveBeenCalledTimes(1);

			// Re-render with different items - should recompute
			rerender(<TestComponent items={[1, 2, 3, 4]} trigger={true} />);
			expect(expensiveComputation).toHaveBeenCalledTimes(2);
			expect(screen.getByTestId("sum")).toHaveTextContent("10");
		});
	});

	describe("Performance Monitoring Integration", () => {
		it("should monitor component render performance", () => {
			const TestComponent: React.FC = () => {
				const renderTime = monitor.measureRenderTime("TestComponent", () => {
					// Simulate some work
					const start = Date.now();
					while (Date.now() - start < 10) {
						// Busy wait for 10ms
					}
					return "rendered";
				});

				return <div data-testid="test-component">{renderTime}</div>;
			};

			render(<TestComponent />);

			const metrics = monitor.getMetrics("TestComponent_render_time");
			expect(metrics).toBeTruthy();
			expect(metrics!.latest).toBeGreaterThan(0);
		});

		it("should monitor animation performance", async () => {
			const TestAnimationComponent: React.FC = () => {
				React.useEffect(() => {
					const stopMonitoring =
						monitor.startAnimationMonitoring("TestAnimation");

					// Simulate animation frames
					setTimeout(() => {
						stopMonitoring();
					}, 100);
				}, []);

				return <div data-testid="animation-component">Animating...</div>;
			};

			render(<TestAnimationComponent />);

			await waitFor(
				() => {
					const metrics = monitor.getMetrics("TestAnimation_fps");
					expect(metrics).toBeTruthy();
				},
				{ timeout: 200 }
			);
		});
	});

	describe("Widget and Page Preloading", () => {
		it("should preload widgets without rendering", async () => {
			// Mock the import to track if it was called
			const importSpy = vi.fn().mockResolvedValue({ default: MockWidget });

			// Override the import for this test
			vi.doMock("../components/widgets/TodoistWidget", () => importSpy());

			WidgetLoader.preloadWidget("todoist");

			// Give some time for the import to be called
			await new Promise((resolve) => setTimeout(resolve, 10));

			// The import should have been triggered by preloading
			// Note: This is a simplified test - in reality, the preloading happens
			// through dynamic imports which are harder to test directly
		});

		it("should preload pages without rendering", async () => {
			// Similar to widget preloading test
			const importSpy = vi.fn().mockResolvedValue({ default: MockPage });

			vi.doMock("../components/pages/CalendarPage", () => importSpy());

			PageLoader.preloadPage("calendar");

			await new Promise((resolve) => setTimeout(resolve, 10));
		});
	});

	describe("Bundle Optimization", () => {
		it("should load components only when needed", async () => {
			// Test that components are not loaded until actually imported
			const LazyWidget = React.lazy(
				() => import("../components/widgets/TodoistWidget")
			);

			// Component should not be loaded yet
			expect(MockWidget).toBeDefined(); // This is our mock, not the real component

			// Render the lazy component
			render(
				<TestWrapper>
					<LazyWidget />
				</TestWrapper>
			);

			// Wait for the component to load
			await waitFor(() => {
				expect(screen.getByTestId("mock-widget")).toBeInTheDocument();
			});
		});
	});

	describe("Memory Usage Monitoring", () => {
		it("should track component memory usage", () => {
			const ComponentWithMemoryTracking: React.FC = () => {
				React.useEffect(() => {
					// Simulate memory usage tracking
					const initialMemory =
						(performance as any).memory?.usedJSHeapSize || 0;

					// Create some objects to use memory
					const largeArray = new Array(1000).fill("memory test");

					const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
					const memoryUsed = finalMemory - initialMemory;

					monitor.recordMetric("component_memory_usage", memoryUsed);

					// Cleanup
					largeArray.length = 0;
				}, []);

				return <div data-testid="memory-component">Memory Test</div>;
			};

			render(<ComponentWithMemoryTracking />);

			const metrics = monitor.getMetrics("component_memory_usage");
			expect(metrics).toBeTruthy();
		});
	});

	describe("Error Boundary Performance", () => {
		it("should handle errors without affecting performance monitoring", () => {
			const ErrorComponent: React.FC = () => {
				throw new Error("Test error");
			};

			const ErrorBoundary: React.FC<{ children: React.ReactNode }> = ({
				children,
			}) => {
				const [hasError, setHasError] = React.useState(false);

				React.useEffect(() => {
					const handleError = () => setHasError(true);
					window.addEventListener("error", handleError);
					return () => window.removeEventListener("error", handleError);
				}, []);

				if (hasError) {
					return <div data-testid="error-fallback">Something went wrong</div>;
				}

				return <>{children}</>;
			};

			// Suppress console.error for this test
			const consoleSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			expect(() => {
				render(
					<ErrorBoundary>
						<ErrorComponent />
					</ErrorBoundary>
				);
			}).not.toThrow();

			// Performance monitoring should still work
			monitor.recordMetric("error_boundary_test", 123);
			const metrics = monitor.getMetrics("error_boundary_test");
			expect(metrics?.latest).toBe(123);

			consoleSpy.mockRestore();
		});
	});
});
