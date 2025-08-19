import type { Widget as WidgetType } from "../../types/store";

interface ExampleWidgetProps {
	widget: WidgetType;
}

export function ExampleWidget({ widget }: ExampleWidgetProps) {
	const getWidgetContent = () => {
		switch (widget.type) {
			case "todoist":
				return (
					<div className="space-y-2">
						<div className="flex items-center gap-2">
							<div className="w-2 h-2 bg-red-500 rounded-full" />
							<span className="text-sm">Complete project proposal</span>
						</div>
						<div className="flex items-center gap-2">
							<div className="w-2 h-2 bg-yellow-500 rounded-full" />
							<span className="text-sm">Review team feedback</span>
						</div>
						<div className="flex items-center gap-2">
							<div className="w-2 h-2 bg-green-500 rounded-full" />
							<span className="text-sm">Update documentation</span>
						</div>
					</div>
				);

			case "calendar":
				return (
					<div className="space-y-2">
						<div className="text-sm">
							<div className="font-medium">9:00 AM - Team Standup</div>
							<div className="text-text-muted">Conference Room A</div>
						</div>
						<div className="text-sm">
							<div className="font-medium">2:00 PM - Client Meeting</div>
							<div className="text-text-muted">Zoom</div>
						</div>
						<div className="text-sm">
							<div className="font-medium">4:30 PM - Code Review</div>
							<div className="text-text-muted">Dev Room</div>
						</div>
					</div>
				);

			case "email":
				return (
					<div className="space-y-3">
						<div className="flex justify-between items-center">
							<span className="text-sm font-medium">Gmail</span>
							<span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
								12
							</span>
						</div>
						<div className="flex justify-between items-center">
							<span className="text-sm font-medium">Proton Mail</span>
							<span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
								3
							</span>
						</div>
					</div>
				);

			case "teams":
				return (
					<div className="space-y-2">
						<div className="flex justify-between items-center">
							<span className="text-sm">Unread Messages</span>
							<span className="bg-purple-500 text-white text-xs px-2 py-1 rounded-full">
								7
							</span>
						</div>
						<div className="text-xs text-text-muted">
							Last activity: 2 minutes ago
						</div>
					</div>
				);

			case "untis":
				return (
					<div className="space-y-2">
						<div className="text-sm">
							<div className="font-medium">Math - Room 101</div>
							<div className="text-text-muted">10:00 - 11:30</div>
						</div>
						<div className="text-sm">
							<div className="font-medium">Physics - Lab 2</div>
							<div className="text-text-muted">13:00 - 14:30</div>
						</div>
						<div className="text-xs text-text-muted mt-2">
							Homework: Complete exercises 1-5
						</div>
					</div>
				);

			case "briefing":
				return (
					<div className="text-center space-y-3">
						<div className="text-sm text-text-muted">
							Ready to start your day?
						</div>
						<button className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
							Get My Briefing
						</button>
					</div>
				);

			default:
				return (
					<div className="text-center text-text-muted">
						<div className="text-sm">Widget content goes here</div>
					</div>
				);
		}
	};

	return <div className="h-full flex flex-col">{getWidgetContent()}</div>;
}
