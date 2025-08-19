import type { StateCreator } from "zustand";
import type {
	AppState,
	DashboardActions,
	Widget,
	LayoutConfig,
	Theme,
} from "../types/store";

export interface DashboardSlice {
	dashboard: AppState["dashboard"];
	updateWidgets: (widgets: Widget[]) => void;
	toggleWidget: (widgetId: string, visible: boolean) => void;
	reorderWidgets: (widgets: Widget[]) => void;
	updateLayout: (layout: LayoutConfig) => void;
	setTheme: (theme: Theme) => void;
}

// Default widget configuration
const defaultWidgets: Widget[] = [
	{
		id: "todoist",
		type: "todoist",
		title: "Today's Tasks",
		visible: true,
		position: { x: 0, y: 0 },
		size: { width: 1, height: 1 },
		refreshInterval: 300000, // 5 minutes
	},
	{
		id: "calendar",
		type: "calendar",
		title: "Today's Events",
		visible: true,
		position: { x: 1, y: 0 },
		size: { width: 1, height: 1 },
		refreshInterval: 300000, // 5 minutes
	},
	{
		id: "email",
		type: "email",
		title: "Email",
		visible: true,
		position: { x: 0, y: 1 },
		size: { width: 1, height: 1 },
		refreshInterval: 600000, // 10 minutes
	},
	{
		id: "teams",
		type: "teams",
		title: "Teams Messages",
		visible: true,
		position: { x: 1, y: 1 },
		size: { width: 1, height: 1 },
		refreshInterval: 300000, // 5 minutes
	},
	{
		id: "untis",
		type: "untis",
		title: "Class Schedule",
		visible: true,
		position: { x: 0, y: 2 },
		size: { width: 2, height: 1 },
		refreshInterval: 3600000, // 1 hour
	},
	{
		id: "briefing",
		type: "briefing",
		title: "Daily Briefing",
		visible: true,
		position: { x: 0, y: 3 },
		size: { width: 2, height: 1 },
	},
];

const defaultLayout: LayoutConfig = {
	columns: 2,
	gap: 16,
	padding: 24,
};

export const createDashboardSlice: StateCreator<
	AppState & DashboardActions,
	[],
	[],
	DashboardSlice
> = (set) => ({
	dashboard: {
		widgets: defaultWidgets,
		layout: defaultLayout,
		theme: "light",
	},

	updateWidgets: (widgets: Widget[]) =>
		set((state) => ({
			dashboard: {
				...state.dashboard,
				widgets,
			},
		})),

	toggleWidget: (widgetId: string, visible: boolean) =>
		set((state) => ({
			dashboard: {
				...state.dashboard,
				widgets: state.dashboard.widgets.map((widget) =>
					widget.id === widgetId ? { ...widget, visible } : widget
				),
			},
		})),

	reorderWidgets: (widgets: Widget[]) =>
		set((state) => ({
			dashboard: {
				...state.dashboard,
				widgets,
			},
		})),

	updateLayout: (layout: LayoutConfig) =>
		set((state) => ({
			dashboard: {
				...state.dashboard,
				layout,
			},
		})),

	setTheme: (theme: Theme) =>
		set((state) => ({
			dashboard: {
				...state.dashboard,
				theme,
			},
		})),
});
