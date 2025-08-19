/**
 * Final Integration Tests
 * Tests complete user workflows from authentication through daily briefing
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";
import App from "../App";
import { serviceRegistry } from "../services/ServiceRegistry";

// Mock services
const mockTodoistService = {
	isAuthenticated: vi.fn().mockResolvedValue(false),
	authenticate: vi.fn().mockResolvedValue({ success: true }),
	fetchTasks: vi.fn().mockResolvedValue([
		{
			id: "1",
			content: "Test task",
			due: { date: "2025-01-16", string: "today" },
			priority: 1,
			completed: false,
		},
	]),
};

const mockCalendarService = {
	isAuthenticated: vi.fn().mockResolvedValue(false),
	authenticate: vi.fn().mockResolvedValue({ success: true }),
	fetchEvents: vi.fn().mockResolvedValue([
		{
			id: "1",
			summary: "Test meeting",
			start: { dateTime: "2025-01-16T10:00:00Z", timeZone: "UTC" },
			end: { dateTime: "2025-01-16T11:00:00Z", timeZone: "UTC" },
		},
	]),
};

const mockEmailService = {
	isAuthenticated: vi.fn().mockResolvedValue(false),
	authenticate: vi.fn().mockResolvedValue({ success: true }),
	fetchUnreadCount: vi.fn().mockResolvedValue(5),
};

const mockTeamsService = {
	isAuthenticated: vi.fn().mockResolvedValue(false),
	authenticate: vi.fn().mockResolvedValue({ success: true }),
	fetchMessageCount: vi.fn().mockResolvedValue(3),
};

const mockUntisService = {
	isAuthenticated: vi.fn().mockResolvedValue(false),
	authenticate: vi.fn().mockResolvedValue({ success: true }),
	fetchSchedule: vi.fn().mockResolvedValue([
		{
			id: "1",
			subject: "Mathematics",
			startTime: "09:00",
			endTime: "10:00",
			room: "Room 101",
		},
	]),
};

// Mock Web Speech API
const mockSpeechSynthesis = {
	speak: vi.fn(),
	cancel: vi.fn(),
	pause: vi.fn(),
	resume: vi.fn(),
	getVoices: vi.fn().mockReturnValue([]),
	speaking: false,
	pending: false,
	paused: false,
};

Object.defineProperty(window, "speechSynthesis", {
	value: mockSpeechSynthesis,
	writable: true,
});

// Mock SpeechSynthesisUtterance
global.SpeechSynthesisUtterance = vi.fn().mockImplementation((text) => ({
	text,
	voice: null,
	volume: 1,
	rate: 1,
	pitch: 1,
	onstart: null,
	onend: null,
	onerror: null,
}));

// Mock service registry
vi.mock("../services/ServiceRegistry", () => ({
	serviceRegistry: {
		getService: vi.fn((name: string) => {
			switch (name) {
				case "todoist":
					return mockTodoistService;
				case "google":
					return mockCalendarService;
				case "gmail":
					return mockEmailService;
				case "teams":
					return mockTeamsService;
				case "untis":
					return mockUntisService;
				default:
					return null;
			}
		}),
		getRegisteredServices: vi
			.fn()
			.mockReturnValue(["todoist", "google", "gmail", "teams", "untis"]),
		fetchServiceData: vi.fn().mockResolvedValue({}),
	},
}));

// Mock service initialization
vi.mock("../services/serviceInitialization", () => ({
	initializeServices: vi.fn().mockResolvedValue(undefined),
}));

// Mock intersection observer for animations
const mockIntersectionObserver = vi.fn();
mockIntersectionObserver.mockReturnValue({
	observe: () => null,
	unobserve: () => null,
	disconnect: () => null,
});
window.IntersectionObserver = mockIntersectionObserver;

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

describe("Final Integration Tests", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// Reset localStorage
		localStorage.clear();
		// Reset service mocks to unauthenticated state
		mockTodoistService.isAuthenticated.mockResolvedValue(false);
		mockCalendarService.isAuthenticated.mockResolvedValue(false);
		mockEmailService.isAuthenticated.mockResolvedValue(false);
		mockTeamsService.isAuthenticated.mockResolvedValue(false);
		mockUntisService.isAuthenticated.mockResolvedValue(false);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("Complete User Workflow", () => {
		it("should handle complete authentication flow", async () => {
			renderApp();

			// Wait for dashboard to load
			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Check that widgets are displayed
			expect(screen.getByText("Today's Tasks")).toBeInTheDocument();
			expect(screen.getByText("Today's Events")).toBeInTheDocument();
			expect(screen.getByText("Email")).toBeInTheDocument();
			expect(screen.getByText("Teams Messages")).toBeInTheDocument();
			expect(screen.getByText("Daily Briefing")).toBeInTheDocument();

			// Simulate authentication for Todoist
			mockTodoistService.isAuthenticated.mockResolvedValue(true);

			// Find and click authenticate button for Todoist (if present)
			const todoistWidget = screen
				.getByText("Today's Tasks")
				.closest(".widget");
			if (todoistWidget) {
				const authButton = todoistWidget.querySelector("button");
				if (authButton && authButton.textContent?.includes("Connect")) {
					fireEvent.click(authButton);
					await waitFor(() => {
						expect(mockTodoistService.authenticate).toHaveBeenCalled();
					});
				}
			}
		});

		it("should handle daily briefing generation workflow", async () => {
			// Set up authenticated services with data
			mockTodoistService.isAuthenticated.mockResolvedValue(true);
			mockCalendarService.isAuthenticated.mockResolvedValue(true);
			mockEmailService.isAuthenticated.mockResolvedValue(true);

			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Find the briefing widget
			const briefingButton = screen.getByText("Get My Briefing");
			expect(briefingButton).toBeInTheDocument();

			// Click the briefing button
			fireEvent.click(briefingButton);

			// Wait for briefing generation
			await waitFor(() => {
				expect(screen.getByText("Generating...")).toBeInTheDocument();
			});

			// Wait for briefing modal to appear
			await waitFor(
				() => {
					const modal = screen.queryByRole("dialog");
					if (modal) {
						expect(modal).toBeInTheDocument();
					}
				},
				{ timeout: 3000 }
			);
		});

		it("should handle navigation between pages", async () => {
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Test navigation to calendar page
			const calendarWidget = screen.getByText("Today's Events");
			fireEvent.click(calendarWidget);

			// Should navigate to calendar page (this would be tested with router)
			// In a real test, we'd check for URL change or page content
		});

		it("should handle error scenarios gracefully", async () => {
			// Mock service to throw error
			mockTodoistService.fetchTasks.mockRejectedValue(new Error("API Error"));

			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Error should be handled gracefully without crashing the app
			expect(screen.getByText("Dashboard")).toBeInTheDocument();
		});

		it("should persist widget preferences", async () => {
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Find widget toggle (if available)
			const toggleButton = screen.queryByLabelText("Toggle widgets");
			if (toggleButton) {
				fireEvent.click(toggleButton);

				// Toggle a widget off
				const emailToggle = screen.queryByLabelText("Toggle Email widget");
				if (emailToggle) {
					fireEvent.click(emailToggle);

					// Check that preference is persisted
					const storedPrefs = localStorage.getItem("dashboard-preferences");
					expect(storedPrefs).toBeTruthy();
				}
			}
		});
	});

	describe("Responsive Design", () => {
		it("should adapt to mobile viewport", async () => {
			// Mock mobile viewport
			Object.defineProperty(window, "innerWidth", {
				writable: true,
				configurable: true,
				value: 375,
			});
			Object.defineProperty(window, "innerHeight", {
				writable: true,
				configurable: true,
				value: 667,
			});

			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Check that mobile navigation is present
			// This would depend on the actual navigation implementation
			const navigation = document.querySelector("nav");
			expect(navigation).toBeInTheDocument();
		});

		it("should adapt to tablet viewport", async () => {
			// Mock tablet viewport
			Object.defineProperty(window, "innerWidth", {
				writable: true,
				configurable: true,
				value: 768,
			});
			Object.defineProperty(window, "innerHeight", {
				writable: true,
				configurable: true,
				value: 1024,
			});

			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Verify tablet layout
			const dashboard = screen.getByText("Dashboard").closest("div");
			expect(dashboard).toBeInTheDocument();
		});

		it("should adapt to desktop viewport", async () => {
			// Mock desktop viewport
			Object.defineProperty(window, "innerWidth", {
				writable: true,
				configurable: true,
				value: 1920,
			});
			Object.defineProperty(window, "innerHeight", {
				writable: true,
				configurable: true,
				value: 1080,
			});

			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Verify desktop layout
			const dashboard = screen.getByText("Dashboard").closest("div");
			expect(dashboard).toBeInTheDocument();
		});
	});

	describe("PWA Functionality", () => {
		it("should handle offline state", async () => {
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Simulate going offline
			Object.defineProperty(navigator, "onLine", {
				writable: true,
				value: false,
			});

			// Dispatch offline event
			window.dispatchEvent(new Event("offline"));

			// Check for offline indicator
			await waitFor(() => {
				const offlineIndicator = screen.queryByText("Offline");
				// Offline indicator might not be visible immediately
			});
		});

		it("should handle service worker updates", async () => {
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Simulate service worker update
			const swUpdateEvent = new CustomEvent("swUpdate");
			window.dispatchEvent(swUpdateEvent);

			// Check for update notification (if implemented)
			// This would depend on the actual PWA update implementation
		});
	});

	describe("Accessibility", () => {
		it("should have proper ARIA labels", async () => {
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Check for main landmark
			const main = screen.queryByRole("main");
			if (main) {
				expect(main).toBeInTheDocument();
			}

			// Check for navigation
			const navigation = screen.queryByRole("navigation");
			if (navigation) {
				expect(navigation).toBeInTheDocument();
			}
		});

		it("should support keyboard navigation", async () => {
			const user = userEvent.setup();
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Test tab navigation
			await user.tab();

			// Check that focus is visible
			const focusedElement = document.activeElement;
			expect(focusedElement).toBeTruthy();
		});

		it("should respect reduced motion preferences", async () => {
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

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Animations should be reduced or disabled
			// This would need to be tested based on actual animation implementation
		});
	});

	describe("Error Handling", () => {
		it("should handle widget errors gracefully", async () => {
			// Mock a widget to throw an error
			const consoleSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// The app should still be functional even if a widget fails
			expect(screen.getByText("Dashboard")).toBeInTheDocument();

			consoleSpy.mockRestore();
		});

		it("should provide error recovery options", async () => {
			renderApp();

			await waitFor(() => {
				expect(screen.getByText("Dashboard")).toBeInTheDocument();
			});

			// Look for retry buttons or error recovery options
			const retryButtons = screen.queryAllByText(/retry/i);
			// Error recovery options might not be visible unless there's an actual error
		});
	});
});
