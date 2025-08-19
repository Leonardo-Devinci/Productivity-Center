import { useState, useEffect } from "react";
import { serviceWorkerManager } from "../utils/serviceWorker";

export interface OfflineState {
	isOffline: boolean;
	isOnline: boolean;
	queueLength: number;
	lastOnline: Date | null;
	connectionType: string | null;
}

export const useOffline = () => {
	const [offlineState, setOfflineState] = useState<OfflineState>({
		isOffline: !navigator.onLine,
		isOnline: navigator.onLine,
		queueLength: serviceWorkerManager.getOfflineQueueLength(),
		lastOnline: navigator.onLine ? new Date() : null,
		connectionType: getConnectionType(),
	});

	useEffect(() => {
		const updateOfflineState = () => {
			const isOnline = navigator.onLine;
			setOfflineState((prev) => ({
				...prev,
				isOffline: !isOnline,
				isOnline,
				queueLength: serviceWorkerManager.getOfflineQueueLength(),
				lastOnline: isOnline ? new Date() : prev.lastOnline,
				connectionType: getConnectionType(),
			}));
		};

		const handleOnline = () => {
			updateOfflineState();
			// Trigger queue processing
			setTimeout(updateOfflineState, 1000);
		};

		const handleOffline = () => {
			updateOfflineState();
		};

		// Listen for online/offline events
		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);

		// Listen for connection changes
		if ("connection" in navigator) {
			(navigator as any).connection.addEventListener(
				"change",
				updateOfflineState
			);
		}

		// Update queue length periodically
		const queueInterval = setInterval(() => {
			setOfflineState((prev) => ({
				...prev,
				queueLength: serviceWorkerManager.getOfflineQueueLength(),
			}));
		}, 5000);

		return () => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
			if ("connection" in navigator) {
				(navigator as any).connection.removeEventListener(
					"change",
					updateOfflineState
				);
			}
			clearInterval(queueInterval);
		};
	}, []);

	const addToOfflineQueue = (request: {
		url: string;
		method: string;
		headers: Record<string, string>;
		body?: string;
	}) => {
		serviceWorkerManager.addToOfflineQueue(request);
		setOfflineState((prev) => ({
			...prev,
			queueLength: serviceWorkerManager.getOfflineQueueLength(),
		}));
	};

	const clearOfflineQueue = () => {
		serviceWorkerManager.clearOfflineQueue();
		setOfflineState((prev) => ({
			...prev,
			queueLength: 0,
		}));
	};

	return {
		...offlineState,
		addToOfflineQueue,
		clearOfflineQueue,
	};
};

function getConnectionType(): string | null {
	if ("connection" in navigator) {
		const connection = (navigator as any).connection;
		return connection.effectiveType || connection.type || null;
	}
	return null;
}
