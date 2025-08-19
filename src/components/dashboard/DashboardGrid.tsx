import { type ReactNode } from "react";
import {
	DragDropContext,
	Droppable,
	Draggable,
	type DropResult,
} from "@hello-pangea/dnd";
import { BentoGrid } from "./BentoGrid";
import { Widget } from "./Widget";
import type { Widget as WidgetType, LayoutConfig } from "../../types/store";

interface DashboardGridProps {
	widgets: WidgetType[];
	layout: LayoutConfig;
	loading: Record<string, boolean>;
	errors: Record<string, string>;
	onWidgetReorder: (widgets: WidgetType[]) => void;
	onWidgetToggle: (widgetId: string, visible: boolean) => void;
	onWidgetRefresh?: (widgetId: string) => void;
	renderWidget: (widget: WidgetType) => ReactNode;
	className?: string;
}

export function DashboardGrid({
	widgets,
	layout,
	loading,
	errors,
	onWidgetReorder,
	onWidgetToggle,
	onWidgetRefresh,
	renderWidget,
	className,
}: DashboardGridProps) {
	const visibleWidgets = widgets.filter((widget) => widget.visible);

	const handleDragEnd = (result: DropResult) => {
		if (!result.destination) {
			return;
		}

		const sourceIndex = result.source.index;
		const destinationIndex = result.destination.index;

		if (sourceIndex === destinationIndex) {
			return;
		}

		// Reorder only visible widgets
		const reorderedVisible = Array.from(visibleWidgets);
		const [removed] = reorderedVisible.splice(sourceIndex, 1);
		reorderedVisible.splice(destinationIndex, 0, removed);

		// Update positions based on new order
		const updatedVisible = reorderedVisible.map((widget, index) => ({
			...widget,
			position: {
				x: index % layout.columns,
				y: Math.floor(index / layout.columns),
			},
		}));

		// Merge with hidden widgets (keep their original positions)
		const hiddenWidgets = widgets.filter((widget) => !widget.visible);
		const allWidgets = [...updatedVisible, ...hiddenWidgets];

		onWidgetReorder(allWidgets);
	};

	const handleWidgetRefresh = (widgetId: string) => {
		if (onWidgetRefresh) {
			onWidgetRefresh(widgetId);
		}
	};

	return (
		<DragDropContext onDragEnd={handleDragEnd}>
			<Droppable droppableId="dashboard-grid" direction="horizontal">
				{(provided, snapshot) => (
					<div
						ref={provided.innerRef}
						{...provided.droppableProps}
						className={className}
					>
						<BentoGrid
							layout={layout}
							className={snapshot.isDraggingOver ? "bg-bg-secondary/50" : ""}
						>
							{visibleWidgets.map((widget, index) => (
								<Draggable
									key={widget.id}
									draggableId={widget.id}
									index={index}
								>
									{(provided, snapshot) => (
										<div
											ref={provided.innerRef}
											{...provided.draggableProps}
											{...provided.dragHandleProps}
											style={{
												...provided.draggableProps.style,
												transform: snapshot.isDragging
													? provided.draggableProps.style?.transform
													: "none",
											}}
										>
											<Widget
												widget={widget}
												loading={loading[widget.id]}
												error={errors[widget.id]}
												onRefresh={() => handleWidgetRefresh(widget.id)}
												onToggleVisibility={(visible) =>
													onWidgetToggle(widget.id, visible)
												}
												className={
													snapshot.isDragging ? "rotate-2 shadow-2xl z-50" : ""
												}
											>
												{renderWidget(widget)}
											</Widget>
										</div>
									)}
								</Draggable>
							))}
							{provided.placeholder}
						</BentoGrid>
					</div>
				)}
			</Droppable>
		</DragDropContext>
	);
}
