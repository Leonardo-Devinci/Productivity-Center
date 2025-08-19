/**
 * Lazy-loaded components for code splitting
 */

import { lazy, Suspense, ComponentType } from "react";
import { LoadingSpinner } from "./ui/LoadingSpinner";

// Lazy load service-specific widgets
export const TodoistWidget = lazy(() => import("./widgets/TodoistWidget"));
export const CalendarWidget = lazy(() => import("./widgets/CalendarWidget"));
export const EmailWidget = lazy(() => import("./widgets/EmailWidget"));
export const TeamsWidget = lazy(() => import("./widgets/TeamsWidget"));
export const UntisWidget = lazy(() => import("./widgets/UntisWidget"));
export const BriefingWidget = lazy(() => import("./widgets/BriefingWidget"));

// Lazy load service-specific pages
export const CalendarPage = lazy(() => import("./pages/CalendarPage"));
export const TodoistPage = lazy(() => import("./pages/TodoistPage"));
export const EmailPage = lazy(() => import("./pages/EmailPage"));
export const TeamsPage = lazy(() => import("./pages/TeamsPage"));
export const UntisPage = lazy(() => import("./pages/UntisPage"));

// Lazy load complex components
export const DashboardDemo = lazy(() => import("./DashboardDemo"));
export const AnimationDemo = lazy(() => import("./AnimationDemo"));

// Higher-order component for lazy loading with suspense
export function withLazyLoading<P extends object>(
	LazyComponent: ComponentType<P>,
	fallback?: React.ReactNode
) {
	return function LazyWrapper(props: P) {
		return (
			<Suspense fallback={fallback || <LoadingSpinner />}>
				<LazyComponent {...props} />
			</Suspense>
		);
	};
}

// Widget factory with lazy loading
export function createLazyWidget(widgetType: string) {
	switch (widgetType) {
		case "todoist":
			return withLazyLoading(TodoistWidget);
		case "calendar":
			return withLazyLoading(CalendarWidget);
		case "email":
			return withLazyLoading(EmailWidget);
		case "teams":
			return withLazyLoading(TeamsWidget);
		case "untis":
			return withLazyLoading(UntisWidget);
		case "briefing":
			return withLazyLoading(BriefingWidget);
		default:
			throw new Error(`Unknown widget type: ${widgetType}`);
	}
}

// Page factory with lazy loading
export function createLazyPage(pageType: string) {
	switch (pageType) {
		case "calendar":
			return withLazyLoading(CalendarPage);
		case "todoist":
			return withLazyLoading(TodoistPage);
		case "email":
			return withLazyLoading(EmailPage);
		case "teams":
			return withLazyLoading(TeamsPage);
		case "untis":
			return withLazyLoading(UntisPage);
		default:
			throw new Error(`Unknown page type: ${pageType}`);
	}
}
