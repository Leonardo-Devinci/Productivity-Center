/**
 * Performance optimization utilities and React optimizations
 */

import { useMemo, useCallback, useRef, useEffect } from "react";

// Memoization utilities
export function createMemoizedSelector<T, R>(
	selector: (state: T) => R,
	equalityFn?: (a: R, b: R) => boolean
) {
	let lastResult: R;
	let lastArgs: T;

	return (state: T): R => {
		if (state !== lastArgs) {
			const result = selector(state);
			if (!equalityFn || !equalityFn(result, lastResult)) {
				lastResult = result;
			}
			lastArgs = state;
		}
		return lastResult;
	};
}

// Shallow equality check for objects
export function shallowEqual<T extends Record<string, any>>(
	objA: T,
	objB: T
): boolean {
	const keysA = Object.keys(objA);
	const keysB = Object.keys(objB);

	if (keysA.length !== keysB.length) {
		return false;
	}

	for (let i = 0; i < keysA.length; i++) {
		const key = keysA[i];
		if (objA[key] !== objB[key]) {
			return false;
		}
	}

	return true;
}

// Deep equality check for complex objects
export function deepEqual(a: any, b: any): boolean {
	if (a === b) return true;

	if (a instanceof Date && b instanceof Date) {
		return a.getTime() === b.getTime();
	}

	if (!a || !b || (typeof a !== "object" && typeof b !== "object")) {
		return a === b;
	}

	if (a === null || a === undefined || b === null || b === undefined) {
		return false;
	}

	if (a.prototype !== b.prototype) return false;

	let keys = Object.keys(a);
	if (keys.length !== Object.keys(b).length) {
		return false;
	}

	return keys.every((k) => deepEqual(a[k], b[k]));
}

// Optimized useCallback with dependency comparison
export function useOptimizedCallback<T extends (...args: any[]) => any>(
	callback: T,
	deps: React.DependencyList,
	equalityFn: (
		a: React.DependencyList,
		b: React.DependencyList
	) => boolean = shallowEqual
): T {
	const ref = useRef<{ deps: React.DependencyList; callback: T }>();

	if (!ref.current || !equalityFn(deps, ref.current.deps)) {
		ref.current = { deps, callback };
	}

	return useCallback(callback, deps);
}

// Optimized useMemo with custom equality
export function useOptimizedMemo<T>(
	factory: () => T,
	deps: React.DependencyList,
	equalityFn: (
		a: React.DependencyList,
		b: React.DependencyList
	) => boolean = shallowEqual
): T {
	const ref = useRef<{ deps: React.DependencyList; value: T }>();

	if (!ref.current || !equalityFn(deps, ref.current.deps)) {
		ref.current = { deps, value: factory() };
	}

	return ref.current.value;
}

// Virtualization helper for large lists
export function useVirtualization<T>(
	items: T[],
	containerHeight: number,
	itemHeight: number,
	overscan: number = 5
) {
	return useMemo(() => {
		const visibleCount = Math.ceil(containerHeight / itemHeight);
		const totalCount = items.length;

		return {
			totalHeight: totalCount * itemHeight,
			visibleCount,
			getVisibleRange: (scrollTop: number) => {
				const startIndex = Math.max(
					0,
					Math.floor(scrollTop / itemHeight) - overscan
				);
				const endIndex = Math.min(
					totalCount - 1,
					startIndex + visibleCount + overscan * 2
				);
				return { startIndex, endIndex };
			},
			getItemStyle: (index: number) => ({
				position: "absolute" as const,
				top: index * itemHeight,
				height: itemHeight,
				width: "100%",
			}),
		};
	}, [items.length, containerHeight, itemHeight, overscan]);
}

// Intersection observer hook for lazy loading
export function useIntersectionObserver(
	elementRef: React.RefObject<Element>,
	options: IntersectionObserverInit = {},
	callback?: (entry: IntersectionObserverEntry) => void
) {
	const callbackRef = useRef(callback);
	callbackRef.current = callback;

	useEffect(() => {
		const element = elementRef.current;
		if (!element) return;

		const observer = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (callbackRef.current) {
					callbackRef.current(entry);
				}
			});
		}, options);

		observer.observe(element);

		return () => {
			observer.unobserve(element);
		};
	}, [elementRef, options.root, options.rootMargin, options.threshold]);
}

// Debounced state hook
export function useDebouncedState<T>(
	initialValue: T,
	delay: number
): [T, T, (value: T) => void] {
	const [immediateValue, setImmediateValue] = React.useState(initialValue);
	const [debouncedValue, setDebouncedValue] = React.useState(initialValue);

	useEffect(() => {
		const timer = setTimeout(() => {
			setDebouncedValue(immediateValue);
		}, delay);

		return () => {
			clearTimeout(timer);
		};
	}, [immediateValue, delay]);

	return [immediateValue, debouncedValue, setImmediateValue];
}

// Throttled callback hook
export function useThrottledCallback<T extends (...args: any[]) => any>(
	callback: T,
	delay: number
): T {
	const lastRun = useRef(Date.now());

	return useCallback(
		((...args) => {
			if (Date.now() - lastRun.current >= delay) {
				callback(...args);
				lastRun.current = Date.now();
			}
		}) as T,
		[callback, delay]
	);
}

// Memory usage monitoring hook
export function useMemoryMonitoring(componentName: string) {
	const startMemory = useRef<number>();

	useEffect(() => {
		if ("memory" in performance) {
			startMemory.current = (performance as any).memory.usedJSHeapSize;
		}

		return () => {
			if ("memory" in performance && startMemory.current) {
				const endMemory = (performance as any).memory.usedJSHeapSize;
				const memoryDiff = endMemory - startMemory.current;

				if (memoryDiff > 1024 * 1024) {
					// Log if > 1MB
					console.warn(
						`${componentName} used ${Math.round(
							memoryDiff / 1024 / 1024
						)}MB of memory`
					);
				}
			}
		};
	}, [componentName]);
}

// Bundle size analyzer
export function analyzeBundlePerformance() {
	if (typeof window === "undefined") return;

	const scripts = Array.from(document.querySelectorAll("script[src]"));
	const stylesheets = Array.from(
		document.querySelectorAll("link[rel='stylesheet']")
	);

	const analysis = {
		scripts: scripts.map((script) => ({
			src: (script as HTMLScriptElement).src,
			async: (script as HTMLScriptElement).async,
			defer: (script as HTMLScriptElement).defer,
		})),
		stylesheets: stylesheets.map((link) => ({
			href: (link as HTMLLinkElement).href,
		})),
		totalScripts: scripts.length,
		totalStylesheets: stylesheets.length,
	};

	console.group("📦 Bundle Performance Analysis");
	console.table(analysis.scripts);
	console.log(`Total Scripts: ${analysis.totalScripts}`);
	console.log(`Total Stylesheets: ${analysis.totalStylesheets}`);
	console.groupEnd();

	return analysis;
}

// Tree shaking effectiveness checker
export function checkTreeShaking() {
	if (typeof window === "undefined") return;

	const scripts = Array.from(document.querySelectorAll("script[src]"));
	const chunks = scripts.filter((script) =>
		(script as HTMLScriptElement).src.includes("assets")
	);

	const chunkAnalysis = {
		totalChunks: chunks.length,
		vendorChunks: chunks.filter((script) =>
			(script as HTMLScriptElement).src.includes("vendor")
		).length,
		appChunks: chunks.filter(
			(script) =>
				(script as HTMLScriptElement).src.includes("assets") &&
				!(script as HTMLScriptElement).src.includes("vendor")
		).length,
	};

	console.group("🌳 Tree Shaking Analysis");
	console.log("Chunk breakdown:", chunkAnalysis);
	console.log(
		`Vendor/App ratio: ${(
			chunkAnalysis.vendorChunks / chunkAnalysis.appChunks
		).toFixed(2)}`
	);
	console.groupEnd();

	return chunkAnalysis;
}

// Performance budget checker
export function checkPerformanceBudget() {
	if (typeof window === "undefined") return;

	const budget = {
		maxScripts: 10,
		maxStylesheets: 5,
		maxTotalSize: 2 * 1024 * 1024, // 2MB
	};

	const scripts = document.querySelectorAll("script[src]").length;
	const stylesheets = document.querySelectorAll(
		"link[rel='stylesheet']"
	).length;

	const results = {
		scripts: {
			current: scripts,
			budget: budget.maxScripts,
			withinBudget: scripts <= budget.maxScripts,
		},
		stylesheets: {
			current: stylesheets,
			budget: budget.maxStylesheets,
			withinBudget: stylesheets <= budget.maxStylesheets,
		},
	};

	console.group("💰 Performance Budget Check");
	console.log("Scripts:", results.scripts);
	console.log("Stylesheets:", results.stylesheets);
	console.groupEnd();

	return results;
}

// Import React for hooks
import React from "react";
