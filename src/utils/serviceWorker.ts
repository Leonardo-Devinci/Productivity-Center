import { Workbox } from "workbox-window";

export interface PWAUpdateInfo {
	isUpdateAvailable: boolean;
	updateSW: () => Promise<void>;
}

export interface OfflineQueueItem {
	id: string;
	url: string;
	method: string;
	headers: Record<string, string>;
	body?: string;
	timestamp: number;
	retryCount: number;
}

class ServiceWorkerManager {
	private wb: Workbox | null = null;
	private updateCallback: ((info: PWAUpdateInfo) => void) | null = null;
	private offlineQueue: OfflineQueueItem[] = [];
	private isOnline = navigator.onLine;

	constructor() {
		this.initializeServiceWorker();
		this.setupOnlineOfflineListeners();
		this.loadOfflineQueue();
	}

	private initializeServiceWorker() {
		if ("serviceWorker" in navigator) {
			this.wb = new Workbox("/sw.js");

			// Listen for service worker updates
			this.wb.addEventListener("waiting", () => {
				if (this.updateCallback) {
					this.updateCallback({
						isUpdateAvailable: true,
						updateSW: async () => {
							if (this.wb) {
								this.wb.addEventListener("controlling", () => {
									window.location.reload();
								});
								this.wb.messageSkipWaiting();
							}
						},
					});
				}
			});

			// Listen for service worker messages
			this.wb.addEventListener("message", (event) => {
				if (event.data.type === "BACKGROUND_SYNC") {
					this.handleBackgroundSync(event.data.payload);
				}
			});

			this.wb.register();
		}
	}

	private setupOnlineOfflineListeners() {
		window.addEventListener("online", () => {
			this.isOnline = true;
			this.processOfflineQueue();
		});

		window.addEventListener("offline", () => {
			this.isOnline = false;
		});
	}

	private loadOfflineQueue() {
		try {
			const stored = localStorage.getItem("pwa-offline-queue");
			if (stored) {
				this.offlineQueue = JSON.parse(stored);
			}
		} catch (error) {
			console.error("Failed to load offline queue:", error);
			this.offlineQueue = [];
		}
	}

	private saveOfflineQueue() {
		try {
			localStorage.setItem(
				"pwa-offline-queue",
				JSON.stringify(this.offlineQueue)
			);
		} catch (error) {
			console.error("Failed to save offline queue:", error);
		}
	}

	public addToOfflineQueue(request: {
		url: string;
		method: string;
		headers: Record<string, string>;
		body?: string;
	}) {
		const queueItem: OfflineQueueItem = {
			id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
			...request,
			timestamp: Date.now(),
			retryCount: 0,
		};

		this.offlineQueue.push(queueItem);
		this.saveOfflineQueue();

		// Try to process immediately if online
		if (this.isOnline) {
			this.processOfflineQueue();
		}
	}

	private async processOfflineQueue() {
		if (!this.isOnline || this.offlineQueue.length === 0) {
			return;
		}

		const itemsToProcess = [...this.offlineQueue];
		this.offlineQueue = [];

		for (const item of itemsToProcess) {
			try {
				const response = await fetch(item.url, {
					method: item.method,
					headers: item.headers,
					body: item.body,
				});

				if (!response.ok) {
					throw new Error(`HTTP ${response.status}`);
				}

				// Successfully processed, remove from queue
				console.log(`Successfully processed offline request: ${item.id}`);
			} catch (error) {
				console.error(`Failed to process offline request ${item.id}:`, error);

				// Retry logic with exponential backoff
				if (item.retryCount < 3) {
					item.retryCount++;
					this.offlineQueue.push(item);
				} else {
					console.error(
						`Giving up on offline request ${item.id} after 3 retries`
					);
				}
			}
		}

		this.saveOfflineQueue();
	}

	private handleBackgroundSync(payload: any) {
		// Handle background sync events from service worker
		console.log("Background sync event received:", payload);
		this.processOfflineQueue();
	}

	public onUpdateAvailable(callback: (info: PWAUpdateInfo) => void) {
		this.updateCallback = callback;
	}

	public isOffline(): boolean {
		return !this.isOnline;
	}

	public getOfflineQueueLength(): number {
		return this.offlineQueue.length;
	}

	public clearOfflineQueue() {
		this.offlineQueue = [];
		this.saveOfflineQueue();
	}
}

// Singleton instance
export const serviceWorkerManager = new ServiceWorkerManager();

// Hook for React components
export const useServiceWorker = () => {
	return {
		isOffline: serviceWorkerManager.isOffline(),
		queueLength: serviceWorkerManager.getOfflineQueueLength(),
		addToQueue:
			serviceWorkerManager.addToOfflineQueue.bind(serviceWorkerManager),
		clearQueue:
			serviceWorkerManager.clearOfflineQueue.bind(serviceWorkerManager),
		onUpdateAvailable:
			serviceWorkerManager.onUpdateAvailable.bind(serviceWorkerManager),
	};
};
