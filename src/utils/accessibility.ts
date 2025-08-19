/**
 * Accessibility utilities and audit functions
 * Provides tools for checking and improving accessibility compliance
 */

export interface AccessibilityIssue {
	element: Element;
	type:
		| "missing-alt"
		| "missing-label"
		| "low-contrast"
		| "missing-focus"
		| "missing-role";
	severity: "error" | "warning" | "info";
	message: string;
	suggestion: string;
}

export interface AccessibilityReport {
	issues: AccessibilityIssue[];
	score: number;
	totalElements: number;
	passedElements: number;
}

/**
 * Performs a basic accessibility audit of the current page
 */
export function auditAccessibility(): AccessibilityReport {
	const issues: AccessibilityIssue[] = [];
	const allElements = document.querySelectorAll("*");
	let passedElements = 0;

	allElements.forEach((element) => {
		let elementPassed = true;

		// Check for images without alt text
		if (element.tagName === "IMG") {
			const img = element as HTMLImageElement;
			if (!img.alt && !img.getAttribute("aria-label")) {
				issues.push({
					element,
					type: "missing-alt",
					severity: "error",
					message: "Image missing alt text",
					suggestion: "Add alt attribute or aria-label to describe the image",
				});
				elementPassed = false;
			}
		}

		// Check for buttons without accessible names
		if (element.tagName === "BUTTON") {
			const button = element as HTMLButtonElement;
			const hasText = button.textContent?.trim();
			const hasAriaLabel = button.getAttribute("aria-label");
			const hasAriaLabelledBy = button.getAttribute("aria-labelledby");

			if (!hasText && !hasAriaLabel && !hasAriaLabelledBy) {
				issues.push({
					element,
					type: "missing-label",
					severity: "error",
					message: "Button missing accessible name",
					suggestion:
						"Add text content, aria-label, or aria-labelledby attribute",
				});
				elementPassed = false;
			}
		}

		// Check for form inputs without labels
		if (["INPUT", "SELECT", "TEXTAREA"].includes(element.tagName)) {
			const input = element as HTMLInputElement;
			const hasLabel = document.querySelector(`label[for="${input.id}"]`);
			const hasAriaLabel = input.getAttribute("aria-label");
			const hasAriaLabelledBy = input.getAttribute("aria-labelledby");

			if (
				!hasLabel &&
				!hasAriaLabel &&
				!hasAriaLabelledBy &&
				input.type !== "hidden"
			) {
				issues.push({
					element,
					type: "missing-label",
					severity: "error",
					message: "Form input missing label",
					suggestion:
						"Add a label element, aria-label, or aria-labelledby attribute",
				});
				elementPassed = false;
			}
		}

		// Check for interactive elements without focus indicators
		if (
			["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA"].includes(element.tagName)
		) {
			const styles = window.getComputedStyle(element, ":focus");
			const hasOutline = styles.outline !== "none" && styles.outline !== "0px";
			const hasBoxShadow = styles.boxShadow !== "none";
			const hasCustomFocus =
				element.classList.contains("focus:") ||
				element.getAttribute("class")?.includes("focus:");

			if (!hasOutline && !hasBoxShadow && !hasCustomFocus) {
				issues.push({
					element,
					type: "missing-focus",
					severity: "warning",
					message: "Interactive element missing focus indicator",
					suggestion:
						"Add visible focus styles using CSS outline or box-shadow",
				});
				elementPassed = false;
			}
		}

		// Check for semantic roles
		if (element.tagName === "DIV" && element.getAttribute("role") === null) {
			const hasClickHandler =
				element.getAttribute("onclick") || element.addEventListener?.length > 0;

			if (hasClickHandler) {
				issues.push({
					element,
					type: "missing-role",
					severity: "warning",
					message: "Interactive div missing semantic role",
					suggestion:
						"Add appropriate role attribute (button, link, etc.) or use semantic HTML",
				});
				elementPassed = false;
			}
		}

		if (elementPassed) {
			passedElements++;
		}
	});

	const score = Math.round((passedElements / allElements.length) * 100);

	return {
		issues,
		score,
		totalElements: allElements.length,
		passedElements,
	};
}

/**
 * Checks color contrast ratio between foreground and background
 */
export function checkColorContrast(
	foreground: string,
	background: string
): {
	ratio: number;
	passes: {
		aa: boolean;
		aaa: boolean;
	};
} {
	// Convert colors to RGB
	const fgRgb = hexToRgb(foreground);
	const bgRgb = hexToRgb(background);

	if (!fgRgb || !bgRgb) {
		return { ratio: 0, passes: { aa: false, aaa: false } };
	}

	// Calculate relative luminance
	const fgLuminance = getRelativeLuminance(fgRgb);
	const bgLuminance = getRelativeLuminance(bgRgb);

	// Calculate contrast ratio
	const lighter = Math.max(fgLuminance, bgLuminance);
	const darker = Math.min(fgLuminance, bgLuminance);
	const ratio = (lighter + 0.05) / (darker + 0.05);

	return {
		ratio,
		passes: {
			aa: ratio >= 4.5,
			aaa: ratio >= 7,
		},
	};
}

/**
 * Converts hex color to RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
	const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
	return result
		? {
				r: parseInt(result[1], 16),
				g: parseInt(result[2], 16),
				b: parseInt(result[3], 16),
		  }
		: null;
}

/**
 * Calculates relative luminance for contrast ratio
 */
function getRelativeLuminance({
	r,
	g,
	b,
}: {
	r: number;
	g: number;
	b: number;
}): number {
	const [rs, gs, bs] = [r, g, b].map((c) => {
		c = c / 255;
		return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
	});

	return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Adds ARIA labels to elements that need them
 */
export function enhanceAccessibility(): void {
	// Add aria-label to buttons without text
	const buttons = document.querySelectorAll("button");
	buttons.forEach((button) => {
		if (!button.textContent?.trim() && !button.getAttribute("aria-label")) {
			const icon = button.querySelector("svg, i, [class*='icon']");
			if (icon) {
				button.setAttribute("aria-label", "Button");
			}
		}
	});

	// Add role to interactive divs
	const interactiveDivs = document.querySelectorAll(
		"div[onclick], div[tabindex]"
	);
	interactiveDivs.forEach((div) => {
		if (!div.getAttribute("role")) {
			div.setAttribute("role", "button");
		}
	});

	// Ensure main content has proper landmarks
	const main = document.querySelector("main");
	if (!main) {
		const content = document.querySelector("#root > div");
		if (content && !content.getAttribute("role")) {
			content.setAttribute("role", "main");
		}
	}

	// Add skip link if not present
	if (!document.querySelector("a[href='#main-content']")) {
		const skipLink = document.createElement("a");
		skipLink.href = "#main-content";
		skipLink.textContent = "Skip to main content";
		skipLink.className =
			"sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded";
		document.body.insertBefore(skipLink, document.body.firstChild);
	}
}

/**
 * Checks if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Checks if user prefers high contrast
 */
export function prefersHighContrast(): boolean {
	return window.matchMedia("(prefers-contrast: high)").matches;
}

/**
 * Announces text to screen readers
 */
export function announceToScreenReader(
	message: string,
	priority: "polite" | "assertive" = "polite"
): void {
	const announcement = document.createElement("div");
	announcement.setAttribute("aria-live", priority);
	announcement.setAttribute("aria-atomic", "true");
	announcement.className = "sr-only";
	announcement.textContent = message;

	document.body.appendChild(announcement);

	// Remove after announcement
	setTimeout(() => {
		document.body.removeChild(announcement);
	}, 1000);
}

/**
 * Manages focus for modal dialogs
 */
export class FocusManager {
	private previousFocus: HTMLElement | null = null;
	private focusableElements: HTMLElement[] = [];

	/**
	 * Traps focus within a container
	 */
	trapFocus(container: HTMLElement): void {
		this.previousFocus = document.activeElement as HTMLElement;
		this.focusableElements = this.getFocusableElements(container);

		if (this.focusableElements.length > 0) {
			this.focusableElements[0].focus();
		}

		container.addEventListener("keydown", this.handleKeyDown);
	}

	/**
	 * Releases focus trap and returns focus to previous element
	 */
	releaseFocus(container: HTMLElement): void {
		container.removeEventListener("keydown", this.handleKeyDown);

		if (this.previousFocus) {
			this.previousFocus.focus();
		}
	}

	private handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key !== "Tab") return;

		const firstElement = this.focusableElements[0];
		const lastElement =
			this.focusableElements[this.focusableElements.length - 1];

		if (event.shiftKey) {
			if (document.activeElement === firstElement) {
				event.preventDefault();
				lastElement.focus();
			}
		} else {
			if (document.activeElement === lastElement) {
				event.preventDefault();
				firstElement.focus();
			}
		}
	};

	private getFocusableElements(container: HTMLElement): HTMLElement[] {
		const selector = [
			"button:not([disabled])",
			"[href]",
			"input:not([disabled])",
			"select:not([disabled])",
			"textarea:not([disabled])",
			"[tabindex]:not([tabindex='-1'])",
		].join(", ");

		return Array.from(container.querySelectorAll(selector));
	}
}

/**
 * Keyboard navigation helper
 */
export function handleArrowKeyNavigation(
	event: KeyboardEvent,
	items: HTMLElement[],
	currentIndex: number,
	onIndexChange: (index: number) => void
): void {
	let newIndex = currentIndex;

	switch (event.key) {
		case "ArrowDown":
		case "ArrowRight":
			event.preventDefault();
			newIndex = (currentIndex + 1) % items.length;
			break;
		case "ArrowUp":
		case "ArrowLeft":
			event.preventDefault();
			newIndex = currentIndex === 0 ? items.length - 1 : currentIndex - 1;
			break;
		case "Home":
			event.preventDefault();
			newIndex = 0;
			break;
		case "End":
			event.preventDefault();
			newIndex = items.length - 1;
			break;
		default:
			return;
	}

	onIndexChange(newIndex);
	items[newIndex]?.focus();
}
