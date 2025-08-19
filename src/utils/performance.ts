/**
 * Performance monitoring and optimization utilities
 */

// Performance monitoring
export class PerformanceMonitor {
	private static instance: PerformanceMonitor;
	private metrics: Map<string, number[]> = new Map();
	private observers: Map<string, PerformanceObserver> = new Map();

	static getInstance(): PerformanceMonitor {
		if (!PerformanceMonitor.instance) {
			PerformanceMonitor.instance = new PerformanceMonitor();
		}
		return PerformanceMonitor.instance;
	}

	// Monitor animation frame rates
	startAnimationMonitoring(componentName: string): () => void {
		let frameCount = 0;
		let lastTime = performance.now();
		let animationId: number;

		const measureFrame = () => {
			frameCount++;
			const currentTime = performance.now();

			if (currentTime - lastTime >= 1000) {
				const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
				this.recordMetric(`${componentName}_fps`, fps);
				frameCount = 0;
				lastTime = currentTime;
			}

			animationId = requestAnimationFrame(measureFrame);
		};

		animationId = requestAnimationFrame(measureFrame);

		return () => {
			cancelAnimationFrame(animationId);
		};
	}

	// Monitor component render times
	measureRenderTime<T>(componentName: string, renderFn: () => T): T {
		const startTime = performance.now();
		const result = renderFn();
		const endTime = performance.now();

		this.recordMetric(`${componentName}_render_time`, endTime - startTime);
		return result;
	}

	// Monitor API call performance
	async measureApiCall<T>(
		apiName: string,
		apiCall: () => Promise<T>
	): Promise<T> {
		const startTime = performance.now();
		try {
			const result = await apiCall();
			const endTime = performance.now();
			this.recordMetric(`${apiName}_success_time`, endTime - startTime);
			return result;
		} catch (error) {
			const endTime = performance.now();
			this.recordMetric(`${apiName}_error_time`, endTime - startTime);
			throw error;
		}
	}

	// Record custom metrics
	recordMetric(name: string, value: number): void {
		if (!this.metrics.has(name)) {
			this.metrics.set(name, []);
		}

		const values = this.metrics.get(name)!;
		values.push(value);

		// Keep only last 100 measurements
		if (values.length > 100) {
			values.shift();
		}
	}

	// Get performance statistics
	getMetrics(name: string): {
		average: number;
		min: number;
		max: number;
		latest: number;
		count: number;
	} | null {
		const values = this.metrics.get(name);
		if (!values || values.length === 0) return null;

		const sum = values.reduce((a, b) => a + b, 0);
		return {
			average: sum / values.length,
			min: Math.min(...values),
			max: Math.max(...values),
			latest: values[values.length - 1],
			count: values.length,
		};
	}

	// Get all metrics
	getAllMetrics(): Record<string, ReturnType<typeof this.getMetrics>> {
		const result: Record<string, ReturnType<typeof this.getMetrics>> = {};
		for (const [name] of this.metrics) {
			result[name] = this.getMetrics(name);
		}
		return result;
	}

	// Monitor Core Web Vitals
	startWebVitalsMonitoring(): void {
		// Largest Contentful Paint (LCP)
		if ("PerformanceObserver" in window) {
			const lcpObserver = new PerformanceObserver((list) => {
				const entries = list.getEntries();
				const lastEntry = entries[entries.length - 1] as any;
				this.recordMetric("lcp", lastEntry.startTime);
			});

			try {
				lcpObserver.observe({ entryTypes: ["largest-contentful-paint"] });
				this.observers.set("lcp", lcpObserver);
			} catch (e) {
				// LCP not supported
			}

			// First Input Delay (FID)
			const fidObserver = new PerformanceObserver((list) => {
				const entries = list.getEntries();
				entries.forEach((entry: any) => {
					this.recordMetric("fid", entry.processingStart - entry.startTime);
				});
			});

			try {
				fidObserver.observe({ entryTypes: ["first-input"] });
				this.observers.set("fid", fidObserver);
			} catch (e) {
				// FID not supported
			}

			// Cumulative Layout Shift (CLS)
			let clsValue = 0;
			const clsObserver = new PerformanceObserver((list) => {
				const entries = list.getEntries();
				entries.forEach((entry: any) => {
					if (!entry.hadRecentInput) {
						clsValue += entry.value;
						this.recordMetric("cls", clsValue);
					}
				});
			});

			try {
				clsObserver.observe({ entryTypes: ["layout-shift"] });
				this.observers.set("cls", clsObserver);
			} catch (e) {
				// CLS not supported
			}
		}
	}

	// Stop monitoring
	stopMonitoring(): void {
		this.observers.forEach((observer) => {
			observer.disconnect();
		});
		this.observers.clear();
	}

	// Log performance report
	logPerformanceReport(): void {
		const metrics = this.getAllMetrics();
		console.group("🚀 Performance Report");

		Object.entries(metrics).forEach(([name, stats]) => {
			if (stats) {
				console.log(`${name}:`, {
					avg: `${stats.average.toFixed(2)}ms`,
					min: `${stats.min.toFixed(2)}ms`,
					max: `${stats.max.toFixed(2)}ms`,
					latest: `${stats.latest.toFixed(2)}ms`,
					samples: stats.count,
				});
			}
		});

		console.groupEnd();
	}
}

// React performance hooks
export function usePerformanceMonitor(componentName: string) {
	const monitor = PerformanceMonitor.getInstance();

	return {
		measureRender: <T>(renderFn: () => T) =>
			monitor.measureRenderTime(componentName, renderFn),
		recordMetric: (metricName: string, value: number) =>
			monitor.recordMetric(`${componentName}_${metricName}`, value),
		startAnimationMonitoring: () =>
			monitor.startAnimationMonitoring(componentName),
	};
}

// Bundle analysis utilities
export function analyzeBundleSize(): void {
	if (process.env.NODE_ENV === "development") {
		// Log chunk sizes in development
		const chunks = document.querySelectorAll("script[src]");
		console.group("📦 Bundle Analysis");
		chunks.forEach((script, index) => {
			const src = (script as HTMLScriptElement).src;
			if (src.includes("assets")) {
				console.log(`Chunk ${index}:`, src.split("/").pop());
			}
		});
		console.groupEnd();
	}
}

// Tree shaking analysis
export function analyzeTreeShaking(): void {
	if (process.env.NODE_ENV === "development") {
		console.group("🌳 Tree Shaking Analysis");

		// Check for unused imports (this would be better done at build time)
		const scripts = Array.from(document.querySelectorAll("script[src]"));
		const totalScripts = scripts.length;
		const assetScripts = scripts.filter((s) =>
			(s as HTMLScriptElement).src.includes("assets")
		);

		console.log(`Total scripts: ${totalScripts}`);
		console.log(`Asset scripts: ${assetScripts.length}`);
		console.log(
			`Vendor chunks: ${
				assetScripts.filter((s) =>
					(s as HTMLScriptElement).src.includes("vendor")
				).length
			}`
		);

		console.groupEnd();
	}
}

// Code splitting analysis
export function analyzeCodeSplitting(): void {
	if (process.env.NODE_ENV === "development") {
		console.group("✂️ Code Splitting Analysis");

		// Track lazy-loaded components
		const lazyComponents = [
			"CalendarPage",
			"TodoistPage",
			"EmailPage",
			"TeamsPage",
			"UntisPage",
		];

		console.log("Lazy-loaded components:", lazyComponents);
		console.log("Total lazy components:", lazyComponents.length);

		console.groupEnd();
	}
}

// Memory usage monitoring
export function getMemoryUsage(): {
	used: number;
	total: number;
	percentage: number;
} | null {
	if ("memory" in performance) {
		const memory = (performance as any).memory;
		return {
			used: Math.round(memory.usedJSHeapSize / 1024 / 1024),
			total: Math.round(memory.totalJSHeapSize / 1024 / 1024),
			percentage: Math.round(
				(memory.usedJSHeapSize / memory.totalJSHeapSize) * 100
			),
		};
	}
	return null;
}

// Debounce utility for performance
export function debounce<T extends (...args: any[]) => any>(
	func: T,
	wait: number
): (...args: Parameters<T>) => void {
	let timeout: NodeJS.Timeout;
	return (...args: Parameters<T>) => {
		clearTimeout(timeout);
		timeout = setTimeout(() => func(...args), wait);
	};
}

// Throttle utility for performance
export function throttle<T extends (...args: any[]) => any>(
	func: T,
	limit: number
): (...args: Parameters<T>) => void {
	let inThrottle: boolean;
	return (...args: Parameters<T>) => {
		if (!inThrottle) {
			func(...args);
			inThrottle = true;
			setTimeout(() => (inThrottle = false), limit);
		}
	};
}
