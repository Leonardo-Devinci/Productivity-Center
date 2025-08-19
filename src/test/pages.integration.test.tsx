import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import {
	CalendarPage,
	TodoistPage,
	EmailPage,
	TeamsPage,
	UntisPage,
} from "../components/pages";

// Mock the store
vi.mock("../store", () => ({
	useData: vi.fn(() => ({
		calendar: { events: [], lastFetch: null },
		todoist: { tasks: [], lastFetch: null },
		email: { gmail: 0, proton: 0, lastFetch: null },
		teams: { messageCount: 0, lastFetch: null },
		untis: { schedule: [], lastFetch: null },
	})),
	useServiceLoading: vi.fn(() => false),
	useServiceError: vi.fn(() => null),
}));

// Mock react-calendar
vi.mock("react-calendar", () => ({
	default: ({ value, onChange, tileContent, tileClassName }: any) => (
		<div data-testid="react-calendar">
			<div>Selected: {value?.toDateString()}</div>
			<button onClick={() => onChange(new Date())}>Select Date</button>
		</div>
	),
}));

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock UI components
vi.mock("../components/ui", () => ({
	Card: ({ children, className }: any) => (
		<div className={className}>{children}</div>
	),
	Button: ({ children, onClick, variant, size, className }: any) => (
		<button onClick={onClick} className={`${variant} ${size} ${className}`}>
			{children}
		</button>
	),
}));

const renderWithRouter = (component: React.ReactElement) => {
	return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe("Service Pages Integration", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("CalendarPage", () => {
		it("renders calendar page with month view", () => {
			renderWithRouter(<CalendarPage />);

			expect(screen.getByText("Calendar")).toBeInTheDocument();
			expect(
				screen.getByText("View your upcoming events and schedule")
			).toBeInTheDocument();
			expect(screen.getByText("Month View")).toBeInTheDocument();
			expect(screen.getByTestId("react-calendar")).toBeInTheDocument();
		});

		it("renders quick actions", () => {
			renderWithRouter(<CalendarPage />);

			expect(screen.getByText("Quick Actions")).toBeInTheDocument();
			expect(screen.getByText("Open Google Calendar")).toBeInTheDocument();
		});
	});

	describe("TodoistPage", () => {
		it("renders todoist page with filtering options", () => {
			renderWithRouter(<TodoistPage />);

			expect(screen.getByText("Tasks")).toBeInTheDocument();
			expect(
				screen.getByText("Manage your Todoist tasks and projects")
			).toBeInTheDocument();
			expect(screen.getByText("Filter & Sort Tasks")).toBeInTheDocument();
		});

		it("renders filter buttons", () => {
			renderWithRouter(<TodoistPage />);

			expect(screen.getByText("All Tasks")).toBeInTheDocument();
			expect(screen.getByText("Today")).toBeInTheDocument();
			expect(screen.getByText("Overdue")).toBeInTheDocument();
			expect(screen.getByText("Upcoming")).toBeInTheDocument();
			expect(screen.getByText("High Priority")).toBeInTheDocument();
		});

		it("renders sort options", () => {
			renderWithRouter(<TodoistPage />);

			expect(screen.getByText("Due Date")).toBeInTheDocument();
			expect(screen.getByText("Priority")).toBeInTheDocument();
			expect(screen.getByText("Alphabetical")).toBeInTheDocument();
		});
	});

	describe("EmailPage", () => {
		it("renders email page with account sections", () => {
			renderWithRouter(<EmailPage />);

			expect(screen.getByText("Email")).toBeInTheDocument();
			expect(
				screen.getByText("Quick access to your email accounts")
			).toBeInTheDocument();
			expect(screen.getByText("Gmail")).toBeInTheDocument();
			expect(screen.getByText("Proton Mail")).toBeInTheDocument();
		});

		it("renders external link buttons", () => {
			renderWithRouter(<EmailPage />);

			expect(screen.getByText("Open Gmail")).toBeInTheDocument();
			expect(screen.getByText("Open Proton Mail")).toBeInTheDocument();
		});
	});

	describe("TeamsPage", () => {
		it("renders teams page with status information", () => {
			renderWithRouter(<TeamsPage />);

			expect(screen.getByText("Microsoft Teams")).toBeInTheDocument();
			expect(
				screen.getByText("Stay connected with your team communications")
			).toBeInTheDocument();
			expect(screen.getByText("Unread Messages")).toBeInTheDocument();
			expect(screen.getByText("Teams Status")).toBeInTheDocument();
		});

		it("renders external link to Teams", () => {
			renderWithRouter(<TeamsPage />);

			expect(screen.getByText("Open Microsoft Teams")).toBeInTheDocument();
		});
	});

	describe("UntisPage", () => {
		it("renders untis page with schedule views", () => {
			renderWithRouter(<UntisPage />);

			expect(screen.getByText("Class Schedule")).toBeInTheDocument();
			expect(
				screen.getByText("View your Untis timetable and homework")
			).toBeInTheDocument();
			expect(screen.getByText("Schedule View")).toBeInTheDocument();
		});

		it("renders view toggle buttons", () => {
			renderWithRouter(<UntisPage />);

			expect(screen.getByText("Today")).toBeInTheDocument();
			expect(screen.getByText("Week View")).toBeInTheDocument();
		});

		it("renders homework overview section", () => {
			renderWithRouter(<UntisPage />);

			expect(screen.getByText("Homework Overview")).toBeInTheDocument();
		});
	});
});
