import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Dashboard } from "./dashboard/Dashboard";
import { ExampleWidget } from "./dashboard/ExampleWidget";
import { TodoistWidget } from "./widgets/TodoistWidget";
import { CalendarWidget } from "./widgets/CalendarWidget";
import { EmailWidget } from "./widgets/EmailWidget";
import { TeamsWidget } from "./widgets/TeamsWidget";
import { UntisWidget } from "./widgets/UntisWidget";
import { BriefingWidget } from "./widgets/BriefingWidget";
import { ErrorBoundary } from "./ErrorBoundary";
import { useUIActions, useAuthActions } from "../store";
import { initializeServices } from "../services/serviceInitialization";
import { serviceRegistry } from "../services/ServiceRegistry";
import type { Widget } from "../types/store";

export function DashboardDemo() {
	const navigate = useNavigate();
	const { setLoading, setError, clearError } = useUIActions();
	const { setServiceAuth, setInitialized } = useAuthActions();

	// Initialize services on component mount
	useEffect(() => {
		const init = async () => {
			try {
				await initializeServices();
				setInitialized(true);

				// Check authentication status for all services
				const services = serviceRegistry.getRegisteredServices();
				for (const serviceName of services) {
					const service = serviceRegistry.getService(serviceName);
					if (service) {
						const isAuth = await service.isAuthenticated();
						setServiceAuth(
							serviceName,
							isAuth ? "authenticated" : "unauthenticated"
						);
					}
				}
			} catch (error) {
				console.error("Failed to initialize services:", error);
			}
		};

		init();
	}, [setInitialized, setServiceAuth]);

	const renderWidget = (widget: Widget) => {
		// Wrap each widget in an error boundary for isolated error handling
		const WidgetWithErrorBoundary = ({
			children,
		}: {
			children: React.ReactNode;
		}) => (
			<ErrorBoundary
				fallback={
					<div className="p-4 text-center text-red-600 dark:text-red-400">
						<div className="text-2xl mb-2">⚠️</div>
						<p className="text-sm">Widget failed to load</p>
						<button
							onClick={() => window.location.reload()}
							className="mt-2 px-3 py-1 text-xs bg-red-100 dark:bg-red-900 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors"
						>
							Retry
						</button>
					</div>
				}
				onError={(error) => {
					console.error(`Widget ${widget.type} error:`, error);
					setError(widget.id, error.message);
				}}
				resetKeys={[widget.id]}
			>
				{children}
			</ErrorBoundary>
		);

		switch (widget.type) {
			case "todoist":
				return (
					<WidgetWithErrorBoundary>
						<TodoistWidget
							onNavigate={() => navigate("/todoist")}
							onTaskClick={(taskId) => {
								console.log("Task clicked:", taskId);
							}}
						/>
					</WidgetWithErrorBoundary>
				);
			case "calendar":
				return (
					<WidgetWithErrorBoundary>
						<CalendarWidget
							onNavigate={() => navigate("/calendar")}
							onEventClick={(eventId) => {
								console.log("Event clicked:", eventId);
							}}
						/>
					</WidgetWithErrorBoundary>
				);
			case "email":
				return (
					<WidgetWithErrorBoundary>
						<EmailWidget onNavigate={() => navigate("/email")} />
					</WidgetWithErrorBoundary>
				);
			case "teams":
				return (
					<WidgetWithErrorBoundary>
						<TeamsWidget onNavigate={() => navigate("/teams")} />
					</WidgetWithErrorBoundary>
				);
			case "untis":
				return (
					<WidgetWithErrorBoundary>
						<UntisWidget onNavigate={() => navigate("/untis")} />
					</WidgetWithErrorBoundary>
				);
			case "briefing":
				return (
					<WidgetWithErrorBoundary>
						<BriefingWidget
							widget={widget}
							onRefresh={() => handleWidgetRefresh(widget.id)}
						/>
					</WidgetWithErrorBoundary>
				);
			default:
				return (
					<WidgetWithErrorBoundary>
						<ExampleWidget widget={widget} />
					</WidgetWithErrorBoundary>
				);
		}
	};

	const handleWidgetRefresh = async (widgetId: string) => {
		setLoading(widgetId, true);
		clearError(widgetId);

		try {
			// Try to refresh data from the actual service
			const data = await serviceRegistry.fetchServiceData(widgetId);
			console.log(`Refreshed ${widgetId} data:`, data);
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Failed to refresh data";
			setError(widgetId, errorMessage);
		} finally {
			setLoading(widgetId, false);
		}
	};

	return (
		<ErrorBoundary
			onError={(error, errorInfo) => {
				console.error("Dashboard error:", error, errorInfo);
			}}
		>
			<div className="h-screen flex flex-col bg-bg-primary">
				<Dashboard
					renderWidget={renderWidget}
					onWidgetRefresh={handleWidgetRefresh}
					className="flex-1 flex flex-col"
				/>
			</div>
		</ErrorBoundary>
	);
}
