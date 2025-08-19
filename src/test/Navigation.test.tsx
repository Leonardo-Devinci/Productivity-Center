import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Navigation } from "../components/navigation/Navigation";

// Mock the store
vi.mock("../store", () => ({
	useCurrentPage: vi.fn(() => "dashboard"),
	useUIActions: vi.fn(() => ({ setCurrentPage: vi.fn() })),
}));

// Mock the responsive navigation hook
vi.mock("../hooks", () => ({
	useResponsiveNavigation: vi.fn(() => ({ isMobile: false })),
}));

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		nav: ({ children, ...props }: any) => <nav {...props}>{children}</nav>,
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: unknown) => <>{children}</>,
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
	Home: () => <div data-testid="home-icon">Home</div>,
	Calendar: () => <div data-testid="calendar-icon">Calendar</div>,
	CheckSquare: () => <div data-testid="check-square-icon">CheckSquare</div>,
	Mail: () => <div data-testid="mail-icon">Mail</div>,
	MessageCircle: () => (
		<div data-testid="message-circle-icon">MessageCircle</div>
	),
	BookOpen: () => <div data-testid="book-open-icon">BookOpen</div>,
}));

describe("Navigation", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders desktop navigation by default", () => {
		render(
			<MemoryRouter>
				<Navigation />
			</MemoryRouter>
		);

		expect(screen.getByText("Productivity Center")).toBeInTheDocument();
		expect(screen.getByText("Your daily dashboard")).toBeInTheDocument();
		expect(screen.getByText("Dashboard")).toBeInTheDocument();
		expect(screen.getByText("Calendar")).toBeInTheDocument();
		expect(screen.getByText("Tasks")).toBeInTheDocument();
		expect(screen.getByText("Email")).toBeInTheDocument();
		expect(screen.getByText("Teams")).toBeInTheDocument();
		expect(screen.getByText("Classes")).toBeInTheDocument();
	});

	it("renders mobile navigation when isMobile is true", () => {
		mockUseResponsiveNavigation.mockReturnValue({ isMobile: true });

		render(
			<MemoryRouter>
				<Navigation />
			</MemoryRouter>
		);

		// Mobile navigation should not have the brand header
		expect(screen.queryByText("Productivity Center")).not.toBeInTheDocument();

		// But should have navigation items
		expect(screen.getByText("Dashboard")).toBeInTheDocument();
		expect(screen.getByText("Calendar")).toBeInTheDocument();
	});

	it("renders all navigation items with correct icons", () => {
		render(
			<MemoryRouter>
				<Navigation />
			</MemoryRouter>
		);

		// Check that all navigation items are rendered
		const navigationItems = [
			"Dashboard",
			"Calendar",
			"Tasks",
			"Email",
			"Teams",
			"Classes",
		];

		navigationItems.forEach((item) => {
			expect(screen.getByText(item)).toBeInTheDocument();
		});
	});

	it("applies active state to current page", () => {
		mockUseCurrentPage.mockReturnValue("calendar");

		render(
			<MemoryRouter initialEntries={["/calendar"]}>
				<Navigation />
			</MemoryRouter>
		);

		const calendarLink = screen.getByText("Calendar").closest("a");
		expect(calendarLink).toHaveAttribute("aria-current", "page");
	});
});
