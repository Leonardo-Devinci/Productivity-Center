// Core data types for the application state

export interface Widget {
	id: string;
	type: WidgetType;
	title: string;
	visible: boolean;
	position: { x: number; y: number };
	size: { width: number; height: number };
	refreshInterval?: number;
}

export type WidgetType =
	| "todoist"
	| "calendar"
	| "email"
	| "teams"
	| "untis"
	| "briefing";

export interface LayoutConfig {
	columns: number;
	gap: number;
	padding: number;
}

export interface Task {
	id: string;
	content: string;
	due?: {
		date: string;
		datetime?: string;
		string: string;
	};
	priority: number;
	completed: boolean;
}

export interface CalendarEvent {
	id: string;
	summary: string;
	start: {
		dateTime: string;
		timeZone: string;
	};
	end: {
		dateTime: string;
		timeZone: string;
	};
	location?: string;
}

export interface ClassItem {
	id: string;
	subject: string;
	startTime: string;
	endTime: string;
	room?: string;
	homework?: string;
}

export interface BriefingData {
	tasks: Task[];
	events: CalendarEvent[];
	emailCounts: {
		gmail: number;
		proton: number;
	};
	teamsMessages: number;
	classSchedule: ClassItem[];
	generatedAt: Date;
}

export type AuthStatus =
	| "authenticated"
	| "unauthenticated"
	| "pending"
	| "error";

export type Theme = "light" | "dark";

export type NavigationPage =
	| "dashboard"
	| "calendar"
	| "todoist"
	| "email"
	| "teams"
	| "untis";

export interface NavigationItem {
	id: NavigationPage;
	label: string;
	icon: string;
	path: string;
}

// Main application state interface
export interface AppState {
	// Authentication state
	auth: {
		services: Record<string, AuthStatus>;
		isInitialized: boolean;
	};

	// Dashboard configuration
	dashboard: {
		widgets: Widget[];
		layout: LayoutConfig;
		theme: Theme;
	};

	// Service data cache
	data: {
		todoist: { tasks: Task[]; lastFetch: Date | null };
		calendar: { events: CalendarEvent[]; lastFetch: Date | null };
		email: { gmail: number; proton: number; lastFetch: Date | null };
		teams: { messageCount: number; lastFetch: Date | null };
		untis: { schedule: ClassItem[]; lastFetch: Date | null };
	};

	// UI state
	ui: {
		loading: Record<string, boolean>;
		errors: Record<string, string>;
		briefingModal: {
			open: boolean;
			content: string;
			isPlaying: boolean;
		};
		navigation: {
			currentPage: NavigationPage;
			isMobile: boolean;
		};
	};
}

// Action types for state updates
export interface AuthActions {
	setServiceAuth: (service: string, status: AuthStatus) => void;
	setInitialized: (initialized: boolean) => void;
	clearAuth: () => void;
}

export interface DashboardActions {
	updateWidgets: (widgets: Widget[]) => void;
	toggleWidget: (widgetId: string, visible: boolean) => void;
	reorderWidgets: (widgets: Widget[]) => void;
	updateLayout: (layout: LayoutConfig) => void;
	setTheme: (theme: Theme) => void;
}

export interface DataActions {
	setTodoistData: (tasks: Task[]) => void;
	setCalendarData: (events: CalendarEvent[]) => void;
	setEmailData: (gmail: number, proton: number) => void;
	setTeamsData: (messageCount: number) => void;
	setUntisData: (schedule: ClassItem[]) => void;
	clearServiceData: (service: string) => void;
}

export interface UIActions {
	setLoading: (service: string, loading: boolean) => void;
	setError: (service: string, error: string) => void;
	clearError: (service: string) => void;
	setBriefingModal: (
		open: boolean,
		content?: string,
		isPlaying?: boolean
	) => void;
	setCurrentPage: (page: NavigationPage) => void;
	setIsMobile: (isMobile: boolean) => void;
}

export type StoreActions = AuthActions &
	DashboardActions &
	DataActions &
	UIActions;
