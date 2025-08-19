export interface ErrorLog {
	id: string;
	timestamp: string;
	level: "error" | "warning" | "info";
	message: string;
	stack?: string;
	context?: {
		service?: string;
		component?: string;
		userId?: string;
		sessionId?: string;
		url?: string;
		userAgent?: string;
		[key: string]: any;
	};
	tags?: string[];
}

export interface ErrorLoggerConfig {
	maxLogs: number;
	enableConsoleLogging: boolean;
	enableLocalStorage: boolean;
	enableRemoteLogging: boolean;
	remoteEndpoint?: string;
	sessionId?: string;
}

class ErrorLogger {
	private config: ErrorLoggerConfig;
	private sessionId: string;
	private logs: ErrorLog[] = [];

	constructor(config: Partial<ErrorLoggerConfig> = {}) {
		this.config = {
			maxLogs: 100,
			enableConsoleLogging: true,
			enableLocalStorage: true,
			enableRemoteLogging: false,
			...config,
		};

		this.sessionId = config.sessionId || this.generateSessionId();
		this.loadStoredLogs();
	}

	/**
	 * Log an error with context
	 */
	error(
		message: string,
		error?: Error,
		context?: ErrorLog["context"],
		tags?: string[]
	): void {
		this.log("error", message, error, context, tags);
	}

	/**
	 * Log a warning
	 */
	warning(
		message: string,
		context?: ErrorLog["context"],
		tags?: string[]
	): void {
		this.log("warning", message, undefined, context, tags);
	}

	/**
	 * Log an info message
	 */
	info(message: string, context?: ErrorLog["context"], tags?: string[]): void {
		this.log("info", message, undefined, context, tags);
	}

	/**
	 * Log API errors with service context
	 */
	apiError(
		service: string,
		error: any,
		endpoint?: string,
		requestData?: any
	): void {
		const context = {
			service,
			endpoint,
			requestData: requestData ? JSON.stringify(requestData) : undefined,
			url: window.location.href,
			userAgent: navigator.userAgent,
		};

		const message = `API Error in ${service}: ${error?.message || error}`;
		this.log(
			"error",
			message,
			error instanceof Error ? error : undefined,
			context,
			["api", service]
		);
	}

	/**
	 * Log component errors
	 */
	componentError(
		component: string,
		error: Error,
		props?: any,
		state?: any
	): void {
		const context = {
			component,
			props: props ? JSON.stringify(props) : undefined,
			state: state ? JSON.stringify(state) : undefined,
			url: window.location.href,
			userAgent: navigator.userAgent,
		};

		const message = `Component Error in ${component}: ${error.message}`;
		this.log("error", message, error, context, ["component", component]);
	}

	/**
	 * Log authentication errors
	 */
	authError(service: string, error: any, action?: string): void {
		const context = {
			service,
			action,
			url: window.location.href,
			userAgent: navigator.userAgent,
		};

		const message = `Auth Error in ${service}: ${error?.message || error}`;
		this.log(
			"error",
			message,
			error instanceof Error ? error : undefined,
			context,
			["auth", service]
		);
	}

	/**
	 * Core logging method
	 */
	private log(
		level: ErrorLog["level"],
		message: string,
		error?: Error,
		context?: ErrorLog["context"],
		tags?: string[]
	): void {
		const logEntry: ErrorLog = {
			id: this.generateId(),
			timestamp: new Date().toISOString(),
			level,
			message,
			stack: error?.stack,
			context: {
				...context,
				sessionId: this.sessionId,
				url: context?.url || window.location.href,
				userAgent: context?.userAgent || navigator.userAgent,
			},
			tags,
		};

		// Add to in-memory logs
		this.logs.push(logEntry);
		this.trimLogs();

		// Console logging
		if (this.config.enableConsoleLogging) {
			this.logToConsole(logEntry);
		}

		// Local storage
		if (this.config.enableLocalStorage) {
			this.saveToLocalStorage();
		}

		// Remote logging
		if (this.config.enableRemoteLogging && this.config.remoteEndpoint) {
			this.sendToRemote(logEntry);
		}
	}

	/**
	 * Get all logs or filtered logs
	 */
	getLogs(filter?: {
		level?: ErrorLog["level"];
		service?: string;
		component?: string;
		tags?: string[];
		since?: Date;
	}): ErrorLog[] {
		let filteredLogs = [...this.logs];

		if (filter) {
			if (filter.level) {
				filteredLogs = filteredLogs.filter((log) => log.level === filter.level);
			}

			if (filter.service) {
				filteredLogs = filteredLogs.filter(
					(log) => log.context?.service === filter.service
				);
			}

			if (filter.component) {
				filteredLogs = filteredLogs.filter(
					(log) => log.context?.component === filter.component
				);
			}

			if (filter.tags) {
				filteredLogs = filteredLogs.filter((log) =>
					log.tags?.some((tag) => filter.tags!.includes(tag))
				);
			}

			if (filter.since) {
				filteredLogs = filteredLogs.filter(
					(log) => new Date(log.timestamp) >= filter.since!
				);
			}
		}

		return filteredLogs.sort(
			(a, b) =>
				new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
		);
	}

	/**
	 * Clear all logs
	 */
	clearLogs(): void {
		this.logs = [];
		if (this.config.enableLocalStorage) {
			localStorage.removeItem("error_logs");
		}
	}

	/**
	 * Export logs as JSON
	 */
	exportLogs(): string {
		return JSON.stringify(this.logs, null, 2);
	}

	/**
	 * Get error statistics
	 */
	getStats(): {
		total: number;
		byLevel: Record<string, number>;
		byService: Record<string, number>;
		byComponent: Record<string, number>;
		recentErrors: number;
	} {
		const stats = {
			total: this.logs.length,
			byLevel: {} as Record<string, number>,
			byService: {} as Record<string, number>,
			byComponent: {} as Record<string, number>,
			recentErrors: 0,
		};

		const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

		this.logs.forEach((log) => {
			// Count by level
			stats.byLevel[log.level] = (stats.byLevel[log.level] || 0) + 1;

			// Count by service
			if (log.context?.service) {
				stats.byService[log.context.service] =
					(stats.byService[log.context.service] || 0) + 1;
			}

			// Count by component
			if (log.context?.component) {
				stats.byComponent[log.context.component] =
					(stats.byComponent[log.context.component] || 0) + 1;
			}

			// Count recent errors
			if (new Date(log.timestamp) >= oneHourAgo && log.level === "error") {
				stats.recentErrors++;
			}
		});

		return stats;
	}

	private generateId(): string {
		return Math.random().toString(36).substr(2, 9);
	}

	private generateSessionId(): string {
		return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
	}

	private trimLogs(): void {
		if (this.logs.length > this.config.maxLogs) {
			this.logs = this.logs.slice(-this.config.maxLogs);
		}
	}

	private logToConsole(log: ErrorLog): void {
		const consoleMethod =
			log.level === "error"
				? "error"
				: log.level === "warning"
				? "warn"
				: "info";

		console[consoleMethod](`[${log.timestamp}] ${log.message}`, {
			context: log.context,
			tags: log.tags,
			stack: log.stack,
		});
	}

	private loadStoredLogs(): void {
		if (!this.config.enableLocalStorage) return;

		try {
			const stored = localStorage.getItem("error_logs");
			if (stored) {
				const parsedLogs = JSON.parse(stored);
				if (Array.isArray(parsedLogs)) {
					this.logs = parsedLogs.slice(-this.config.maxLogs);
				}
			}
		} catch (error) {
			console.error("Failed to load stored error logs:", error);
		}
	}

	private saveToLocalStorage(): void {
		try {
			localStorage.setItem("error_logs", JSON.stringify(this.logs));
		} catch (error) {
			console.error("Failed to save error logs to localStorage:", error);
		}
	}

	private async sendToRemote(log: ErrorLog): Promise<void> {
		if (!this.config.remoteEndpoint) return;

		try {
			await fetch(this.config.remoteEndpoint, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify(log),
			});
		} catch (error) {
			console.error("Failed to send log to remote endpoint:", error);
		}
	}
}

// Global error logger instance
export const errorLogger = new ErrorLogger({
	enableRemoteLogging: process.env.NODE_ENV === "production",
	remoteEndpoint: process.env.VITE_ERROR_LOGGING_ENDPOINT,
});

// Global error handler for unhandled errors
window.addEventListener("error", (event) => {
	errorLogger.error(
		"Unhandled Error",
		event.error,
		{
			filename: event.filename,
			lineno: event.lineno,
			colno: event.colno,
		},
		["unhandled", "global"]
	);
});

// Global handler for unhandled promise rejections
window.addEventListener("unhandledrejection", (event) => {
	errorLogger.error(
		"Unhandled Promise Rejection",
		event.reason instanceof Error
			? event.reason
			: new Error(String(event.reason)),
		{
			reason: String(event.reason),
		},
		["unhandled", "promise"]
	);
});
