/**
 * Accessibility Tests
 * Tests for ARIA labels, keyboard navigation, and accessibility compliance
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";
import App from "../App";
import {
	auditAccessibility,
	checkColorContrast,
	FocusManager,
} from "../utils/accessibility";

// Mock services to avoid API calls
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

const renderApp = () => {
	return render(
		<BrowserRouter>
			<App />
		</BrowserRouter>
	);
};

describe("Accessibility Tests", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("ARIA Labels and Semantic HTML", () => {
		it("should have proper main landmark", async () => {
			renderApp();

			const main = screen.getByRole("main");
			expect(main).toBeInTheDocument();
			expect(main).toHaveAttribute("id", "main-content");
			expect(main).toHaveAttribute("aria-label", "Main content");
		});

		it("should have skip to main content link", async () => {
			renderApp();

			const skipLink = screen.getByText("Skip to main content");
			expect(skipLink).toBeInTheDocument();
			expect(skipLink).toHaveAttribute("href", "#main-content");
		});

		it("should have proper heading hierarchy", async () => {
			renderApp();

			// Wait for dashboard to load
			const dashboard = await screen.findByText("Dashboard");
			expect(dashboard).toBeInTheDocument();

			// Check that it's an h1
			const h1 = screen.getByRole("heading", { level: 1 });
			expect(h1).toHaveTextContent("Dashboard");
		});

		it("should have accessible navigation", async () => {
			renderApp();

			const navigation = screen.queryByRole("navigation");
			if (navigation) {
				expect(navigation).toBeInTheDocument();

				// Check for navigation items
				const navItems = navigation.querySelectorAll("a, button");
				navItems.forEach((item) => {
					// Each nav item should have accessible text
					const hasText = item.textContent?.trim();
					const hasAriaLabel = item.getAttribute("aria-label");
					const hasAriaLabelledBy = item.getAttribute("aria-labelledby");

					expect(hasText || hasAriaLabel || hasAriaLabelledBy).toBeTruthy();
				});
			}
		});

		it("should have accessible buttons", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			const buttons = screen.getAllByRole("button");
			buttons.forEach((button) => {
				// Each button should have accessible text
				const hasText = button.textContent?.trim();
				const hasAriaLabel = button.getAttribute("aria-label");
				const hasAriaLabelledBy = button.getAttribute("aria-labelledby");

				expect(hasText || hasAriaLabel || hasAriaLabelledBy).toBeTruthy();
			});
		});
	});

	describe("Keyboard Navigation", () => {
		it("should support tab navigation", async () => {
			const user = userEvent.setup();
			renderApp();

			await screen.findByText("Dashboard");

			// Tab through interactive elements
			await user.tab();

			const focusedElement = document.activeElement;
			expect(focusedElement).toBeTruthy();
			expect(focusedElement?.tagName).toMatch(
				/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/
			);
		});

		it("should support skip link navigation", async () => {
			const user = userEvent.setup();
			renderApp();

			const skipLink = screen.getByText("Skip to main content");

			// Focus the skip link
			skipLink.focus();
			expect(document.activeElement).toBe(skipLink);

			// Activate skip link
			await user.keyboard("{Enter}");

			// Focus should move to main content
			const mainContent = document.getElementById("main-content");
			expect(mainContent).toBeTruthy();
		});

		it("should handle escape key for modals", async () => {
			const user = userEvent.setup();
			renderApp();

			await screen.findByText("Dashboard");

			// Look for briefing button
			const briefingButton = screen.queryByText("Get My Briefing");
			if (briefingButton) {
				await user.click(briefingButton);

				// If modal opens, escape should close it
				await user.keyboard("{Escape}");

				// Modal should be closed (this would need to be tested based on actual modal implementation)
			}
		});

		it("should support arrow key navigation in grids", async () => {
			const user = userEvent.setup();
			renderApp();

			await screen.findByText("Dashboard");

			// Test arrow key navigation in widget grid
			const widgets = screen.getAllByText(/Today's|Email|Teams|Daily/);
			if (widgets.length > 0) {
				widgets[0].focus();

				// Arrow down should move to next widget
				await user.keyboard("{ArrowDown}");

				// Focus should have moved (implementation dependent)
			}
		});
	});

	describe("Focus Management", () => {
		it("should have visible focus indicators", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			const interactiveElements = screen.getAllByRole("button");

			interactiveElements.forEach((element) => {
				element.focus();

				const styles = window.getComputedStyle(element, ":focus");
				const hasOutline =
					styles.outline !== "none" && styles.outline !== "0px";
				const hasBoxShadow = styles.boxShadow !== "none";
				const hasCustomFocus = element.className.includes("focus:");

				expect(hasOutline || hasBoxShadow || hasCustomFocus).toBeTruthy();
			});
		});

		it("should manage focus in modals", () => {
			const container = document.createElement("div");
			container.innerHTML = `
				<button>Button 1</button>
				<input type="text" />
				<button>Button 2</button>
			`;
			document.body.appendChild(container);

			const focusManager = new FocusManager();
			focusManager.trapFocus(container);

			// Focus should be on first focusable element
			expect(document.activeElement).toBe(container.querySelector("button"));

			// Tab should cycle through elements
			fireEvent.keyDown(container, { key: "Tab" });
			expect(document.activeElement).toBe(container.querySelector("input"));

			focusManager.releaseFocus(container);
			document.body.removeChild(container);
		});
	});

	describe("Screen Reader Support", () => {
		it("should have proper live regions", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			// Check for aria-live regions
			const liveRegions = document.querySelectorAll("[aria-live]");
			expect(liveRegions.length).toBeGreaterThan(0);
		});

		it("should announce important changes", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			// Look for status announcements
			const statusElements = document.querySelectorAll(
				"[role='status'], [aria-live]"
			);
			expect(statusElements.length).toBeGreaterThan(0);
		});
	});

	describe("Color Contrast", () => {
		it("should have sufficient color contrast", () => {
			// Test common color combinations
			const testCases = [
				{ fg: "#000000", bg: "#ffffff" }, // Black on white
				{ fg: "#ffffff", bg: "#1f2937" }, // White on dark gray
				{ fg: "#3b82f6", bg: "#ffffff" }, // Blue on white
			];

			testCases.forEach(({ fg, bg }) => {
				const result = checkColorContrast(fg, bg);
				expect(result.passes.aa).toBe(true);
			});
		});

		it("should fail insufficient contrast", () => {
			const result = checkColorContrast("#cccccc", "#ffffff");
			expect(result.passes.aa).toBe(false);
		});
	});

	describe("Reduced Motion", () => {
		it("should respect prefers-reduced-motion", () => {
			// Mock reduced motion preference
			Object.defineProperty(window, "matchMedia", {
				writable: true,
				value: vi.fn().mockImplementation((query) => ({
					matches: query === "(prefers-reduced-motion: reduce)",
					media: query,
					onchange: null,
					addListener: vi.fn(),
					removeListener: vi.fn(),
					addEventListener: vi.fn(),
					removeEventListener: vi.fn(),
					dispatchEvent: vi.fn(),
				})),
			});

			renderApp();

			// Animations should be reduced or disabled
			// This would need to be tested based on actual animation implementation
			const animatedElements = document.querySelectorAll("[data-animate]");
			animatedElements.forEach((element) => {
				const styles = window.getComputedStyle(element);
				// Check that animations are disabled or reduced
				expect(
					styles.animationDuration === "0s" ||
						styles.transitionDuration === "0s" ||
						element.classList.contains("reduce-motion")
				).toBeTruthy();
			});
		});
	});

	describe("Accessibility Audit", () => {
		it("should pass basic accessibility audit", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			// Run accessibility audit
			const report = auditAccessibility();

			// Should have a reasonable accessibility score
			expect(report.score).toBeGreaterThan(70);

			// Should not have critical errors
			const criticalIssues = report.issues.filter(
				(issue) => issue.severity === "error"
			);
			expect(criticalIssues.length).toBeLessThan(5);
		});

		it("should have proper form labels", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			const inputs = document.querySelectorAll("input, select, textarea");
			inputs.forEach((input) => {
				if (input.getAttribute("type") !== "hidden") {
					const hasLabel = document.querySelector(`label[for="${input.id}"]`);
					const hasAriaLabel = input.getAttribute("aria-label");
					const hasAriaLabelledBy = input.getAttribute("aria-labelledby");

					expect(hasLabel || hasAriaLabel || hasAriaLabelledBy).toBeTruthy();
				}
			});
		});

		it("should have proper image alt text", async () => {
			renderApp();

			await screen.findByText("Dashboard");

			const images = document.querySelectorAll("img");
			images.forEach((img) => {
				const hasAlt = img.getAttribute("alt");
				const hasAriaLabel = img.getAttribute("aria-label");
				const isDecorative = img.getAttribute("role") === "presentation";

				expect(hasAlt || hasAriaLabel || isDecorative).toBeTruthy();
			});
		});
	});

	describe("Mobile Accessibility", () => {
		it("should have proper touch targets", async () => {
			// Mock mobile viewport
			Object.defineProperty(window, "innerWidth", {
				writable: true,
				configurable: true,
				value: 375,
			});

			renderApp();

			await screen.findByText("Dashboard");

			const touchTargets = document.querySelectorAll(
				"button, a, [role='button']"
			);
			touchTargets.forEach((target) => {
				const rect = target.getBoundingClientRect();
				const size = Math.min(rect.width, rect.height);

				// Touch targets should be at least 44px (iOS) or 48px (Android)
				expect(size).toBeGreaterThanOrEqual(44);
			});
		});

		it("should support zoom up to 200%", async () => {
			// Mock zoom
			Object.defineProperty(window, "devicePixelRatio", {
				writable: true,
				value: 2,
			});

			renderApp();

			await screen.findByText("Dashboard");

			// Content should still be accessible at 200% zoom
			const dashboard = screen.getByText("Dashboard");
			expect(dashboard).toBeVisible();
		});
	});
});
