import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppLayout } from "../components/navigation/AppLayout";
import { Navigation } from "../components/navigation/Navigation";

// Mock all external dependencies
vi.mock("../store", () => ({
	useCurrentPage: vi.fn(() => "dashboard"),
	useUIActions: vi.fn(() => ({ setCurrentPage: vi.fn() })),
	useIsMobile: vi.fn(() => false),
}));

vi.mock("../hooks", () => ({
	useResponsiveNavigation: vi.fn(() => ({ isMobile: false })),
}));

vi.mock("framer-motion", () => ({
	motion: {
		nav: ({ children, ...props }: any) => <nav {...props}>{children}</nav>,
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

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

vi.mock("../../utils", () => ({
	cn: (...classes: string[]) => classes.filter(Boolean).join(" "),
}));

describe("Navigation Integration", () => {
	it("renders navigation with all items", () => {
		render(
			<MemoryRouter>
				<Navigation />
			</MemoryRouter>
		);

		// Check that navigation items are present
		expect(screen.getByText("Dashboard")).toBeInTheDocument();
		expect(screen.getByText("Calendar")).toBeInTheDocument();
		expect(screen.getByText("Tasks")).toBeInTheDocument();
		expect(screen.getByText("Email")).toBeInTheDocument();
		expect(screen.getByText("Teams")).toBeInTheDocument();
		expect(screen.getByText("Classes")).toBeInTheDocument();
	});

	it("renders app layout with navigation", () => {
		render(
			<MemoryRouter>
				<AppLayout>
					<div>Test Content</div>
				</AppLayout>
			</MemoryRouter>
		);

		expect(screen.getByText("Test Content")).toBeInTheDocument();
		expect(screen.getByText("Dashboard")).toBeInTheDocument();
	});

	it("navigation links have correct href attributes", () => {
		render(
			<MemoryRouter>
				<Navigation />
			</MemoryRouter>
		);

		const dashboardLink = screen.getByText("Dashboard").closest("a");
		const calendarLink = screen.getByText("Calendar").closest("a");
		const tasksLink = screen.getByText("Tasks").closest("a");

		expect(dashboardLink).toHaveAttribute("href", "/");
		expect(calendarLink).toHaveAttribute("href", "/calendar");
		expect(tasksLink).toHaveAttribute("href", "/todoist");
	});
});
