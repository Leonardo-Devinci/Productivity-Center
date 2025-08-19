/**
 * Performance monitoring hook for React components
 */

import { useEffect, useRef, useCallback } from "react";
import { PerformanceMonitor } from "../utils/performance";

interface PerformanceMetrics {
	renderTime: number;
	fps: number;
	memoryUsage: number;
	componentMounts: number;
	componentUpdates: number;
}

export function usePerformanceMonitoring(componentName: string) {
	const monitor = PerformanceMonitor.getInstance();
	const renderCountRef = useRef(0);
	const mountTimeRef = useRef<number>(0);
	const lastRenderTimeRef = useRef<number>(0);
	const animationStopRef = useRef<(() => void) | null>(null);

	// Track component mount time
	useEffect(() => {
		mountTimeRef.current = performance.now();
		monitor.recordMetric(`${componentName}_mount_time`, mountTimeRef.current);
		monitor.recordMetric(`${componentName}_mounts`, 1);

		// Start animation monitoring
		animationStopRef.current = monitor.startAnimationMonitoring(componentName);

		return () => {
			// Stop animation monitoring on unmount
			if (animationStopRef.current) {
				animationStopRef.current();
			}

			const unmountTime = performance.now();
			const lifespan = unmountTime - mountTimeRef.current;
			monitor.recordMetric(`${componentName}_lifespan`, lifespan);
		};
	}, [componentName, monitor]);

	// Track render performance
	useEffect(() => {
		const renderTime = performance.now();

		if (lastRenderTimeRef.current > 0) {
			const timeSinceLastRender = renderTime - lastRenderTimeRef.current;
			monitor.recordMetric(
				`${componentName}_render_interval`,
				timeSinceLastRender
			);
		}

		lastRenderTimeRef.current = renderTime;
		renderCountRef.current++;
		monitor.recordMetric(`${componentName}_renders`, renderCountRef.current);
	});

	// Measure expensive operations
	const measureOperation = useCallback(
		<T>(operationName: string, operation: () => T): T => {
			const startTime = performance.now();
			const result = operation();
			const endTime = performance.now();

			monitor.recordMetric(
				`${componentName}_${operationName}_time`,
				endTime - startTime
			);

			return result;
		},
		[componentName, monitor]
	);

	// Measure async operations
	const measureAsyncOperation = useCallback(
		async <T>(
			operationName: string,
			operation: () => Promise<T>
		): Promise<T> => {
			const startTime = performance.now();
			try {
				const result = await operation();
				const endTime = performance.now();

				monitor.recordMetric(
					`${componentName}_${operationName}_success_time`,
					endTime - startTime
				);

				return result;
			} catch (error) {
				const endTime = performance.now();

				monitor.recordMetric(
					`${componentName}_${operationName}_error_time`,
					endTime - startTime
				);

				throw error;
			}
		},
		[componentName, monitor]
	);

	// Record custom metrics
	const recordMetric = useCallback(
		(metricName: string, value: number) => {
			monitor.recordMetric(`${componentName}_${metricName}`, value);
		},
		[componentName, monitor]
	);

	// Get component metrics
	const getMetrics = useCallback((): Partial<PerformanceMetrics> => {
		const renderTime = monitor.getMetrics(`${componentName}_render_time`);
		const fps = monitor.getMetrics(`${componentName}_fps`);
		const mounts = monitor.getMetrics(`${componentName}_mounts`);
		const renders = monitor.getMetrics(`${componentName}_renders`);

		return {
			renderTime: renderTime?.average || 0,
			fps: fps?.latest || 0,
			componentMounts: mounts?.count || 0,
			componentUpdates: renders?.count || 0,
		};
	}, [componentName, monitor]);

	return {
		measureOperation,
		measureAsyncOperation,
		recordMetric,
		getMetrics,
		renderCount: renderCountRef.current,
	};
}

// Hook for monitoring expensive computations
export function useComputationMonitoring<T>(
	computationName: string,
	computation: () => T,
	dependencies: React.DependencyList
): T {
	const monitor = PerformanceMonitor.getInstance();

	return React.useMemo(() => {
		const startTime = performance.now();
		const result = computation();
		const endTime = performance.now();

		monitor.recordMetric(
			`${computationName}_computation_time`,
			endTime - startTime
		);

		return result;
	}, dependencies);
}

// Hook for monitoring API calls
export function useApiMonitoring() {
	const monitor = PerformanceMonitor.getInstance();

	const measureApiCall = useCallback(
		async <T>(apiName: string, apiCall: () => Promise<T>): Promise<T> => {
			return monitor.measureApiCall(apiName, apiCall);
		},
		[monitor]
	);

	return { measureApiCall };
}

// Import React for useMemo
import React from "react";
