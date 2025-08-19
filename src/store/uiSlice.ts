import type { StateCreator } from "zustand";
import type { AppState, UIActions, NavigationPage } from "../types/store";

export interface UISlice {
	ui: AppState["ui"];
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

export const createUISlice: StateCreator<
	AppState & UIActions,
	[],
	[],
	UISlice
> = (set) => ({
	ui: {
		loading: {},
		errors: {},
		briefingModal: {
			open: false,
			content: "",
			isPlaying: false,
		},
		navigation: {
			currentPage: "dashboard",
			isMobile: false,
		},
	},

	setLoading: (service: string, loading: boolean) =>
		set((state) => ({
			ui: {
				...state.ui,
				loading: {
					...state.ui.loading,
					[service]: loading,
				},
			},
		})),

	setError: (service: string, error: string) =>
		set((state) => ({
			ui: {
				...state.ui,
				errors: {
					...state.ui.errors,
					[service]: error,
				},
			},
		})),

	clearError: (service: string) =>
		set((state) => {
			const newErrors = { ...state.ui.errors };
			delete newErrors[service];

			return {
				ui: {
					...state.ui,
					errors: newErrors,
				},
			};
		}),

	setBriefingModal: (open: boolean, content?: string, isPlaying?: boolean) =>
		set((state) => ({
			ui: {
				...state.ui,
				briefingModal: {
					open,
					content: content ?? state.ui.briefingModal.content,
					isPlaying: isPlaying ?? false,
				},
			},
		})),

	setCurrentPage: (page: NavigationPage) =>
		set((state) => ({
			ui: {
				...state.ui,
				navigation: {
					...state.ui.navigation,
					currentPage: page,
				},
			},
		})),

	setIsMobile: (isMobile: boolean) =>
		set((state) => ({
			ui: {
				...state.ui,
				navigation: {
					...state.ui.navigation,
					isMobile,
				},
			},
		})),
});
