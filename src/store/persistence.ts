import type { StateCreator } from "zustand";
import type { Widget } from "../types/store";

// Simple persistence options
type PersistOptions<T> = {
	name: string;
	storage?: Storage;
	partialize?: (state: T) => Partial<T>;
};

// Simple persistence implementation for dashboard preferences
export const createPersistMiddleware = <T>(
	config: StateCreator<T>,
	options: PersistOptions<T>
): StateCreator<T> => {
	return (set, get, api) => {
		const { name, storage = localStorage, partialize } = options;

		// Load persisted state on initialization
		const loadPersistedState = (): Partial<T> | null => {
			try {
				const item = storage.getItem(name);
				if (item) {
					return JSON.parse(item);
				}
			} catch (error) {
				console.warn(`Failed to load persisted state for ${name}:`, error);
			}
			return null;
		};

		// Save state to storage
		const saveState = (state: T) => {
			try {
				const stateToSave = partialize ? partialize(state) : state;
				storage.setItem(name, JSON.stringify(stateToSave));
			} catch (error) {
				console.warn(`Failed to save state for ${name}:`, error);
			}
		};

		// Initialize the store with persisted state
		const persistedState = loadPersistedState();
		const initialState = config(set, get, api);

		// Merge persisted state with initial state
		const mergedState = persistedState
			? { ...initialState, ...persistedState }
			: initialState;

		// Override set to save state on changes
		const persistentSet: typeof set = (partial, replace) => {
			set(partial, replace);
			const currentState = get();
			saveState(currentState);
		};

		// Initialize with merged state if we have persisted data
		if (persistedState) {
			set(mergedState as T);
		}

		// Return the config with persistent set
		return config(persistentSet, get, api);
	};
};

// Utility to create partialize function for dashboard preferences
export const dashboardPartialize = <T extends { dashboard: unknown }>(
	state: T
): Partial<T> =>
	({
		dashboard: {
			layout: state.dashboard.layout,
			theme: state.dashboard.theme,
			widgets: state.dashboard.widgets.map((widget: Widget) => ({
				...widget,
				// Only persist layout and visibility preferences
				visible: widget.visible,
				position: widget.position,
				size: widget.size,
			})),
		},
	} as Partial<T>);
