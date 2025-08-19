/**
 * Component loader utilities unit tests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
	createLazyComponent,
	preloadComponent,
	WidgetLoader,
	PageLoader,
	ServiceLoader,
	createIntersectionObserver,
} from "../utils/componentLoader";

// Mock React
vi.mock("react", () => ({
	lazy: vi.fn((importFn) => {
		const LazyComponent = () => null;
		LazyComponent.displayName = "LazyComponent";
		return LazyComponent;
	}),
}));

// Mock dynamic imports
vi.mock("../components/widgets/TodoistWidget", () => ({
	default: () => "TodoistWidget",
}));

vi.mock("../components/pages/CalendarPage", () => ({
	default: () => "CalendarPage",
}));

vi.mock("../services/TodoistService", () => ({
	TodoistService: class MockTodoistService {},
}));

describe("Component Loader Utilities", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("createLazyComponent", () => {
		it("should create a lazy component", () => {
			const importFn = vi
				.fn()
				.mockResolvedValue({ default: () => "TestComponent" });
			const LazyComponent = createLazyComponent(importFn, "TestComponent");

			expect(LazyComponent).toBeDefined();
			expect(LazyComponent.displayName).toBe("Lazy(TestComponent)");
		});

		it("should create a lazy component without display name", () => {
			const importFn = vi
				.fn()
				.mockResolvedValue({ default: () => "TestComponent" });
			const LazyComponent = createLazyComponent(importFn);

			expect(LazyComponent).toBeDefined();
		});
	});

	describe("preloadComponent", () => {
		it("should preload a component", async () => {
			const mockComponent = { default: () => "PreloadedComponent" };
			const importFn = vi.fn().mockResolvedValue(mockComponent);

			const result = await preloadComponent(importFn);

			expect(importFn).toHaveBeenCalled();
			expect(result).toBe(mockComponent);
		});
	});

	describe("WidgetLoader", () => {
		beforeEach(() => {
			// Reset the preloaded widgets set
			(WidgetLoader as any).preloadedWidgets.clear();
		});

		it("should preload a specific widget", () => {
			const consoleSpy = vi.spyOn(console, "log").mockImplementation();

			WidgetLoader.preloadWidget("todoist");

			// Should not preload the same widget twice
			WidgetLoader.preloadWidget("todoist");

			consoleSpy.mockRestore();
		});

		it("should preload all widgets", () => {
			const preloadWidgetSpy = vi.spyOn(WidgetLoader, "preloadWidget");

			WidgetLoader.preloadAllWidgets();

			expect(preloadWidgetSpy).toHaveBeenCalledWith("todoist");
			expect(preloadWidgetSpy).toHaveBeenCalledWith("calendar");
			expect(preloadWidgetSpy).toHaveBeenCalledWith("email");
			expect(preloadWidgetSpy).toHaveBeenCalledWith("teams");
			expect(preloadWidgetSpy).toHaveBeenCalledWith("untis");
			expect(preloadWidgetSpy).toHaveBeenCalledWith("briefing");

			preloadWidgetSpy.mockRestore();
		});
	});

	describe("PageLoader", () => {
		beforeEach(() => {
			// Reset the preloaded pages set
			(PageLoader as any).preloadedPages.clear();
		});

		it("should preload a specific page", () => {
			PageLoader.preloadPage("calendar");

			// Should not preload the same page twice
			PageLoader.preloadPage("calendar");
		});

		it("should preload all pages", () => {
			const preloadPageSpy = vi.spyOn(PageLoader, "preloadPage");

			PageLoader.preloadAllPages();

			expect(preloadPageSpy).toHaveBeenCalledWith("calendar");
			expect(preloadPageSpy).toHaveBeenCalledWith("todoist");
			expect(preloadPageSpy).toHaveBeenCalledWith("email");
			expect(preloadPageSpy).toHaveBeenCalledWith("teams");
			expect(preloadPageSpy).toHaveBeenCalledWith("untis");

			preloadPageSpy.mockRestore();
		});
	});

	describe("ServiceLoader", () => {
		beforeEach(() => {
			// Reset the loaded services map
			(ServiceLoader as any).loadedServices.clear();
		});

		it("should load a service", async () => {
			const service = await ServiceLoader.loadService("todoist");

			expect(service).toBeDefined();
		});

		it("should return cached service on subsequent calls", async () => {
			const service1 = await ServiceLoader.loadService("todoist");
			const service2 = await ServiceLoader.loadService("todoist");

			expect(service1).toBe(service2);
		});

		it("should throw error for unknown service", async () => {
			await expect(ServiceLoader.loadService("unknown")).rejects.toThrow(
				"Unknown service: unknown"
			);
		});
	});

	describe("createIntersectionObserver", () => {
		// Mock IntersectionObserver
		const mockIntersectionObserver = vi.fn();
		mockIntersectionObserver.prototype.observe = vi.fn();
		mockIntersectionObserver.prototype.unobserve = vi.fn();
		mockIntersectionObserver.prototype.disconnect = vi.fn();

		global.IntersectionObserver = mockIntersectionObserver;

		beforeEach(() => {
			vi.clearAllMocks();
		});

		it("should create intersection observer with default options", () => {
			const callback = vi.fn();

			createIntersectionObserver(callback);

			expect(mockIntersectionObserver).toHaveBeenCalledWith(callback, {
				root: null,
				rootMargin: "50px",
				threshold: 0.1,
			});
		});

		it("should create intersection observer with custom options", () => {
			const callback = vi.fn();
			const options = {
				root: document.body,
				rootMargin: "100px",
				threshold: 0.5,
			};

			createIntersectionObserver(callback, options);

			expect(mockIntersectionObserver).toHaveBeenCalledWith(callback, {
				root: document.body,
				rootMargin: "100px",
				threshold: 0.5,
			});
		});
	});
});
