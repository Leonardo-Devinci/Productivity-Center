import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import {
	OfflineIndicator,
	OfflineIndicatorCompact,
} from "@/components/ui/OfflineIndicator";

// Mock the useOffline hook
const mockUseOffline = vi.fn();
vi.mock("@/hooks/useOffline", () => ({
	useOffline: mockUseOffline,
}));

// Mock Framer Motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => children,
}));

describe("OfflineIndicator", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("should not render when online", () => {
		mockUseOffline.mockReturnValue({
			isOffline: false,
			queueLength: 0,
			lastOnline: new Date(),
			connectionType: "4g",
		});

		const { container } = render(<OfflineIndicator />);
		expect(container.firstChild).toBeNull();
	});

	it("should render when offline", () => {
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 0,
			lastOnline: new Date(Date.now() - 60000), // 1 minute ago
			connectionType: "4g",
		});

		render(<OfflineIndicator />);
		expect(screen.getByText("You're offline")).toBeInTheDocument();
	});

	it("should show queue length when requests are queued", () => {
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 3,
			lastOnline: new Date(),
			connectionType: "4g",
		});

		render(<OfflineIndicator />);
		expect(screen.getByText("3 queued")).toBeInTheDocument();
	});

	it("should show details when showDetails is true", () => {
		const lastOnline = new Date(Date.now() - 120000); // 2 minutes ago
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 2,
			lastOnline,
			connectionType: "3g",
		});

		render(<OfflineIndicator showDetails={true} />);

		expect(screen.getByText("Last online:")).toBeInTheDocument();
		expect(screen.getByText("2m ago")).toBeInTheDocument();
		expect(screen.getByText("Connection:")).toBeInTheDocument();
		expect(screen.getByText("3g")).toBeInTheDocument();
		expect(screen.getByText("Pending requests:")).toBeInTheDocument();
		expect(screen.getByText("2")).toBeInTheDocument();
	});

	it("should format last online time correctly", () => {
		const testCases = [
			{ offset: 30000, expected: "Just now" }, // 30 seconds
			{ offset: 120000, expected: "2m ago" }, // 2 minutes
			{ offset: 3600000, expected: "1h ago" }, // 1 hour
			{ offset: 86400000, expected: "1d ago" }, // 1 day
		];

		testCases.forEach(({ offset, expected }) => {
			mockUseOffline.mockReturnValue({
				isOffline: true,
				queueLength: 0,
				lastOnline: new Date(Date.now() - offset),
				connectionType: "4g",
			});

			const { rerender } = render(<OfflineIndicator showDetails={true} />);
			expect(screen.getByText(expected)).toBeInTheDocument();
			rerender(<div />); // Clear for next test
		});
	});

	it("should handle null lastOnline", () => {
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 0,
			lastOnline: null,
			connectionType: "4g",
		});

		render(<OfflineIndicator showDetails={true} />);
		expect(screen.getByText("Unknown")).toBeInTheDocument();
	});
});

describe("OfflineIndicatorCompact", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("should not render when online", () => {
		mockUseOffline.mockReturnValue({
			isOffline: false,
			queueLength: 0,
		});

		const { container } = render(<OfflineIndicatorCompact />);
		expect(container.firstChild).toBeNull();
	});

	it("should render compact version when offline", () => {
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 0,
		});

		render(<OfflineIndicatorCompact />);
		expect(screen.getByText("Offline")).toBeInTheDocument();
	});

	it("should show queue count badge when requests are queued", () => {
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 5,
		});

		render(<OfflineIndicatorCompact />);
		expect(screen.getByText("Offline")).toBeInTheDocument();
		expect(screen.getByText("5")).toBeInTheDocument();
	});

	it("should apply custom className", () => {
		mockUseOffline.mockReturnValue({
			isOffline: true,
			queueLength: 0,
		});

		const { container } = render(
			<OfflineIndicatorCompact className="custom-class" />
		);
		expect(container.firstChild).toHaveClass("custom-class");
	});
});
