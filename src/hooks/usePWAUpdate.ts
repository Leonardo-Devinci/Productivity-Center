import { useState, useEffect } from "react";
import { serviceWorkerManager } from "../utils/serviceWorker";
import type { PWAUpdateInfo } from "../utils/serviceWorker";

export interface PWAUpdateState {
	isUpdateAvailable: boolean;
	isUpdating: boolean;
	updateError: string | null;
}

export const usePWAUpdate = () => {
	const [updateState, setUpdateState] = useState<PWAUpdateState>({
		isUpdateAvailable: false,
		isUpdating: false,
		updateError: null,
	});

	useEffect(() => {
		const handleUpdateAvailable = (info: PWAUpdateInfo) => {
			setUpdateState((prev) => ({
				...prev,
				isUpdateAvailable: info.isUpdateAvailable,
				updateError: null,
			}));
		};

		serviceWorkerManager.onUpdateAvailable(handleUpdateAvailable);
	}, []);

	const updateApp = async () => {
		setUpdateState((prev) => ({
			...prev,
			isUpdating: true,
			updateError: null,
		}));

		try {
			// The service worker manager will handle the actual update
			// and reload the page when complete
			await new Promise<void>((resolve) => {
				serviceWorkerManager.onUpdateAvailable((info) => {
					if (info.isUpdateAvailable) {
						info
							.updateSW()
							.then(resolve)
							.catch((error) => {
								setUpdateState((prev) => ({
									...prev,
									isUpdating: false,
									updateError: error.message || "Failed to update app",
								}));
							});
					}
				});
			});
		} catch (error) {
			setUpdateState((prev) => ({
				...prev,
				isUpdating: false,
				updateError:
					error instanceof Error ? error.message : "Failed to update app",
			}));
		}
	};

	const dismissUpdate = () => {
		setUpdateState((prev) => ({
			...prev,
			isUpdateAvailable: false,
			updateError: null,
		}));
	};

	return {
		...updateState,
		updateApp,
		dismissUpdate,
	};
};
