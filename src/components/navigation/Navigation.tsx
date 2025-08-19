import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useIsMobile } from "../../store";

const navigationItems = [
	{ path: "/", label: "Dashboard", icon: "🏠" },
	{ path: "/calendar", label: "Calendar", icon: "📅" },
	{ path: "/todoist", label: "Tasks", icon: "✅" },
	{ path: "/email", label: "Email", icon: "📧" },
	{ path: "/teams", label: "Teams", icon: "💬" },
	{ path: "/untis", label: "Untis", icon: "🎓" },
];

export function Navigation() {
	const location = useLocation();
	const isMobile = useIsMobile();
	const [isCollapsed, setIsCollapsed] = useState(false);

	if (isMobile) {
		return (
			<nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
				<div className="flex justify-around py-2">
					{navigationItems.slice(0, 5).map((item) => (
						<Link
							key={item.path}
							to={item.path}
							className={`flex flex-col items-center py-2 px-3 rounded-lg transition-colors ${
								location.pathname === item.path
									? "text-blue-600 bg-blue-50"
									: "text-gray-600 hover:text-blue-600"
							}`}
						>
							<span className="text-xl mb-1">{item.icon}</span>
							<span className="text-xs">{item.label}</span>
						</Link>
					))}
				</div>
			</nav>
		);
	}

	return (
		<nav
			className={`fixed left-0 top-0 h-full bg-white border-r border-gray-200 z-40 transition-all duration-300 ${
				isCollapsed ? "w-16" : "w-64"
			}`}
		>
			<div className="p-4">
				<div className="flex items-center justify-between mb-8">
					{!isCollapsed && (
						<h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
					)}
					<button
						onClick={() => setIsCollapsed(!isCollapsed)}
						className="p-2 rounded-lg hover:bg-gray-100"
					>
						{isCollapsed ? "→" : "←"}
					</button>
				</div>

				<div className="space-y-2">
					{navigationItems.map((item) => (
						<Link
							key={item.path}
							to={item.path}
							className={`flex items-center gap-3 py-3 px-3 rounded-lg transition-colors ${
								location.pathname === item.path
									? "text-blue-600 bg-blue-50"
									: "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
							}`}
						>
							<span className="text-xl">{item.icon}</span>
							{!isCollapsed && (
								<span className="font-medium">{item.label}</span>
							)}
						</Link>
					))}
				</div>
			</div>
		</nav>
	);
}
