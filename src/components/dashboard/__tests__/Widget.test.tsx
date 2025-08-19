import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Widget } from "../Widget";
import type { Widget as WidgetType } from "../../../types/store";

const mockWidget: WidgetType = {
	id: "test-widget",
	type: "todoist",
	title: "Test Widget",
	visible: true,
	position: { x: 0, y: 0 },
	size: { width: 1, height: 1 },
	refreshInterval: 300000,
};

describe("Widget", () => {
	it("renders widget with title and content", () => {
		render(
			<Widget widget={mockWidget}>
				<div>Test Content</div>
			</Widget>
		);

		expect(screen.getByText("Test Widget")).toBeInTheDocument();
		expect(screen.getByText("Test Content")).toBeInTheDocument();
	});

	it("does not render when widget is not visible", () => {
		const hiddenWidget = { ...mockWidget, visible: false };
		const { container } = render(
			<Widget widget={hiddenWidget}>
				<div>Test Content</div>
			</Widget>
		);

		expect(container.firstChild).toBeNull();
	});

	it("shows loading state", () => {
		render(
			<Widget widget={mockWidget} loading={true}>
				<div>Test Content</div>
			</Widget>
		);

		expect(screen.getByText("Test Widget")).toBeInTheDocument();
		// Loading animation should be present
		expect(screen.queryByText("Test Content")).not.toBeInTheDocument();
	});

	it("shows error state with retry button", () => {
		const onRefresh = vi.fn();
		render(
			<Widget widget={mockWidget} error="Test error" onRefresh={onRefresh}>
				<div>Test Content</div>
			</Widget>
		);

		expect(screen.getByText("Test error")).toBeInTheDocument();
		expect(screen.getByText("Try Again")).toBeInTheDocument();
		expect(screen.queryByText("Test Content")).not.toBeInTheDocument();

		fireEvent.click(screen.getByText("Try Again"));
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});

	it("calls onRefresh when refresh button is clicked", () => {
		const onRefresh = vi.fn();
		render(
			<Widget widget={mockWidget} onRefresh={onRefresh}>
				<div>Test Content</div>
			</Widget>
		);

		// Hover to show controls
		const widget = screen.getByText("Test Widget").closest(".group");
		fireEvent.mouseEnter(widget!);

		const refreshButton = screen.getByTitle("Refresh");
		fireEvent.click(refreshButton);

		expect(onRefresh).toHaveBeenCalledTimes(1);
	});

	it("calls onToggleVisibility when hide button is clicked", () => {
		const onToggleVisibility = vi.fn();
		render(
			<Widget widget={mockWidget} onToggleVisibility={onToggleVisibility}>
				<div>Test Content</div>
			</Widget>
		);

		// Hover to show controls
		const widget = screen.getByText("Test Widget").closest(".group");
		fireEvent.mouseEnter(widget!);

		const hideButton = screen.getByTitle("Hide widget");
		fireEvent.click(hideButton);

		expect(onToggleVisibility).toHaveBeenCalledWith(false);
	});

	it("applies correct grid positioning styles", () => {
		const largeWidget = {
			...mockWidget,
			size: { width: 2, height: 2 },
		};

		const { container } = render(
			<Widget widget={largeWidget}>
				<div>Test Content</div>
			</Widget>
		);

		const widgetElement = container.firstChild as HTMLElement;
		expect(widgetElement.style.gridColumn).toBe("span 2");
		expect(widgetElement.style.gridRow).toBe("span 2");
	});
});
