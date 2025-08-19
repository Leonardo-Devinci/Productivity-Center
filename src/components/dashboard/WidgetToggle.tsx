import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "../ui/Button";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { cn } from "../../utils/cn";
import type { Widget } from "../../types/store";

interface WidgetToggleProps {
	widgets: Widget[];
	onToggleWidget: (widgetId: string, visible: boolean) => void;
	className?: string;
}

export function WidgetToggle({
	widgets,
	onToggleWidget,
	className,
}: WidgetToggleProps) {
	const [isOpen, setIsOpen] = useState(false);

	const visibleCount = widgets.filter((w) => w.visible).length;
	const totalCount = widgets.length;

	return (
		<div className={cn("relative", className)}>
			<Button
				variant="outline"
				size="sm"
				onClick={() => setIsOpen(!isOpen)}
				className="gap-2"
			>
				<GridIcon className="h-4 w-4" />
				Widgets ({visibleCount}/{totalCount})
				<motion.div
					animate={{ rotate: isOpen ? 180 : 0 }}
					transition={{ duration: 0.2 }}
				>
					<ChevronDownIcon className="h-4 w-4" />
				</motion.div>
			</Button>

			<AnimatePresence>
				{isOpen && (
					<motion.div
						initial={{ opacity: 0, y: -10, scale: 0.95 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -10, scale: 0.95 }}
						transition={{ duration: 0.2 }}
						className="absolute top-full mt-2 right-0 z-50"
					>
						<Card className="w-64 shadow-lg border">
							<CardHeader className="pb-3">
								<CardTitle className="text-sm">Widget Visibility</CardTitle>
							</CardHeader>
							<CardContent className="space-y-2">
								{widgets.map((widget) => (
									<WidgetToggleItem
										key={widget.id}
										widget={widget}
										onToggle={(visible) => onToggleWidget(widget.id, visible)}
									/>
								))}
							</CardContent>
						</Card>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Backdrop to close the dropdown */}
			{isOpen && (
				<div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
			)}
		</div>
	);
}

interface WidgetToggleItemProps {
	widget: Widget;
	onToggle: (visible: boolean) => void;
}

function WidgetToggleItem({ widget, onToggle }: WidgetToggleItemProps) {
	return (
		<motion.div
			className="flex items-center justify-between p-2 rounded-md hover:bg-bg-secondary/50 transition-colors"
			whileHover={{ scale: 1.02 }}
			whileTap={{ scale: 0.98 }}
		>
			<div className="flex items-center gap-2">
				<WidgetTypeIcon type={widget.type} />
				<span className="text-sm font-medium">{widget.title}</span>
			</div>
			<Button
				size="sm"
				variant="ghost"
				onClick={() => onToggle(!widget.visible)}
				className={cn(
					"h-6 w-10 p-0 rounded-full transition-colors",
					widget.visible
						? "bg-primary text-primary-foreground"
						: "bg-bg-muted text-text-muted"
				)}
			>
				<motion.div
					className="h-4 w-4 bg-white rounded-full shadow-sm"
					animate={{
						x: widget.visible ? 12 : -12,
					}}
					transition={{ type: "spring", stiffness: 500, damping: 30 }}
				/>
			</Button>
		</motion.div>
	);
}

function WidgetTypeIcon({ type }: { type: Widget["type"] }) {
	const iconClass = "h-4 w-4";

	switch (type) {
		case "todoist":
			return <CheckSquareIcon className={iconClass} />;
		case "calendar":
			return <CalendarIcon className={iconClass} />;
		case "email":
			return <MailIcon className={iconClass} />;
		case "teams":
			return <MessageSquareIcon className={iconClass} />;
		case "untis":
			return <BookOpenIcon className={iconClass} />;
		case "briefing":
			return <MicIcon className={iconClass} />;
		default:
			return <GridIcon className={iconClass} />;
	}
}

// Simple icon components
function GridIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<rect x="3" y="3" width="7" height="7" />
			<rect x="14" y="3" width="7" height="7" />
			<rect x="14" y="14" width="7" height="7" />
			<rect x="3" y="14" width="7" height="7" />
		</svg>
	);
}

function ChevronDownIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<polyline points="6,9 12,15 18,9" />
		</svg>
	);
}

function CheckSquareIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<polyline points="9,11 12,14 22,4" />
			<path d="m21,12v7a2,2 0 0,1 -2,2H5a2,2 0 0,1 -2,-2V5a2,2 0 0,1 2,-2h11" />
		</svg>
	);
}

function CalendarIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
			<line x1="16" y1="2" x2="16" y2="6" />
			<line x1="8" y1="2" x2="8" y2="6" />
			<line x1="3" y1="10" x2="21" y2="10" />
		</svg>
	);
}

function MailIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path d="m4,4h16c1.1,0 2,0.9 2,2v12c0,1.1 -0.9,2 -2,2H4c-1.1,0 -2,-0.9 -2,-2V6c0,-1.1 0.9,-2 2,-2z" />
			<polyline points="22,6 12,13 2,6" />
		</svg>
	);
}

function MessageSquareIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path d="m21,15a2,2 0 0,1 -2,2H7l-4,4V5a2,2 0 0,1 2,-2h14a2,2 0 0,1 2,2z" />
		</svg>
	);
}

function BookOpenIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
			<path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
		</svg>
	);
}

function MicIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path d="m12,1a3,3 0 0,0 -3,3v8a3,3 0 0,0 6,0V4a3,3 0 0,0 -3,-3z" />
			<path d="m19,10v2a7,7 0 0,1 -14,0v-2" />
			<line x1="12" y1="19" x2="12" y2="23" />
			<line x1="8" y1="23" x2="16" y2="23" />
		</svg>
	);
}
