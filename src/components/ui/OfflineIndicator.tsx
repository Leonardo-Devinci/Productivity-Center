import { useState, useEffect } from "react";

interface OfflineIndicatorProps {
	className?: string;
	showDetails?: boolean;
}

export function OfflineIndicator({
	className = "",
	showDetails = true,
}: OfflineIndicatorProps) {
	const [isOnline, setIsOnline] = useState(navigator.onLine);

	useEffect(() => {
		const handleOnline = () => setIsOnline(true);
		const handleOffline = () => setIsOnline(false);

		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);

		return () => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		};
	}, []);

	if (isOnline) return null;

	return (
		<div
			className={`bg-red-600 text-white p-3 rounded-lg shadow-lg ${className}`}
		>
			<div className="flex items-center gap-2">
				<div className="w-2 h-2 bg-white rounded-full"></div>
				<span className="font-medium">You're offline</span>
			</div>
			{showDetails && (
				<p className="text-sm mt-1 opacity-90">
					Some features may not work properly
				</p>
			)}
		</div>
	);
}
