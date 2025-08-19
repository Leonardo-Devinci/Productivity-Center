/**
 * Component loader utilities for code splitting and lazy loading
 */

import { lazy, ComponentType, LazyExoticComponent } from "react";

// Generic lazy loader with error boundary
export function createLazyComponent<T extends ComponentType<any>>(
	importFn: () => Promise<{ default: T }>,
	displayName?: string
): LazyExoticComponent<T> {
	const LazyComponent = lazy(importFn);

	if (displayName) {
		LazyComponent.displayName = `Lazy(${displayName})`;
	}

	return LazyComponent;
}

// Preload component for better UX
export function preloadComponent<T extends ComponentType<any>>(
	importFn: () => Promise<{ default: T }>
): Promise<{ default: T }> {
	return importFn();
}

// Widget loader with preloading
export class WidgetLoader {
	private static preloadedWidgets = new Set<string>();

	static preloadWidget(widgetType: string): void {
		if (this.preloadedWidgets.has(widgetType)) return;

		this.preloadedWidgets.add(widgetType);

		switch (widgetType) {
			case "todoist":
				preloadComponent(() => import("../components/widgets/TodoistWidget"));
				break;
			case "calendar":
				preloadComponent(() => import("../components/widgets/CalendarWidget"));
				break;
			case "email":
				preloadComponent(() => import("../components/widgets/EmailWidget"));
				break;
			case "teams":
				preloadComponent(() => import("../components/widgets/TeamsWidget"));
				break;
			case "untis":
				preloadComponent(() => import("../components/widgets/UntisWidget"));
				break;
			case "briefing":
				preloadComponent(() => import("../components/widgets/BriefingWidget"));
				break;
		}
	}

	static preloadAllWidgets(): void {
		const widgetTypes = [
			"todoist",
			"calendar",
			"email",
			"teams",
			"untis",
			"briefing",
		];
		widgetTypes.forEach((type) => this.preloadWidget(type));
	}
}

// Page loader with preloading
export class PageLoader {
	private static preloadedPages = new Set<string>();

	static preloadPage(pageType: string): void {
		if (this.preloadedPages.has(pageType)) return;

		this.preloadedPages.add(pageType);

		switch (pageType) {
			case "calendar":
				preloadComponent(() => import("../components/pages/CalendarPage"));
				break;
			case "todoist":
				preloadComponent(() => import("../components/pages/TodoistPage"));
				break;
			case "email":
				preloadComponent(() => import("../components/pages/EmailPage"));
				break;
			case "teams":
				preloadComponent(() => import("../components/pages/TeamsPage"));
				break;
			case "untis":
				preloadComponent(() => import("../components/pages/UntisPage"));
				break;
		}
	}

	static preloadAllPages(): void {
		const pageTypes = ["calendar", "todoist", "email", "teams", "untis"];
		pageTypes.forEach((type) => this.preloadPage(type));
	}
}

// Service loader for dynamic imports
export class ServiceLoader {
	private static loadedServices = new Map<string, any>();

	static async loadService(serviceName: string): Promise<any> {
		if (this.loadedServices.has(serviceName)) {
			return this.loadedServices.get(serviceName);
		}

		let serviceModule;

		switch (serviceName) {
			case "todoist":
				serviceModule = await import("../services/TodoistService");
				break;
			case "google-calendar":
				serviceModule = await import("../services/GoogleCalendarService");
				break;
			case "gmail":
				serviceModule = await import("../services/GmailService");
				break;
			case "teams":
				serviceModule = await import("../services/TeamsService");
				break;
			case "untis":
				serviceModule = await import("../services/UntisService");
				break;
			default:
				throw new Error(`Unknown service: ${serviceName}`);
		}

		this.loadedServices.set(serviceName, serviceModule);
		return serviceModule;
	}
}

// Intersection Observer for lazy loading
export function createIntersectionObserver(
	callback: (entries: IntersectionObserverEntry[]) => void,
	options: IntersectionObserverInit = {}
): IntersectionObserver {
	const defaultOptions: IntersectionObserverInit = {
		root: null,
		rootMargin: "50px",
		threshold: 0.1,
		...options,
	};

	return new IntersectionObserver(callback, defaultOptions);
}

// Lazy loading hook for components
export function useLazyLoading(
	ref: React.RefObject<HTMLElement>,
	onIntersect: () => void,
	options?: IntersectionObserverInit
) {
	React.useEffect(() => {
		const element = ref.current;
		if (!element) return;

		const observer = createIntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) {
					onIntersect();
					observer.unobserve(element);
				}
			});
		}, options);

		observer.observe(element);

		return () => {
			observer.unobserve(element);
		};
	}, [ref, onIntersect, options]);
}

// Import React for the hook
import React from "react";
