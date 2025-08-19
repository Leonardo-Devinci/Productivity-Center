/**
 * Tests for performance optimization utilities
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
	createMemoizedSelector,
	shallowEqual,
	deepEqual,
	useOptimizedCallback,
	useOptimizedMemo,
	useVirtualization,
	useDebouncedState,
	useThrottledCallback,
	analyzeBundlePerformance,
	checkTreeShaking,
	checkPerformanceBudget,
} from "../utils/performanceOptimization";

describe("Performance Optimization Utilities", () => {
	describe("createMemoizedSelector", () => {
		it("should memoize selector results", () => {
			const selector = vi.fn((state: { count: number }) => state.count * 2);
			const memoizedSelector = createMemoizedSelector(selector);

			const state1 = { count: 5 };
			const result1 = memoizedSelector(state1);
			const result2 = memoizedSelector(state1);

			expect(result1).toBe(10);
			expect(result2).toBe(10);
			expect(selector).toHaveBeenCalledTimes(1);
		});

		it("should recalculate when state changes", () => {
			const selector = vi.fn((state: { count: number }) => state.count * 2);
			const memoizedSelector = createMemoizedSelector(selector);

			const state1 = { count: 5 };
			const state2 = { count: 10 };

			const result1 = memoizedSelector(state1);
			const result2 = memoizedSelector(state2);

			expect(result1).toBe(10);
			expect(result2).toBe(20);
			expect(selector).toHaveBeenCalledTimes(2);
		});

		it("should use custom equality function", () => {
			const selector = vi.fn((state: { count: number }) => state.count);
			const equalityFn = vi.fn((a: number, b: number) => Math.abs(a - b) < 2);
			const memoizedSelector = createMemoizedSelector(selector, equalityFn);

			const state1 = { count: 5 };
			const state2 = { count: 6 }; // Within equality threshold

			const result1 = memoizedSelector(state1);
			const result2 = memoizedSelector(state2);

			expect(result1).toBe(5);
			expect(result2).toBe(5); // Should return memoized result
			expect(selector).toHaveBeenCalledTimes(2);
			expect(equalityFn).toHaveBeenCalledWith(6, 5);
		});
	});

	describe("shallowEqual", () => {
		it("should return true for shallow equal objects", () => {
			const obj1 = { a: 1, b: 2, c: "test" };
			const obj2 = { a: 1, b: 2, c: "test" };

			expect(shallowEqual(obj1, obj2)).toBe(true);
		});

		it("should return false for different objects", () => {
			const obj1 = { a: 1, b: 2 };
			const obj2 = { a: 1, b: 3 };

			expect(shallowEqual(obj1, obj2)).toBe(false);
		});

		it("should return false for objects with different keys", () => {
			const obj1 = { a: 1, b: 2 };
			const obj2 = { a: 1, c: 2 };

			expect(shallowEqual(obj1, obj2)).toBe(false);
		});

		it("should return false for nested object differences", () => {
			const obj1 = { a: 1, nested: { x: 1 } };
			const obj2 = { a: 1, nested: { x: 1 } };

			expect(shallowEqual(obj1, obj2)).toBe(false); // Different object references
		});
	});

	describe("deepEqual", () => {
		it("should return true for deeply equal objects", () => {
			const obj1 = { a: 1, nested: { x: 1, y: [1, 2, 3] } };
			const obj2 = { a: 1, nested: { x: 1, y: [1, 2, 3] } };

			expect(deepEqual(obj1, obj2)).toBe(true);
		});

		it("should return false for deeply different objects", () => {
			const obj1 = { a: 1, nested: { x: 1 } };
			const obj2 = { a: 1, nested: { x: 2 } };

			expect(deepEqual(obj1, obj2)).toBe(false);
		});

		it("should handle dates correctly", () => {
			const date1 = new Date("2023-01-01");
			const date2 = new Date("2023-01-01");
			const date3 = new Date("2023-01-02");

			expect(deepEqual(date1, date2)).toBe(true);
			expect(deepEqual(date1, date3)).toBe(false);
		});

		it("should handle null and undefined", () => {
			expect(deepEqual(null, null)).toBe(true);
			expect(deepEqual(undefined, undefined)).toBe(true);
			expect(deepEqual(null, undefined)).toBe(false);
			expect(deepEqual(null, {})).toBe(false);
		});
	});

	describe("useVirtualization", () => {
		it("should calculate virtualization parameters correctly", () => {
			const items = Array.from({ length: 1000 }, (_, i) => i);
			const containerHeight = 400;
			const itemHeight = 50;

			const { result } = renderHook(() =>
				useVirtualization(items, containerHeight, itemHeight)
			);

			expect(result.current.totalHeight).toBe(50000); // 1000 * 50
			expect(result.current.visibleCount).toBe(8); // Math.ceil(400 / 50)
		});

		it("should calculate visible range correctly", () => {
			const items = Array.from({ length: 100 }, (_, i) => i);
			const containerHeight = 200;
			const itemHeight = 20;

			const { result } = renderHook(() =>
				useVirtualization(items, containerHeight, itemHeight, 2)
			);

			const range = result.current.getVisibleRange(100); // Scrolled down 100px
			expect(range.startIndex).toBe(3); // Math.max(0, Math.floor(100/20) - 2)
			expect(range.endIndex).toBe(17); // Min of 99 and startIndex + visibleCount + overscan*2
		});

		it("should generate correct item styles", () => {
			const items = Array.from({ length: 10 }, (_, i) => i);
			const containerHeight = 200;
			const itemHeight = 30;

			const { result } = renderHook(() =>
				useVirtualization(items, containerHeight, itemHeight)
			);

			const style = result.current.getItemStyle(5);
			expect(style).toEqual({
				position: "absolute",
				top: 150, // 5 * 30
				height: 30,
				width: "100%",
			});
		});
	});

	describe("useDebouncedState", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it("should debounce state updates", () => {
			const { result } = renderHook(() => useDebouncedState("initial", 100));

			const [immediateValue, debouncedValue, setValue] = result.current;

			expect(immediateValue).toBe("initial");
			expect(debouncedValue).toBe("initial");

			act(() => {
				setValue("updated");
			});

			// Immediate value should update immediately
			expect(result.current[0]).toBe("updated");
			// Debounced value should still be old
			expect(result.current[1]).toBe("initial");

			act(() => {
				vi.advanceTimersByTime(100);
			});

			// Now debounced value should update
			expect(result.current[1]).toBe("updated");
		});

		it("should reset debounce timer on rapid updates", () => {
			const { result } = renderHook(() => useDebouncedState("initial", 100));

			act(() => {
				result.current[2]("update1");
			});

			act(() => {
				vi.advanceTimersByTime(50);
			});

			act(() => {
				result.current[2]("update2");
			});

			act(() => {
				vi.advanceTimersByTime(50);
			});

			// Debounced value should still be initial
			expect(result.current[1]).toBe("initial");

			act(() => {
				vi.advanceTimersByTime(50);
			});

			// Now it should update to the latest value
			expect(result.current[1]).toBe("update2");
		});
	});

	describe("useThrottledCallback", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it("should throttle callback execution", () => {
			// Use real timers for throttle test since it uses Date.now()
			vi.useRealTimers();

			const callback = vi.fn();
			const { result } = renderHook(() => useThrottledCallback(callback, 50));

			const throttledCallback = result.current;

			// First call should execute immediately
			act(() => {
				throttledCallback("arg1");
			});
			expect(callback).toHaveBeenCalledTimes(1);
			expect(callback).toHaveBeenCalledWith("arg1");

			// Second call within throttle period should be ignored
			act(() => {
				throttledCallback("arg2");
			});
			expect(callback).toHaveBeenCalledTimes(1);

			// Wait for throttle period to pass
			return new Promise<void>((resolve) => {
				setTimeout(() => {
					act(() => {
						throttledCallback("arg3");
					});
					expect(callback).toHaveBeenCalledTimes(2);
					expect(callback).toHaveBeenCalledWith("arg3");
					resolve();
				}, 60);
			});
		});
	});

	describe("Bundle Analysis Functions", () => {
		beforeEach(() => {
			// Mock DOM elements
			document.head.innerHTML = `
				<script src="/assets/index-abc123.js"></script>
				<script src="/assets/vendor-def456.js"></script>
				<link rel="stylesheet" href="/assets/index-ghi789.css">
			`;
		});

		afterEach(() => {
			document.head.innerHTML = "";
		});

		it("should analyze bundle performance", () => {
			const consoleSpy = vi
				.spyOn(console, "group")
				.mockImplementation(() => {});
			const consoleEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation(() => {});
			const consoleTableSpy = vi
				.spyOn(console, "table")
				.mockImplementation(() => {});
			const consoleLogSpy = vi
				.spyOn(console, "log")
				.mockImplementation(() => {});

			const analysis = analyzeBundlePerformance();

			expect(analysis).toBeDefined();
			expect(analysis?.totalScripts).toBe(2);
			expect(analysis?.totalStylesheets).toBe(1);
			expect(consoleSpy).toHaveBeenCalledWith("📦 Bundle Performance Analysis");
			expect(consoleEndSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
			consoleEndSpy.mockRestore();
			consoleTableSpy.mockRestore();
			consoleLogSpy.mockRestore();
		});

		it("should check tree shaking effectiveness", () => {
			const consoleSpy = vi
				.spyOn(console, "group")
				.mockImplementation(() => {});
			const consoleEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation(() => {});
			const consoleLogSpy = vi
				.spyOn(console, "log")
				.mockImplementation(() => {});

			const analysis = checkTreeShaking();

			expect(analysis).toBeDefined();
			expect(analysis?.totalChunks).toBe(2);
			expect(analysis?.vendorChunks).toBe(1);
			expect(analysis?.appChunks).toBe(1);
			expect(consoleSpy).toHaveBeenCalledWith("🌳 Tree Shaking Analysis");

			consoleSpy.mockRestore();
			consoleEndSpy.mockRestore();
			consoleLogSpy.mockRestore();
		});

		it("should check performance budget", () => {
			const consoleSpy = vi
				.spyOn(console, "group")
				.mockImplementation(() => {});
			const consoleEndSpy = vi
				.spyOn(console, "groupEnd")
				.mockImplementation(() => {});
			const consoleLogSpy = vi
				.spyOn(console, "log")
				.mockImplementation(() => {});

			const results = checkPerformanceBudget();

			expect(results).toBeDefined();
			expect(results?.scripts.current).toBe(2);
			expect(results?.scripts.withinBudget).toBe(true);
			expect(results?.stylesheets.current).toBe(1);
			expect(results?.stylesheets.withinBudget).toBe(true);

			consoleSpy.mockRestore();
			consoleEndSpy.mockRestore();
			consoleLogSpy.mockRestore();
		});
	});
});
