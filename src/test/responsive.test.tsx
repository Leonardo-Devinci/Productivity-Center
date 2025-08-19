/**
 * Responsive Design Tests
 * Tests for mobile, tablet, and desktop breakpoints
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import App from "../App";

// Mock services
vi.mock("../services/serviceInitialization", () => ({
	initializeServices: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../services/ServiceRegistry", () => ({
	serviceRegistry: {
		getService: vi.fn().mockReturnValue(null),
		getRegisteredServices: vi.fn().mockReturnValue([]),
		fetchServiceData: vi.fn().mockResolvedValue({}),
	},
}));

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
	observe: vi.fn(),
	unobserve: vi.fn(),
	disconnect: vi.fn(),
}));

const renderApp = () => {
	return render(
		<BrowserRouter>
			<App />
		</BrowserRouter>
	);
};

// Helper to set viewport size
const setViewportSize = (width: number, height: number) => {
	Object.defineProperty(window, "innerWidth", {
		writable: true,
		configurable: true,
		value: width,
	});
	Object.defineProperty(window, "innerHeight", {
		writable: true,
		configurable: true,
		value: height,
	});

	// Trigger resize event
	window.dispatchEvent(new Event("resize"));
};

describe("Responsive Design Tests", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		// Reset to default desktop size
		setViewportSize(1920, 1080);
	});

	describe("Mobile Breakpoint (320px - 767px)", () => {
		it("should adapt layout for small mobile (320px)", async () => {
			setViewportSize(320, 568);
			renderApp();

			await screen.findByText("Dashboard");

			// Check that content is not horizontally scrolling
			const body = document.body;
			expect(body.scrollWidth).toBeLessThanOrEqual(320);

			// Navigation should be mobile-optimized
			const navigation = document.querySelector("nav");
			if (navigation) {
				const navStyles = window.getComputedStyle(navigation);
				// Should be positioned at bottom or collapsed for mobile
				expect(
					navStyles.position === "fixed" ||
						navStyles.display === "none" ||
						navigation.classList.contains("mobile")
				).toBeTruthy();
			}
		});

		it("should adapt layout for large mobile (375px)", async () => {
			setViewportSize(375, 667);
			renderApp();

			await screen.findByText("Dashboard");

			// Widgets should stack vertically on mobile
			const widgets = document.querySelectorAll("[data-widget], .widget");
			if (widgets.length > 0) {
				const firstWidget = widgets[0] as HTMLElement;
				const secondWidget = widgets[1] as HTMLElement;

				if (firstWidget && secondWidget) {
					const firstRect = firstWidget.getBoundingClientRect();
					const secondRect = secondWidget.getBoundingClientRect();

					// Second widget should be below first widget (vertical stacking)
					expect(secondRect.top).toBeGreaterThan(firstRect.bottom - 10);
				}
			}
		});

		it("should have touch-friendly button sizes on mobile", async () => {
			setViewportSize(375, 667);
			renderApp();

			await screen.findByText("Dashboard");

			const buttons = document.querySelectorAll("button");
			buttons.forEach((button) => {
				const rect = button.getBoundingClientRect();
				const minSize = Math.min(rect.width, rect.height);

				// Buttons should be at least 44px for touch targets
				expect(minSize).toBeGreaterThanOrEqual(44);
			});
		});

		it("should handle mobile navigation", async () => {
			setViewportSize(375, 667);
			renderApp();

			await screen.findByText("Dashboard");

			// Check for mobile navigation patterns
			const navigation = document.querySelector("nav");
			if (navigation) {
				const navRect = navigation.getBoundingClientRect();

				// Mobile nav is typically at bottom or collapsible
				expect(
					navRect.bottom >= window.innerHeight - 100 || // Bottom navigation
						navRect.height < 60 || // Collapsed navigation
						navigation.classList.contains("mobile-nav")
				).toBeTruthy();
			}
		});
	});

	describe("Tablet Breakpoint (768px - 1023px)", () => {
		it("should adapt layout for tablet portrait (768px)", async () => {
			setViewportSize(768, 1024);
			renderApp();

			await screen.findByText("Dashboard");

			// Widgets should be in 2-column layout on tablet
			const dashboard = document.querySelector("[data-dashboard], .dashboard");
			if (dashboard) {
				const dashboardStyles = window.getComputedStyle(dashboard);

				// Should use grid or flex with appropriate columns
				expect(
					dashboardStyles.display === "grid" ||
						dashboardStyles.display === "flex"
				).toBeTruthy();
			}
		});

		it("should adapt layout for tablet landscape (1024px)", async () => {
			setViewportSize(1024, 768);
			renderApp();

			await screen.findByText("Dashboard");

			// Should have more horizontal space utilization
			const widgets = document.querySelectorAll("[data-widget], .widget");
			if (widgets.length >= 2) {
				const firstWidget = widgets[0] as HTMLElement;
				const secondWidget = widgets[1] as HTMLElement;

				const firstRect = firstWidget.getBoundingClientRect();
				const secondRect = secondWidget.getBoundingClientRect();

				// Widgets might be side by side
				const areSideBySide = Math.abs(firstRect.top - secondRect.top) < 50;
				const areStacked = secondRect.top > firstRect.bottom;

				expect(areSideBySide || areStacked).toBeTruthy();
			}
		});

		it("should have appropriate spacing on tablet", async () => {
			setViewportSize(768, 1024);
			renderApp();

			await screen.findByText("Dashboard");

			// Check for appropriate padding and margins
			const mainContent = document.querySelector("main");
			if (mainContent) {
				const styles = window.getComputedStyle(mainContent);
				const padding =
					parseInt(styles.paddingLeft) + parseInt(styles.paddingRight);

				// Should have reasonable padding for tablet
				expect(padding).toBeGreaterThan(16);
				expect(padding).toBeLessThan(100);
			}
		});
	});

	describe("Desktop Breakpoint (1024px+)", () => {
		it("should adapt layout for small desktop (1024px)", async () => {
			setViewportSize(1024, 768);
			renderApp();

			await screen.findByText("Dashboard");

			// Should have sidebar navigation on desktop
			const navigation = document.querySelector("nav");
			if (navigation) {
				const navRect = navigation.getBoundingClientRect();

				// Desktop nav is typically on the side
				expect(
					navRect.left === 0 || // Left sidebar
						navRect.right === window.innerWidth || // Right sidebar
						navRect.top === 0 // Top navigation
				).toBeTruthy();
			}
		});

		it("should adapt layout for large desktop (1920px)", async () => {
			setViewportSize(1920, 1080);
			renderApp();

			await screen.findByText("Dashboard");

			// Should utilize horizontal space efficiently
			const widgets = document.querySelectorAll("[data-widget], .widget");
			if (widgets.length >= 3) {
				const firstWidget = widgets[0] as HTMLElement;
				const thirdWidget = widgets[2] as HTMLElement;

				const firstRect = firstWidget.getBoundingClientRect();
				const thirdRect = thirdWidget.getBoundingClientRect();

				// Should have multiple widgets in a row
				const horizontalSpan = thirdRect.right - firstRect.left;
				expect(horizontalSpan).toBeGreaterThan(600);
			}
		});

		it("should have optimal content width on large screens", async () => {
			setViewportSize(1920, 1080);
			renderApp();

			await screen.findByText("Dashboard");

			// Content should not stretch too wide
			const mainContent = document.querySelector("main");
			if (mainContent) {
				const contentRect = mainContent.getBoundingClientRect();

				// Content should be centered or have max-width
				expect(contentRect.width).toBeLessThan(1600);
			}
		});

		it("should show all navigation items on desktop", async () => {
			setViewportSize(1920, 1080);
			renderApp();

			await screen.findByText("Dashboard");

			// All navigation items should be visible
			const navItems = document.querySelectorAll("nav a, nav button");
			navItems.forEach((item) => {
				const rect = item.getBoundingClientRect();
				expect(rect.width).toBeGreaterThan(0);
				expect(rect.height).toBeGreaterThan(0);
			});
		});
	});

	describe("Extreme Breakpoints", () => {
		it("should handle very small screens (280px)", async () => {
			setViewportSize(280, 653);
			renderApp();

			await screen.findByText("Dashboard");

			// Should not have horizontal scroll
			expect(document.body.scrollWidth).toBeLessThanOrEqual(280);

			// Content should be readable
			const dashboard = screen.getByText("Dashboard");
			expect(dashboard).toBeVisible();
		});

		it("should handle very large screens (2560px)", async () => {
			setViewportSize(2560, 1440);
			renderApp();

			await screen.findByText("Dashboard");

			// Content should be properly centered or constrained
			const mainContent = document.querySelector("main");
			if (mainContent) {
				const contentRect = mainContent.getBoundingClientRect();

				// Should not stretch across entire width
				expect(contentRect.width).toBeLessThan(2000);
			}
		});

		it("should handle landscape mobile (667x375)", async () => {
			setViewportSize(667, 375);
			renderApp();

			await screen.findByText("Dashboard");

			// Should adapt to landscape orientation
			const widgets = document.querySelectorAll("[data-widget], .widget");
			if (widgets.length >= 2) {
				// Should try to use horizontal space
				const dashboard = document.querySelector(
					"[data-dashboard], .dashboard"
				);
				if (dashboard) {
					const dashboardRect = dashboard.getBoundingClientRect();
					expect(dashboardRect.width).toBeGreaterThan(400);
				}
			}
		});
	});

	describe("Dynamic Resizing", () => {
		it("should adapt when window is resized", async () => {
			// Start with desktop
			setViewportSize(1920, 1080);
			renderApp();

			await screen.findByText("Dashboard");

			// Resize to mobile
			setViewportSize(375, 667);
			window.dispatchEvent(new Event("resize"));

			// Layout should adapt
			const navigation = document.querySelector("nav");
			if (navigation) {
				// Navigation should change for mobile
				const navRect = navigation.getBoundingClientRect();
				expect(navRect.height).toBeLessThan(100); // Should be compact
			}
		});

		it("should maintain functionality across breakpoints", async () => {
			const breakpoints = [
				[320, 568], // Small mobile
				[375, 667], // Large mobile
				[768, 1024], // Tablet
				[1024, 768], // Tablet landscape
				[1920, 1080], // Desktop
			];

			for (const [width, height] of breakpoints) {
				setViewportSize(width, height);
				renderApp();

				await screen.findByText("Dashboard");

				// Core functionality should work at all breakpoints
				const dashboard = screen.getByText("Dashboard");
				expect(dashboard).toBeVisible();

				// Widgets should be present
				const widgets = document.querySelectorAll("[data-widget], .widget");
				expect(widgets.length).toBeGreaterThan(0);
			}
		});
	});

	describe("Content Overflow", () => {
		it("should handle long text gracefully", async () => {
			setViewportSize(320, 568);
			renderApp();

			await screen.findByText("Dashboard");

			// Check that text doesn't overflow containers
			const textElements = document.querySelectorAll("p, span, div");
			textElements.forEach((element) => {
				const rect = element.getBoundingClientRect();
				if (rect.width > 0) {
					expect(rect.right).toBeLessThanOrEqual(window.innerWidth + 5);
				}
			});
		});

		it("should handle widget overflow on small screens", async () => {
			setViewportSize(320, 568);
			renderApp();

			await screen.findByText("Dashboard");

			// Widgets should not overflow horizontally
			const widgets = document.querySelectorAll("[data-widget], .widget");
			widgets.forEach((widget) => {
				const rect = widget.getBoundingClientRect();
				expect(rect.right).toBeLessThanOrEqual(window.innerWidth + 5);
			});
		});
	});

	describe("Orientation Changes", () => {
		it("should handle portrait to landscape transition", async () => {
			// Start in portrait
			setViewportSize(375, 667);
			renderApp();

			await screen.findByText("Dashboard");

			// Switch to landscape
			setViewportSize(667, 375);
			window.dispatchEvent(new Event("orientationchange"));
			window.dispatchEvent(new Event("resize"));

			// Should still be functional
			const dashboard = screen.getByText("Dashboard");
			expect(dashboard).toBeVisible();
		});

		it("should handle landscape to portrait transition", async () => {
			// Start in landscape
			setViewportSize(667, 375);
			renderApp();

			await screen.findByText("Dashboard");

			// Switch to portrait
			setViewportSize(375, 667);
			window.dispatchEvent(new Event("orientationchange"));
			window.dispatchEvent(new Event("resize"));

			// Should still be functional
			const dashboard = screen.getByText("Dashboard");
			expect(dashboard).toBeVisible();
		});
	});
});
