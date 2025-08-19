/**
 * TeamsWidget Component Tests
 * Tests the Teams widget component functionality and user interactions
 */

import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TeamsWidget } from "../components/widgets/TeamsWidget";
import * as store from "../store";
import { serviceRegistry } from "../services/ServiceRegistry";

// Mock the store hooks
vi.mock("../store", () => ({
	useData: vi.fn(),
	useDataActions: vi.fn(),
	useServiceAuth: vi.fn(),
	useServiceLoading: vi.fn(),
	useServiceError: vi.fn(),
}));

// Mock the service registry
vi.mock("../services/ServiceRegistry", () => ({
	serviceRegistry: {
		fetchServiceData: vi.fn(),
		getService: vi.fn(),
	},
}));

// Mock framer-motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock window.open
Object.defineProperty(window, "open", {
	writable: true,
	value: vi.fn(),
});

describe("TeamsWidget", () => {
	const mockSetTeamsData = vi.fn();
	const mockFetchServiceData = vi.fn();
	const mockGetService = vi.fn();
	const mockAuthenticate = vi.fn();

	const defaultStoreState = {
		teams: { messageCount: 0, lastFetch: null },
	};

	beforeEach(() => {
		// Setup store mocks
		vi.mocked(store.useData).mockReturnValue(defaultStoreState);
		vi.mocked(store.useDataActions).mockReturnValue({
			setTeamsData: mockSetTeamsData,
		});
		vi.mocked(store.useServiceAuth).mockReturnValue("unauthenticated");
		vi.mocked(store.useServiceLoading).mockReturnValue(false);
		vi.mocked(store.useServiceError).mockReturnValue(null);

		// Setup service registry mocks
		vi.mocked(serviceRegistry.fetchServiceData).mockImplementation(
			mockFetchServiceData
		);
		vi.mocked(serviceRegistry.getService).mockImplementation(mockGetService);

		mockGetService.mockReturnValue({
			authenticate: mockAuthenticate,
		});

		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	describe("Unauthenticated State", () => {
		it("should render connect prompt when unauthenticated", () => {
			render(<TeamsWidget />);

			expect(screen.getByText("Connect Microsoft Teams")).toBeInTheDocument();
			expect(
				screen.getByText(
					"Sign in to view your Teams messages and conversations"
				)
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "Connect Teams" })
			).toBeInTheDocument();
		});

		it("should trigger authentication when connect button is clicked", async () => {
			render(<TeamsWidget />);

			const connectButton = screen.getByRole("button", {
				name: "Connect Teams",
			});
			fireEvent.click(connectButton);

			expect(mockGetService).toHaveBeenCalledWith("teams");
			expect(mockAuthenticate).toHaveBeenCalled();
		});
	});

	describe("Authenticated State", () => {
		beforeEach(() => {
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
		});

		it("should render loading state initially", () => {
			vi.mocked(store.useServiceLoading).mockReturnValue(true);

			render(<TeamsWidget />);

			expect(screen.getByText("Loading Teams data...")).toBeInTheDocument();
			// Loading spinner doesn't have role="status", just check for the spinner element
			expect(
				screen.getByText("Loading Teams data...").previousElementSibling
			).toHaveClass("animate-spin");
		});

		it("should fetch data on mount when authenticated", async () => {
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 5,
				totalChats: 10,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			await waitFor(() => {
				expect(mockFetchServiceData).toHaveBeenCalledWith("teams");
			});
		});

		it("should display message count when data is loaded", async () => {
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 3, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 3,
				totalChats: 5,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("3")).toBeInTheDocument();
			});

			expect(screen.getByText("Recent Messages")).toBeInTheDocument();
			expect(screen.getByText("Last hour activity")).toBeInTheDocument();
		});

		it("should show notification badge when there are new messages", async () => {
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 5, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 5,
				totalChats: 10,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("5 new")).toBeInTheDocument();
			});
		});

		it("should show 'all caught up' message when no new messages", async () => {
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 0, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 0,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("All caught up!")).toBeInTheDocument();
			});
		});

		it("should handle refresh button click", async () => {
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 2,
				totalChats: 5,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			const refreshButton = screen.getByLabelText("Refresh Teams data");
			fireEvent.click(refreshButton);

			await waitFor(() => {
				expect(mockFetchServiceData).toHaveBeenCalledWith("teams");
				expect(mockSetTeamsData).toHaveBeenCalledWith(2);
			});
		});

		it("should open Teams in new tab when Open Teams button is clicked", async () => {
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 0, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 0,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("Open Teams")).toBeInTheDocument();
			});

			const openTeamsButton = screen.getByText("Open Teams");
			fireEvent.click(openTeamsButton);

			expect(window.open).toHaveBeenCalledWith(
				"https://teams.microsoft.com",
				"_blank",
				"noopener,noreferrer"
			);
		});

		it("should call onNavigate when View Chats button is clicked", async () => {
			const mockOnNavigate = vi.fn();
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 0, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 0,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget onNavigate={mockOnNavigate} />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("View Chats")).toBeInTheDocument();
			});

			const viewChatsButton = screen.getByText("View Chats");
			fireEvent.click(viewChatsButton);

			expect(mockOnNavigate).toHaveBeenCalled();
		});

		it("should disable View Chats button when onNavigate is not provided", async () => {
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
			vi.mocked(store.useServiceLoading).mockReturnValue(false);
			vi.mocked(store.useServiceError).mockReturnValue(null);
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 0, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 0,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("View Chats")).toBeInTheDocument();
			});

			const viewChatsButton = screen.getByRole("button", {
				name: /view chats/i,
			});
			expect(viewChatsButton).toBeDisabled();
		});

		it("should display last refresh time", async () => {
			const lastFetch = new Date("2024-01-01T12:30:00Z");
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 0, lastFetch },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 0,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			// Wait for the component to finish loading and show the updated time
			await waitFor(() => {
				expect(screen.getByText(/Updated/)).toBeInTheDocument();
			});
		});
	});

	describe("Error State", () => {
		beforeEach(() => {
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
			vi.mocked(store.useServiceError).mockReturnValue("Connection failed");
		});

		it("should render error state", () => {
			render(<TeamsWidget />);

			expect(screen.getByText("Connection Error")).toBeInTheDocument();
			expect(
				screen.getByText("Failed to connect to Teams")
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "Try Again" })
			).toBeInTheDocument();
		});

		it("should show rate limit specific error message", () => {
			vi.mocked(store.useServiceError).mockReturnValue(
				"Teams API rate limit exceeded"
			);

			render(<TeamsWidget />);

			expect(
				screen.getByText("Rate limit exceeded. Please try again later.")
			).toBeInTheDocument();
		});

		it("should handle retry button click", async () => {
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 1,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget />);

			const retryButton = screen.getByRole("button", { name: "Try Again" });
			fireEvent.click(retryButton);

			await waitFor(() => {
				expect(mockFetchServiceData).toHaveBeenCalledWith("teams");
			});
		});
	});

	describe("Loading State", () => {
		beforeEach(() => {
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
			vi.mocked(store.useServiceLoading).mockReturnValue(true);
		});

		it("should show loading spinner and disable refresh button", () => {
			render(<TeamsWidget />);

			expect(screen.getByText("Loading Teams data...")).toBeInTheDocument();

			const refreshButton = screen.getByLabelText("Refresh Teams data");
			expect(refreshButton).toBeDisabled();
		});
	});

	describe("Refreshing State", () => {
		beforeEach(() => {
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
		});

		it("should show spinning refresh icon when refreshing", async () => {
			mockFetchServiceData.mockImplementation(
				() => new Promise((resolve) => setTimeout(resolve, 100))
			);

			render(<TeamsWidget />);

			const refreshButton = screen.getByLabelText("Refresh Teams data");
			fireEvent.click(refreshButton);

			// Check that refresh button shows spinning animation
			const refreshIcon = refreshButton.querySelector("svg");
			expect(refreshIcon).toHaveClass("animate-spin");

			// Wait for refresh to complete
			await waitFor(() => {
				expect(refreshIcon).not.toHaveClass("animate-spin");
			});
		});

		it("should prevent multiple simultaneous refreshes", async () => {
			let resolvePromise: (value: any) => void;
			const refreshPromise = new Promise((resolve) => {
				resolvePromise = resolve;
			});
			mockFetchServiceData.mockReturnValue(refreshPromise);

			render(<TeamsWidget />);

			const refreshButton = screen.getByLabelText("Refresh Teams data");

			// Click refresh button multiple times
			fireEvent.click(refreshButton);
			fireEvent.click(refreshButton);
			fireEvent.click(refreshButton);

			// Only one call should be made
			expect(mockFetchServiceData).toHaveBeenCalledTimes(1);

			// Resolve the promise to complete the test
			resolvePromise!({
				unreadMessageCount: 0,
				totalChats: 0,
				recentMessages: [],
			});

			await waitFor(() => {
				expect(mockSetTeamsData).toHaveBeenCalledWith(0);
			});
		});
	});

	describe("Accessibility", () => {
		beforeEach(() => {
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
		});

		it("should have proper ARIA labels", () => {
			render(<TeamsWidget />);

			expect(screen.getByLabelText("Refresh Teams data")).toBeInTheDocument();
		});

		it("should have proper button roles", () => {
			render(<TeamsWidget />);

			const buttons = screen.getAllByRole("button");
			expect(buttons.length).toBeGreaterThan(0);

			buttons.forEach((button) => {
				expect(button).toBeInTheDocument();
			});
		});
	});

	describe("Custom Props", () => {
		it("should apply custom className", () => {
			const { container } = render(
				<TeamsWidget className="custom-teams-widget" />
			);

			expect(container.firstChild).toHaveClass("custom-teams-widget");
		});

		it("should handle onNavigate prop", async () => {
			const mockOnNavigate = vi.fn();
			vi.mocked(store.useServiceAuth).mockReturnValue("authenticated");
			vi.mocked(store.useServiceLoading).mockReturnValue(false);
			vi.mocked(store.useServiceError).mockReturnValue(null);
			vi.mocked(store.useData).mockReturnValue({
				teams: { messageCount: 0, lastFetch: new Date() },
			});

			// Mock fetchServiceData to resolve immediately
			mockFetchServiceData.mockResolvedValue({
				unreadMessageCount: 0,
				totalChats: 3,
				recentMessages: [],
			});

			render(<TeamsWidget onNavigate={mockOnNavigate} />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("View Chats")).toBeInTheDocument();
			});

			// Should enable the View Chats button when onNavigate is provided
			const viewChatsButton = screen.getByRole("button", {
				name: /view chats/i,
			});
			expect(viewChatsButton).not.toBeDisabled();
		});
	});
});
