import React, { useState } from "react";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { WidgetErrorBoundary } from "../components/WidgetErrorBoundary";
import { ToastContainer } from "../components/ui/Toast";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useErrorHandling } from "../hooks/useErrorHandling";
import { useToastManager } from "../hooks/useToastManager";
import { RetryManager } from "../utils/retryManager";
import { errorLogger } from "../utils/errorLogger";
import {
	APIError,
	AuthenticationError,
	NetworkError,
	RateLimitError,
	ServiceUnavailableError,
} from "../services/APIService";

// Example component that can throw errors
const ErrorProneComponent = ({
	shouldThrow = false,
	errorType = "generic",
}) => {
	if (shouldThrow) {
		switch (errorType) {
			case "network":
				throw new NetworkError("Network connection failed");
			case "auth":
				throw new AuthenticationError(
					"Authentication failed",
					"example-service"
				);
			case "api":
				throw new APIError("API request failed", "example-service", 500);
			default:
				throw new Error("Generic component error");
		}
	}

	return (
		<div className="p-4 bg-green-100 dark:bg-green-900 rounded">
			<p>✅ Component loaded successfully!</p>
		</div>
	);
};

// Example widget component
const ExampleWidget = ({ shouldFail = false }) => {
	if (shouldFail) {
		throw new Error("Widget failed to load data");
	}

	return (
		<div className="p-4">
			<h3 className="font-semibold mb-2">Example Widget</h3>
			<p>Widget content loaded successfully</p>
		</div>
	);
};

// Example API service simulation
const simulateAPICall = async (
	shouldFail: string = "none"
): Promise<string> => {
	await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate network delay

	switch (shouldFail) {
		case "network":
			throw new NetworkError("Network connection failed");
		case "auth":
			throw new AuthenticationError("Token expired", "example-service");
		case "ratelimit":
			throw new RateLimitError("Rate limit exceeded", 60, "example-service");
		case "unavailable":
			throw new ServiceUnavailableError(
				"Service temporarily unavailable",
				"example-service"
			);
		case "api":
			throw new APIError("Internal server error", "example-service", 500);
		default:
			return "API call successful";
	}
};

export function ErrorHandlingExample() {
	const [componentError, setComponentError] = useState<string>("none");
	const [widgetError, setWidgetError] = useState(false);
	const [apiError, setApiError] = useState<string>("none");
	const [isLoading, setIsLoading] = useState(false);
	const [apiResult, setApiResult] = useState<string>("");

	const errorHandling = useErrorHandling();
	const { toasts, removeToast } = useToastManager();

	const handleAPICall = async () => {
		setIsLoading(true);
		setApiResult("");

		try {
			// Create a retryable version of the API call
			const retryableAPICall = RetryManager.createRetryableFunction(
				simulateAPICall,
				{ maxRetries: 3, baseDelay: 1000 }
			);

			const result = await retryableAPICall(apiError);
			setApiResult(result);
			errorHandling.showSuccess(
				"API Success",
				"API call completed successfully"
			);
		} catch (error: any) {
			// Handle the error with appropriate user feedback
			errorHandling.handleAPIError(
				error,
				"example-service",
				{},
				() => handleAPICall(), // Retry function
				() => errorHandling.showInfo("Reauthentication", "Please sign in again") // Reauth function
			);
		} finally {
			setIsLoading(false);
		}
	};

	const handleComponentErrorTest = () => {
		try {
			// Simulate a component error
			throw new Error("Simulated component error");
		} catch (error: any) {
			errorHandling.handleComponentError(
				error,
				"ErrorHandlingExample",
				{},
				{ componentError, widgetError, apiError } // Props for debugging
			);
		}
	};

	const viewErrorLogs = () => {
		const logs = errorLogger.getLogs();
		const stats = errorLogger.getStats();

		console.group("Error Logs");
		console.log("Total logs:", stats.total);
		console.log("By level:", stats.byLevel);
		console.log("By service:", stats.byService);
		console.log("Recent errors:", stats.recentErrors);
		console.log("All logs:", logs);
		console.groupEnd();

		errorHandling.showInfo(
			"Error Logs",
			`Found ${stats.total} logs. Check console for details.`
		);
	};

	const clearErrorLogs = () => {
		errorLogger.clearLogs();
		errorHandling.showSuccess(
			"Logs Cleared",
			"All error logs have been cleared"
		);
	};

	return (
		<div className="max-w-4xl mx-auto p-6 space-y-6">
			<div className="text-center">
				<h1 className="text-3xl font-bold mb-2">Error Handling System Demo</h1>
				<p className="text-gray-600 dark:text-gray-400">
					Comprehensive error handling with boundaries, toasts, logging, and
					retry mechanisms
				</p>
			</div>

			{/* Error Boundary Demo */}
			<Card className="p-6">
				<h2 className="text-xl font-semibold mb-4">Error Boundary Demo</h2>
				<div className="space-y-4">
					<div className="flex gap-2 flex-wrap">
						<Button
							onClick={() => setComponentError("none")}
							variant={componentError === "none" ? "default" : "outline"}
							size="sm"
						>
							No Error
						</Button>
						<Button
							onClick={() => setComponentError("generic")}
							variant={componentError === "generic" ? "default" : "outline"}
							size="sm"
						>
							Generic Error
						</Button>
						<Button
							onClick={() => setComponentError("network")}
							variant={componentError === "network" ? "default" : "outline"}
							size="sm"
						>
							Network Error
						</Button>
						<Button
							onClick={() => setComponentError("auth")}
							variant={componentError === "auth" ? "default" : "outline"}
							size="sm"
						>
							Auth Error
						</Button>
					</div>

					<ErrorBoundary>
						<ErrorProneComponent
							shouldThrow={componentError !== "none"}
							errorType={componentError}
						/>
					</ErrorBoundary>
				</div>
			</Card>

			{/* Widget Error Boundary Demo */}
			<Card className="p-6">
				<h2 className="text-xl font-semibold mb-4">
					Widget Error Boundary Demo
				</h2>
				<div className="space-y-4">
					<div className="flex gap-2">
						<Button
							onClick={() => setWidgetError(false)}
							variant={!widgetError ? "default" : "outline"}
							size="sm"
						>
							Working Widget
						</Button>
						<Button
							onClick={() => setWidgetError(true)}
							variant={widgetError ? "default" : "outline"}
							size="sm"
						>
							Failing Widget
						</Button>
					</div>

					<WidgetErrorBoundary
						widgetId="example-widget"
						widgetTitle="Example Widget"
						onRetry={() => setWidgetError(false)}
					>
						<Card>
							<ExampleWidget shouldFail={widgetError} />
						</Card>
					</WidgetErrorBoundary>
				</div>
			</Card>

			{/* API Error Handling Demo */}
			<Card className="p-6">
				<h2 className="text-xl font-semibold mb-4">
					API Error Handling & Retry Demo
				</h2>
				<div className="space-y-4">
					<div className="flex gap-2 flex-wrap">
						<Button
							onClick={() => setApiError("none")}
							variant={apiError === "none" ? "default" : "outline"}
							size="sm"
						>
							Success
						</Button>
						<Button
							onClick={() => setApiError("network")}
							variant={apiError === "network" ? "default" : "outline"}
							size="sm"
						>
							Network Error
						</Button>
						<Button
							onClick={() => setApiError("auth")}
							variant={apiError === "auth" ? "default" : "outline"}
							size="sm"
						>
							Auth Error
						</Button>
						<Button
							onClick={() => setApiError("ratelimit")}
							variant={apiError === "ratelimit" ? "default" : "outline"}
							size="sm"
						>
							Rate Limit
						</Button>
						<Button
							onClick={() => setApiError("unavailable")}
							variant={apiError === "unavailable" ? "default" : "outline"}
							size="sm"
						>
							Service Down
						</Button>
					</div>

					<Button
						onClick={handleAPICall}
						disabled={isLoading}
						className="w-full"
					>
						{isLoading ? "Making API Call..." : "Make API Call"}
					</Button>

					{apiResult && (
						<div className="p-3 bg-green-100 dark:bg-green-900 rounded">
							<p>✅ {apiResult}</p>
						</div>
					)}
				</div>
			</Card>

			{/* Manual Error Testing */}
			<Card className="p-6">
				<h2 className="text-xl font-semibold mb-4">Manual Error Testing</h2>
				<div className="flex gap-2 flex-wrap">
					<Button onClick={handleComponentErrorTest} variant="outline">
						Trigger Component Error
					</Button>
					<Button
						onClick={() =>
							errorHandling.showSuccess("Success!", "This is a success message")
						}
						variant="outline"
					>
						Show Success Toast
					</Button>
					<Button
						onClick={() =>
							errorHandling.showWarning("Warning!", "This is a warning message")
						}
						variant="outline"
					>
						Show Warning Toast
					</Button>
					<Button
						onClick={() =>
							errorHandling.showInfo("Info", "This is an info message")
						}
						variant="outline"
					>
						Show Info Toast
					</Button>
				</div>
			</Card>

			{/* Error Logging Demo */}
			<Card className="p-6">
				<h2 className="text-xl font-semibold mb-4">Error Logging</h2>
				<div className="flex gap-2">
					<Button onClick={viewErrorLogs} variant="outline">
						View Error Logs
					</Button>
					<Button onClick={clearErrorLogs} variant="outline">
						Clear Error Logs
					</Button>
				</div>
			</Card>

			{/* Toast Container */}
			<ToastContainer
				toasts={toasts}
				onRemove={removeToast}
				position="top-right"
			/>
		</div>
	);
}
