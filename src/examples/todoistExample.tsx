/**
 * Example usage of Todoist integration
 * Demonstrates how to set up and use the TodoistService and TodoistWidget
 */

import React from "react";
import { TodoistWidget } from "../components/widgets/TodoistWidget";
import { TodoistService } from "../services/TodoistService";
import { serviceRegistry } from "../services/ServiceRegistry";
import { initializeServices } from "../services/serviceInitialization";

// Example of setting up Todoist service manually
export function setupTodoistService() {
	const clientId = "your-todoist-client-id";
	const redirectUri = `${window.location.origin}/auth/callback/todoist`;

	const todoistService = new TodoistService(clientId, redirectUri);
	serviceRegistry.registerService("todoist", todoistService);

	console.log("Todoist service registered successfully");
}

// Example component showing how to use the TodoistWidget
export function TodoistExample() {
	const handleTaskClick = (taskId: string) => {
		console.log("Task clicked:", taskId);
		// Navigate to task details or perform other actions
	};

	const handleNavigateToTodoist = () => {
		console.log("Navigate to full Todoist view");
		// Navigate to dedicated Todoist page
	};

	return (
		<div className="p-6 max-w-md mx-auto">
			<h2 className="text-xl font-bold mb-4">Todoist Integration Example</h2>

			<div className="h-96">
				<TodoistWidget
					onTaskClick={handleTaskClick}
					onNavigate={handleNavigateToTodoist}
				/>
			</div>

			<div className="mt-4 text-sm text-gray-600">
				<p>This widget shows:</p>
				<ul className="list-disc list-inside mt-2">
					<li>Today's tasks from Todoist</li>
					<li>Task completion status</li>
					<li>Priority indicators</li>
					<li>Due times</li>
					<li>Authentication flow</li>
					<li>Error handling</li>
				</ul>
			</div>
		</div>
	);
}

// Example of initializing all services including Todoist
export async function initializeAllServices() {
	try {
		await initializeServices();
		console.log("All services initialized successfully");

		// Check which services are configured
		const configuredServices = serviceRegistry.getRegisteredServices();
		console.log("Configured services:", configuredServices);

		// Check authentication status
		for (const serviceName of configuredServices) {
			const service = serviceRegistry.getService(serviceName);
			if (service) {
				const isAuth = await service.isAuthenticated();
				console.log(`${serviceName} authentication status:`, isAuth);
			}
		}
	} catch (error) {
		console.error("Failed to initialize services:", error);
	}
}

// Example of manually authenticating with Todoist
export async function authenticateWithTodoist() {
	const todoistService = serviceRegistry.getService("todoist");
	if (!todoistService) {
		console.error(
			"Todoist service not found. Make sure to initialize services first."
		);
		return;
	}

	try {
		const result = await todoistService.authenticate();
		if (result.success) {
			console.log("Todoist authentication successful");
		} else {
			console.error("Todoist authentication failed:", result.error);
		}
	} catch (error) {
		console.error("Todoist authentication error:", error);
	}
}

// Example of fetching Todoist data
export async function fetchTodoistData() {
	try {
		const data = await serviceRegistry.fetchServiceData("todoist");
		console.log("Todoist data:", data);
		return data;
	} catch (error) {
		console.error("Failed to fetch Todoist data:", error);
		throw error;
	}
}

// Example of handling Todoist service errors
export function handleTodoistError(error: any) {
	if (error.name === "AuthenticationError") {
		console.log("Authentication required - redirecting to login");
		authenticateWithTodoist();
	} else if (error.name === "RateLimitError") {
		console.log(`Rate limited - retry after ${error.retryAfter} seconds`);
		setTimeout(() => {
			fetchTodoistData();
		}, error.retryAfter * 1000);
	} else if (error.name === "NetworkError") {
		console.log("Network error - check connection");
	} else {
		console.error("Unknown error:", error);
	}
}

// Example usage in a React app
export function App() {
	React.useEffect(() => {
		initializeAllServices();
	}, []);

	return (
		<div className="min-h-screen bg-gray-50">
			<div className="container mx-auto py-8">
				<TodoistExample />
			</div>
		</div>
	);
}
