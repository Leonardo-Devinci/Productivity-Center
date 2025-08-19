/**
 * UntisWidget Component Tests
 */

import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { UntisWidget } from "../components/widgets/UntisWidget";

// Mock the store
vi.mock("../store", () => ({
	useData: vi.fn(),
	useDataActions: vi.fn(),
	useServiceAuth: vi.fn(),
	useServiceLoading: vi.fn(),
	useServiceError: vi.fn(),
	useUIActions: vi.fn(),
	useAuthActions: vi.fn(),
}));

// Mock the UntisService
vi.mock("../services/UntisService");

// Mock Framer Motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock Lucide React icons
vi.mock("lucide-react", () => ({
	BookOpenIcon: () => <div data-testid="book-open-icon" />,
	ClockIcon: () => <div data-testid="clock-icon" />,
	MapPinIcon: () => <div data-testid="map-pin-icon" />,
	AlertCircleIcon: () => <div data-testid="alert-circle-icon" />,
	RefreshCwIcon: () => <div data-testid="refresh-cw-icon" />,
	LogInIcon: () => <div data-testid="log-in-icon" />,
	EyeIcon: () => <div data-testid="eye-icon" />,
	EyeOffIcon: () => <div data-testid="eye-off-icon" />,
}));

// Mock UI components
vi.mock("../components/ui/Card", () => ({
	Card: ({ children, className }: any) => (
		<div data-testid="card" className={className}>
			{children}
		</div>
	),
	CardHeader: ({ children, className }: any) => (
		<div data-testid="card-header" className={className}>
			{children}
		</div>
	),
	CardTitle: ({ children, className }: any) => (
		<div data-testid="card-title" className={className}>
			{children}
		</div>
	),
	CardContent: ({ children }: any) => (
		<div data-testid="card-content">{children}</div>
	),
}));

vi.mock("../components/ui/Button", () => ({
	Button: ({ children, onClick, disabled, variant, size, className }: any) => (
		<button
			onClick={onClick}
			disabled={disabled}
			data-variant={variant}
			data-size={size}
			className={className}
			data-testid="button"
		>
			{children}
		</button>
	),
}));

vi.mock("../components/ui/Input", () => ({
	Input: ({ type, placeholder, value, onChange, ...props }: unknown) => (
		<input
			type={type}
			placeholder={placeholder}
			value={value}
			onChange={onChange}
			data-testid="input"
			{...props}
		/>
	),
}));

describe("UntisWidget", () => {
	beforeEach(async () => {
		const {
			useData,
			useDataActions,
			useServiceAuth,
			useServiceLoading,
			useServiceError,
			useUIActions,
			useAuthActions,
		} = await import("../store");

		useData.mockReturnValue({
			untis: {
				schedule: [],
				lastFetch: null,
			},
		});

		useDataActions.mockReturnValue({
			setUntisData: vi.fn(),
		});

		useUIActions.mockReturnValue({
			setLoading: vi.fn(),
			setError: vi.fn(),
			clearError: vi.fn(),
		});

		useAuthActions.mockReturnValue({
			setServiceAuth: vi.fn(),
		});

		useServiceAuth.mockReturnValue("unauthenticated");
		useServiceLoading.mockReturnValue(false);
		useServiceError.mockReturnValue(undefined);
	});

	it("should render the widget with title", () => {
		render(<UntisWidget />);
		expect(screen.getByText("Class Schedule")).toBeInTheDocument();
	});

	it("should render card structure", () => {
		render(<UntisWidget />);
		expect(screen.getByTestId("card")).toBeInTheDocument();
		expect(screen.getByTestId("card-header")).toBeInTheDocument();
		expect(screen.getByTestId("card-title")).toBeInTheDocument();
		expect(screen.getByTestId("card-content")).toBeInTheDocument();
	});

	it("should render authentication form when not authenticated", () => {
		render(<UntisWidget />);
		expect(
			screen.getByRole("heading", { name: "Connect to WebUntis" })
		).toBeInTheDocument();
	});
});
