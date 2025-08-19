import type { StateCreator } from "zustand";
import type { AppState, AuthActions, AuthStatus } from "../types/store";

export interface AuthSlice {
	auth: AppState["auth"];
	setServiceAuth: (service: string, status: AuthStatus) => void;
	setInitialized: (initialized: boolean) => void;
	clearAuth: () => void;
}

export const createAuthSlice: StateCreator<
	AppState & AuthActions,
	[],
	[],
	AuthSlice
> = (set) => ({
	auth: {
		services: {},
		isInitialized: false,
	},

	setServiceAuth: (service: string, status: AuthStatus) =>
		set((state) => ({
			auth: {
				...state.auth,
				services: {
					...state.auth.services,
					[service]: status,
				},
			},
		})),

	setInitialized: (initialized: boolean) =>
		set((state) => ({
			auth: {
				...state.auth,
				isInitialized: initialized,
			},
		})),

	clearAuth: () =>
		set(() => ({
			auth: {
				services: {},
				isInitialized: false,
			},
		})),
});
