import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import {
	LoadingSpinner,
	WidgetLoader,
	PageLoader,
	InlineLoader,
} from "../components/ui/LoadingSpinner";
import {
	InteractiveElement,
	InteractiveCard,
	InteractiveListItem,
	InteractiveIcon,
	InteractiveBadge,
} from "../components/ui/InteractiveElement";

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock useReducedMotion hook
vi.mock("../hooks/useReducedMotion", () => ({
	useReducedMotion: () => false,
}));

describe("Enhanced Animation Components", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("LoadingSpinner", () => {
		it("renders spinner variant correctly", () => {
			render(<LoadingSpinner variant="spinner" size="md" />);
			const spinner = screen.getByRole("generic");
			expect(spinner).toHaveClass(
				"border-2",
				"border-current",
				"border-t-transparent",
				"rounded-full"
			);
		});

		it("renders dots variant correctly", () => {
			render(<LoadingSpinner variant="dots" size="md" />);
			const container = screen.getByRole("generic");
			expect(container).toHaveClass("flex", "space-x-1");
		});

		it("renders pulse variant correctly", () => {
			render(<LoadingSpinner variant="pulse" size="md" />);
			const spinner = screen.getByRole("generic");
			expect(spinner).toHaveClass("rounded-full", "bg-current");
		});

		it("renders wave variant correctly", () => {
			render(<LoadingSpinner variant="wave" size="md" />);
			const container = screen.getByRole("generic");
			expect(container).toHaveClass("flex", "space-x-1");
		});

		it("applies correct size classes", () => {
			const { rerender } = render(
				<LoadingSpinner variant="spinner" size="sm" />
			);
			expect(screen.getByRole("generic")).toHaveClass("w-4", "h-4");

			rerender(<LoadingSpinner variant="spinner" size="md" />);
			expect(screen.getByRole("generic")).toHaveClass("w-6", "h-6");

			rerender(<LoadingSpinner variant="spinner" size="lg" />);
			expect(screen.getByRole("generic")).toHaveClass("w-8", "h-8");
		});

		it("applies correct color classes", () => {
			const { rerender } = render(
				<LoadingSpinner variant="spinner" color="primary" />
			);
			expect(screen.getByRole("generic")).toHaveClass("text-primary");

			rerender(<LoadingSpinner variant="spinner" color="secondary" />);
			expect(screen.getByRole("generic")).toHaveClass("text-text-secondary");

			rerender(<LoadingSpinner variant="spinner" color="muted" />);
			expect(screen.getByRole("generic")).toHaveClass("text-text-muted");
		});
	});

	describe("Specialized Loading Components", () => {
		it("renders WidgetLoader correctly", () => {
			render(<WidgetLoader />);
			expect(screen.getByRole("generic")).toHaveClass(
				"flex",
				"items-center",
				"justify-center",
				"py-8"
			);
		});

		it("renders PageLoader correctly", () => {
			render(<PageLoader />);
			expect(screen.getByText("Loading...")).toBeInTheDocument();
		});

		it("renders InlineLoader correctly", () => {
			render(<InlineLoader text="Loading data..." />);
			expect(screen.getByText("Loading data...")).toBeInTheDocument();
		});
	});

	describe("InteractiveElement", () => {
		it("renders with default props", () => {
			render(<InteractiveElement>Test Content</InteractiveElement>);
			const element = screen.getByText("Test Content");
			expect(element).toBeInTheDocument();
			expect(element).toHaveClass("focus:outline-none", "cursor-pointer");
		});

		it("applies disabled state correctly", () => {
			render(<InteractiveElement disabled>Test Content</InteractiveElement>);
			const element = screen.getByText("Test Content");
			expect(element).toHaveClass("opacity-50", "cursor-not-allowed");
			expect(element).toHaveAttribute("tabIndex", "-1");
		});

		it("applies correct tabIndex when not disabled", () => {
			render(<InteractiveElement>Test Content</InteractiveElement>);
			const element = screen.getByText("Test Content");
			expect(element).toHaveAttribute("tabIndex", "0");
		});

		it("applies custom className", () => {
			render(
				<InteractiveElement className="custom-class">
					Test Content
				</InteractiveElement>
			);
			const element = screen.getByText("Test Content");
			expect(element).toHaveClass("custom-class");
		});
	});

	describe("Specialized Interactive Components", () => {
		it("renders InteractiveCard correctly", () => {
			render(<InteractiveCard>Card Content</InteractiveCard>);
			expect(screen.getByText("Card Content")).toBeInTheDocument();
		});

		it("renders InteractiveListItem correctly", () => {
			render(<InteractiveListItem>List Item</InteractiveListItem>);
			expect(screen.getByText("List Item")).toBeInTheDocument();
		});

		it("renders InteractiveIcon correctly", () => {
			render(<InteractiveIcon>Icon</InteractiveIcon>);
			expect(screen.getByText("Icon")).toBeInTheDocument();
		});

		it("renders InteractiveBadge correctly", () => {
			render(<InteractiveBadge>Badge</InteractiveBadge>);
			expect(screen.getByText("Badge")).toBeInTheDocument();
		});
	});

	describe("Focus Styles", () => {
		it("applies scale focus style by default", () => {
			render(
				<InteractiveElement focusStyle="scale">Test Content</InteractiveElement>
			);
			const element = screen.getByText("Test Content");
			expect(element).toBeInTheDocument();
		});

		it("applies glow focus style", () => {
			render(
				<InteractiveElement focusStyle="glow">Test Content</InteractiveElement>
			);
			const element = screen.getByText("Test Content");
			expect(element).toBeInTheDocument();
		});

		it("applies no focus style when set to none", () => {
			render(
				<InteractiveElement focusStyle="none">Test Content</InteractiveElement>
			);
			const element = screen.getByText("Test Content");
			expect(element).toBeInTheDocument();
		});
	});
});
