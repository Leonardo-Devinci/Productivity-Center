import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "../useAppStore";
import type { AuthStatus, Theme } from "../../types/store";

// Helper to get a fresh store instance for each test
const createTestStore = () => {
	const store = useAppStore.getState();
	// Reset store to initial state
	useAppStore.setState({
		auth: {
			services: {},
			isInitialized: false,
		},
		dashboard: {
			widgets: store.dashboard.widgets, // Keep default widgets
			layout: store.dashboard.layout,
			theme: "light",
		},
		data: {
			todoist: { tasks: [], lastFetch: null },
			calendar: { events: [], lastFetch: null },
			email: { gmail: 0, proton: 0, lastFetch: null },
			teams: { messageCount: 0, lastFetch: null },
			untis: { schedule: [], lastFetch: null },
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
	});
	return useAppStore;
};

describe("useAppStore", () => {
	beforeEach(() => {
		createTestStore();
	});

	describe("Auth slice", () => {
		it("should set service authentication status", () => {
			const { setServiceAuth } = useAppStore.getState();

			setServiceAuth("todoist", "authenticated");

			const { auth } = useAppStore.getState();
			expect(auth.services.todoist).toBe("authenticated");
		});

		it("should set initialization status", () => {
			const { setInitialized } = useAppStore.getState();

			setInitialized(true);

			const { auth } = useAppStore.getState();
			expect(auth.isInitialized).toBe(true);
		});

		it("should clear all auth data", () => {
			const { setServiceAuth, setInitialized, clearAuth } =
				useAppStore.getState();

			// Set some auth data
			setServiceAuth("todoist", "authenticated");
			setInitialized(true);

			// Clear auth
			clearAuth();

			const { auth } = useAppStore.getState();
			expect(auth.services).toEqual({});
			expect(auth.isInitialized).toBe(false);
		});
	});

	describe("Dashboard slice", () => {
		it("should toggle widget visibility", () => {
			const { toggleWidget } = useAppStore.getState();

			toggleWidget("todoist", false);

			const { dashboard } = useAppStore.getState();
			const todoistWidget = dashboard.widgets.find((w) => w.id === "todoist");
			expect(todoistWidget?.visible).toBe(false);
		});

		it("should set theme", () => {
			const { setTheme } = useAppStore.getState();

			setTheme("dark");

			const { dashboard } = useAppStore.getState();
			expect(dashboard.theme).toBe("dark");
		});

		it("should update layout configuration", () => {
			const { updateLayout } = useAppStore.getState();

			const newLayout = { columns: 3, gap: 20, padding: 32 };
			updateLayout(newLayout);

			const { dashboard } = useAppStore.getState();
			expect(dashboard.layout).toEqual(newLayout);
		});
	});

	describe("Data slice", () => {
		it("should set Todoist data", () => {
			const { setTodoistData } = useAppStore.getState();

			const tasks = [
				{
					id: "1",
					content: "Test task",
					priority: 1,
					completed: false,
				},
			];

			setTodoistData(tasks);

			const { data } = useAppStore.getState();
			expect(data.todoist.tasks).toEqual(tasks);
			expect(data.todoist.lastFetch).toBeInstanceOf(Date);
		});

		it("should set email data", () => {
			const { setEmailData } = useAppStore.getState();

			setEmailData(5, 3);

			const { data } = useAppStore.getState();
			expect(data.email.gmail).toBe(5);
			expect(data.email.proton).toBe(3);
			expect(data.email.lastFetch).toBeInstanceOf(Date);
		});

		it("should clear service data", () => {
			const { setTodoistData, clearServiceData } = useAppStore.getState();

			// Set some data first
			setTodoistData([
				{ id: "1", content: "Test", priority: 1, completed: false },
			]);

			// Clear the data
			clearServiceData("todoist");

			const { data } = useAppStore.getState();
			expect(data.todoist.tasks).toEqual([]);
			expect(data.todoist.lastFetch).toBeNull();
		});
	});

	describe("UI slice", () => {
		it("should set loading state", () => {
			const { setLoading } = useAppStore.getState();

			setLoading("todoist", true);

			const { ui } = useAppStore.getState();
			expect(ui.loading.todoist).toBe(true);
		});

		it("should set and clear errors", () => {
			const { setError, clearError } = useAppStore.getState();

			setError("todoist", "Authentication failed");

			let { ui } = useAppStore.getState();
			expect(ui.errors.todoist).toBe("Authentication failed");

			clearError("todoist");

			ui = useAppStore.getState().ui;
			expect(ui.errors.todoist).toBeUndefined();
		});

		it("should set briefing modal state", () => {
			const { setBriefingModal } = useAppStore.getState();

			setBriefingModal(true, "Test briefing content", true);

			const { ui } = useAppStore.getState();
			expect(ui.briefingModal.open).toBe(true);
			expect(ui.briefingModal.content).toBe("Test briefing content");
			expect(ui.briefingModal.isPlaying).toBe(true);
		});
	});
});
