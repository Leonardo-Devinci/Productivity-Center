import { type ReactNode } from "react";
import { DashboardGrid } from "./DashboardGrid";
import { WidgetToggle } from "./WidgetToggle";
import { useDashboard, useDashboardActions, useUI } from "../../store";
import type { Widget } from "../../types/store";

interface DashboardProps {
	renderWidget: (widget: Widget) => ReactNode;
	onWidgetRefresh?: (widgetId: string) => void;
	className?: string;
}

export function Dashboard({
	renderWidget,
	onWidgetRefresh,
	className,
}: DashboardProps) {
	const { widgets, layout } = useDashboard();
	const { reorderWidgets, toggleWidget } = useDashboardActions();
	const { loading, errors } = useUI();

	return (
		<div className={className}>
			{/* Dashboard Header */}
			<div className="flex items-center justify-between p-4 border-b border-border">
				<div>
					<h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
					<p className="text-sm text-text-muted">Your productivity overview</p>
				</div>
				<WidgetToggle widgets={widgets} onToggleWidget={toggleWidget} />
			</div>

			{/* Dashboard Grid */}
			<DashboardGrid
				widgets={widgets}
				layout={layout}
				loading={loading}
				errors={errors}
				onWidgetReorder={reorderWidgets}
				onWidgetToggle={toggleWidget}
				onWidgetRefresh={onWidgetRefresh}
				renderWidget={renderWidget}
				className="flex-1 overflow-hidden"
			/>
		</div>
	);
}
