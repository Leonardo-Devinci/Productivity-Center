import React from "react";
import {
	useTheme,
	useDashboardActions,
	useVisibleWidgets,
	useServiceAuth,
	useServiceLoading,
	useAuthActions,
	useUIActions,
} from "../store";

/**
 * Demo component showing how to use the Zustand store
 * This demonstrates the state management implementation for task 3
 */
export const StoreDemo: React.FC = () => {
	const theme = useTheme();
	const { setTheme, toggleWidget } = useDashboardActions();
	const { setServiceAuth } = useAuthActions();
	const { setLoading } = useUIActions();
	const visibleWidgets = useVisibleWidgets();
	const todoistAuth = useServiceAuth("todoist");
	const todoistLoading = useServiceLoading("todoist");

	const handleThemeToggle = () => {
		setTheme(theme === "light" ? "dark" : "light");
	};

	const handleAuthDemo = () => {
		setLoading("todoist", true);
		setTimeout(() => {
			setServiceAuth("todoist", "authenticated");
			setLoading("todoist", false);
		}, 1000);
	};

	return (
		<div
			className={`p-6 rounded-lg ${
				theme === "dark" ? "bg-gray-800 text-white" : "bg-white text-gray-900"
			}`}
		>
			<h2 className="text-2xl font-bold mb-4">Store Demo</h2>

			<div className="space-y-4">
				{/* Theme Management */}
				<div className="border-b pb-4">
					<h3 className="text-lg font-semibold mb-2">Theme Management</h3>
					<p className="mb-2">
						Current theme: <span className="font-mono">{theme}</span>
					</p>
					<button
						onClick={handleThemeToggle}
						className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
					>
						Toggle Theme
					</button>
				</div>

				{/* Widget Management */}
				<div className="border-b pb-4">
					<h3 className="text-lg font-semibold mb-2">Widget Management</h3>
					<p className="mb-2">Visible widgets: {visibleWidgets.length}</p>
					<div className="space-y-2">
						{visibleWidgets.map((widget) => (
							<div
								key={widget.id}
								className="flex items-center justify-between"
							>
								<span>{widget.title}</span>
								<button
									onClick={() => toggleWidget(widget.id, false)}
									className="px-2 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
								>
									Hide
								</button>
							</div>
						))}
					</div>
				</div>

				{/* Authentication Demo */}
				<div className="border-b pb-4">
					<h3 className="text-lg font-semibold mb-2">Authentication State</h3>
					<p className="mb-2">
						Todoist status: <span className="font-mono">{todoistAuth}</span>
					</p>
					<p className="mb-2">
						Loading:{" "}
						<span className="font-mono">
							{todoistLoading ? "true" : "false"}
						</span>
					</p>
					<button
						onClick={handleAuthDemo}
						disabled={todoistLoading}
						className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
					>
						{todoistLoading ? "Authenticating..." : "Simulate Auth"}
					</button>
				</div>

				{/* Store Info */}
				<div>
					<h3 className="text-lg font-semibold mb-2">Store Features</h3>
					<ul className="list-disc list-inside space-y-1 text-sm">
						<li>✅ Authentication state management</li>
						<li>✅ Dashboard configuration (widgets, layout, theme)</li>
						<li>✅ Service data caching</li>
						<li>✅ UI state (loading, errors, modals)</li>
						<li>✅ Persistence for dashboard preferences</li>
						<li>✅ Type-safe selectors and actions</li>
					</ul>
				</div>
			</div>
		</div>
	);
};
