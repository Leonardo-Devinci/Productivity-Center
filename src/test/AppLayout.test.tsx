import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { AppLayout } from "../components/navigation/AppLayout";
import { beforeEach } from "node:test";

// Mock the Navigation component
vi.mock("../components/navigation/Navigation", () => ({
	Navigation: () => <nav data-testid="navigation">Navigation</nav>,
}));

// Mock the PageTransition component
vi.mock("../components/navigation/PageTransition", () => ({
	PageTransition: ({ children }: unknown) => (
		<div data-testid="page-transition">{children}</div>
	),
}));

// Mock the store
vi.mock("../store", () => ({
	useIsMobile: vi.fn(() => false),
}));

// Mock cn utility
vi.mock("../../utils", () => ({
	cn: (...classes: string[]) => classes.filter(Boolean).join(" "),
}));

describe("AppLayout", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders navigation and children", () => {
		render(
			<BrowserRouter>
				<AppLayout>
					<div>Test Content</div>
				</AppLayout>
			</BrowserRouter>
		);

		expect(screen.getByTestId("navigation")).toBeInTheDocument();
		expect(screen.getByTestId("page-transition")).toBeInTheDocument();
		expect(screen.getByText("Test Content")).toBeInTheDocument();
	});

	it("applies desktop layout classes when not mobile", () => {
		const { container } = render(
			<BrowserRouter>
				<AppLayout>
					<div>Test Content</div>
				</AppLayout>
			</BrowserRouter>
		);

		const main = container.querySelector("main");
		expect(main?.className).toContain("ml-64");
	});

	it("applies mobile layout classes when mobile", () => {
		vi.doMock("../store", () => ({
			useIsMobile: vi.fn(() => true),
		}));

		const { container } = render(
			<BrowserRouter>
				<AppLayout>
					<div>Test Content</div>
				</AppLayout>
			</BrowserRouter>
		);

		const main = container.querySelector("main");
		expect(main?.className).toContain("pb-20");
	});

	it("applies correct background gradient", () => {
		const { container } = render(
			<BrowserRouter>
				<AppLayout>
					<div>Test Content</div>
				</AppLayout>
			</BrowserRouter>
		);

		const wrapper = container.firstChild as HTMLElement;
		expect(wrapper.className).toContain("min-h-screen");
		expect(wrapper.className).toContain("bg-gradient-to-br");
	});

	it("applies correct padding classes", () => {
		const { container } = render(
			<BrowserRouter>
				<AppLayout>
					<div>Test Content</div>
				</AppLayout>
			</BrowserRouter>
		);

		const contentWrapper = container.querySelector("main > div");
		expect(contentWrapper?.className).toContain("min-h-screen");
		expect(contentWrapper?.className).toContain("p-4");
	});
});
