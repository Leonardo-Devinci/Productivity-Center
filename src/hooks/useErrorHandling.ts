import { useCallback } from "react";
import { useAppStore } from "../store";
import { useToastManager } from "./useToastManager";
import { errorLogger } from "../utils/errorLogger";
import { APIErrorHandler } from "../services/APIService";
import type {
	APIError,
	AuthenticationError,
	NetworkError,
	RateLimitError,
	ServiceUnavailableError,
} from "../services/APIService";

export interface ErrorHandlingOptions {
	showToast?: boolean;
	logError?: boolean;
	updateStore?: boolean;
	component?: string;
	service?: string;
}

export function useErrorHandling() {
	const { setError, clearError } = useAppStore();
	const toast = useToastManager();

	/**
	 * Handle API errors with appropriate user feedback and logging
	 */
	const handleAPIError = useCallback(
		(
			error: any,
			serviceName: string,
			options: ErrorHandlingOptions = {},
			onRetry?: () => void,
			onReauth?: () => void
		) => {
			const { showToast = true, logError = true, updateStore = true } = options;

			// Log the error
			if (logError) {
				errorLogger.apiError(serviceName, error);
			}

			// Get error handling info
			const errorInfo = APIErrorHandler.handleError(error, serviceName);

			// Update store with error state
			if (updateStore) {
				setError(serviceName, errorInfo.message);
			}

			// Show appropriate toast notification
			if (showToast) {
				if (error instanceof AuthenticationError || errorInfo.requiresReauth) {
					toast.authError(serviceName, onReauth);
				} else if (error instanceof RateLimitError) {
					toast.rateLimitError(serviceName, error.retryAfter);
				} else if (error instanceof NetworkError) {
					toast.networkError(serviceName, onRetry);
				} else if (error instanceof ServiceUnavailableError) {
					toast.serviceUnavailableError(serviceName, onRetry);
				} else {
					toast.apiError(
						serviceName,
						errorInfo.message,
						errorInfo.canRetry,
						onRetry
					);
				}
			}

			return errorInfo;
		},
		[setError, toast]
	);

	/**
	 * Handle component errors
	 */
	const handleComponentError = useCallback(
		(
			error: Error,
			componentName: string,
			options: ErrorHandlingOptions = {},
			props?: any,
			state?: any
		) => {
			const { showToast = true, logError = true, updateStore = true } = options;

			// Log the error
			if (logError) {
				errorLogger.componentError(componentName, error, props, state);
			}

			// Update store with error state
			if (updateStore) {
				setError(componentName, error.message);
			}

			// Show toast notification
			if (showToast) {
				toast.error(
					`${componentName} Error`,
					"A component error occurred. Please try refreshing the page."
				);
			}
		},
		[setError, toast]
	);

	/**
	 * Handle authentication errors
	 */
	const handleAuthError = useCallback(
		(
			error: any,
			serviceName: string,
			options: ErrorHandlingOptions = {},
			onReauth?: () => void
		) => {
			const { showToast = true, logError = true, updateStore = true } = options;

			// Log the error
			if (logError) {
				errorLogger.authError(serviceName, error);
			}

			// Update store with error state
			if (updateStore) {
				setError(serviceName, `Authentication required for ${serviceName}`);
			}

			// Show auth error toast
			if (showToast) {
				toast.authError(serviceName, onReauth);
			}
		},
		[setError, toast]
	);

	/**
	 * Handle network errors
	 */
	const handleNetworkError = useCallback(
		(
			error: any,
			serviceName?: string,
			options: ErrorHandlingOptions = {},
			onRetry?: () => void
		) => {
			const { showToast = true, logError = true, updateStore = true } = options;

			// Log the error
			if (logError) {
				errorLogger.error(
					`Network error${serviceName ? ` for ${serviceName}` : ""}`,
					error instanceof Error ? error : new Error(String(error)),
					{ service: serviceName },
					["network", ...(serviceName ? [serviceName] : [])]
				);
			}

			// Update store with error state
			if (updateStore && serviceName) {
				setError(serviceName, "Network connection error");
			}

			// Show network error toast
			if (showToast) {
				toast.networkError(serviceName, onRetry);
			}
		},
		[setError, toast]
	);

	/**
	 * Handle generic errors
	 */
	const handleGenericError = useCallback(
		(
			error: any,
			context: string,
			options: ErrorHandlingOptions = {},
			onRetry?: () => void
		) => {
			const { showToast = true, logError = true, updateStore = true } = options;

			const errorMessage = error?.message || String(error);

			// Log the error
			if (logError) {
				errorLogger.error(
					`Error in ${context}`,
					error instanceof Error ? error : new Error(errorMessage),
					{ context },
					["generic", context]
				);
			}

			// Update store with error state
			if (updateStore) {
				setError(context, errorMessage);
			}

			// Show generic error toast
			if (showToast) {
				toast.error(`${context} Error`, errorMessage, onRetry ? 0 : undefined);
			}
		},
		[setError, toast]
	);

	/**
	 * Clear error state for a service/component
	 */
	const clearErrorState = useCallback(
		(key: string) => {
			clearError(key);
		},
		[clearError]
	);

	/**
	 * Show success message
	 */
	const showSuccess = useCallback(
		(title: string, description?: string) => {
			toast.success(title, description);
		},
		[toast]
	);

	/**
	 * Show warning message
	 */
	const showWarning = useCallback(
		(title: string, description?: string) => {
			toast.warning(title, description);
		},
		[toast]
	);

	/**
	 * Show info message
	 */
	const showInfo = useCallback(
		(title: string, description?: string) => {
			toast.info(title, description);
		},
		[toast]
	);

	/**
	 * Create an error handler for a specific service
	 */
	const createServiceErrorHandler = useCallback(
		(serviceName: string, onRetry?: () => void, onReauth?: () => void) => {
			return (error: any, options: ErrorHandlingOptions = {}) => {
				return handleAPIError(error, serviceName, options, onRetry, onReauth);
			};
		},
		[handleAPIError]
	);

	/**
	 * Create an error handler for a specific component
	 */
	const createComponentErrorHandler = useCallback(
		(componentName: string) => {
			return (
				error: Error,
				options: ErrorHandlingOptions = {},
				props?: any,
				state?: any
			) => {
				return handleComponentError(
					error,
					componentName,
					options,
					props,
					state
				);
			};
		},
		[handleComponentError]
	);

	return {
		// Error handlers
		handleAPIError,
		handleComponentError,
		handleAuthError,
		handleNetworkError,
		handleGenericError,

		// State management
		clearErrorState,

		// Success/info messages
		showSuccess,
		showWarning,
		showInfo,

		// Factory methods
		createServiceErrorHandler,
		createComponentErrorHandler,

		// Direct access to toast manager
		toast,
	};
}
