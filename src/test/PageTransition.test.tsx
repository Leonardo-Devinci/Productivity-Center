import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PageTransition } from "../components/navigation/PageTransition";

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe("PageTransition", () => {
	it("renders children with transition wrapper", () => {
		render(
			<MemoryRouter>
				<PageTransition>
					<div>Test Content</div>
				</PageTransition>
			</MemoryRouter>
		);

		expect(screen.getByText("Test Content")).toBeInTheDocument();
	});

	it("applies correct CSS classes", () => {
		const { container } = render(
			<MemoryRouter>
				<PageTransition>
					<div>Test Content</div>
				</PageTransition>
			</MemoryRouter>
		);

		const wrapper = container.firstChild as HTMLElement;
		expect(wrapper).toHaveClass("w-full", "h-full");
	});

	it("renders different content when location changes", () => {
		const { rerender } = render(
			<MemoryRouter initialEntries={["/"]}>
				<PageTransition>
					<div>Dashboard Content</div>
				</PageTransition>
			</MemoryRouter>
		);

		expect(screen.getByText("Dashboard Content")).toBeInTheDocument();

		rerender(
			<MemoryRouter initialEntries={["/calendar"]}>
				<PageTransition>
					<div>Calendar Content</div>
				</PageTransition>
			</MemoryRouter>
		);

		expect(screen.getByText("Calendar Content")).toBeInTheDocument();
	});
});
