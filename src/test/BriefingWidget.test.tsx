/**
 * BriefingWidget Tests
 * Tests for the briefing widget component
 */

import React from "react";
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BriefingWidget } from "../components/widgets/BriefingWidget";
import type { Widget as WidgetType } from "../types/store";

// Mock Framer Motion
vi.mock("framer-motion", () => ({
	motion: {
		button: ({ children, ...props }: any) => (
			<button {...props}>{children}</button>
		),
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
}));

// Mock Heroicons
vi.mock("@heroicons/react/24/outline", () => ({
	SpeakerWaveIcon: () => <div data-testid="speaker-wave-icon" />,
	SparklesIcon: () => <div data-testid="sparkles-icon" />,
	ClockIcon: () => <div data-testid="clock-icon" />,
	ExclamationTriangleIcon: () => (
		<div data-testid="exclamation-triangle-icon" />
	),
}));

// Mock Widget component
vi.mock("../components/dashboard/Widget", () => ({
	Widget: ({ children, widget, onRefresh }: any) => (
		<div data-testid="widget" data-widget-title={widget.title}>
			{children}
		</div>
	),
}));

// Mock BriefingModal
vi.mock("../components/BriefingModal", () => ({
	BriefingModal: ({ isOpen, briefing, onClose }: unknown) =>
		isOpen ? (
			<div data-testid="briefing-modal">
				<button onClick={onClose}>Close Modal</button>
				<div>{briefing?.content}</div>
			</div>
		) : null,
}));

// Mock store hooks
const mockSetBriefingModal = vi.fn();
const mockData = {
	todoist: { tasks: [], lastFetch: null },
	calendar: { events: [], lastFetch: null },
	email: { gmail: 0, proton: 0, lastFetch: null },
	teams: { messageCount: 0, lastFetch: null },
	untis: { schedule: [], lastFetch: null },
};

vi.mock("../store", () => ({
	useData: () => mockData,
	useUIActions: () => ({
		setBriefingModal: mockSetBriefingModal,
	}),
}));

// Mock BriefingService
vi.mock("../services/BriefingService", () => ({
	briefingService: {
		generateBriefing: vi.fn(),
		generateFallbackBriefing: vi.fn(),
	},
}));

describe("BriefingWidget", () => {
	const mockWidget: WidgetType = {
		id: "briefing",
		type: "briefing",
		title: "Daily Briefing",
		visible: true,
		position: { x: 0, y: 0 },
		size: { width: 2, height: 2 },
	};

	const defaultProps = {
		widget: mockWidget,
		onRefresh: vi.fn(),
	};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2024-01-15T10:30:00Z"));

		// Reset mock data
		Object.assign(mockData, {
			todoist: { tasks: [], lastFetch: null },
			calendar: { events: [], lastFetch: null },
			email: { gmail: 0, proton: 0, lastFetch: null },
			teams: { messageCount: 0, lastFetch: null },
			untis: { schedule: [], lastFetch: null },
		});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("Rendering", () => {
		it("should render widget with briefing button", () => {
			render(<BriefingWidget {...defaultProps} />);

			expect(screen.getByTestId("widget")).toBeInTheDocument();
			expect(screen.getByText("Get My Briefing")).toBeInTheDocument();
			expect(screen.getByTestId("speaker-wave-icon")).toBeInTheDocument();
		});

		it("should show limited data status when no data available", () => {
			render(<BriefingWidget {...defaultProps} />);

			expect(screen.getByText("Limited data available")).toBeInTheDocument();
			expect(
				screen.getByTestId("exclamation-triangle-icon")
			).toBeInTheDocument();
		});

		it("should show ready status when data is available", () => {
			// Add some mock data
			mockData.todoist.tasks = [
				{ id: "1", content: "Test task", priority: 1, completed: false },
			];

			render(<BriefingWidget {...defaultProps} />);

			expect(
				screen.getByText("Ready to generate briefing")
			).toBeInTheDocument();
			expect(screen.getByTestId("sparkles-icon")).toBeInTheDocument();
		});

		it("should display data summary", () => {
			// Add mock data
			mockData.todoist.tasks = [
				{ id: "1", content: "Task 1", priority: 1, completed: false },
				{ id: "2", content: "Task 2", priority: 1, completed: false },
			];
			mockData.calendar.events = [
				{
					id: "1",
					summary: "Meeting",
					start: { dateTime: "2024-01-15T11:00:00Z", timeZone: "UTC" },
					end: { dateTime: "2024-01-15T12:00:00Z", timeZone: "UTC" },
				},
			];
			mockData.email.gmail = 5;
			mockData.email.proton = 2;
			mockData.teams.messageCount = 3;

			render(<BriefingWidget {...defaultProps} />);

			expect(screen.getByText("Tasks:")).toBeInTheDocument();
			expect(screen.getByText("2")).toBeInTheDocument(); // Task count
			expect(screen.getByText("Events:")).toBeInTheDocument();
			expect(screen.getByText("1")).toBeInTheDocument(); // Event count
			expect(screen.getByText("Emails:")).toBeInTheDocument();
			expect(screen.getByText("7")).toBeInTheDocument(); // Total email count
			expect(screen.getByText("Teams:")).toBeInTheDocument();
			expect(screen.getByText("3")).toBeInTheDocument(); // Teams count
		});
	});

	describe("Briefing Generation", () => {
		it("should generate briefing with data when available", async () => {
			// Add mock data
			mockData.todoist.tasks = [
				{ id: "1", content: "Test task", priority: 1, completed: false },
			];

			const mockBriefing = {
				content: "Good morning! You have 1 task for today.",
				summary: {
					totalTasks: 1,
					totalEvents: 0,
					totalEmails: 0,
					totalTeamsMessages: 0,
					totalClasses: 0,
				},
				generatedAt: new Date(),
			};

			const { briefingService } = await import("../services/BriefingService");
			vi.mocked(briefingService.generateBriefing).mockReturnValue(mockBriefing);

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(briefingService.generateBriefing).toHaveBeenCalledWith(
					expect.objectContaining({
						tasks: mockData.todoist.tasks,
						events: mockData.calendar.events,
						emailCounts: mockData.email,
						teamsMessages: mockData.teams.messageCount,
						classSchedule: mockData.untis.schedule,
					}),
					expect.objectContaining({
						includeGreeting: true,
						timeFormat: "12h",
						personalName: "there",
					})
				);
			});

			expect(mockSetBriefingModal).toHaveBeenCalledWith(
				true,
				mockBriefing.content,
				false
			);
		});

		it("should generate fallback briefing when no data available", async () => {
			const mockFallbackBriefing = {
				content: "Good morning! Your dashboard is still loading.",
				summary: {
					totalTasks: 0,
					totalEvents: 0,
					totalEmails: 0,
					totalTeamsMessages: 0,
					totalClasses: 0,
				},
				generatedAt: new Date(),
			};

			mockBriefingService.generateFallbackBriefing.mockReturnValue(
				mockFallbackBriefing
			);

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(
					mockBriefingService.generateFallbackBriefing
				).toHaveBeenCalledWith("there");
			});

			expect(mockSetBriefingModal).toHaveBeenCalledWith(
				true,
				mockFallbackBriefing.content,
				false
			);
		});

		it("should show loading state during generation", async () => {
			// Make the service take some time
			mockBriefingService.generateBriefing.mockImplementation(() => {
				return new Promise((resolve) => {
					setTimeout(
						() =>
							resolve({
								content: "Test briefing",
								summary: {
									totalTasks: 0,
									totalEvents: 0,
									totalEmails: 0,
									totalTeamsMessages: 0,
									totalClasses: 0,
								},
								generatedAt: new Date(),
							}),
						100
					);
				});
			});

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			// Should show loading state
			expect(screen.getByText("Generating...")).toBeInTheDocument();
			expect(briefingButton).toBeDisabled();

			// Wait for completion
			await waitFor(() => {
				expect(screen.getByText("Get My Briefing")).toBeInTheDocument();
			});
		});

		it("should handle generation errors gracefully", async () => {
			mockBriefingService.generateBriefing.mockImplementation(() => {
				throw new Error("Generation failed");
			});

			const consoleSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(consoleSpy).toHaveBeenCalledWith(
					"Failed to generate briefing:",
					expect.any(Error)
				);
			});

			// Should return to normal state
			expect(screen.getByText("Get My Briefing")).toBeInTheDocument();
			expect(briefingButton).not.toBeDisabled();

			consoleSpy.mockRestore();
		});
	});

	describe("Modal Integration", () => {
		it("should open modal after generating briefing", async () => {
			const mockBriefing = {
				content: "Test briefing content",
				summary: {
					totalTasks: 0,
					totalEvents: 0,
					totalEmails: 0,
					totalTeamsMessages: 0,
					totalClasses: 0,
				},
				generatedAt: new Date(),
			};

			mockBriefingService.generateFallbackBriefing.mockReturnValue(
				mockBriefing
			);

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(screen.getByTestId("briefing-modal")).toBeInTheDocument();
				expect(screen.getByText("Test briefing content")).toBeInTheDocument();
			});
		});

		it("should close modal when close button is clicked", async () => {
			const mockBriefing = {
				content: "Test briefing content",
				summary: {
					totalTasks: 0,
					totalEvents: 0,
					totalEmails: 0,
					totalTeamsMessages: 0,
					totalClasses: 0,
				},
				generatedAt: new Date(),
			};

			mockBriefingService.generateFallbackBriefing.mockReturnValue(
				mockBriefing
			);

			render(<BriefingWidget {...defaultProps} />);

			// Generate briefing to open modal
			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(screen.getByTestId("briefing-modal")).toBeInTheDocument();
			});

			// Close modal
			const closeButton = screen.getByText("Close Modal");
			fireEvent.click(closeButton);

			expect(screen.queryByTestId("briefing-modal")).not.toBeInTheDocument();
			expect(mockSetBriefingModal).toHaveBeenCalledWith(false);
		});
	});

	describe("Time Tracking", () => {
		it("should show time since last briefing", async () => {
			const mockBriefing = {
				content: "Test briefing",
				summary: {
					totalTasks: 0,
					totalEvents: 0,
					totalEmails: 0,
					totalTeamsMessages: 0,
					totalClasses: 0,
				},
				generatedAt: new Date(),
			};

			mockBriefingService.generateFallbackBriefing.mockReturnValue(
				mockBriefing
			);

			render(<BriefingWidget {...defaultProps} />);

			// Generate first briefing
			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(screen.getByText("Last briefing: Just now")).toBeInTheDocument();
			});

			// Advance time
			vi.advanceTimersByTime(5 * 60 * 1000); // 5 minutes

			// Re-render to update time display
			render(<BriefingWidget {...defaultProps} />);

			expect(screen.getByText("Last briefing: 5m ago")).toBeInTheDocument();
		});

		it("should show briefing statistics after generation", async () => {
			const mockBriefing = {
				content: "Test briefing",
				summary: {
					totalTasks: 2,
					totalEvents: 1,
					totalEmails: 3,
					totalTeamsMessages: 1,
					totalClasses: 1,
				},
				generatedAt: new Date(),
			};

			mockBriefingService.generateFallbackBriefing.mockReturnValue(
				mockBriefing
			);

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			await waitFor(() => {
				expect(screen.getByText("Last briefing: 8 items")).toBeInTheDocument();
			});
		});
	});

	describe("Data Detection", () => {
		it("should detect data from any service", () => {
			// Test with tasks
			mockData.todoist.tasks = [
				{ id: "1", content: "Task", priority: 1, completed: false },
			];

			render(<BriefingWidget {...defaultProps} />);
			expect(
				screen.getByText("Ready to generate briefing")
			).toBeInTheDocument();

			// Reset and test with events
			mockData.todoist.tasks = [];
			mockData.calendar.events = [
				{
					id: "1",
					summary: "Event",
					start: { dateTime: "2024-01-15T11:00:00Z", timeZone: "UTC" },
					end: { dateTime: "2024-01-15T12:00:00Z", timeZone: "UTC" },
				},
			];

			render(<BriefingWidget {...defaultProps} />);
			expect(
				screen.getByText("Ready to generate briefing")
			).toBeInTheDocument();

			// Reset and test with emails
			mockData.calendar.events = [];
			mockData.email.gmail = 1;

			render(<BriefingWidget {...defaultProps} />);
			expect(
				screen.getByText("Ready to generate briefing")
			).toBeInTheDocument();
		});

		it("should show limited data when no services have data", () => {
			// Ensure all data is empty
			Object.assign(mockData, {
				todoist: { tasks: [], lastFetch: null },
				calendar: { events: [], lastFetch: null },
				email: { gmail: 0, proton: 0, lastFetch: null },
				teams: { messageCount: 0, lastFetch: null },
				untis: { schedule: [], lastFetch: null },
			});

			render(<BriefingWidget {...defaultProps} />);
			expect(screen.getByText("Limited data available")).toBeInTheDocument();
		});
	});

	describe("Accessibility", () => {
		it("should have accessible button", () => {
			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			expect(briefingButton).toBeInTheDocument();
			expect(briefingButton.tagName).toBe("BUTTON");
		});

		it("should disable button during loading", async () => {
			mockBriefingService.generateFallbackBriefing.mockImplementation(() => {
				return new Promise((resolve) => setTimeout(resolve, 100));
			});

			render(<BriefingWidget {...defaultProps} />);

			const briefingButton = screen.getByText("Get My Briefing");
			fireEvent.click(briefingButton);

			expect(briefingButton).toBeDisabled();
		});
	});
});
