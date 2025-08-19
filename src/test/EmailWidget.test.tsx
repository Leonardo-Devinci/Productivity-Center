/**
 * EmailWidget Tests
 * Tests for the email widget component with Gmail and Proton Mail integration
 */

import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmailWidget } from "../components/widgets/EmailWidget";

// Create stable mock functions
const mockSetEmailData = vi.fn();

// Mock the store hooks with stable return values
vi.mock("../../store", () => ({
	useData: vi.fn(() => ({
		email: { gmail: 0, proton: 0, lastFetch: null },
	})),
	useDataActions: vi.fn(() => ({
		setEmailData: mockSetEmailData,
	})),
	useServiceAuth: vi.fn(() => "unauthenticated"),
	useServiceLoading: vi.fn(() => false),
	useServiceError: vi.fn(() => null),
}));

// Mock the service registry
const mockServiceRegistry = {
	fetchServiceData: vi.fn(),
	getService: vi.fn(),
};

vi.mock("../../services/ServiceRegistry", () => ({
	serviceRegistry: mockServiceRegistry,
}));

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock Card components
vi.mock("../ui/Card", () => ({
	Card: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	CardHeader: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	CardTitle: ({ children, ...props }: any) => <h3 {...props}>{children}</h3>,
	CardContent: ({ children, ...props }: any) => (
		<div {...props}>{children}</div>
	),
}));

// Mock localStorage
const mockLocalStorage = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
};

Object.defineProperty(window, "localStorage", {
	value: mockLocalStorage,
});

// Mock window.open
const mockWindowOpen = vi.fn();
Object.defineProperty(window, "open", {
	value: mockWindowOpen,
});

describe("EmailWidget", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockLocalStorage.getItem.mockReturnValue(null);
	});

	describe("Basic Rendering", () => {
		it("should render email widget with title", () => {
			render(<EmailWidget />);
			expect(screen.getByText("Email")).toBeInTheDocument();
		});

		it("should render Gmail and Proton Mail sections", () => {
			render(<EmailWidget />);
			expect(screen.getByText("Gmail")).toBeInTheDocument();
			expect(screen.getByText("Proton Mail")).toBeInTheDocument();
		});

		it("should show connect button when Gmail is not authenticated", () => {
			render(<EmailWidget />);
			expect(screen.getByText("Not connected")).toBeInTheDocument();
			expect(screen.getByText("Connect")).toBeInTheDocument();
		});
	});

	describe("Gmail Integration", () => {
		it("should handle Gmail authentication", () => {
			const mockGmailService = {
				authenticate: vi.fn(),
			};

			mockServiceRegistry.getService.mockReturnValue(mockGmailService);

			render(<EmailWidget />);

			const connectButton = screen.getByText("Connect");
			fireEvent.click(connectButton);

			expect(mockServiceRegistry.getService).toHaveBeenCalledWith("gmail");
			expect(mockGmailService.authenticate).toHaveBeenCalled();
		});
	});

	describe("Proton Mail Integration", () => {
		it("should open Proton Mail in new tab", () => {
			render(<EmailWidget />);

			const externalLinkButton = screen.getByLabelText("Open Proton Mail");
			fireEvent.click(externalLinkButton);

			expect(mockWindowOpen).toHaveBeenCalledWith(
				"https://mail.proton.me",
				"_blank",
				"noopener,noreferrer"
			);
		});
	});

	describe("Accessibility", () => {
		it("should have proper ARIA labels", () => {
			render(<EmailWidget />);
			expect(screen.getByLabelText("Refresh Gmail")).toBeInTheDocument();
		});

		it("should have proper button roles", () => {
			render(<EmailWidget />);
			const connectButton = screen.getByRole("button", { name: "Connect" });
			expect(connectButton).toBeInTheDocument();
		});
	});
});
