/**
 * EmailWidget - Display email counts from Gmail and Proton Mail
 * Shows Gmail unread count via API and Proton Mail count via manual input
 */

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	Mail,
	MailOpen,
	RefreshCw,
	ExternalLink,
	AlertCircle,
	Edit3,
	Check,
	X,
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

export interface EmailWidgetProps {
	onNavigate?: () => void;
	className?: string;
}

export const EmailWidget: React.FC<EmailWidgetProps> = ({
	onNavigate,
	className,
}) => {
	const { email } = useData();
	const { setEmailData } = useDataActions();
	const authStatus = useServiceAuth("gmail");
	const isLoading = useServiceLoading("gmail");
	const error = useServiceError("gmail");

	const [refreshing, setRefreshing] = useState(false);
	const [editingProton, setEditingProton] = useState(false);
	const [protonInput, setProtonInput] = useState(email.proton.toString());

	const handleRefresh = async () => {
		if (isLoading || refreshing) return;

		setRefreshing(true);
		try {
			const data = await serviceRegistry.fetchServiceData("gmail");
			if (data && typeof data.unreadCount === "number") {
				setEmailData(data.unreadCount, email.proton);
			}
		} catch (error) {
			console.error("Failed to refresh Gmail data:", error);
		} finally {
			setRefreshing(false);
		}
	};

	// Load Proton Mail count from localStorage on mount
	useEffect(() => {
		const savedProtonCount = localStorage.getItem("proton-mail-count");
		if (savedProtonCount) {
			const count = parseInt(savedProtonCount, 10);
			if (!isNaN(count) && count !== email.proton) {
				setEmailData(email.gmail, count);
			}
		}
	}, []); // Only run on mount

	// Fetch Gmail data on mount and when authenticated
	useEffect(() => {
		if (authStatus === "authenticated" && !isLoading) {
			handleRefresh();
		}
	}, [authStatus, handleRefresh, isLoading]); // Only depend on authStatus

	const handleProtonSave = () => {
		const count = parseInt(protonInput, 10);
		if (!isNaN(count) && count >= 0) {
			setEmailData(email.gmail, count);
			localStorage.setItem("proton-mail-count", count.toString());
			setEditingProton(false);
		}
	};

	const handleProtonCancel = () => {
		setProtonInput(email.proton.toString());
		setEditingProton(false);
	};

	const handleProtonMailClick = () => {
		window.open("https://mail.proton.me", "_blank", "noopener,noreferrer");
	};

	const renderGmailSection = () => {
		if (authStatus === "unauthenticated") {
			return (
				<div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50">
					<div className="flex items-center gap-3">
						<div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
							<Mail className="w-4 h-4 text-red-600 dark:text-red-400" />
						</div>
						<div>
							<p className="text-sm font-medium text-gray-900 dark:text-gray-100">
								Gmail
							</p>
							<p className="text-xs text-gray-500 dark:text-gray-400">
								Not connected
							</p>
						</div>
					</div>
					<button
						onClick={() => {
							const gmailService = serviceRegistry.getService("gmail");
							if (gmailService) {
								gmailService.authenticate();
							}
						}}
						className="px-3 py-1 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
					>
						Connect
					</button>
				</div>
			);
		}

		if (error) {
			return (
				<div className="flex items-center justify-between p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-900/20">
					<div className="flex items-center gap-3">
						<div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
							<AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
						</div>
						<div>
							<p className="text-sm font-medium text-gray-900 dark:text-gray-100">
								Gmail
							</p>
							<p className="text-xs text-red-600 dark:text-red-400">
								Connection error
							</p>
						</div>
					</div>
					<button
						onClick={handleRefresh}
						className="px-3 py-1 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
					>
						Retry
					</button>
				</div>
			);
		}

		return (
			<div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-200">
				<div className="flex items-center gap-3">
					<div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
						<Mail className="w-4 h-4 text-red-600 dark:text-red-400" />
					</div>
					<div>
						<p className="text-sm font-medium text-gray-900 dark:text-gray-100">
							Gmail
						</p>
						<p className="text-xs text-gray-500 dark:text-gray-400">
							{isLoading || refreshing ? "Loading..." : "Connected"}
						</p>
					</div>
				</div>
				<div className="flex items-center gap-2">
					{isLoading || refreshing ? (
						<div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
					) : (
						<div className="flex items-center gap-1">
							<span className="text-lg font-bold text-red-600 dark:text-red-400">
								{email.gmail}
							</span>
							<MailOpen className="w-4 h-4 text-gray-400" />
						</div>
					)}
				</div>
			</div>
		);
	};

	const renderProtonSection = () => {
		return (
			<div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-200">
				<div className="flex items-center gap-3">
					<div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
						<Mail className="w-4 h-4 text-purple-600 dark:text-purple-400" />
					</div>
					<div>
						<p className="text-sm font-medium text-gray-900 dark:text-gray-100">
							Proton Mail
						</p>
						<p className="text-xs text-gray-500 dark:text-gray-400">
							Manual input
						</p>
					</div>
				</div>
				<div className="flex items-center gap-2">
					{editingProton ? (
						<div className="flex items-center gap-1">
							<input
								type="number"
								min="0"
								value={protonInput}
								onChange={(e) => setProtonInput(e.target.value)}
								className="w-16 px-2 py-1 text-sm text-center border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										handleProtonSave();
									} else if (e.key === "Escape") {
										handleProtonCancel();
									}
								}}
								autoFocus
							/>
							<button
								onClick={handleProtonSave}
								className="p-1 text-green-600 hover:text-green-700 transition-colors"
								aria-label="Save"
							>
								<Check className="w-3 h-3" />
							</button>
							<button
								onClick={handleProtonCancel}
								className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
								aria-label="Cancel"
							>
								<X className="w-3 h-3" />
							</button>
						</div>
					) : (
						<div className="flex items-center gap-1">
							<span className="text-lg font-bold text-purple-600 dark:text-purple-400">
								{email.proton}
							</span>
							<button
								onClick={() => setEditingProton(true)}
								className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
								aria-label="Edit count"
							>
								<Edit3 className="w-3 h-3" />
							</button>
							<button
								onClick={handleProtonMailClick}
								className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
								aria-label="Open Proton Mail"
							>
								<ExternalLink className="w-3 h-3" />
							</button>
						</div>
					)}
				</div>
			</div>
		);
	};

	const totalUnread = email.gmail + email.proton;

	return (
		<Card variant="glass" className={`h-full w-full ${className}`}>
			<CardHeader className="pb-3">
				<div className="flex items-center justify-between">
					<CardTitle className="text-base font-medium">Email</CardTitle>
					<div className="flex items-center gap-2">
						{totalUnread > 0 && (
							<div className="px-2 py-1 text-xs font-medium text-white bg-red-500 rounded-full">
								{totalUnread} unread
							</div>
						)}
						<button
							onClick={handleRefresh}
							disabled={
								isLoading || refreshing || authStatus !== "authenticated"
							}
							className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors disabled:opacity-50"
							aria-label="Refresh Gmail"
						>
							<RefreshCw
								className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
							/>
						</button>
						{onNavigate && (
							<button
								onClick={onNavigate}
								className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
								aria-label="View email details"
							>
								<ExternalLink className="w-4 h-4" />
							</button>
						)}
					</div>
				</div>
			</CardHeader>

			<CardContent className="flex-1 overflow-hidden">
				<div className="space-y-3">
					<AnimatePresence mode="wait">
						<motion.div
							key="gmail-section"
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -10 }}
							transition={{ duration: 0.2 }}
						>
							{renderGmailSection()}
						</motion.div>
					</AnimatePresence>

					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2, delay: 0.1 }}
					>
						{renderProtonSection()}
					</motion.div>

					{totalUnread === 0 && authStatus === "authenticated" && (
						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.2, delay: 0.2 }}
							className="flex flex-col items-center justify-center py-4 text-center"
						>
							<div className="w-12 h-12 mb-3 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
								<MailOpen className="w-6 h-6 text-green-600 dark:text-green-400" />
							</div>
							<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
								Inbox Zero!
							</h3>
							<p className="text-xs text-gray-500 dark:text-gray-400">
								No unread emails
							</p>
						</motion.div>
					)}
				</div>
			</CardContent>
		</Card>
	);
};
export default EmailWidget;
