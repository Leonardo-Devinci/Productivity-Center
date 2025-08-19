import React from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { Button } from "./ui/Button";
import { useAppStore } from "../store";

interface WidgetErrorBoundaryProps {
	children: React.ReactNode;
	widgetId: string;
	widgetTitle: string;
	onRetry?: () => void;
}

export function WidgetErrorBoundary({
	children,
	widgetId,
	widgetTitle,
	onRetry,
}: WidgetErrorBoundaryProps) {
	const { clearError } = useAppStore();

	const handleError = (error: Error, errorInfo: React.ErrorInfo) => {
		// Log widget-specific error
		console.error(
			`Widget ${widgetId} (${widgetTitle}) error:`,
			error,
			errorInfo
		);

		// Store error in app state
		clearError(widgetId);
		setTimeout(() => {
			useAppStore.getState().setError(widgetId, error.message);
		}, 100);
	};

	const handleRetry = () => {
		clearError(widgetId);
		onRetry?.();
	};

	const fallback = (
		<div className="glass rounded-lg p-4 border border-red-200 dark:border-red-800">
			<div className="text-center">
				<div className="text-2xl mb-2">⚠️</div>
				<h3 className="font-medium text-red-600 dark:text-red-400 mb-2">
					{widgetTitle} Error
				</h3>
				<p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
					This widget encountered an error and couldn't load properly.
				</p>
				<Button
					onClick={handleRetry}
					size="sm"
					variant="outline"
					className="text-xs"
				>
					Retry Widget
				</Button>
			</div>
		</div>
	);

	return (
		<ErrorBoundary
			fallback={fallback}
			onError={handleError}
			resetKeys={[widgetId]}
			resetOnPropsChange
		>
			{children}
		</ErrorBoundary>
	);
}
