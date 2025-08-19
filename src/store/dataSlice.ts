import type { StateCreator } from "zustand";
import type {
	AppState,
	DataActions,
	Task,
	CalendarEvent,
	ClassItem,
} from "../types/store";

export interface DataSlice {
	data: AppState["data"];
	setTodoistData: (tasks: Task[]) => void;
	setCalendarData: (events: CalendarEvent[]) => void;
	setEmailData: (gmail: number, proton: number) => void;
	setTeamsData: (messageCount: number) => void;
	setUntisData: (schedule: ClassItem[]) => void;
	clearServiceData: (service: string) => void;
}

export const createDataSlice: StateCreator<
	AppState & DataActions,
	[],
	[],
	DataSlice
> = (set) => ({
	data: {
		todoist: { tasks: [], lastFetch: null },
		calendar: { events: [], lastFetch: null },
		email: { gmail: 0, proton: 0, lastFetch: null },
		teams: { messageCount: 0, lastFetch: null },
		untis: { schedule: [], lastFetch: null },
	},

	setTodoistData: (tasks: Task[]) =>
		set((state) => ({
			data: {
				...state.data,
				todoist: {
					tasks,
					lastFetch: new Date(),
				},
			},
		})),

	setCalendarData: (events: CalendarEvent[]) =>
		set((state) => ({
			data: {
				...state.data,
				calendar: {
					events,
					lastFetch: new Date(),
				},
			},
		})),

	setEmailData: (gmail: number, proton: number) =>
		set((state) => ({
			data: {
				...state.data,
				email: {
					gmail,
					proton,
					lastFetch: new Date(),
				},
			},
		})),

	setTeamsData: (messageCount: number) =>
		set((state) => ({
			data: {
				...state.data,
				teams: {
					messageCount,
					lastFetch: new Date(),
				},
			},
		})),

	setUntisData: (schedule: ClassItem[]) =>
		set((state) => ({
			data: {
				...state.data,
				untis: {
					schedule,
					lastFetch: new Date(),
				},
			},
		})),

	clearServiceData: (service: string) =>
		set((state) => {
			const newData = { ...state.data };

			switch (service) {
				case "todoist":
					newData.todoist = { tasks: [], lastFetch: null };
					break;
				case "calendar":
					newData.calendar = { events: [], lastFetch: null };
					break;
				case "email":
					newData.email = { gmail: 0, proton: 0, lastFetch: null };
					break;
				case "teams":
					newData.teams = { messageCount: 0, lastFetch: null };
					break;
				case "untis":
					newData.untis = { schedule: [], lastFetch: null };
					break;
			}

			return { data: newData };
		}),
});
