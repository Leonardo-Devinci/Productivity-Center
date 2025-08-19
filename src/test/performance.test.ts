/**
 * Performance utilities unit tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
	PerformanceMonitor,
	usePerformanceMonitor,
	debounce,
	throttle,
	getMemoryUsage,
	analyzeBundleSize,
} from "../utils/performance";

// Mock performance API
const mockPerformance = {
	now: vi.fn(() => Date.now()),
	memory: {
		usedJSHeapSize: 50 * 1024 * 1024, // 50MB
		totalJSHeapSize: 100 * 1024 * 1024, // 100MB
	},
};

// Mock PerformanceObserver
class MockPerformanceObserver {
	callback: (list: any) => void;

	constructor(callback: (list: any) => void) {
		this.callback = callback;
	}

	observe() {}
	disconnect() {}
}

global.PerformanceObserver = MockPerformanceObserver as any;
global.performance = mockPerformance as any;
global.requestAnimationFrame = vi.fn((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = vi.fn();

describe("PerformanceMonitor", () => {
	let monitor: PerformanceMonitor;

	beforeEach(() => {
		monitor = PerformanceMonitor.getInstance();
		vi.clearAllMocks();
	});

	afterEach(() => {
		monitor.stopMonitoring();
	});

	it("should be a singleton", () => {
		const monitor1 = PerformanceMonitor.getInstance();
		const monitor2 = PerformanceMonitor.getInstance();
		expect(monitor1).toBe(monitor2);
	});

	it("should record metrics correctly", () => {
		monitor.recordMetric("test_metric", 100);
		monitor.recordMetric("test_metric", 200);
		monitor.recordMetric("test_metric", 150);

		const stats = monitor.getMetrics("test_metric");
		expect(stats).toEqual({
			average: 150,
			min: 100,
			max: 200,
			latest: 150,
			count: 3,
		});
	});

	it("should limit metric history to 100 entries", () => {
		for (let i = 0; i < 150; i++) {
			monitor.recordMetric("large_metric", i);
		}

		const stats = monitor.getMetrics("large_metric");
		expect(stats?.count).toBe(100);
		expect(stats?.min).toBe(50); // Should start from 50 (150-100)
		expect(stats?.max).toBe(149);
	});

	it("should measure render time", () => {
		const renderFn = vi.fn(() => "rendered");
		mockPerformance.now.mockReturnValueOnce(1000).mockReturnValueOnce(1050);

		const result = monitor.measureRenderTime("TestComponent", renderFn);

		expect(result).toBe("rendered");
		expect(renderFn).toHaveBeenCalled();

		const stats = monitor.getMetrics("TestComponent_render_time");
		expect(stats?.latest).toBe(50);
	});

	it("should measure API call success time", async () => {
		const apiCall = vi.fn().mockResolvedValue("success");
		mockPerformance.now.mockReturnValueOnce(1000).mockReturnValueOnce(1100);

		const result = await monitor.measureApiCall("test_api", apiCall);

		expect(result).toBe("success");
		expect(apiCall).toHaveBeenCalled();

		const stats = monitor.getMetrics("test_api_success_time");
		expect(stats?.latest).toBe(100);
	});

	it("should measure API call error time", async () => {
		const apiCall = vi.fn().mockRejectedValue(new Error("API Error"));
		mockPerformance.now.mockReturnValueOnce(1000).mockReturnValueOnce(1200);

		await expect(monitor.measureApiCall("test_api", apiCall)).rejects.toThrow(
			"API Error"
		);

		const stats = monitor.getMetrics("test_api_error_time");
		expect(stats?.latest).toBe(200);
	});

	it("should start and stop animation monitoring", () => {
		const stopMonitoring = monitor.startAnimationMonitoring("TestAnimation");

		expect(global.requestAnimationFrame).toHaveBeenCalled();

		stopMonitoring();
		expect(global.cancelAnimationFrame).toHaveBeenCalled();
	});

	it("should return null for non-existent metrics", () => {
		const stats = monitor.getMetrics("non_existent");
		expect(stats).toBeNull();
	});

	it("should get all metrics", () => {
		monitor.recordMetric("metric1", 100);
		monitor.recordMetric("metric2", 200);

		const allMetrics = monitor.getAllMetrics();
		expect(Object.keys(allMetrics)).toContain("metric1");
		expect(Object.keys(allMetrics)).toContain("metric2");
		expect(allMetrics.metric1?.latest).toBe(100);
		expect(allMetrics.metric2?.latest).toBe(200);
	});
});

describe("Performance utilities", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("debounce", () => {
		it("should debounce function calls", async () => {
			const fn = vi.fn();
			const debouncedFn = debounce(fn, 100);

			debouncedFn("arg1");
			debouncedFn("arg2");
			debouncedFn("arg3");

			expect(fn).not.toHaveBeenCalled();

			await new Promise((resolve) => setTimeout(resolve, 150));

			expect(fn).toHaveBeenCalledTimes(1);
			expect(fn).toHaveBeenCalledWith("arg3");
		});
	});

	describe("throttle", () => {
		it("should throttle function calls", async () => {
			const fn = vi.fn();
			const throttledFn = throttle(fn, 100);

			throttledFn("arg1");
			throttledFn("arg2");
			throttledFn("arg3");

			expect(fn).toHaveBeenCalledTimes(1);
			expect(fn).toHaveBeenCalledWith("arg1");

			await new Promise((resolve) => setTimeout(resolve, 150));

			throttledFn("arg4");
			expect(fn).toHaveBeenCalledTimes(2);
			expect(fn).toHaveBeenLastCalledWith("arg4");
		});
	});

	describe("getMemoryUsage", () => {
		it("should return memory usage when available", () => {
			const usage = getMemoryUsage();

			expect(usage).toEqual({
				used: 50, // 50MB
				total: 100, // 100MB
				percentage: 50,
			});
		});

		it("should return null when memory API is not available", () => {
			const originalMemory = (global.performance as any).memory;
			delete (global.performance as any).memory;

			const usage = getMemoryUsage();
			expect(usage).toBeNull();

			(global.performance as any).memory = originalMemory;
		});
	});

	describe("analyzeBundleSize", () => {
		it("should analyze bundle size in development", () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = "development";

			// Mock document.querySelectorAll
			const mockScripts = [
				{ src: "http://localhost:3000/assets/index-abc123.js" },
				{ src: "http://localhost:3000/assets/vendor-def456.js" },
			];

			global.document = {
				querySelectorAll: vi.fn().mockReturnValue(mockScripts),
			} as any;

			const consoleSpy = vi.spyOn(console, "log").mockImplementation();
			const consoleGroupSpy = vi.spyOn(console, "group").mockImplementation();
			const consoleGroupEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation();

			analyzeBundleSize();

			expect(consoleGroupSpy).toHaveBeenCalledWith("📦 Bundle Analysis");
			expect(consoleSpy).toHaveBeenCalledWith("Chunk 0:", "index-abc123.js");
			expect(consoleSpy).toHaveBeenCalledWith("Chunk 1:", "vendor-def456.js");
			expect(consoleGroupEndSpy).toHaveBeenCalled();

			process.env.NODE_ENV = originalEnv;
			consoleSpy.mockRestore();
			consoleGroupSpy.mockRestore();
			consoleGroupEndSpy.mockRestore();
		});
	});
});

// Mock React for hook testing
vi.mock("react", () => ({
	useMemo: vi.fn((fn) => fn()),
	useCallback: vi.fn((fn) => fn),
}));

describe("usePerformanceMonitor hook", () => {
	it("should provide performance monitoring functions", () => {
		const { measureRender, recordMetric, startAnimationMonitoring } =
			usePerformanceMonitor("TestComponent");

		expect(typeof measureRender).toBe("function");
		expect(typeof recordMetric).toBe("function");
		expect(typeof startAnimationMonitoring).toBe("function");
	});

	it("should measure render performance", () => {
		const { measureRender } = usePerformanceMonitor("TestComponent");
		const renderFn = vi.fn(() => "result");

		mockPerformance.now.mockReturnValueOnce(1000).mockReturnValueOnce(1050);

		const result = measureRender(renderFn);

		expect(result).toBe("result");
		expect(renderFn).toHaveBeenCalled();
	});

	it("should record custom metrics with component prefix", () => {
		const { recordMetric } = usePerformanceMonitor("TestComponent");
		const monitor = PerformanceMonitor.getInstance();

		recordMetric("custom_metric", 123);

		const stats = monitor.getMetrics("TestComponent_custom_metric");
		expect(stats?.latest).toBe(123);
	});
});
