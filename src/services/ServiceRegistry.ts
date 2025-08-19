/**
 * ServiceRegistry - Manages multiple API service instances
 * Provides centralized service management and lifecycle control
 */

import { APIService } from "./APIService";
import {
	RateLimitError,
	NetworkError,
	ServiceUnavailableError,
	APIErrorHandler,
} from "./APIService";

export interface ServiceStatus {
	isAuthenticated: boolean;
	isLoading: boolean;
	error?: string;
	lastFetch?: Date;
	rateLimitedUntil?: Date;
}

export interface ServiceRegistryConfig {
	maxConcurrentRequests?: number;
	globalRateLimit?: number; // requests per minute
	retryFailedServices?: boolean;
}

export class ServiceRegistry {
	private services = new Map<string, APIService>();
	private serviceStatus = new Map<string, ServiceStatus>();
	private requestQueue = new Map<string, Promise<any>>();
	private rateLimitQueue = new Map<string, NodeJS.Timeout>();
	private config: ServiceRegistryConfig;

	constructor(config: ServiceRegistryConfig = {}) {
		this.config = {
			maxConcurrentRequests: 5,
			globalRateLimit: 60, // 60 requests per minute
			retryFailedServices: true,
			...config,
		};
	}

	/**
	 * Register a new API service
	 */
	registerService(serviceName: string, service: APIService): void {
		this.services.set(serviceName, service);
		this.serviceStatus.set(serviceName, {
			isAuthenticated: false,
			isLoading: false,
		});
	}

	/**
	 * Unregister an API service
	 */
	unregisterService(serviceName: string): void {
		// Clean up any pending operations
		this.clearServiceQueue(serviceName);

		// Remove from maps
		this.services.delete(serviceName);
		this.serviceStatus.delete(serviceName);
	}

	/**
	 * Get a registered service
	 */
	getService(serviceName: string): APIService | undefined {
		return this.services.get(serviceName);
	}

	/**
	 * Get service status
	 */
	getServiceStatus(serviceName: string): ServiceStatus | undefined {
		return this.serviceStatus.get(serviceName);
	}

	/**
	 * Get all registered service names
	 */
	getRegisteredServices(): string[] {
		return Array.from(this.services.keys());
	}

	/**
	 * Get all service statuses
	 */
	getAllServiceStatuses(): Record<string, ServiceStatus> {
		const statuses: Record<string, ServiceStatus> = {};
		this.serviceStatus.forEach((status, serviceName) => {
			statuses[serviceName] = { ...status };
		});
		return statuses;
	}

	/**
	 * Authenticate a specific service
	 */
	async authenticateService(serviceName: string): Promise<boolean> {
		const service = this.services.get(serviceName);
		if (!service) {
			throw new Error(`Service ${serviceName} not registered`);
		}

		const status = this.serviceStatus.get(serviceName)!;

		// Prevent concurrent authentication attempts
		if (status.isLoading) {
			return false;
		}

		this.updateServiceStatus(serviceName, {
			isLoading: true,
			error: undefined,
		});

		try {
			const result = await service.authenticate();

			this.updateServiceStatus(serviceName, {
				isAuthenticated: result.success,
				isLoading: false,
				error: result.success ? undefined : result.error,
			});

			return result.success;
		} catch (error) {
			this.updateServiceStatus(serviceName, {
				isAuthenticated: false,
				isLoading: false,
				error: error instanceof Error ? error.message : "Authentication failed",
			});
			return false;
		}
	}

	/**
	 * Sign out from a specific service
	 */
	async signOutService(serviceName: string): Promise<void> {
		const service = this.services.get(serviceName);
		if (!service) {
			throw new Error(`Service ${serviceName} not registered`);
		}

		try {
			await service.signOut();
			this.updateServiceStatus(serviceName, {
				isAuthenticated: false,
				isLoading: false,
				error: undefined,
			});
		} catch (error) {
			console.error(`Failed to sign out from ${serviceName}:`, error);
		}
	}

	/**
	 * Fetch data from a specific service with error handling
	 */
	async fetchServiceData(serviceName: string): Promise<any> {
		const service = this.services.get(serviceName);
		if (!service) {
			throw new Error(`Service ${serviceName} not registered`);
		}

		const status = this.serviceStatus.get(serviceName)!;

		// Check if service is rate limited
		if (
			status.rateLimitedUntil &&
			Date.now() < status.rateLimitedUntil.getTime()
		) {
			throw new RateLimitError(
				`Service ${serviceName} is rate limited`,
				Math.ceil((status.rateLimitedUntil.getTime() - Date.now()) / 1000),
				serviceName
			);
		}

		// Check if service is authenticated
		if (!status.isAuthenticated) {
			const isAuth = await service.isAuthenticated();
			if (!isAuth) {
				throw new Error(`Service ${serviceName} is not authenticated`);
			}
			this.updateServiceStatus(serviceName, { isAuthenticated: true });
		}

		// Prevent concurrent requests to the same service
		const existingRequest = this.requestQueue.get(serviceName);
		if (existingRequest) {
			return existingRequest;
		}

		this.updateServiceStatus(serviceName, {
			isLoading: true,
			error: undefined,
		});

		const requestPromise = this.executeServiceRequest(serviceName, service);
		this.requestQueue.set(serviceName, requestPromise);

		try {
			const data = await requestPromise;

			this.updateServiceStatus(serviceName, {
				isLoading: false,
				lastFetch: new Date(),
				error: undefined,
			});

			return data;
		} catch (error) {
			await this.handleServiceError(serviceName, error);
			throw error;
		} finally {
			this.requestQueue.delete(serviceName);
		}
	}

	/**
	 * Execute service request with error handling
	 */
	private async executeServiceRequest(
		serviceName: string,
		service: APIService
	): Promise<any> {
		try {
			return await service.fetchData();
		} catch (error) {
			// Handle specific error types
			if (error instanceof RateLimitError) {
				const rateLimitedUntil = new Date(Date.now() + error.retryAfter * 1000);
				this.updateServiceStatus(serviceName, { rateLimitedUntil });

				// Schedule retry after rate limit expires
				this.scheduleRetry(serviceName, error.retryAfter * 1000);
			}

			throw error;
		}
	}

	/**
	 * Handle service errors and update status
	 */
	private async handleServiceError(
		serviceName: string,
		error: any
	): Promise<void> {
		const errorInfo = APIErrorHandler.handleError(error, serviceName);

		this.updateServiceStatus(serviceName, {
			isLoading: false,
			error: errorInfo.message,
		});

		// If authentication error, mark as unauthenticated
		if (errorInfo.requiresReauth) {
			this.updateServiceStatus(serviceName, { isAuthenticated: false });
		}
	}

	/**
	 * Get error information for a service error
	 */
	getErrorInfo(
		serviceName: string,
		error: any
	): {
		message: string;
		canRetry: boolean;
		requiresReauth: boolean;
		retryAfter?: number;
	} {
		return APIErrorHandler.handleError(error, serviceName);
	}

	/**
	 * Schedule retry for rate-limited service
	 */
	private scheduleRetry(serviceName: string, delayMs: number): void {
		// Clear existing retry timer
		const existingTimer = this.rateLimitQueue.get(serviceName);
		if (existingTimer) {
			clearTimeout(existingTimer);
		}

		// Schedule new retry
		const timer = setTimeout(() => {
			this.updateServiceStatus(serviceName, { rateLimitedUntil: undefined });
			this.rateLimitQueue.delete(serviceName);
		}, delayMs);

		this.rateLimitQueue.set(serviceName, timer);
	}

	/**
	 * Update service status
	 */
	private updateServiceStatus(
		serviceName: string,
		updates: Partial<ServiceStatus>
	): void {
		const currentStatus = this.serviceStatus.get(serviceName);
		if (currentStatus) {
			this.serviceStatus.set(serviceName, { ...currentStatus, ...updates });
		}
	}

	/**
	 * Clear service queue and timers
	 */
	private clearServiceQueue(serviceName: string): void {
		// Clear pending request
		this.requestQueue.delete(serviceName);

		// Clear retry timer
		const timer = this.rateLimitQueue.get(serviceName);
		if (timer) {
			clearTimeout(timer);
			this.rateLimitQueue.delete(serviceName);
		}
	}

	/**
	 * Initialize all registered services
	 */
	async initializeServices(): Promise<void> {
		const initPromises = Array.from(this.services.entries()).map(
			async ([serviceName, service]) => {
				try {
					const isAuth = await service.isAuthenticated();
					this.updateServiceStatus(serviceName, { isAuthenticated: isAuth });
				} catch (error) {
					console.error(`Failed to initialize ${serviceName}:`, error);
					this.updateServiceStatus(serviceName, {
						isAuthenticated: false,
						error:
							error instanceof Error ? error.message : "Initialization failed",
					});
				}
			}
		);

		await Promise.allSettled(initPromises);
	}

	/**
	 * Refresh all authenticated services
	 */
	async refreshAllServices(): Promise<Record<string, any>> {
		const results: Record<string, any> = {};
		const refreshPromises: Promise<void>[] = [];

		for (const [serviceName] of this.services.entries()) {
			const status = this.serviceStatus.get(serviceName);
			if (status?.isAuthenticated && !status.isLoading) {
				const promise = (async () => {
					try {
						const data = await this.fetchServiceData(serviceName);
						results[serviceName] = data;
					} catch (error) {
						console.error(`Failed to refresh ${serviceName}:`, error);
						results[serviceName] = {
							error: error instanceof Error ? error.message : "Refresh failed",
						};
					}
				})();
				refreshPromises.push(promise);
			}
		}

		await Promise.allSettled(refreshPromises);
		return results;
	}

	/**
	 * Clean up all services and timers
	 */
	destroy(): void {
		// Clear all timers
		this.rateLimitQueue.forEach((timer) => clearTimeout(timer));

		// Clear all maps
		this.services.clear();
		this.serviceStatus.clear();
		this.requestQueue.clear();
		this.rateLimitQueue.clear();
	}
}

// Singleton instance
export const serviceRegistry = new ServiceRegistry();
