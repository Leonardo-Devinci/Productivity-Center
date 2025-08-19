import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { BentoGrid } from "../BentoGrid";
import type { LayoutConfig } from "../../../types/store";

const mockLayout: LayoutConfig = {
	columns: 2,
	gap: 16,
	padding: 24,
};

describe("BentoGrid", () => {
	it("renders children with correct layout styles", () => {
		render(
			<BentoGrid layout={mockLayout}>
				<div data-testid="child-1">Child 1</div>
				<div data-testid="child-2">Child 2</div>
			</BentoGrid>
		);

		expect(screen.getByTestId("child-1")).toBeInTheDocument();
		expect(screen.getByTestId("child-2")).toBeInTheDocument();
	});

	it("applies correct grid template columns based on layout", () => {
		const { container } = render(
			<BentoGrid layout={mockLayout}>
				<div>Child</div>
			</BentoGrid>
		);

		const gridElement = container.querySelector(".grid");
		expect(gridElement).toHaveStyle({
			gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
			gap: "16px",
		});
	});

	it("applies correct padding from layout config", () => {
		const { container } = render(
			<BentoGrid layout={mockLayout}>
				<div>Child</div>
			</BentoGrid>
		);

		const wrapperElement = container.firstChild as HTMLElement;
		expect(wrapperElement).toHaveStyle({
			padding: "24px",
		});
	});

	it("handles different layout configurations", () => {
		const customLayout: LayoutConfig = {
			columns: 3,
			gap: 8,
			padding: 12,
		};

		const { container } = render(
			<BentoGrid layout={customLayout}>
				<div>Child</div>
			</BentoGrid>
		);

		const wrapperElement = container.firstChild as HTMLElement;
		const gridElement = container.querySelector(".grid");

		expect(wrapperElement).toHaveStyle({ padding: "12px" });
		expect(gridElement).toHaveStyle({
			gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
			gap: "8px",
		});
	});

	it("applies custom className", () => {
		const { container } = render(
			<BentoGrid layout={mockLayout} className="custom-class">
				<div>Child</div>
			</BentoGrid>
		);

		expect(container.firstChild).toHaveClass("custom-class");
	});
});
