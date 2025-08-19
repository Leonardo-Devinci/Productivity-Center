/**
 * CalendarWidget Component Tests
 * Tests the Google Calendar widget component functionality
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CalendarWidget } from "../components/widgets/CalendarWidget";
import {
	useData,
	useDataActions,
	useServiceAuth,
	useServiceLoading,
	useServiceError,
} from "../store";
import { serviceRegistry } from "../services/ServiceRegistry";
import type { CalendarEvent } from "../types/store";

// Mock the store hooks
vi.mock("../store", () => ({
	useData: vi.fn(),
	useDataActions: vi.fn(),
	useServiceAuth: vi.fn(),
	useServiceLoading: vi.fn(),
	useServiceError: vi.fn(),
}));

// Mock the service registry
vi.mock("../services/ServiceRegistry", () => ({
	serviceRegistry: {
		fetchServiceData: vi.fn(),
		getService: vi.fn(),
	},
}));

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
		button: ({ children, ...props }: any) => (
			<button {...props}>{children}</button>
		),
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe("CalendarWidget", () => {
	const mockSetCalendarData = vi.fn();
	const mockOnNavigate = vi.fn();
	const mockOnEventClick = vi.fn();

	const mockCalendarEvents: CalendarEvent[] = [
		{
			id: "event1",
			summary: "Team Meeting",
			start: {
				dateTime: "2024-01-15T10:00:00Z",
				timeZone: "UTC",
			},
			end: {
				dateTime: "2024-01-15T11:00:00Z",
				timeZone: "UTC",
			},
			location: "Conference Room A",
		},
		{
			id: "event2",
			summary: "Lunch Break",
			start: {
				dateTime: "2024-01-15T12:00:00Z",
				timeZone: "UTC",
			},
			end: {
				dateTime: "2024-01-15T13:00:00Z",
				timeZone: "UTC",
			},
		},
		{
			id: "event3",
			summary: "All Day Event",
			start: {
				dateTime: "2024-01-15T00:00:00Z",
				timeZone: "UTC",
			},
			end: {
				dateTime: "2024-01-15T23:59:59Z",
				timeZone: "UTC",
			},
		},
	];

	beforeEach(() => {
		// Default mock implementations
		(useData as Mock).mockReturnValue({
			calendar: { events: [], lastFetch: null },
		});

		(useDataActions as Mock).mockReturnValue({
			setCalendarData: mockSetCalendarData,
		});

		(useServiceAuth as Mock).mockReturnValue("unauthenticated");
		(useServiceLoading as Mock).mockReturnValue(false);
		(useServiceError as Mock).mockReturnValue(null);

		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describe("Unauthenticated State", () => {
		it("should show connect account prompt when unauthenticated", () => {
			render(<CalendarWidget />);

			expect(screen.getByText("Connect Google Calendar")).toBeInTheDocument();
			expect(
				screen.getByText("Sign in to view your events")
			).toBeInTheDocument();
			expect(screen.getByText("Connect Account")).toBeInTheDocument();
		});

		it("should trigger authentication when connect button is clicked", () => {
			const mockService = {
				authenticate: vi.fn(),
			};
			(serviceRegistry.getService as Mock).mockReturnValue(mockService);

			render(<CalendarWidget />);

			const connectButton = screen.getByText("Connect Account");
			fireEvent.click(connectButton);

			expect(serviceRegistry.getService).toHaveBeenCalledWith(
				"google-calendar"
			);
			expect(mockService.authenticate).toHaveBeenCalled();
		});
	});

	describe("Loading State", () => {
		it("should show loading spinner when loading", () => {
			(useServiceLoading as Mock).mockReturnValue(true);
			(useServiceAuth as Mock).mockReturnValue("authenticated");

			render(<CalendarWidget />);

			expect(screen.getByText("Loading events...")).toBeInTheDocument();
			// Check for loading spinner by class instead of role
			expect(document.querySelector(".animate-spin")).toBeInTheDocument();
		});
	});

	describe("Error State", () => {
		it("should show error message when there's an error", () => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useServiceError as Mock).mockReturnValue(
				"Failed to fetch calendar data"
			);

			render(<CalendarWidget />);

			expect(screen.getByText("Connection Error")).toBeInTheDocument();
			expect(
				screen.getByText("Failed to fetch calendar data")
			).toBeInTheDocument();
			expect(screen.getByText("Try Again")).toBeInTheDocument();
		});

		it("should trigger refresh when try again button is clicked", async () => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useServiceError as Mock).mockReturnValue("Network error");
			(serviceRegistry.fetchServiceData as Mock).mockResolvedValue({
				events: mockCalendarEvents,
			});

			render(<CalendarWidget />);

			const tryAgainButton = screen.getByText("Try Again");
			fireEvent.click(tryAgainButton);

			await waitFor(() => {
				expect(serviceRegistry.fetchServiceData).toHaveBeenCalledWith(
					"google-calendar"
				);
			});
		});
	});

	describe("Authenticated State with Events", () => {
		beforeEach(() => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: mockCalendarEvents, lastFetch: new Date() },
			});
		});

		it("should display calendar events", () => {
			render(<CalendarWidget />);

			expect(screen.getByText("Team Meeting")).toBeInTheDocument();
			expect(screen.getByText("Lunch Break")).toBeInTheDocument();
			expect(screen.getByText("All Day Event")).toBeInTheDocument();
		});

		it("should show event times correctly", () => {
			render(<CalendarWidget />);

			// Regular events should show time range (24-hour format)
			expect(screen.getByText("10:00 - 11:00")).toBeInTheDocument();
			expect(screen.getByText("12:00 - 13:00")).toBeInTheDocument();

			// All-day events should show "All day"
			expect(screen.getByText("All day")).toBeInTheDocument();
		});

		it("should show event location when available", () => {
			render(<CalendarWidget />);

			expect(screen.getByText("Conference Room A")).toBeInTheDocument();
		});

		it("should show event count in header", () => {
			render(<CalendarWidget />);

			expect(screen.getByText("3 total")).toBeInTheDocument();
		});

		it("should call onEventClick when event is clicked", () => {
			render(<CalendarWidget onEventClick={mockOnEventClick} />);

			const eventElement = screen.getByText("Team Meeting").closest("div");
			fireEvent.click(eventElement!);

			expect(mockOnEventClick).toHaveBeenCalledWith("event1");
		});

		it("should show view more button when there are more than 5 events", () => {
			const manyEvents = Array.from({ length: 7 }, (_, i) => ({
				id: `event${i}`,
				summary: `Event ${i}`,
				start: {
					dateTime: `2024-01-15T${10 + i}:00:00Z`,
					timeZone: "UTC",
				},
				end: {
					dateTime: `2024-01-15T${11 + i}:00:00Z`,
					timeZone: "UTC",
				},
			}));

			(useData as Mock).mockReturnValue({
				calendar: { events: manyEvents, lastFetch: new Date() },
			});

			render(<CalendarWidget onNavigate={mockOnNavigate} />);

			expect(screen.getByText("View 2 more events")).toBeInTheDocument();

			const viewMoreButton = screen.getByText("View 2 more events");
			fireEvent.click(viewMoreButton);

			expect(mockOnNavigate).toHaveBeenCalled();
		});
	});

	describe("Empty State", () => {
		it("should show no events message when authenticated but no events", async () => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useServiceLoading as Mock).mockReturnValue(false);
			(useServiceError as Mock).mockReturnValue(null);
			(useData as Mock).mockReturnValue({
				calendar: { events: [], lastFetch: new Date() },
			});

			// Mock the service registry to return empty events
			(serviceRegistry.fetchServiceData as Mock).mockResolvedValue({
				events: [],
			});

			render(<CalendarWidget />);

			// Wait for the refresh to complete
			await waitFor(() => {
				expect(screen.getByText("No events today")).toBeInTheDocument();
			});

			expect(screen.getByText("Enjoy your free day!")).toBeInTheDocument();
		});
	});

	describe("Event Status Indicators", () => {
		it("should show current event indicator", () => {
			// Mock current time to be during the first event
			const mockDate = new Date("2024-01-15T10:30:00Z");
			vi.setSystemTime(mockDate);

			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: mockCalendarEvents, lastFetch: new Date() },
			});

			render(<CalendarWidget />);

			// Use getAllByText since multiple events might be "Now"
			const nowIndicators = screen.getAllByText("Now");
			expect(nowIndicators.length).toBeGreaterThan(0);

			vi.useRealTimers();
		});

		it("should show upcoming event indicator", () => {
			// Mock current time to be 15 minutes before the first event
			const mockDate = new Date("2024-01-15T09:45:00Z");
			vi.setSystemTime(mockDate);

			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: mockCalendarEvents, lastFetch: new Date() },
			});

			render(<CalendarWidget />);

			expect(screen.getByText("Soon")).toBeInTheDocument();

			vi.useRealTimers();
		});
	});

	describe("Refresh Functionality", () => {
		it("should refresh data when refresh button is clicked", async () => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: mockCalendarEvents, lastFetch: new Date() },
			});

			(serviceRegistry.fetchServiceData as Mock).mockResolvedValue({
				events: mockCalendarEvents,
			});

			render(<CalendarWidget />);

			const refreshButton = screen.getByLabelText("Refresh events");
			fireEvent.click(refreshButton);

			await waitFor(() => {
				expect(serviceRegistry.fetchServiceData).toHaveBeenCalledWith(
					"google-calendar"
				);
				expect(mockSetCalendarData).toHaveBeenCalledWith(mockCalendarEvents);
			});
		});

		it("should handle refresh errors gracefully", async () => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: mockCalendarEvents, lastFetch: new Date() },
			});

			(serviceRegistry.fetchServiceData as Mock).mockRejectedValue(
				new Error("Network error")
			);

			const consoleSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			render(<CalendarWidget />);

			const refreshButton = screen.getByLabelText("Refresh events");
			fireEvent.click(refreshButton);

			await waitFor(() => {
				expect(consoleSpy).toHaveBeenCalledWith(
					"Failed to refresh Google Calendar data:",
					expect.any(Error)
				);
			});

			consoleSpy.mockRestore();
		});
	});

	describe("Navigation", () => {
		it("should call onNavigate when external link button is clicked", () => {
			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: mockCalendarEvents, lastFetch: new Date() },
			});

			render(<CalendarWidget onNavigate={mockOnNavigate} />);

			const navButton = screen.getByLabelText("View calendar");
			fireEvent.click(navButton);

			expect(mockOnNavigate).toHaveBeenCalled();
		});
	});

	describe("Event Duration Calculation", () => {
		it("should calculate and display event duration", () => {
			const eventWithDuration = {
				id: "duration-test",
				summary: "2 Hour Meeting",
				start: {
					dateTime: "2024-01-15T10:00:00Z",
					timeZone: "UTC",
				},
				end: {
					dateTime: "2024-01-15T12:00:00Z",
					timeZone: "UTC",
				},
			};

			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: [eventWithDuration], lastFetch: new Date() },
			});

			render(<CalendarWidget />);

			expect(screen.getByText("2h")).toBeInTheDocument();
		});

		it("should handle mixed hour and minute durations", () => {
			const eventWithMixedDuration = {
				id: "mixed-duration-test",
				summary: "1.5 Hour Meeting",
				start: {
					dateTime: "2024-01-15T10:00:00Z",
					timeZone: "UTC",
				},
				end: {
					dateTime: "2024-01-15T11:30:00Z",
					timeZone: "UTC",
				},
			};

			(useServiceAuth as Mock).mockReturnValue("authenticated");
			(useData as Mock).mockReturnValue({
				calendar: { events: [eventWithMixedDuration], lastFetch: new Date() },
			});

			render(<CalendarWidget />);

			expect(screen.getByText("1h 30m")).toBeInTheDocument();
		});
	});
});
