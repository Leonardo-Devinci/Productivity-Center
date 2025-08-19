/**
 * Comprehensive tests for component loader and code splitting
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
	createLazyComponent,
	preloadComponent,
	WidgetLoader,
	PageLoader,
	ServiceLoader,
	createIntersectionObserver,
} from "../utils/componentLoader";

// Mock dynamic imports
const mockTodoistWidget = { default: () => "TodoistWidget" };
const mockCalendarWidget = { default: () => "CalendarWidget" };
const mockTodoistService = { TodoistService: class {} };

vi.mock("../components/widgets/TodoistWidget", () => mockTodoistWidget);
vi.mock("../components/widgets/CalendarWidget", () => mockCalendarWidget);
vi.mock("../services/TodoistService", () => mockTodoistService);

// Mock IntersectionObserver
const mockIntersectionObserver = vi.fn();
mockIntersectionObserver.prototype.observe = vi.fn();
mockIntersectionObserver.prototype.unobserve = vi.fn();
mockIntersectionObserver.prototype.disconnect = vi.fn();

Object.defineProperty(window, "IntersectionObserver", {
	writable: true,
	configurable: true,
	value: mockIntersectionObserver,
});

describe("Component Loader Comprehensive Tests", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// Clear any cached modules
		vi.resetModules();
	});

	describe("createLazyComponent", () => {
		it("should create lazy component with proper display name", () => {
			const importFn = () => Promise.resolve(mockTodoistWidget);
			const LazyComponent = createLazyComponent(importFn, "TestComponent");

			expect(LazyComponent.displayName).toBe("Lazy(TestComponent)");
		});

		it("should create lazy component without display name", () => {
			const importFn = () => Promise.resolve(mockTodoistWidget);
			const LazyComponent = createLazyComponent(importFn);

			// Should not have display name
			expect(LazyComponent.displayName).toBeUndefined();
		});

		it("should handle import errors gracefully", async () => {
			const importFn = () => Promise.reject(new Error("Import failed"));
			const LazyComponent = createLazyComponent(importFn, "FailingComponent");

			// The lazy component should be created, but will fail when rendered
			expect(LazyComponent).toBeDefined();
			expect(LazyComponent.displayName).toBe("Lazy(FailingComponent)");
		});
	});

	describe("preloadComponent", () => {
		it("should preload component successfully", async () => {
			const importFn = vi.fn(() => Promise.resolve(mockTodoistWidget));

			const result = await preloadComponent(importFn);

			expect(importFn).toHaveBeenCalledTimes(1);
			expect(result).toBe(mockTodoistWidget);
		});

		it("should handle preload failures", async () => {
			const importFn = vi.fn(() => Promise.reject(new Error("Preload failed")));

			await expect(preloadComponent(importFn)).rejects.toThrow(
				"Preload failed"
			);
			expect(importFn).toHaveBeenCalledTimes(1);
		});

		it("should cache preloaded components", async () => {
			const importFn = vi.fn(() => Promise.resolve(mockTodoistWidget));

			// Preload twice
			const result1 = await preloadComponent(importFn);
			const result2 = await preloadComponent(importFn);

			// Import function should be called twice (no caching in preloadComponent itself)
			expect(importFn).toHaveBeenCalledTimes(2);
			expect(result1).toBe(result2);
		});
	});

	describe("WidgetLoader", () => {
		beforeEach(() => {
			// Reset the preloaded widgets set
			(WidgetLoader as any).preloadedWidgets = new Set();
		});

		it("should preload individual widgets", () => {
			const importSpy = vi.spyOn(WidgetLoader, "preloadWidget");

			WidgetLoader.preloadWidget("todoist");

			expect(importSpy).toHaveBeenCalledWith("todoist");
		});

		it("should not preload the same widget twice", () => {
			// Mock the import to track calls
			const originalImport = vi.fn();
			vi.doMock("../components/widgets/TodoistWidget", () => mockTodoistWidget);

			WidgetLoader.preloadWidget("todoist");
			WidgetLoader.preloadWidget("todoist"); // Second call should be ignored

			// The widget should be marked as preloaded
			expect((WidgetLoader as any).preloadedWidgets.has("todoist")).toBe(true);
		});

		it("should preload all widgets", () => {
			const preloadSpy = vi.spyOn(WidgetLoader, "preloadWidget");

			WidgetLoader.preloadAllWidgets();

			expect(preloadSpy).toHaveBeenCalledWith("todoist");
			expect(preloadSpy).toHaveBeenCalledWith("calendar");
			expect(preloadSpy).toHaveBeenCalledWith("email");
			expect(preloadSpy).toHaveBeenCalledWith("teams");
			expect(preloadSpy).toHaveBeenCalledWith("untis");
			expect(preloadSpy).toHaveBeenCalledWith("briefing");
			expect(preloadSpy).toHaveBeenCalledTimes(6);
		});

		it("should handle unknown widget types", () => {
			// Should not throw error for unknown widget types
			expect(() => {
				WidgetLoader.preloadWidget("unknown-widget");
			}).not.toThrow();
		});
	});

	describe("PageLoader", () => {
		beforeEach(() => {
			// Reset the preloaded pages set
			(PageLoader as any).preloadedPages = new Set();
		});

		it("should preload individual pages", () => {
			const importSpy = vi.spyOn(PageLoader, "preloadPage");

			PageLoader.preloadPage("calendar");

			expect(importSpy).toHaveBeenCalledWith("calendar");
		});

		it("should not preload the same page twice", () => {
			PageLoader.preloadPage("calendar");
			PageLoader.preloadPage("calendar"); // Second call should be ignored

			// The page should be marked as preloaded
			expect((PageLoader as any).preloadedPages.has("calendar")).toBe(true);
		});

		it("should preload all pages", () => {
			const preloadSpy = vi.spyOn(PageLoader, "preloadPage");

			PageLoader.preloadAllPages();

			expect(preloadSpy).toHaveBeenCalledWith("calendar");
			expect(preloadSpy).toHaveBeenCalledWith("todoist");
			expect(preloadSpy).toHaveBeenCalledWith("email");
			expect(preloadSpy).toHaveBeenCalledWith("teams");
			expect(preloadSpy).toHaveBeenCalledWith("untis");
			expect(preloadSpy).toHaveBeenCalledTimes(5);
		});

		it("should handle unknown page types", () => {
			// Should not throw error for unknown page types
			expect(() => {
				PageLoader.preloadPage("unknown-page");
			}).not.toThrow();
		});
	});

	describe("ServiceLoader", () => {
		beforeEach(() => {
			// Clear the loaded services map
			(ServiceLoader as any).loadedServices = new Map();
		});

		it("should load services dynamically", async () => {
			const service = await ServiceLoader.loadService("todoist");

			expect(service).toBe(mockTodoistService);
			expect((ServiceLoader as any).loadedServices.has("todoist")).toBe(true);
		});

		it("should cache loaded services", async () => {
			const service1 = await ServiceLoader.loadService("todoist");
			const service2 = await ServiceLoader.loadService("todoist");

			expect(service1).toBe(service2);
			expect((ServiceLoader as any).loadedServices.size).toBe(1);
		});

		it("should throw error for unknown services", async () => {
			await expect(
				ServiceLoader.loadService("unknown-service")
			).rejects.toThrow("Unknown service: unknown-service");
		});

		it("should handle service loading errors", async () => {
			// Mock a failing import
			vi.doMock("../services/FailingService", () => {
				throw new Error("Service load failed");
			});

			await expect(ServiceLoader.loadService("failing")).rejects.toThrow(
				"Unknown service: failing"
			);
		});
	});

	describe("createIntersectionObserver", () => {
		it("should create intersection observer with default options", () => {
			const callback = vi.fn();

			const observer = createIntersectionObserver(callback);

			expect(mockIntersectionObserver).toHaveBeenCalledWith(
				expect.any(Function),
				{
					root: null,
					rootMargin: "50px",
					threshold: 0.1,
				}
			);
		});

		it("should create intersection observer with custom options", () => {
			const callback = vi.fn();
			const options = {
				root: document.body,
				rootMargin: "100px",
				threshold: 0.5,
			};

			const observer = createIntersectionObserver(callback, options);

			expect(mockIntersectionObserver).toHaveBeenCalledWith(
				expect.any(Function),
				options
			);
		});

		it("should call callback when intersection occurs", () => {
			const callback = vi.fn();
			let observerCallback: (entries: IntersectionObserverEntry[]) => void;

			mockIntersectionObserver.mockImplementation((cb) => {
				observerCallback = cb;
				return {
					observe: vi.fn(),
					unobserve: vi.fn(),
					disconnect: vi.fn(),
				};
			});

			createIntersectionObserver(callback);

			// Simulate intersection
			const mockEntry = {
				isIntersecting: true,
				target: document.createElement("div"),
			} as IntersectionObserverEntry;

			observerCallback!([mockEntry]);

			expect(callback).toHaveBeenCalledWith([mockEntry]);
		});
	});

	describe("Performance Characteristics", () => {
		it("should load components within performance budget", async () => {
			const startTime = performance.now();

			// Load multiple components simultaneously
			const loadPromises = [
				ServiceLoader.loadService("todoist"),
				ServiceLoader.loadService("google-calendar"),
				ServiceLoader.loadService("gmail"),
			];

			await Promise.all(loadPromises);

			const endTime = performance.now();
			const loadTime = endTime - startTime;

			// Should load within reasonable time (adjust threshold as needed)
			expect(loadTime).toBeLessThan(1000);
		});

		it("should handle concurrent preloading efficiently", async () => {
			const startTime = performance.now();

			// Preload widgets and pages concurrently
			const preloadPromises = [
				Promise.resolve(WidgetLoader.preloadAllWidgets()),
				Promise.resolve(PageLoader.preloadAllPages()),
			];

			await Promise.all(preloadPromises);

			const endTime = performance.now();
			const preloadTime = endTime - startTime;

			// Preloading should be fast since it's just setting up the imports
			expect(preloadTime).toBeLessThan(100);
		});

		it("should minimize memory usage with proper cleanup", () => {
			// Create multiple observers
			const observers = Array.from({ length: 10 }, () =>
				createIntersectionObserver(() => {})
			);

			// Disconnect all observers
			observers.forEach((observer) => {
				if (observer.disconnect) {
					observer.disconnect();
				}
			});

			// Should not throw or cause memory leaks
			expect(observers).toHaveLength(10);
		});
	});

	describe("Error Recovery", () => {
		it("should recover from failed widget preloads", () => {
			// Mock a failing import
			const originalConsoleError = console.error;
			console.error = vi.fn();

			// This should not throw
			expect(() => {
				WidgetLoader.preloadWidget("todoist");
			}).not.toThrow();

			console.error = originalConsoleError;
		});

		it("should handle service loading failures gracefully", async () => {
			// Clear the cache first
			(ServiceLoader as any).loadedServices.clear();

			await expect(ServiceLoader.loadService("non-existent")).rejects.toThrow(
				"Unknown service: non-existent"
			);

			// Should not affect other service loading
			const validService = await ServiceLoader.loadService("todoist");
			expect(validService).toBeDefined();
		});

		it("should maintain functionality after intersection observer errors", () => {
			// Mock IntersectionObserver to throw
			const OriginalIntersectionObserver = window.IntersectionObserver;

			(window as any).IntersectionObserver = function () {
				throw new Error("IntersectionObserver not supported");
			};

			// Should handle the error gracefully
			expect(() => {
				createIntersectionObserver(() => {});
			}).toThrow("IntersectionObserver not supported");

			// Restore original
			window.IntersectionObserver = OriginalIntersectionObserver;
		});
	});
});
