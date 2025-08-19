import type { Toast } from "../components/ui/Toast";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastOptions {
	title: string;
	description?: string;
	type: ToastType;
	duration?: number;
	action?: {
		label: string;
		onClick: () => void;
	};
}

class ToastManager {
	private listeners: Set<(toasts: Toast[]) => void> = new Set();
	private toasts: Toast[] = [];

	subscribe(listener: (toasts: Toast[]) => void) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private notify() {
		this.listeners.forEach((listener) => listener([...this.toasts]));
	}

	add(options: ToastOptions): string {
		const id = Math.random().toString(36).substr(2, 9);
		const toast: Toast = {
			id,
			...options,
		};

		this.toasts.push(toast);
		this.notify();

		// Auto-remove toast after duration
		if (options.duration !== 0) {
			setTimeout(() => {
				this.remove(id);
			}, options.duration || 5000);
		}

		return id;
	}

	remove(id: string) {
		this.toasts = this.toasts.filter((toast) => toast.id !== id);
		this.notify();
	}

	clear() {
		this.toasts = [];
		this.notify();
	}

	// Convenience methods for different toast types
	success(title: string, description?: string, duration?: number) {
		return this.add({ title, description, type: "success", duration });
	}

	error(title: string, description?: string, duration?: number) {
		return this.add({ title, description, type: "error", duration });
	}

	warning(title: string, description?: string, duration?: number) {
		return this.add({ title, description, type: "warning", duration });
	}

	info(title: string, description?: string, duration?: number) {
		return this.add({ title, description, type: "info", duration });
	}

	// API error handling
	apiError(
		serviceName: string,
		error: any,
		canRetry: boolean = false,
		onRetry?: () => void
	) {
		const title = `${serviceName} Error`;
		let description = "An unexpected error occurred.";

		// Extract meaningful error message
		if (error?.message) {
			description = error.message;
		} else if (typeof error === "string") {
			description = error;
		}

		const options: ToastOptions = {
			title,
			description,
			type: "error",
			duration: canRetry ? 0 : 7000, // Don't auto-dismiss if retry is available
		};

		if (canRetry && onRetry) {
			options.action = {
				label: "Retry",
				onClick: onRetry,
			};
		}

		return this.add(options);
	}

	// Network error handling
	networkError(serviceName?: string, onRetry?: () => void) {
		const title = serviceName
			? `${serviceName} Connection Error`
			: "Network Error";
		const description = "Please check your internet connection and try again.";

		const options: ToastOptions = {
			title,
			description,
			type: "error",
			duration: 0, // Don't auto-dismiss network errors
		};

		if (onRetry) {
			options.action = {
				label: "Retry",
				onClick: onRetry,
			};
		}

		return this.add(options);
	}

	// Authentication error handling
	authError(serviceName: string, onReauth?: () => void) {
		const title = `${serviceName} Authentication Required`;
		const description = "Please sign in again to continue using this service.";

		const options: ToastOptions = {
			title,
			description,
			type: "warning",
			duration: 0, // Don't auto-dismiss auth errors
		};

		if (onReauth) {
			options.action = {
				label: "Sign In",
				onClick: onReauth,
			};
		}

		return this.add(options);
	}

	// Rate limit error handling
	rateLimitError(serviceName: string, retryAfter: number) {
		const title = `${serviceName} Rate Limited`;
		const description = `Too many requests. Please wait ${retryAfter} seconds before trying again.`;

		return this.add({
			title,
			description,
			type: "warning",
			duration: Math.min(retryAfter * 1000, 10000), // Show for retry duration or max 10s
		});
	}

	// Service unavailable error handling
	serviceUnavailableError(serviceName: string, onRetry?: () => void) {
		const title = `${serviceName} Unavailable`;
		const description =
			"This service is temporarily unavailable. Please try again later.";

		const options: ToastOptions = {
			title,
			description,
			type: "warning",
			duration: 8000,
		};

		if (onRetry) {
			options.action = {
				label: "Retry",
				onClick: onRetry,
			};
		}

		return this.add(options);
	}
}

export const toastManager = new ToastManager();
