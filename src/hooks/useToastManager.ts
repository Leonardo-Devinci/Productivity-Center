import { useState, useEffect } from "react";
import { toastManager } from "../utils/toastManager";
import type { Toast } from "../components/ui/Toast";

export function useToastManager() {
	const [toasts, setToasts] = useState<Toast[]>([]);

	useEffect(() => {
		const unsubscribe = toastManager.subscribe(setToasts);
		return unsubscribe;
	}, []);

	return {
		toasts,
		addToast: toastManager.add.bind(toastManager),
		removeToast: toastManager.remove.bind(toastManager),
		clearToasts: toastManager.clear.bind(toastManager),
		success: toastManager.success.bind(toastManager),
		error: toastManager.error.bind(toastManager),
		warning: toastManager.warning.bind(toastManager),
		info: toastManager.info.bind(toastManager),
		apiError: toastManager.apiError.bind(toastManager),
		networkError: toastManager.networkError.bind(toastManager),
		authError: toastManager.authError.bind(toastManager),
		rateLimitError: toastManager.rateLimitError.bind(toastManager),
		serviceUnavailableError:
			toastManager.serviceUnavailableError.bind(toastManager),
	};
}
