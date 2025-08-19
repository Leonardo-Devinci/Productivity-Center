import React, { Component, ReactNode } from "react";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";

interface ErrorBoundaryState {
	hasError: boolean;
	error?: Error;
	errorInfo?: React.ErrorInfo;
}

interface ErrorBoundaryProps {
	children: ReactNode;
	fallback?: ReactNode;
	onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
	resetOnPropsChange?: boolean;
	resetKeys?: Array<string | number>;
}

export class ErrorBoundary extends Component<
	ErrorBoundaryProps,
	ErrorBoundaryState
> {
	private resetTimeoutId: number | null = null;

	constructor(props: ErrorBoundaryProps) {
		super(props);
		this.state = { hasError: false };
	}

	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return {
			hasError: true,
			error,
		};
	}

	componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
		this.setState({
			error,
			errorInfo,
		});

		// Log error for debugging
		console.error("ErrorBoundary caught an error:", error, errorInfo);

		// Call custom error handler if provided
		this.props.onError?.(error, errorInfo);

		// Report error to logging service
		this.reportError(error, errorInfo);
	}

	componentDidUpdate(prevProps: ErrorBoundaryProps) {
		const { resetOnPropsChange, resetKeys } = this.props;
		const { hasError } = this.state;

		// Reset error state if resetKeys have changed
		if (
			hasError &&
			resetOnPropsChange &&
			resetKeys &&
			prevProps.resetKeys &&
			resetKeys.some((key, idx) => key !== prevProps.resetKeys![idx])
		) {
			this.resetErrorBoundary();
		}
	}

	componentWillUnmount() {
		if (this.resetTimeoutId) {
			clearTimeout(this.resetTimeoutId);
		}
	}

	resetErrorBoundary = () => {
		if (this.resetTimeoutId) {
			clearTimeout(this.resetTimeoutId);
		}

		this.setState({
			hasError: false,
			error: undefined,
			errorInfo: undefined,
		});
	};

	handleRetry = () => {
		this.resetErrorBoundary();
	};

	handleReload = () => {
		window.location.reload();
	};

	private reportError(error: Error, errorInfo: React.ErrorInfo) {
		// In a real application, you would send this to your logging service
		const errorReport = {
			message: error.message,
			stack: error.stack,
			componentStack: errorInfo.componentStack,
			timestamp: new Date().toISOString(),
			userAgent: navigator.userAgent,
			url: window.location.href,
		};

		// Store error locally for debugging
		try {
			const existingErrors = JSON.parse(
				localStorage.getItem("error_logs") || "[]"
			);
			existingErrors.push(errorReport);

			// Keep only last 10 errors to prevent storage bloat
			const recentErrors = existingErrors.slice(-10);
			localStorage.setItem("error_logs", JSON.stringify(recentErrors));
		} catch (e) {
			console.error("Failed to store error log:", e);
		}
	}

	render() {
		if (this.state.hasError) {
			if (this.props.fallback) {
				return this.props.fallback;
			}

			return (
				<Card className="p-6 m-4 max-w-md mx-auto">
					<div className="text-center">
						<div className="text-4xl mb-4">⚠️</div>
						<h2 className="text-xl font-semibold mb-2 text-red-600 dark:text-red-400">
							Something went wrong
						</h2>
						<p className="text-gray-600 dark:text-gray-400 mb-4">
							An unexpected error occurred. You can try refreshing the page or
							contact support if the problem persists.
						</p>

						{process.env.NODE_ENV === "development" && this.state.error && (
							<details className="text-left mb-4 p-3 bg-gray-100 dark:bg-gray-800 rounded text-sm">
								<summary className="cursor-pointer font-medium mb-2">
									Error Details (Development)
								</summary>
								<pre className="whitespace-pre-wrap text-xs overflow-auto">
									{this.state.error.message}
									{"\n\n"}
									{this.state.error.stack}
								</pre>
							</details>
						)}

						<div className="flex gap-2 justify-center">
							<Button onClick={this.handleRetry} variant="outline">
								Try Again
							</Button>
							<Button onClick={this.handleReload}>Reload Page</Button>
						</div>
					</div>
				</Card>
			);
		}

		return this.props.children;
	}
}

// Hook version for functional components
export function useErrorHandler() {
	const [error, setError] = React.useState<Error | null>(null);

	const resetError = React.useCallback(() => {
		setError(null);
	}, []);

	const captureError = React.useCallback((error: Error) => {
		setError(error);
		console.error("Error captured:", error);
	}, []);

	React.useEffect(() => {
		if (error) {
			// Report error
			const errorReport = {
				message: error.message,
				stack: error.stack,
				timestamp: new Date().toISOString(),
				userAgent: navigator.userAgent,
				url: window.location.href,
			};

			try {
				const existingErrors = JSON.parse(
					localStorage.getItem("error_logs") || "[]"
				);
				existingErrors.push(errorReport);
				const recentErrors = existingErrors.slice(-10);
				localStorage.setItem("error_logs", JSON.stringify(recentErrors));
			} catch (e) {
				console.error("Failed to store error log:", e);
			}
		}
	}, [error]);

	return {
		error,
		resetError,
		captureError,
		hasError: !!error,
	};
}
