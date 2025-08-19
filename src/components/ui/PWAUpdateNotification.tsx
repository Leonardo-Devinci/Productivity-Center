import { useState, useEffect } from "react";

export function PWAUpdateNotification() {
	const [showUpdate, setShowUpdate] = useState(false);

	useEffect(() => {
		// Check for service worker updates
		if ("serviceWorker" in navigator) {
			navigator.serviceWorker.addEventListener("controllerchange", () => {
				setShowUpdate(true);
			});
		}
	}, []);

	if (!showUpdate) return null;

	return (
		<div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50">
			<p className="mb-2">App updated! Refresh to see changes.</p>
			<button
				onClick={() => window.location.reload()}
				className="bg-white text-blue-600 px-3 py-1 rounded text-sm font-medium"
			>
				Refresh
			</button>
		</div>
	);
}
