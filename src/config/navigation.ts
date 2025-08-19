import type { NavigationItem } from "../types/store";

export const navigationItems: NavigationItem[] = [
	{
		id: "dashboard",
		label: "Dashboard",
		icon: "home",
		path: "/",
	},
	{
		id: "calendar",
		label: "Calendar",
		icon: "calendar",
		path: "/calendar",
	},
	{
		id: "todoist",
		label: "Tasks",
		icon: "check-square",
		path: "/todoist",
	},
	{
		id: "email",
		label: "Email",
		icon: "mail",
		path: "/email",
	},
	{
		id: "teams",
		label: "Teams",
		icon: "message-circle",
		path: "/teams",
	},
	{
		id: "untis",
		label: "Classes",
		icon: "book-open",
		path: "/untis",
	},
];

export const getNavigationItemById = (
	id: string
): NavigationItem | undefined => {
	return navigationItems.find((item) => item.id === id);
};

export const getNavigationItemByPath = (
	path: string
): NavigationItem | undefined => {
	return navigationItems.find((item) => item.path === path);
};
