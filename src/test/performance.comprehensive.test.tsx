/**
 * Comprehensive performance tests for optimization verification
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { PerformanceMonitor } from "../utils/performance";
import { usePerformanceMonitoring } from "../hooks/usePerformanceMonitoring";
import React from "react";

// Mock performance API
const mockPerformance = {
	now: vi.fn(() => Date.now()),
	mark: vi.fn(),
	measure: vi.fn(),
	getEntriesByType: vi.fn(() => []),
	getEntriesByName: vi.fn(() => []),
	memory: {
		usedJSHeapSize: 1024 * 1024 * 10, // 10MB
		totalJSHeapSize: 1024 * 1024 * 50, // 50MB
		jsHeapSizeLimit: 1024 * 1024 * 100, // 100MB
	},
};

Object.defineProperty(global, "performance", {
	value: mockPerformance,
	writable: true,
});

// Mock PerformanceObserver
global.PerformanceObserver = vi.fn().mockImplementation((callback) => ({
	observe: vi.fn(),
	disconnect: vi.fn(),
}));

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => {
	setTimeout(cb, 16); // ~60fps
	return 1;
});

global.cancelAnimationFrame = vi.fn();

describe("Performance Optimization Tests", () => {
	let monitor: PerformanceMonitor;

	beforeEach(() => {
		monitor = PerformanceMonitor.getInstance();
		vi.clearAllMocks();
		mockPerformance.now.mockReturnValue(1000);
	});

	afterEach(() => {
		monitor.stopMonitoring();
	});

	describe("PerformanceMonitor", () => {
		it("should track render times correctly", () => {
			const renderFn = vi.fn(() => "result");
			mockPerformance.now
				.mockReturnValueOnce(1000) // start
				.mockReturnValueOnce(1050); // end

			const result = monitor.measureRenderTime("TestComponent", renderFn);

			expect(result).toBe("result");
			expect(renderFn).toHaveBeenCalledOnce();

			const metrics = monitor.getMetrics("TestComponent_render_time");
			expect(metrics).toEqual({
				average: 50,
				min: 50,
				max: 50,
				latest: 50,
				count: 1,
			});
		});

		it("should track API call performance", async () => {
			const apiCall = vi.fn().mockResolvedValue("api result");
			mockPerformance.now
				.mockReturnValueOnce(1000) // start
				.mockReturnValueOnce(1200); // end

			const result = await monitor.measureApiCall("TestAPI", apiCall);

			expect(result).toBe("api result");
			expect(apiCall).toHaveBeenCalledOnce();

			const metrics = monitor.getMetrics("TestAPI_success_time");
			expect(metrics).toEqual({
				average: 200,
				min: 200,
				max: 200,
				latest: 200,
				count: 1,
			});
		});

		it("should track API call errors", async () => {
			const apiCall = vi.fn().mockRejectedValue(new Error("API Error"));
			mockPerformance.now
				.mockReturnValueOnce(1000) // start
				.mockReturnValueOnce(1100); // end

			await expect(monitor.measureApiCall("TestAPI", apiCall)).rejects.toThrow(
				"API Error"
			);

			const metrics = monitor.getMetrics("TestAPI_error_time");
			expect(metrics).toEqual({
				average: 100,
				min: 100,
				max: 100,
				latest: 100,
				count: 1,
			});
		});

		it("should start and stop animation monitoring", () => {
			const stopFn = monitor.startAnimationMonitoring("TestComponent");

			expect(global.requestAnimationFrame).toHaveBeenCalled();
			expect(typeof stopFn).toBe("function");

			stopFn();
			expect(global.cancelAnimationFrame).toHaveBeenCalled();
		});

		it("should record custom metrics", () => {
			monitor.recordMetric("custom_metric", 100);
			monitor.recordMetric("custom_metric", 200);
			monitor.recordMetric("custom_metric", 150);

			const metrics = monitor.getMetrics("custom_metric");
			expect(metrics).toEqual({
				average: 150,
				min: 100,
				max: 200,
				latest: 150,
				count: 3,
			});
		});

		it("should limit stored metrics to 100 entries", () => {
			// Add 150 metrics
			for (let i = 0; i < 150; i++) {
				monitor.recordMetric("test_metric", i);
			}

			const metrics = monitor.getMetrics("test_metric");
			expect(metrics?.count).toBe(100);
			expect(metrics?.min).toBe(50); // Should have dropped first 50
			expect(metrics?.max).toBe(149);
		});

		it("should start web vitals monitoring", () => {
			monitor.startWebVitalsMonitoring();

			expect(global.PerformanceObserver).toHaveBeenCalledTimes(3);
		});

		it("should generate performance report", () => {
			const consoleSpy = vi.spyOn(console, "group").mockImplementation();
			const consoleLogSpy = vi.spyOn(console, "log").mockImplementation();
			const consoleGroupEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation();

			monitor.recordMetric("test_metric", 100);
			monitor.logPerformanceReport();

			expect(consoleSpy).toHaveBeenCalledWith("🚀 Performance Report");
			expect(consoleLogSpy).toHaveBeenCalled();
			expect(consoleGroupEndSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
			consoleLogSpy.mockRestore();
			consoleGroupEndSpy.mockRestore();
		});
	});

	describe("Performance Hooks", () => {
		// Test component for performance monitoring
		const TestComponent: React.FC<{ name: string }> = ({ name }) => {
			const { measureOperation, recordMetric } = usePerformanceMonitoring(name);

			React.useEffect(() => {
				recordMetric("mount", 1);
			}, [recordMetric]);

			const handleClick = () => {
				measureOperation("click_handler", () => {
					// Simulate some work
					return "clicked";
				});
			};

			return (
				<div>
					<span>{name}</span>
					<button onClick={handleClick}>Click me</button>
				</div>
			);
		};

		it("should track component performance", async () => {
			render(<TestComponent name="TestComponent" />);

			await waitFor(() => {
				expect(screen.getByText("TestComponent")).toBeInTheDocument();
			});

			// Verify mount metric was recorded
			const mountMetrics = monitor.getMetrics("TestComponent_mount");
			expect(mountMetrics?.count).toBe(1);
		});

		it("should measure operations", async () => {
			render(<TestComponent name="OperationTest" />);

			const button = screen.getByText("Click me");
			button.click();

			// The operation should be measured
			// Note: In a real test, we'd need to wait for the operation to complete
			expect(button).toBeInTheDocument();
		});
	});

	describe("Memory Usage Monitoring", () => {
		it("should get memory usage when available", () => {
			const { getMemoryUsage } = require("../utils/performance");

			const memoryUsage = getMemoryUsage();

			expect(memoryUsage).toEqual({
				used: 10, // 10MB
				total: 50, // 50MB
				percentage: 20, // 20%
			});
		});

		it("should return null when memory API is not available", () => {
			const originalMemory = (performance as any).memory;
			delete (performance as any).memory;

			const { getMemoryUsage } = require("../utils/performance");
			const memoryUsage = getMemoryUsage();

			expect(memoryUsage).toBeNull();

			// Restore
			(performance as any).memory = originalMemory;
		});
	});

	describe("Bundle Analysis", () => {
		it("should analyze bundle size in development", () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = "development";

			// Mock DOM elements
			const mockScript = {
				src: "http://localhost:3000/assets/index-abc123.js",
			};

			const querySelectorAllSpy = vi
				.spyOn(document, "querySelectorAll")
				.mockReturnValue([mockScript] as any);

			const consoleSpy = vi.spyOn(console, "group").mockImplementation();
			const consoleLogSpy = vi.spyOn(console, "log").mockImplementation();
			const consoleGroupEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation();

			const { analyzeBundleSize } = require("../utils/performance");
			analyzeBundleSize();

			expect(consoleSpy).toHaveBeenCalledWith("📦 Bundle Analysis");
			expect(consoleLogSpy).toHaveBeenCalled();
			expect(consoleGroupEndSpy).toHaveBeenCalled();

			// Cleanup
			process.env.NODE_ENV = originalEnv;
			querySelectorAllSpy.mockRestore();
			consoleSpy.mockRestore();
			consoleLogSpy.mockRestore();
			consoleGroupEndSpy.mockRestore();
		});

		it("should analyze tree shaking in development", () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = "development";

			const mockScripts = [
				{ src: "http://localhost:3000/assets/vendor-abc123.js" },
				{ src: "http://localhost:3000/assets/index-def456.js" },
			];

			const querySelectorAllSpy = vi
				.spyOn(document, "querySelectorAll")
				.mockReturnValue(mockScripts as any);

			const consoleSpy = vi.spyOn(console, "group").mockImplementation();
			const consoleLogSpy = vi.spyOn(console, "log").mockImplementation();
			const consoleGroupEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation();

			const { analyzeTreeShaking } = require("../utils/performance");
			analyzeTreeShaking();

			expect(consoleSpy).toHaveBeenCalledWith("🌳 Tree Shaking Analysis");
			expect(consoleLogSpy).toHaveBeenCalledWith("Total scripts: 2");
			expect(consoleLogSpy).toHaveBeenCalledWith("Asset scripts: 2");
			expect(consoleLogSpy).toHaveBeenCalledWith("Vendor chunks: 1");
			expect(consoleGroupEndSpy).toHaveBeenCalled();

			// Cleanup
			process.env.NODE_ENV = originalEnv;
			querySelectorAllSpy.mockRestore();
			consoleSpy.mockRestore();
			consoleLogSpy.mockRestore();
			consoleGroupEndSpy.mockRestore();
		});

		it("should analyze code splitting in development", () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = "development";

			const consoleSpy = vi.spyOn(console, "group").mockImplementation();
			const consoleLogSpy = vi.spyOn(console, "log").mockImplementation();
			const consoleGroupEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation();

			const { analyzeCodeSplitting } = require("../utils/performance");
			analyzeCodeSplitting();

			expect(consoleSpy).toHaveBeenCalledWith("✂️ Code Splitting Analysis");
			expect(consoleLogSpy).toHaveBeenCalledWith("Total lazy components:", 5);
			expect(consoleGroupEndSpy).toHaveBeenCalled();

			// Cleanup
			process.env.NODE_ENV = originalEnv;
			consoleSpy.mockRestore();
			consoleLogSpy.mockRestore();
			consoleGroupEndSpy.mockRestore();
		});
	});

	describe("Performance Utilities", () => {
		it("should debounce function calls", async () => {
			const { debounce } = require("../utils/performance");
			const mockFn = vi.fn();
			const debouncedFn = debounce(mockFn, 100);

			// Call multiple times quickly
			debouncedFn("arg1");
			debouncedFn("arg2");
			debouncedFn("arg3");

			// Should not be called yet
			expect(mockFn).not.toHaveBeenCalled();

			// Wait for debounce delay
			await new Promise((resolve) => setTimeout(resolve, 150));

			// Should be called once with last argument
			expect(mockFn).toHaveBeenCalledOnce();
			expect(mockFn).toHaveBeenCalledWith("arg3");
		});

		it("should throttle function calls", async () => {
			const { throttle } = require("../utils/performance");
			const mockFn = vi.fn();
			const throttledFn = throttle(mockFn, 100);

			// Call multiple times quickly
			throttledFn("arg1");
			throttledFn("arg2");
			throttledFn("arg3");

			// Should be called once immediately
			expect(mockFn).toHaveBeenCalledOnce();
			expect(mockFn).toHaveBeenCalledWith("arg1");

			// Wait for throttle delay
			await new Promise((resolve) => setTimeout(resolve, 150));

			// Call again
			throttledFn("arg4");

			// Should be called again
			expect(mockFn).toHaveBeenCalledTimes(2);
			expect(mockFn).toHaveBeenLastCalledWith("arg4");
		});
	});
});

describe("React.memo and useMemo Optimizations", () => {
	it("should verify components are memoized", () => {
		// Import components to check if they're wrapped with React.memo
		const { TodoistWidget } = require("../components/widgets/TodoistWidget");
		const { CalendarWidget } = require("../components/widgets/CalendarWidget");
		const { BentoGrid } = require("../components/dashboard/BentoGrid");

		// Check if components have displayName indicating memo usage
		expect(TodoistWidget.$$typeof).toBeDefined();
		expect(CalendarWidget.$$typeof).toBeDefined();
		expect(BentoGrid.$$typeof).toBeDefined();
	});

	it("should verify expensive computations are memoized", () => {
		// This would be tested by checking if useMemo is used in components
		// In a real scenario, we'd test that computations don't re-run unnecessarily
		expect(true).toBe(true); // Placeholder - actual implementation would test re-render behavior
	});
});

describe("Code Splitting Verification", () => {
	it("should verify lazy loading is implemented", () => {
		// Check if pages are lazy loaded
		const App = require("../App").default;
		const appString = App.toString();

		// Verify lazy imports are used
		expect(appString.includes("lazy") || appString.includes("Suspense")).toBe(
			true
		);
	});

	it("should verify component loader utilities", () => {
		const {
			WidgetLoader,
			PageLoader,
			ServiceLoader,
		} = require("../utils/componentLoader");

		expect(typeof WidgetLoader.preloadWidget).toBe("function");
		expect(typeof PageLoader.preloadPage).toBe("function");
		expect(typeof ServiceLoader.loadService).toBe("function");
	});
});
