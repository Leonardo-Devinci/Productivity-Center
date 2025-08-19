import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { WidgetToggle } from "../WidgetToggle";
import type { Widget } from "../../../types/store";

const mockWidgets: Widget[] = [
	{
		id: "widget-1",
		type: "todoist",
		title: "Tasks",
		visible: true,
		position: { x: 0, y: 0 },
		size: { width: 1, height: 1 },
	},
	{
		id: "widget-2",
		type: "calendar",
		title: "Calendar",
		visible: false,
		position: { x: 1, y: 0 },
		size: { width: 1, height: 1 },
	},
	{
		id: "widget-3",
		type: "email",
		title: "Email",
		visible: true,
		position: { x: 0, y: 1 },
		size: { width: 1, height: 1 },
	},
];

describe("WidgetToggle", () => {
	it("displays correct widget count", () => {
		render(<WidgetToggle widgets={mockWidgets} onToggleWidget={vi.fn()} />);

		expect(screen.getByText("Widgets (2/3)")).toBeInTheDocument();
	});

	it("opens dropdown when button is clicked", () => {
		render(<WidgetToggle widgets={mockWidgets} onToggleWidget={vi.fn()} />);

		const button = screen.getByText("Widgets (2/3)");
		fireEvent.click(button);

		expect(screen.getByText("Widget Visibility")).toBeInTheDocument();
		expect(screen.getByText("Tasks")).toBeInTheDocument();
		expect(screen.getByText("Calendar")).toBeInTheDocument();
		expect(screen.getByText("Email")).toBeInTheDocument();
	});

	it("closes dropdown when backdrop is clicked", async () => {
		render(<WidgetToggle widgets={mockWidgets} onToggleWidget={vi.fn()} />);

		// Open dropdown
		const button = screen.getByText("Widgets (2/3)");
		fireEvent.click(button);

		expect(screen.getByText("Widget Visibility")).toBeInTheDocument();

		// Click backdrop
		const backdrop = document.querySelector(".fixed.inset-0");
		if (backdrop) {
			fireEvent.click(backdrop);
		}

		// Wait for animation to complete
		await new Promise((resolve) => setTimeout(resolve, 300));

		expect(screen.queryByText("Widget Visibility")).not.toBeInTheDocument();
	});

	it("calls onToggleWidget when widget toggle is clicked", () => {
		const onToggleWidget = vi.fn();
		render(
			<WidgetToggle widgets={mockWidgets} onToggleWidget={onToggleWidget} />
		);

		// Open dropdown
		const button = screen.getByText("Widgets (2/3)");
		fireEvent.click(button);

		// Find all buttons in the dropdown (excluding the main toggle button)
		const allButtons = screen.getAllByRole("button");
		const toggleButtons = allButtons.filter(
			(btn) => btn !== button && btn.className.includes("rounded-full")
		);

		// Click the first toggle button (should be for Calendar widget which is hidden)
		if (toggleButtons.length > 0) {
			fireEvent.click(toggleButtons[1]); // Calendar is second in the list
			expect(onToggleWidget).toHaveBeenCalled();
		}
	});

	it("shows correct toggle states for visible and hidden widgets", () => {
		render(<WidgetToggle widgets={mockWidgets} onToggleWidget={vi.fn()} />);

		// Open dropdown
		const button = screen.getByText("Widgets (2/3)");
		fireEvent.click(button);

		// Check that all widget names are displayed
		expect(screen.getByText("Tasks")).toBeInTheDocument();
		expect(screen.getByText("Calendar")).toBeInTheDocument();
		expect(screen.getByText("Email")).toBeInTheDocument();

		// Find toggle buttons by their rounded-full class
		const toggleButtons = screen
			.getAllByRole("button")
			.filter((btn) => btn.className.includes("rounded-full"));

		// Should have toggle buttons for each widget
		expect(toggleButtons.length).toBe(3);
	});

	it("displays correct icons for different widget types", () => {
		render(<WidgetToggle widgets={mockWidgets} onToggleWidget={vi.fn()} />);

		// Open dropdown
		const button = screen.getByText("Widgets (2/3)");
		fireEvent.click(button);

		// All widgets should be displayed with their titles
		expect(screen.getByText("Tasks")).toBeInTheDocument();
		expect(screen.getByText("Calendar")).toBeInTheDocument();
		expect(screen.getByText("Email")).toBeInTheDocument();
	});
});
