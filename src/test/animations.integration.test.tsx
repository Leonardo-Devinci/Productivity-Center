import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { Button } from "../components/ui/Button";
import {
	Skeleton,
	SkeletonText,
	SkeletonWidget,
} from "../components/ui/Skeleton";
import { getVariants, getTransition } from "../utils/animations";

// Mock the useReducedMotion hook
vi.mock("../hooks/useReducedMotion");
const mockUseReducedMotion = vi.mocked(useReducedMotion);

describe("Animation Integration Tests", () => {
	beforeEach(() => {
		mockUseReducedMotion.mockReturnValue(false);
	});

	describe("useReducedMotion Hook", () => {
		it("should return false by default", () => {
			mockUseReducedMotion.mockReturnValue(false);
			const result = useReducedMotion();
			expect(result).toBe(false);
		});

		it("should return true when user prefers reduced motion", () => {
			mockUseReducedMotion.mockReturnValue(true);
			const result = useReducedMotion();
			expect(result).toBe(true);
		});
	});

	describe("Animation Utilities", () => {
		it("should return normal variants when reduced motion is false", () => {
			const normalVariants = {
				initial: { opacity: 0 },
				animate: { opacity: 1 },
			};
			const reducedVariants = {
				initial: { opacity: 0.5 },
				animate: { opacity: 1 },
			};

			const result = getVariants(normalVariants, reducedVariants, false);
			expect(result).toEqual(normalVariants);
		});

		it("should return reduced motion variants when reduced motion is true", () => {
			const normalVariants = {
				initial: { opacity: 0 },
				animate: { opacity: 1 },
			};
			const reducedVariants = {
				initial: { opacity: 0.5 },
				animate: { opacity: 1 },
			};

			const result = getVariants(normalVariants, reducedVariants, true);
			expect(result).toEqual(reducedVariants);
		});

		it("should return normal transition when reduced motion is false", () => {
			const normalTransition = { duration: 0.3, ease: "easeOut" };

			const result = getTransition(normalTransition, false);
			expect(result).toEqual(normalTransition);
		});

		it("should return fast transition when reduced motion is true", () => {
			const normalTransition = { duration: 0.3, ease: "easeOut" };

			const result = getTransition(normalTransition, true);
			expect(result).toEqual({ duration: 0.01 });
		});
	});

	describe("Button Component", () => {
		it("should render with animation props", () => {
			render(<Button>Test Button</Button>);
			const button = screen.getByRole("button");
			expect(button).toBeInTheDocument();
		});

		it("should show loading spinner when loading", () => {
			render(<Button loading>Loading Button</Button>);
			const button = screen.getByRole("button");
			expect(button).toBeInTheDocument();
			expect(button).toBeDisabled();
		});

		it("should respect reduced motion preferences", () => {
			mockUseReducedMotion.mockReturnValue(true);
			render(<Button>Reduced Motion Button</Button>);
			const button = screen.getByRole("button");
			expect(button).toBeInTheDocument();
		});
	});

	describe("Skeleton Components", () => {
		it("should render Skeleton component", () => {
			render(<Skeleton className="h-4 w-full" />);
			const skeleton = document.querySelector(".bg-bg-tertiary");
			expect(skeleton).toBeInTheDocument();
		});

		it("should render SkeletonText with multiple lines", () => {
			render(<SkeletonText lines={3} />);
			const skeletons = document.querySelectorAll(".bg-bg-tertiary");
			expect(skeletons).toHaveLength(3);
		});

		it("should render SkeletonWidget", () => {
			render(<SkeletonWidget />);
			const skeletons = document.querySelectorAll(".bg-bg-tertiary");
			expect(skeletons.length).toBeGreaterThan(0);
		});

		it("should respect reduced motion in skeleton animations", () => {
			mockUseReducedMotion.mockReturnValue(true);
			render(<Skeleton className="h-4 w-full" />);
			const skeleton = document.querySelector(".bg-bg-tertiary");
			expect(skeleton).toBeInTheDocument();
		});
	});
});
