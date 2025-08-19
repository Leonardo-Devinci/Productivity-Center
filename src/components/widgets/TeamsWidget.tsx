/**
 * TeamsWidget - Display Microsoft Teams message counts and recent activity
 * Shows unread message counts and provides access to Teams conversations
 */

import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	MessageSquare,
	Users,
	RefreshCw,
	ExternalLink,
	AlertCircle,
	Clock,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import {
	useData,
	useDataActions,
	useServiceAuth,
	useServiceLoading,
	useServiceError,
} from "../../store";
import { serviceRegistry } from "../../services/ServiceRegistry";

export interface TeamsWidgetProps {
	onNavigate?: () => void;
	className?: string;
}

export const TeamsWidget: React.FC<TeamsWidgetProps> = ({
	onNavigate,
	className,
}) => {
	const { teams } = useData();
	const { setTeamsData } = useDataActions();
	const authStatus = useServiceAuth("teams");
	const isLoading = useServiceLoading("teams");
	const error = useServiceError("teams");

	const [refreshing, setRefreshing] = useState(false);
	const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

	const handleRefresh = useCallback(async () => {
		if (isLoading || refreshing) return;

		setRefreshing(true);
		try {
			const data = await serviceRegistry.fetchServiceData("teams");
			if (data && typeof data.unreadMessageCount === "number") {
				setTeamsData(data.unreadMessageCount);
				setLastRefresh(new Date());
			}
		} catch (error) {
			console.error("Failed to refresh Teams data:", error);
		} finally {
			setRefreshing(false);
		}
	}, [isLoading, refreshing, setTeamsData]);

	// Fetch Teams data on mount and when authenticated
	useEffect(() => {
		if (authStatus === "authenticated" && !isLoading) {
			handleRefresh();
		}
	}, [authStatus, handleRefresh, isLoading]);

	const handleTeamsClick = () => {
		window.open("https://teams.microsoft.com", "_blank", "noopener,noreferrer");
	};

	const handleAuthenticate = () => {
		const teamsService = serviceRegistry.getService("teams");
		if (teamsService) {
			teamsService.authenticate();
		}
	};

	const renderContent = () => {
		if (authStatus === "unauthenticated") {
			return (
				<div className="flex flex-col items-center justify-center py-8 text-center">
					<div className="w-16 h-16 mb-4 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
						<MessageSquare className="w-8 h-8 text-blue-600 dark:text-blue-400" />
					</div>
					<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
						Connect Microsoft Teams
					</h3>
					<p className="text-xs text-gray-500 dark:text-gray-400 mb-4 max-w-48">
						Sign in to view your Teams messages and conversations
					</p>
					<button
						onClick={handleAuthenticate}
						className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
					>
						Connect Teams
					</button>
				</div>
			);
		}

		if (error) {
			return (
				<div className="flex flex-col items-center justify-center py-8 text-center">
					<div className="w-16 h-16 mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
						<AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
					</div>
					<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
						Connection Error
					</h3>
					<p className="text-xs text-red-600 dark:text-red-400 mb-4 max-w-48">
						{error.includes("rate limit")
							? "Rate limit exceeded. Please try again later."
							: "Failed to connect to Teams"}
					</p>
					<button
						onClick={handleRefresh}
						className="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
					>
						Try Again
					</button>
				</div>
			);
		}

		if (isLoading || refreshing) {
			return (
				<div className="flex flex-col items-center justify-center py-8">
					<div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
					<p className="text-sm text-gray-500 dark:text-gray-400">
						Loading Teams data...
					</p>
				</div>
			);
		}

		return (
			<div className="space-y-4">
				{/* Message Count Display */}
				<div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50">
					<div className="flex items-center gap-3">
						<div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
							<MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
						</div>
						<div>
							<p className="text-sm font-medium text-gray-900 dark:text-gray-100">
								Recent Messages
							</p>
							<p className="text-xs text-gray-500 dark:text-gray-400">
								Last hour activity
							</p>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
							{teams.messageCount}
						</span>
						{teams.messageCount > 0 && (
							<div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
						)}
					</div>
				</div>

				{/* Quick Actions */}
				<div className="grid grid-cols-2 gap-3">
					<button
						onClick={handleTeamsClick}
						className="flex items-center gap-2 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-200"
					>
						<ExternalLink className="w-4 h-4 text-gray-600 dark:text-gray-400" />
						<span className="text-sm font-medium text-gray-900 dark:text-gray-100">
							Open Teams
						</span>
					</button>
					<button
						onClick={onNavigate}
						disabled={!onNavigate}
						className="flex items-center gap-2 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						<Users className="w-4 h-4 text-gray-600 dark:text-gray-400" />
						<span className="text-sm font-medium text-gray-900 dark:text-gray-100">
							View Chats
						</span>
					</button>
				</div>

				{/* Status Indicator */}
				{teams.messageCount === 0 && (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2, delay: 0.1 }}
						className="flex items-center justify-center py-4 text-center"
					>
						<div className="flex items-center gap-2 text-green-600 dark:text-green-400">
							<div className="w-2 h-2 bg-green-500 rounded-full" />
							<span className="text-sm font-medium">All caught up!</span>
						</div>
					</motion.div>
				)}

				{/* Last Refresh Time */}
				{lastRefresh && (
					<div className="flex items-center justify-center gap-1 text-xs text-gray-400">
						<Clock className="w-3 h-3" />
						<span>
							Updated{" "}
							{lastRefresh.toLocaleTimeString([], {
								hour: "2-digit",
								minute: "2-digit",
							})}
						</span>
					</div>
				)}
			</div>
		);
	};

	return (
		<Card variant="glass" className={`h-full w-full ${className}`}>
			<CardHeader className="pb-3">
				<div className="flex items-center justify-between">
					<CardTitle className="text-base font-medium flex items-center gap-2">
						<MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
						Teams
					</CardTitle>
					<div className="flex items-center gap-2">
						{teams.messageCount > 0 && authStatus === "authenticated" && (
							<div className="px-2 py-1 text-xs font-medium text-white bg-blue-500 rounded-full">
								{teams.messageCount} new
							</div>
						)}
						<button
							onClick={handleRefresh}
							disabled={
								isLoading || refreshing || authStatus !== "authenticated"
							}
							className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors disabled:opacity-50"
							aria-label="Refresh Teams data"
						>
							<RefreshCw
								className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
							/>
						</button>
					</div>
				</div>
			</CardHeader>

			<CardContent className="flex-1 overflow-hidden">
				<AnimatePresence mode="wait">
					<motion.div
						key={`teams-${authStatus}-${isLoading}`}
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -10 }}
						transition={{ duration: 0.2 }}
						className="h-full"
					>
						{renderContent()}
					</motion.div>
				</AnimatePresence>
			</CardContent>
		</Card>
	);
};
export default TeamsWidget;
