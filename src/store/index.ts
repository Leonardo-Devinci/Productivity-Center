// Main store exports
export { useAppStore } from "./useAppStore";

// Selector hooks
export {
	useAuth,
	useAuthActions,
	useDashboard,
	useDashboardActions,
	useData,
	useDataActions,
	useUI,
	useUIActions,
	useServiceAuth,
	useServiceLoading,
	useServiceError,
	useVisibleWidgets,
	useTheme,
	useNavigation,
	useCurrentPage,
	useIsMobile,
} from "./useAppStore";

// Types
export type { AppStore } from "./useAppStore";

// Individual slices (for testing or advanced usage)
export type { AuthSlice } from "./authSlice";
export type { DashboardSlice } from "./dashboardSlice";
export type { DataSlice } from "./dataSlice";
export type { UISlice } from "./uiSlice";
