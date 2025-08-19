/**
 * Integration tests for TodoistWidget component
 * Tests component rendering, user interactions, and service integration
 */

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi, Mock } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TodoistWidget } from "../components/widgets/TodoistWidget";
import {
	useData,
	useDataActions,
	useServiceAuth,
	useServiceLoading,
	useServiceError,
} from "../store";
import { serviceRegistry } from "../services/ServiceRegistry";
import type { Task } from "../types/store";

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

// Mock framer-motion to avoid animation issues in tests
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
		button: ({ children, ...props }: any) => (
			<button {...props}>{children}</button>
		),
	},
	AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe("TodoistWidget", () => {
	const mockTasks: Task[] = [
		{
			id: "1",
			content: "Complete project proposal",
			priority: 3,
			completed: false,
			due: {
				date: "2024-01-15",
				string: "Today",
			},
		},
		{
			id: "2",
			content: "Review code changes",
			priority: 2,
			completed: false,
			due: {
				date: "2024-01-15",
				datetime: "2024-01-15T14:00:00Z",
				string: "Today at 2:00 PM",
			},
		},
		{
			id: "3",
			content: "Send weekly report",
			priority: 1,
			completed: true,
			due: {
				date: "2024-01-15",
				string: "Today",
			},
		},
	];

	const mockDataActions = {
		setTodoistData: vi.fn(),
	};

	const mockTodoistService = {
		authenticate: vi.fn(),
		completeTask: vi.fn(),
	};

	beforeEach(() => {
		// Reset all mocks
		vi.clearAllMocks();

		// Default mock implementations
		(useData as Mock).mockReturnValue({
			todoist: {
				tasks: mockTasks,
				lastFetch: new Date(),
			},
		});

		(useDataActions as Mock).mockReturnValue(mockDataActions);
		(useServiceAuth as Mock).mockReturnValue("authenticated");
		(useServiceLoading as Mock).mockReturnValue(false);
		(useServiceError as Mock).mockReturnValue(null);

		(serviceRegistry.getService as Mock).mockReturnValue(mockTodoistService);
		(serviceRegistry.fetchServiceData as Mock).mockResolvedValue({
			tasks: mockTasks,
			totalCount: 3,
			completedToday: 1,
		});
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	describe("Rendering", () => {
		it("should render widget with tasks when authenticated", () => {
			render(<TodoistWidget />);

			expect(screen.getByText("Today's Tasks")).toBeInTheDocument();
			expect(screen.getByText("Complete project proposal")).toBeInTheDocument();
			expect(screen.getByText("Review code changes")).toBeInTheDocument();

			// Completed task should not be visible in active tasks
			expect(screen.queryByText("Send weekly report")).not.toBeInTheDocument();
		});

		it("should show task count in actions", () => {
			render(<TodoistWidget />);

			expect(screen.getByText("1/3 completed")).toBeInTheDocument();
		});

		it("should display priority indicators", () => {
			render(<TodoistWidget />);

			// High priority task should show priority indicator
			expect(screen.getByText("High")).toBeInTheDocument();
			// Medium priority task should show priority indicator
			expect(screen.getByText("Medium")).toBeInTheDocument();
		});

		it("should display due times for tasks with datetime", () => {
			render(<TodoistWidget />);

			expect(screen.getByText("14:00")).toBeInTheDocument();
		});

		it("should limit displayed tasks to 5", () => {
			const manyTasks = Array.from({ length: 10 }, (_, i) => ({
				id: `task-${i}`,
				content: `Task ${i + 1}`,
				priority: 1,
				completed: false,
			}));

			(useData as Mock).mockReturnValue({
				todoist: {
					tasks: manyTasks,
					lastFetch: new Date(),
				},
			});

			render(<TodoistWidget />);

			// Should show first 5 tasks
			expect(screen.getByText("Task 1")).toBeInTheDocument();
			expect(screen.getByText("Task 5")).toBeInTheDocument();

			// Should show "View more" button
			expect(screen.getByText("View 5 more tasks")).toBeInTheDocument();
		});
	});

	describe("Authentication States", () => {
		it("should show connect prompt when unauthenticated", () => {
			(useServiceAuth as Mock).mockReturnValue("unauthenticated");

			render(<TodoistWidget />);

			expect(screen.getByText("Connect Todoist")).toBeInTheDocument();
			expect(
				screen.getByText("Sign in to view your tasks")
			).toBeInTheDocument();
			expect(screen.getByText("Connect Account")).toBeInTheDocument();
		});

		it("should handle connect button click", async () => {
			(useServiceAuth as Mock).mockReturnValue("unauthenticated");

			render(<TodoistWidget />);

			const connectButton = screen.getByText("Connect Account");
			fireEvent.click(connectButton);

			expect(mockTodoistService.authenticate).toHaveBeenCalled();
		});

		it("should show loading state", () => {
			(useServiceLoading as Mock).mockReturnValue(true);

			render(<TodoistWidget />);

			expect(screen.getByText("Loading tasks...")).toBeInTheDocument();
		});

		it("should show error state", () => {
			(useServiceError as Mock).mockReturnValue("Failed to fetch tasks");

			render(<TodoistWidget />);

			expect(screen.getByText("Connection Error")).toBeInTheDocument();
			expect(screen.getByText("Failed to fetch tasks")).toBeInTheDocument();
			expect(screen.getByLabelText("Try again")).toBeInTheDocument();
		});
	});

	describe("Task Interactions", () => {
		it("should handle task completion", async () => {
			mockTodoistService.completeTask.mockResolvedValue(true);

			render(<TodoistWidget />);

			// Find the first task's checkbox button (skip the refresh button)
			const buttons = screen.getAllByRole("button");
			const taskCheckbox = buttons.find((button) =>
				button.querySelector('svg[class*="lucide-circle"]')
			);

			expect(taskCheckbox).toBeDefined();
			fireEvent.click(taskCheckbox!);

			await waitFor(() => {
				expect(mockTodoistService.completeTask).toHaveBeenCalledWith("1");
			});

			expect(mockDataActions.setTodoistData).toHaveBeenCalledWith(
				expect.arrayContaining([
					expect.objectContaining({
						id: "1",
						completed: true,
					}),
				])
			);
		});

		it("should handle task click", () => {
			const mockOnTaskClick = vi.fn();
			render(<TodoistWidget onTaskClick={mockOnTaskClick} />);

			const taskElement = screen
				.getByText("Complete project proposal")
				.closest("div");
			fireEvent.click(taskElement!);

			expect(mockOnTaskClick).toHaveBeenCalledWith("1");
		});

		it("should not allow completing already completed tasks", () => {
			const completedTask: Task = {
				id: "4",
				content: "Already completed task",
				priority: 1,
				completed: true,
			};

			(useData as Mock).mockReturnValue({
				todoist: {
					tasks: [completedTask],
					lastFetch: new Date(),
				},
			});

			render(<TodoistWidget />);

			// Should show empty state since completed tasks are filtered out
			expect(screen.getByText("All caught up!")).toBeInTheDocument();
		});
	});

	describe("Refresh Functionality", () => {
		it("should handle refresh button click", async () => {
			render(<TodoistWidget />);

			const refreshButton = screen.getByLabelText("Refresh tasks");
			fireEvent.click(refreshButton);

			await waitFor(() => {
				expect(serviceRegistry.fetchServiceData).toHaveBeenCalledWith(
					"todoist"
				);
			});

			expect(mockDataActions.setTodoistData).toHaveBeenCalledWith(mockTasks);
		});

		it("should show refreshing state", async () => {
			// Mock a delayed response
			(serviceRegistry.fetchServiceData as Mock).mockImplementation(
				() =>
					new Promise((resolve) =>
						setTimeout(() => resolve({ tasks: mockTasks }), 100)
					)
			);

			render(<TodoistWidget />);

			const refreshButton = screen.getByLabelText("Refresh tasks");
			fireEvent.click(refreshButton);

			// Should show loading state during refresh
			expect(screen.getByText("Loading tasks...")).toBeInTheDocument();
		});

		it("should handle refresh error", async () => {
			const consoleError = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});
			(serviceRegistry.fetchServiceData as Mock).mockRejectedValue(
				new Error("Refresh failed")
			);

			render(<TodoistWidget />);

			const refreshButton = screen.getByLabelText("Refresh tasks");
			fireEvent.click(refreshButton);

			await waitFor(() => {
				expect(consoleError).toHaveBeenCalledWith(
					"Failed to refresh Todoist data:",
					expect.any(Error)
				);
			});

			consoleError.mockRestore();
		});
	});

	describe("Navigation", () => {
		it("should handle navigation button click", () => {
			const mockOnNavigate = vi.fn();
			render(<TodoistWidget onNavigate={mockOnNavigate} />);

			const navButton = screen.getByLabelText("View all tasks");
			fireEvent.click(navButton);

			expect(mockOnNavigate).toHaveBeenCalled();
		});

		it("should show view more button when there are many tasks", () => {
			const manyTasks = Array.from({ length: 8 }, (_, i) => ({
				id: `task-${i}`,
				content: `Task ${i + 1}`,
				priority: 1,
				completed: false,
			}));

			(useData as Mock).mockReturnValue({
				todoist: {
					tasks: manyTasks,
					lastFetch: new Date(),
				},
			});

			const mockOnNavigate = vi.fn();
			render(<TodoistWidget onNavigate={mockOnNavigate} />);

			const viewMoreButton = screen.getByText("View 3 more tasks");
			fireEvent.click(viewMoreButton);

			expect(mockOnNavigate).toHaveBeenCalled();
		});
	});

	describe("Empty States", () => {
		it("should show empty state when no tasks", async () => {
			(useData as Mock).mockReturnValue({
				todoist: {
					tasks: [],
					lastFetch: new Date(),
				},
			});

			render(<TodoistWidget />);

			// Wait for the component to finish loading
			await waitFor(() => {
				expect(screen.getByText("All caught up!")).toBeInTheDocument();
			});
			expect(screen.getByText("No tasks due today")).toBeInTheDocument();
		});

		it("should show empty state when all tasks are completed", () => {
			const completedTasks = mockTasks.map((task) => ({
				...task,
				completed: true,
			}));

			(useData as Mock).mockReturnValue({
				todoist: {
					tasks: completedTasks,
					lastFetch: new Date(),
				},
			});

			render(<TodoistWidget />);

			expect(screen.getByText("All caught up!")).toBeInTheDocument();
		});
	});

	describe("Error Recovery", () => {
		it("should handle retry after error", async () => {
			(useServiceError as Mock).mockReturnValue("Network error");

			render(<TodoistWidget />);

			const retryButton = screen.getByLabelText("Try again");
			fireEvent.click(retryButton);

			await waitFor(() => {
				expect(serviceRegistry.fetchServiceData).toHaveBeenCalledWith(
					"todoist"
				);
			});
		});

		it("should handle task completion failure gracefully", async () => {
			const consoleError = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});
			mockTodoistService.completeTask.mockRejectedValue(
				new Error("Completion failed")
			);

			// Clear any previous calls from component mount
			mockDataActions.setTodoistData.mockClear();

			render(<TodoistWidget />);

			const buttons = screen.getAllByRole("button");
			const taskCheckbox = buttons.find((button) =>
				button.querySelector('svg[class*="lucide-circle"]')
			);

			fireEvent.click(taskCheckbox!);

			await waitFor(() => {
				expect(consoleError).toHaveBeenCalledWith(
					"Failed to complete task:",
					expect.any(Error)
				);
			});

			// Task should remain uncompleted in UI - no new calls after the click
			expect(mockDataActions.setTodoistData).not.toHaveBeenCalledWith(
				expect.arrayContaining([
					expect.objectContaining({
						id: "1",
						completed: true,
					}),
				])
			);

			consoleError.mockRestore();
		});
	});

	describe("Accessibility", () => {
		it("should have proper ARIA labels and roles", () => {
			render(<TodoistWidget />);

			// Check for proper button roles
			const buttons = screen.getAllByRole("button");
			expect(buttons.length).toBeGreaterThan(0);

			// Check for proper text content
			expect(screen.getByText("Today's Tasks")).toBeInTheDocument();
		});

		it("should handle keyboard navigation", () => {
			render(<TodoistWidget />);

			const firstButton = screen.getAllByRole("button")[0];
			firstButton.focus();
			expect(document.activeElement).toBe(firstButton);
		});
	});
});
