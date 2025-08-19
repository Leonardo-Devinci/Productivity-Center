import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { AppState, StoreActions } from "../types/store";
import { createAuthSlice } from "./authSlice";
import { createDashboardSlice } from "./dashboardSlice";
import { createDataSlice } from "./dataSlice";
import { createUISlice } from "./uiSlice";
import { createPersistMiddleware, dashboardPartialize } from "./persistence";

// Combined store type
export type AppStore = AppState & StoreActions;

// Create the main application store
export const useAppStore = create<AppStore>()(
	devtools(
		createPersistMiddleware(
			(set, get, api) => ({
				// Combine all slices
				...createAuthSlice(set, get, api),
				...createDashboardSlice(set, get, api),
				...createDataSlice(set, get, api),
				...createUISlice(set, get, api),
			}),
			{
				name: "productivity-dashboard-store",
				partialize: dashboardPartialize,
			}
		),
		{
			name: "productivity-dashboard",
		}
	)
);

// Selector hooks for better performance and type safety
export const useAuth = () => useAppStore((state) => state.auth);
export const useAuthActions = () =>
	useAppStore((state) => ({
		setServiceAuth: state.setServiceAuth,
		setInitialized: state.setInitialized,
		clearAuth: state.clearAuth,
	}));

export const useDashboard = () => useAppStore((state) => state.dashboard);
export const useDashboardActions = () =>
	useAppStore((state) => ({
		updateWidgets: state.updateWidgets,
		toggleWidget: state.toggleWidget,
		reorderWidgets: state.reorderWidgets,
		updateLayout: state.updateLayout,
		setTheme: state.setTheme,
	}));

export const useData = () => useAppStore((state) => state.data);
export const useDataActions = () =>
	useAppStore((state) => ({
		setTodoistData: state.setTodoistData,
		setCalendarData: state.setCalendarData,
		setEmailData: state.setEmailData,
		setTeamsData: state.setTeamsData,
		setUntisData: state.setUntisData,
		clearServiceData: state.clearServiceData,
	}));

export const useUI = () => useAppStore((state) => state.ui);
export const useUIActions = () =>
	useAppStore((state) => ({
		setLoading: state.setLoading,
		setError: state.setError,
		clearError: state.clearError,
		setBriefingModal: state.setBriefingModal,
		setCurrentPage: state.setCurrentPage,
		setIsMobile: state.setIsMobile,
	}));

// Convenience selectors for specific data
export const useServiceAuth = (service: string) =>
	useAppStore((state) => state.auth.services[service] || "unauthenticated");

export const useServiceLoading = (service: string) =>
	useAppStore((state) => state.ui.loading[service] || false);

export const useServiceError = (service: string) =>
	useAppStore((state) => state.ui.errors[service]);

export const useVisibleWidgets = () =>
	useAppStore((state) =>
		state.dashboard.widgets.filter((widget) => widget.visible)
	);

export const useTheme = () => useAppStore((state) => state.dashboard.theme);

// Navigation selectors
export const useNavigation = () => useAppStore((state) => state.ui.navigation);
export const useCurrentPage = () =>
	useAppStore((state) => state.ui.navigation.currentPage);
export const useIsMobile = () =>
	useAppStore((state) => state.ui.navigation.isMobile);
