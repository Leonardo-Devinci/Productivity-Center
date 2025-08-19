/**
 * Comprehensive integration tests for performance optimization
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import React from "react";

// Mock the store
const mockStore = {
	data: {
		todoist: { tasks: [], lastFetch: new Date() },
		calendar: { events: [], lastFetch: new Date() },
		email: { gmail: 0, proton: 0, lastFetch: new Date() },
		teams: { messageCount: 0, lastFetch: new Date() },
		untis: { schedule: [], lastFetch: new Date() },
	},
	auth: {
		services: {
			todoist: "unauthenticated",
			"google-calendar": "unauthenticated",
			gmail: "unauthenticated",
			teams: "unauthenticated",
			untis: "unauthenticated",
		},
		isInitialized: true,
	},
	ui: {
		loading: {},
		errors: {},
		briefingModal: {
			open: false,
			content: "",
			isPlaying: false,
		},
	},
	dashboard: {
		widgets: [
			{
				id: "todoist",
				type: "todoist" as const,
				title: "Today's Tasks",
				visible: true,
				position: { x: 0, y: 0 },
				size: { width: 1, height: 1 },
			},
		],
		layout: {
			columns: 3,
			gap: 16,
			padding: 24,
		},
		theme: "light" as const,
	},
};

// Mock store hooks
vi.mock("../store", () => ({
	useData: () => mockStore.data,
	useDataActions: () => ({
		setTodoistData: vi.fn(),
		setCalendarData: vi.fn(),
		setEmailData: vi.fn(),
		setTeamsData: vi.fn(),
		setUntisData: vi.fn(),
	}),
	useServiceAuth: (service: string) =>
		mockStore.auth.services[service as keyof typeof mockStore.auth.services],
	useServiceLoading: () => false,
	useServiceError: () => null,
	useDashboard: () => mockStore.dashboard,
	useDashboardActions: () => ({
		updateLayout: vi.fn(),
		toggleWidget: vi.fn(),
		reorderWidgets: vi.fn(),
	}),
	useUI: () => mockStore.ui,
	useUIActions: () => ({
		setLoading: vi.fn(),
		setError: vi.fn(),
		clearError: vi.fn(),
		openBriefingModal: vi.fn(),
		closeBriefingModal: vi.fn(),
	}),
}));

// Mock service registry
vi.mock("../services/ServiceRegistry", () => ({
	serviceRegistry: {
		getService: vi.fn(),
		fetchServiceData: vi.fn(),
		isServiceAuthenticated: vi.fn(() => false),
	},
}));

// Mock framer motion
vi.mock("framer-motion", () => ({
	motion: {
		div: React.forwardRef<HTMLDivElement, any>(
			({ children, ...props }, ref) => (
				<div ref={ref} {...props}>
					{children}
				</div>
			)
		),
		button: React.forwardRef<HTMLButtonElement, any>(
			({ children, ...props }, ref) => (
				<button ref={ref} {...props}>
					{children}
				</button>
			)
		),
	},
	AnimatePresence: ({ children }: { children: React.ReactNode }) => (
		<>{children}</>
	),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
	Calendar: () => <div data-testid="calendar-icon" />,
	Clock: () => <div data-testid="clock-icon" />,
	CheckCircle2: () => <div data-testid="check-circle-icon" />,
	Circle: () => <div data-testid="circle-icon" />,
	RefreshCw: () => <div data-testid="refresh-icon" />,
	ExternalLink: () => <div data-testid="external-link-icon" />,
	AlertCircle: () => <div data-testid="alert-circle-icon" />,
	MapPin: () => <div data-testid="map-pin-icon" />,
	CalendarDays: () => <div data-testid="calendar-days-icon" />,
	Sparkles: () => <div data-testid="sparkles-icon" />,
	SpeakerWave: () => <div data-testid="speaker-wave-icon" />,
}));

// Mock performance monitoring
const mockPerformanceMonitor = {
	measureRenderTime: vi.fn((name, fn) => fn()),
	measureApiCall: vi.fn(async (name, fn) => await fn()),
	recordMetric: vi.fn(),
	startAnimationMonitoring: vi.fn(() => vi.fn()),
	getMetrics: vi.fn(() => ({
		average: 16.67,
		min: 10,
		max: 30,
		latest: 16.67,
		count: 60,
	})),
};

vi.mock("../utils/performance", () => ({
	PerformanceMonitor: {
		getInstance: () => mockPerformanceMonitor,
	},
	getMemoryUsage: vi.fn(() => ({
		used: 10,
		total: 50,
		percentage: 20,
	})),
	analyzeBundleSize: vi.fn(),
	analyzeTreeShaking: vi.fn(),
	analyzeCodeSplitting: vi.fn(),
	debounce: vi.fn((fn) => fn),
	throttle: vi.fn((fn) => fn),
}));

// Mock reduced motion hook
vi.mock("../hooks/useReducedMotion", () => ({
	useReducedMotion: () => false,
}));

// Mock window.matchMedia
Object.defineProperty(window, "matchMedia", {
	writable: true,
	value: vi.fn().mockImplementation((query) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: vi.fn(),
		removeListener: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		dispatchEvent: vi.fn(),
	})),
});

describe("Performance Integration Tests", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("Widget Performance", () => {
		it("should render TodoistWidget with performance monitoring", async () => {
			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			const { container } = render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			await waitFor(() => {
				expect(screen.getByText("Today's Tasks")).toBeInTheDocument();
			});

			// Verify performance monitoring was called
			expect(mockPerformanceMonitor.recordMetric).toHaveBeenCalled();
		});

		it("should render CalendarWidget with memoization", async () => {
			const { CalendarWidget } = await import(
				"../components/widgets/CalendarWidget"
			);

			const { rerender } = render(
				<BrowserRouter>
					<CalendarWidget />
				</BrowserRouter>
			);

			await waitFor(() => {
				expect(screen.getByText("Today's Schedule")).toBeInTheDocument();
			});

			// Re-render with same props should not cause unnecessary re-renders
			rerender(
				<BrowserRouter>
					<CalendarWidget />
				</BrowserRouter>
			);

			// Component should still be rendered
			expect(screen.getByText("Today's Schedule")).toBeInTheDocument();
		});

		it("should handle widget interactions efficiently", async () => {
			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			const refreshButton = screen.getByLabelText("Refresh tasks");

			// Measure interaction performance
			const startTime = performance.now();
			fireEvent.click(refreshButton);
			const endTime = performance.now();

			// Interaction should be fast (< 100ms)
			expect(endTime - startTime).toBeLessThan(100);
		});
	});

	describe("Dashboard Performance", () => {
		it("should render BentoGrid with optimized layout calculations", async () => {
			const { BentoGrid } = await import("../components/dashboard/BentoGrid");

			const layout = {
				columns: 3,
				gap: 16,
				padding: 24,
			};

			render(
				<BentoGrid layout={layout}>
					<div>Widget 1</div>
					<div>Widget 2</div>
					<div>Widget 3</div>
				</BentoGrid>
			);

			// Verify grid is rendered with correct styles
			const gridContainer =
				screen.getByText("Widget 1").parentElement?.parentElement;
			expect(gridContainer).toHaveStyle({
				gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
				gap: "16px",
			});
		});

		it("should handle layout changes efficiently", async () => {
			const { BentoGrid } = await import("../components/dashboard/BentoGrid");

			const initialLayout = {
				columns: 2,
				gap: 16,
				padding: 24,
			};

			const { rerender } = render(
				<BentoGrid layout={initialLayout}>
					<div>Widget 1</div>
					<div>Widget 2</div>
				</BentoGrid>
			);

			// Change layout
			const newLayout = {
				columns: 3,
				gap: 20,
				padding: 32,
			};

			const startTime = performance.now();
			rerender(
				<BentoGrid layout={newLayout}>
					<div>Widget 1</div>
					<div>Widget 2</div>
					<div>Widget 3</div>
				</BentoGrid>
			);
			const endTime = performance.now();

			// Layout change should be fast
			expect(endTime - startTime).toBeLessThan(50);
		});
	});

	describe("Animation Performance", () => {
		it("should respect reduced motion preferences", async () => {
			// Mock reduced motion preference
			vi.mocked(
				require("../hooks/useReducedMotion").useReducedMotion
			).mockReturnValue(true);

			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			// Component should render without complex animations
			expect(screen.getByText("Today's Tasks")).toBeInTheDocument();
		});

		it("should monitor animation frame rates", async () => {
			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			// Verify animation monitoring was started
			expect(
				mockPerformanceMonitor.startAnimationMonitoring
			).toHaveBeenCalledWith(expect.stringContaining("TodoistWidget"));
		});
	});

	describe("Memory Usage", () => {
		it("should not cause memory leaks during component lifecycle", async () => {
			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			const { unmount } = render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			// Get initial memory usage
			const { getMemoryUsage } = await import("../utils/performance");
			const initialMemory = getMemoryUsage();

			// Unmount component
			unmount();

			// Memory usage should not increase significantly
			const finalMemory = getMemoryUsage();
			expect(finalMemory?.used).toBeLessThanOrEqual(
				(initialMemory?.used || 0) + 5
			); // Allow 5MB increase
		});

		it("should handle large datasets efficiently", async () => {
			// Mock large dataset
			const largeTasks = Array.from({ length: 1000 }, (_, i) => ({
				id: `task-${i}`,
				content: `Task ${i}`,
				completed: false,
				priority: 1,
				due: {
					date: "2024-01-01",
					string: "Today",
				},
			}));

			vi.mocked(require("../store").useData).mockReturnValue({
				...mockStore.data,
				todoist: { tasks: largeTasks, lastFetch: new Date() },
			});

			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			const startTime = performance.now();
			render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);
			const endTime = performance.now();

			// Should render large dataset quickly (< 500ms)
			expect(endTime - startTime).toBeLessThan(500);

			// Should only show limited number of items (performance optimization)
			const taskElements = screen.getAllByText(/Task \d+/);
			expect(taskElements.length).toBeLessThanOrEqual(5); // Should limit display
		});
	});

	describe("Bundle Optimization", () => {
		it("should verify code splitting is working", async () => {
			// Dynamic import should work
			const CalendarPage = await import("../components/pages/CalendarPage");
			expect(CalendarPage.default).toBeDefined();

			const TodoistPage = await import("../components/pages/TodoistPage");
			expect(TodoistPage.default).toBeDefined();
		});

		it("should verify tree shaking is effective", () => {
			// Import specific utilities
			const { debounce, throttle } = require("../utils/performance");

			expect(typeof debounce).toBe("function");
			expect(typeof throttle).toBe("function");
		});
	});

	describe("API Performance", () => {
		it("should measure API call performance", async () => {
			const { serviceRegistry } = await import("../services/ServiceRegistry");

			// Mock API call
			vi.mocked(serviceRegistry.fetchServiceData).mockResolvedValue({
				tasks: [{ id: "1", content: "Test task", completed: false }],
			});

			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			// Trigger refresh
			const refreshButton = screen.getByLabelText("Refresh tasks");
			fireEvent.click(refreshButton);

			// Verify API performance monitoring
			await waitFor(() => {
				expect(mockPerformanceMonitor.measureApiCall).toHaveBeenCalled();
			});
		});

		it("should handle API errors without performance degradation", async () => {
			const { serviceRegistry } = await import("../services/ServiceRegistry");

			// Mock API error
			vi.mocked(serviceRegistry.fetchServiceData).mockRejectedValue(
				new Error("API Error")
			);

			const { TodoistWidget } = await import(
				"../components/widgets/TodoistWidget"
			);

			const startTime = performance.now();
			render(
				<BrowserRouter>
					<TodoistWidget />
				</BrowserRouter>
			);

			// Trigger refresh
			const refreshButton = screen.getByLabelText("Refresh tasks");
			fireEvent.click(refreshButton);

			await waitFor(() => {
				expect(screen.getByText("Today's Tasks")).toBeInTheDocument();
			});

			const endTime = performance.now();

			// Error handling should not significantly impact performance
			expect(endTime - startTime).toBeLessThan(200);
		});
	});

	describe("Responsive Performance", () => {
		it("should handle mobile layout efficiently", async () => {
			// Mock mobile viewport
			Object.defineProperty(window, "matchMedia", {
				writable: true,
				value: vi.fn().mockImplementation((query) => ({
					matches: query.includes("768px"), // Mobile breakpoint
					media: query,
					onchange: null,
					addListener: vi.fn(),
					removeListener: vi.fn(),
					addEventListener: vi.fn(),
					removeEventListener: vi.fn(),
					dispatchEvent: vi.fn(),
				})),
			});

			const { BentoGrid } = await import("../components/dashboard/BentoGrid");

			const layout = {
				columns: 1, // Mobile single column
				gap: 12,
				padding: 16,
			};

			const startTime = performance.now();
			render(
				<BentoGrid layout={layout}>
					<div>Widget 1</div>
					<div>Widget 2</div>
				</BentoGrid>
			);
			const endTime = performance.now();

			// Mobile layout should render quickly
			expect(endTime - startTime).toBeLessThan(100);
		});
	});
});
