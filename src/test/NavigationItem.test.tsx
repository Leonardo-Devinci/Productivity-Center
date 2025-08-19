import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { NavigationItem } from "../components/navigation/NavigationItem";
import type { NavigationItem as NavigationItemType } from "../types/store";

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
	Home: ({ size }: { size?: number }) => (
		<div data-testid="home-icon" data-size={size}>
			Home
		</div>
	),
	Calendar: ({ size }: { size?: number }) => (
		<div data-testid="calendar-icon" data-size={size}>
			Calendar
		</div>
	),
}));

// Mock cn utility
vi.mock("../../utils", () => ({
	cn: (...classes: string[]) => classes.filter(Boolean).join(" "),
}));

const mockNavigationItem: NavigationItemType = {
	id: "dashboard",
	label: "Dashboard",
	icon: "Home",
	path: "/",
};

describe("NavigationItem", () => {
	it("renders navigation item with correct content", () => {
		render(
			<BrowserRouter>
				<NavigationItem
					item={mockNavigationItem}
					isActive={false}
					isMobile={false}
				/>
			</BrowserRouter>
		);

		expect(screen.getByText("Dashboard")).toBeInTheDocument();
		expect(screen.getByTestId("home-icon")).toBeInTheDocument();

		const link = screen.getByRole("link");
		expect(link).toHaveAttribute("href", "/");
	});

	it("applies active styles when isActive is true", () => {
		render(
			<BrowserRouter>
				<NavigationItem
					item={mockNavigationItem}
					isActive={true}
					isMobile={false}
				/>
			</BrowserRouter>
		);

		const link = screen.getByRole("link");
		expect(link).toHaveAttribute("aria-current", "page");
	});

	it("applies mobile styles when isMobile is true", () => {
		render(
			<BrowserRouter>
				<NavigationItem
					item={mockNavigationItem}
					isActive={false}
					isMobile={true}
				/>
			</BrowserRouter>
		);

		// Check that mobile icon size is used
		const icon = screen.getByTestId("home-icon");
		expect(icon).toHaveAttribute("data-size", "20");
	});

	it("uses desktop icon size when isMobile is false", () => {
		render(
			<BrowserRouter>
				<NavigationItem
					item={mockNavigationItem}
					isActive={false}
					isMobile={false}
				/>
			</BrowserRouter>
		);

		const icon = screen.getByTestId("home-icon");
		expect(icon).toHaveAttribute("data-size", "18");
	});

	it("calls onClick when provided", () => {
		const mockOnClick = vi.fn();

		render(
			<BrowserRouter>
				<NavigationItem
					item={mockNavigationItem}
					isActive={false}
					isMobile={false}
					onClick={mockOnClick}
				/>
			</BrowserRouter>
		);

		const link = screen.getByRole("link");
		fireEvent.click(link);

		expect(mockOnClick).toHaveBeenCalledTimes(1);
	});

	it("renders active indicator when active", () => {
		const { container } = render(
			<BrowserRouter>
				<NavigationItem
					item={mockNavigationItem}
					isActive={true}
					isMobile={false}
				/>
			</BrowserRouter>
		);

		// Check for active indicator element
		const activeIndicator = container.querySelector(".bg-blue-500");
		expect(activeIndicator).toBeInTheDocument();
	});
});
