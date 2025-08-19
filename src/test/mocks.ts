/**
 * Common mocks for testing
 */

import { vi } from "vitest";
import React from "react";

// Simple mock for framer-motion
export const mockFramerMotion = {
	motion: {
		div: (props: any) => {
			const { children, className, style, ...otherProps } = props;
			return React.createElement(
				"div",
				{ className, style, ...otherProps },
				children
			);
		},
		button: (props: any) => {
			const { children, className, style, ...otherProps } = props;
			return React.createElement(
				"button",
				{ className, style, ...otherProps },
				children
			);
		},
		span: (props: any) => {
			const { children, className, style, ...otherProps } = props;
			return React.createElement(
				"span",
				{ className, style, ...otherProps },
				children
			);
		},
	},
	AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
	useAnimation: () => ({
		start: vi.fn(),
		stop: vi.fn(),
		set: vi.fn(),
	}),
	useMotionValue: (initial: any) => ({
		get: () => initial,
		set: vi.fn(),
		on: vi.fn(),
	}),
};

// Mock lucide-react icons
export const mockLucideIcons = {
	Calendar: () =>
		React.createElement("div", { "data-testid": "calendar-icon" }),
	Clock: () => React.createElement("div", { "data-testid": "clock-icon" }),
	CheckCircle2: () =>
		React.createElement("div", { "data-testid": "check-circle-icon" }),
	Circle: () => React.createElement("div", { "data-testid": "circle-icon" }),
	RefreshCw: () =>
		React.createElement("div", { "data-testid": "refresh-icon" }),
	ExternalLink: () =>
		React.createElement("div", { "data-testid": "external-link-icon" }),
	AlertCircle: () =>
		React.createElement("div", { "data-testid": "alert-circle-icon" }),
	MapPin: () => React.createElement("div", { "data-testid": "map-pin-icon" }),
	CalendarDays: () =>
		React.createElement("div", { "data-testid": "calendar-days-icon" }),
	Sparkles: () =>
		React.createElement("div", { "data-testid": "sparkles-icon" }),
	SpeakerWave: () =>
		React.createElement("div", { "data-testid": "speaker-wave-icon" }),
	CheckSquare: () =>
		React.createElement("div", { "data-testid": "check-square-icon" }),
	Home: () => React.createElement("div", { "data-testid": "home-icon" }),
	Settings: () =>
		React.createElement("div", { "data-testid": "settings-icon" }),
	User: () => React.createElement("div", { "data-testid": "user-icon" }),
	Mail: () => React.createElement("div", { "data-testid": "mail-icon" }),
	MessageSquare: () =>
		React.createElement("div", { "data-testid": "message-square-icon" }),
	BookOpen: () =>
		React.createElement("div", { "data-testid": "book-open-icon" }),
	Plus: () => React.createElement("div", { "data-testid": "plus-icon" }),
	Minus: () => React.createElement("div", { "data-testid": "minus-icon" }),
	X: () => React.createElement("div", { "data-testid": "x-icon" }),
	ChevronDown: () =>
		React.createElement("div", { "data-testid": "chevron-down-icon" }),
	ChevronUp: () =>
		React.createElement("div", { "data-testid": "chevron-up-icon" }),
	ChevronLeft: () =>
		React.createElement("div", { "data-testid": "chevron-left-icon" }),
	ChevronRight: () =>
		React.createElement("div", { "data-testid": "chevron-right-icon" }),
	Menu: () => React.createElement("div", { "data-testid": "menu-icon" }),
	Search: () => React.createElement("div", { "data-testid": "search-icon" }),
	Bell: () => React.createElement("div", { "data-testid": "bell-icon" }),
	Wifi: () => React.createElement("div", { "data-testid": "wifi-icon" }),
	WifiOff: () => React.createElement("div", { "data-testid": "wifi-off-icon" }),
	Download: () =>
		React.createElement("div", { "data-testid": "download-icon" }),
	Upload: () => React.createElement("div", { "data-testid": "upload-icon" }),
	Eye: () => React.createElement("div", { "data-testid": "eye-icon" }),
	EyeOff: () => React.createElement("div", { "data-testid": "eye-off-icon" }),
	Edit: () => React.createElement("div", { "data-testid": "edit-icon" }),
	Trash: () => React.createElement("div", { "data-testid": "trash-icon" }),
	Save: () => React.createElement("div", { "data-testid": "save-icon" }),
	Copy: () => React.createElement("div", { "data-testid": "copy-icon" }),
	Share: () => React.createElement("div", { "data-testid": "share-icon" }),
	Info: () => React.createElement("div", { "data-testid": "info-icon" }),
	HelpCircle: () =>
		React.createElement("div", { "data-testid": "help-circle-icon" }),
	Star: () => React.createElement("div", { "data-testid": "star-icon" }),
	Heart: () => React.createElement("div", { "data-testid": "heart-icon" }),
	Bookmark: () =>
		React.createElement("div", { "data-testid": "bookmark-icon" }),
	Flag: () => React.createElement("div", { "data-testid": "flag-icon" }),
	Tag: () => React.createElement("div", { "data-testid": "tag-icon" }),
	Filter: () => React.createElement("div", { "data-testid": "filter-icon" }),
	Sort: () => React.createElement("div", { "data-testid": "sort-icon" }),
	Grid: () => React.createElement("div", { "data-testid": "grid-icon" }),
	List: () => React.createElement("div", { "data-testid": "list-icon" }),
	MoreHorizontal: () =>
		React.createElement("div", { "data-testid": "more-horizontal-icon" }),
	MoreVertical: () =>
		React.createElement("div", { "data-testid": "more-vertical-icon" }),
};

// Mock store
export const mockStore = {
	data: {
		todoist: { tasks: [], lastFetch: new Date() },
		calendar: { events: [], lastFetch: new Date() },
		email: { gmail: 0, proton: 0, lastFetch: new Date() },
		teams: { messageCount: 0, lastFetch: new Date() },
		untis: { schedule: [], lastFetch: new Date() },
	},
	auth: {
		services: {
			todoist: "unauthenticated" as const,
			"google-calendar": "unauthenticated" as const,
			gmail: "unauthenticated" as const,
			teams: "unauthenticated" as const,
			untis: "unauthenticated" as const,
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
export const mockStoreHooks = {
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
};

// Mock service registry
export const mockServiceRegistry = {
	serviceRegistry: {
		getService: vi.fn(),
		fetchServiceData: vi.fn(),
		isServiceAuthenticated: vi.fn(() => false),
	},
};

// Mock hooks
export const mockHooks = {
	useReducedMotion: () => false,
	useResponsiveNavigation: () => ({
		isMobile: false,
		isTablet: false,
		isDesktop: true,
	}),
	useTheme: () => ({
		theme: "light",
		setTheme: vi.fn(),
	}),
	useOffline: () => ({
		isOffline: false,
		isOnline: true,
	}),
	usePWAUpdate: () => ({
		updateAvailable: false,
		updateApp: vi.fn(),
	}),
};

// Performance API mock
export const mockPerformanceAPI = {
	now: vi.fn(() => Date.now()),
	mark: vi.fn(),
	measure: vi.fn(),
	getEntriesByType: vi.fn(() => []),
	getEntriesByName: vi.fn(() => []),
	memory: {
		usedJSHeapSize: 1024 * 1024 * 10, // 10MB
		totalJSHeapSize: 1024 * 1024 * 50, // 50MB
		jsHeapSizeLimit: 1024 * 1024 * 100, // 100MB
	},
};

// Setup function to apply all mocks
export function setupTestMocks() {
	// Apply performance API mock
	Object.defineProperty(global, "performance", {
		value: mockPerformanceAPI,
		writable: true,
	});

	// Mock PerformanceObserver
	global.PerformanceObserver = vi.fn().mockImplementation(() => ({
		observe: vi.fn(),
		disconnect: vi.fn(),
	}));
}
