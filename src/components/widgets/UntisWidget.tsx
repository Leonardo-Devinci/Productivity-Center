/**
 * UntisWidget - Display today's class schedule and homework from WebUntis
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	BookOpenIcon,
	ClockIcon,
	MapPinIcon,
	AlertCircleIcon,
	RefreshCwIcon,
	LogInIcon,
	EyeIcon,
	EyeOffIcon,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import {
	useData,
	useDataActions,
	useServiceAuth,
	useServiceLoading,
	useServiceError,
	useUIActions,
	useAuthActions,
} from "../../store";
import { UntisService } from "../../services/UntisService";
import type { ClassItem } from "../../types/store";

interface UntisWidgetProps {
	onNavigate?: () => void;
}

interface UntisCredentials {
	username: string;
	password: string;
	school: string;
	server: string;
}

export const UntisWidget: React.FC<UntisWidgetProps> = ({ onNavigate }) => {
	const { untis } = useData();
	const { setUntisData } = useDataActions();
	const { setLoading, setError, clearError } = useUIActions();
	const { setServiceAuth } = useAuthActions();
	const authStatus = useServiceAuth("untis");
	const isLoading = useServiceLoading("untis");
	const error = useServiceError("untis");

	const [untisService, setUntisService] = useState<UntisService | null>(null);
	const [showAuthForm, setShowAuthForm] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const [credentials, setCredentials] = useState<UntisCredentials>({
		username: "",
		password: "",
		school: "",
		server: "neilo.webuntis.com", // Default server
	});

	const isAuthenticated = authStatus === "authenticated";

	// Initialize service when credentials are available
	useEffect(() => {
		if (credentials.server && credentials.school) {
			const service = new UntisService(credentials.server, credentials.school);
			setUntisService(service);
		}
	}, [credentials.server, credentials.school]);

	// Check authentication status on mount
	useEffect(() => {
		const checkAuth = async () => {
			if (untisService) {
				try {
					const authenticated = await untisService.isAuthenticated();
					setServiceAuth(
						"untis",
						authenticated ? "authenticated" : "unauthenticated"
					);

					if (authenticated) {
						await fetchData();
					}
				} catch (error) {
					console.error("Failed to check Untis authentication:", error);
					setServiceAuth("untis", "unauthenticated");
				}
			}
		};

		checkAuth();
	}, [untisService, setServiceAuth]);

	const handleAuthenticate = async () => {
		if (!untisService) {
			setError("untis", "Please configure server and school first");
			return;
		}

		if (!credentials.username || !credentials.password) {
			setError("untis", "Please enter username and password");
			return;
		}

		setLoading("untis", true);
		clearError("untis");

		try {
			const result = await untisService.authenticate(
				credentials.username,
				credentials.password
			);

			if (result.success) {
				setServiceAuth("untis", "authenticated");
				setShowAuthForm(false);
				await fetchData();
			} else {
				setError("untis", result.error || "Authentication failed");
				setServiceAuth("untis", "error");
			}
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Authentication failed";
			setError("untis", errorMessage);
			setServiceAuth("untis", "error");
		} finally {
			setLoading("untis", false);
		}
	};

	const fetchData = async () => {
		if (!untisService || !isAuthenticated) {
			return;
		}

		setLoading("untis", true);
		clearError("untis");

		try {
			const data = await untisService.fetchData();
			setUntisData(data.schedule);
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Failed to fetch schedule";
			setError("untis", errorMessage);

			// If authentication error, show auth form
			if (
				errorMessage.includes("authentication") ||
				errorMessage.includes("authenticated")
			) {
				setServiceAuth("untis", "unauthenticated");
				setShowAuthForm(true);
			}
		} finally {
			setLoading("untis", false);
		}
	};

	const handleSignOut = async () => {
		if (untisService) {
			try {
				await untisService.signOut();
				setServiceAuth("untis", "unauthenticated");
				setUntisData([]);
				setShowAuthForm(true);
			} catch (error) {
				console.error("Failed to sign out:", error);
			}
		}
	};

	const formatTime = (time: string): string => {
		// Time is already in HH:MM format from the service
		return time;
	};

	const getCurrentClass = (): ClassItem | null => {
		if (!untis.schedule.length) return null;

		const now = new Date();
		const currentTime = now.getHours() * 100 + now.getMinutes();

		return (
			untis.schedule.find((classItem) => {
				const startTime = parseInt(classItem.startTime.replace(":", ""));
				const endTime = parseInt(classItem.endTime.replace(":", ""));
				return currentTime >= startTime && currentTime <= endTime;
			}) || null
		);
	};

	const getNextClass = (): ClassItem | null => {
		if (!untis.schedule.length) return null;

		const now = new Date();
		const currentTime = now.getHours() * 100 + now.getMinutes();

		return (
			untis.schedule.find((classItem) => {
				const startTime = parseInt(classItem.startTime.replace(":", ""));
				return currentTime < startTime;
			}) || null
		);
	};

	const renderAuthForm = () => (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -10 }}
			className="space-y-4"
		>
			<div className="text-center">
				<BookOpenIcon className="w-8 h-8 text-blue-500 mx-auto mb-2" />
				<h3 className="text-lg font-semibold text-gray-900 dark:text-white">
					Connect to WebUntis
				</h3>
				<p className="text-sm text-gray-600 dark:text-gray-400">
					Enter your WebUntis credentials to view your class schedule
				</p>
			</div>

			<div className="space-y-3">
				<Input
					type="text"
					placeholder="Server (e.g., neilo.webuntis.com)"
					value={credentials.server}
					onChange={(e) =>
						setCredentials({ ...credentials, server: e.target.value })
					}
				/>
				<Input
					type="text"
					placeholder="School name"
					value={credentials.school}
					onChange={(e) =>
						setCredentials({ ...credentials, school: e.target.value })
					}
				/>
				<Input
					type="text"
					placeholder="Username"
					value={credentials.username}
					onChange={(e) =>
						setCredentials({ ...credentials, username: e.target.value })
					}
				/>
				<div className="relative">
					<Input
						type={showPassword ? "text" : "password"}
						placeholder="Password"
						value={credentials.password}
						onChange={(e) =>
							setCredentials({ ...credentials, password: e.target.value })
						}
					/>
					<button
						type="button"
						onClick={() => setShowPassword(!showPassword)}
						className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
					>
						{showPassword ? (
							<EyeOffIcon className="w-4 h-4" />
						) : (
							<EyeIcon className="w-4 h-4" />
						)}
					</button>
				</div>
			</div>

			<Button
				onClick={handleAuthenticate}
				disabled={
					isLoading ||
					!credentials.username ||
					!credentials.password ||
					!credentials.school ||
					!credentials.server
				}
				className="w-full"
			>
				{isLoading ? (
					<RefreshCwIcon className="w-4 h-4 animate-spin mr-2" />
				) : (
					<LogInIcon className="w-4 h-4 mr-2" />
				)}
				Connect to WebUntis
			</Button>
		</motion.div>
	);

	const renderSchedule = () => {
		const currentClass = getCurrentClass();
		const nextClass = getNextClass();

		if (!untis.schedule.length) {
			return (
				<div className="text-center py-8">
					<BookOpenIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
					<p className="text-gray-600 dark:text-gray-400">
						No classes scheduled for today
					</p>
				</div>
			);
		}

		return (
			<div className="space-y-4">
				{/* Current/Next Class Highlight */}
				{(currentClass || nextClass) && (
					<motion.div
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{ opacity: 1, scale: 1 }}
						className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800"
					>
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-blue-900 dark:text-blue-100">
									{currentClass ? "Current Class" : "Next Class"}
								</p>
								<p className="text-lg font-semibold text-blue-900 dark:text-blue-100">
									{(currentClass || nextClass)!.subject}
								</p>
							</div>
							<div className="text-right">
								<p className="text-sm text-blue-700 dark:text-blue-300">
									{formatTime((currentClass || nextClass)!.startTime)} -{" "}
									{formatTime((currentClass || nextClass)!.endTime)}
								</p>
								{(currentClass || nextClass)!.room && (
									<p className="text-sm text-blue-600 dark:text-blue-400 flex items-center justify-end">
										<MapPinIcon className="w-3 h-3 mr-1" />
										{(currentClass || nextClass)!.room}
									</p>
								)}
							</div>
						</div>
						{(currentClass || nextClass)!.homework && (
							<div className="mt-2 pt-2 border-t border-blue-200 dark:border-blue-800">
								<p className="text-sm text-blue-800 dark:text-blue-200">
									<strong>Homework:</strong>{" "}
									{(currentClass || nextClass)!.homework}
								</p>
							</div>
						)}
					</motion.div>
				)}

				{/* All Classes List */}
				<div className="space-y-2">
					<h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
						Today's Schedule ({untis.schedule.length} classes)
					</h4>
					<div className="space-y-2 max-h-48 overflow-y-auto">
						{untis.schedule.map((classItem, index) => {
							const isCurrent = currentClass?.id === classItem.id;
							const isNext = nextClass?.id === classItem.id && !currentClass;

							return (
								<motion.div
									key={classItem.id}
									initial={{ opacity: 0, x: -10 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ delay: index * 0.05 }}
									className={`p-3 rounded-lg border transition-colors ${
										isCurrent || isNext
											? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
											: "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700"
									}`}
								>
									<div className="flex items-center justify-between">
										<div className="flex-1">
											<p className="font-medium text-gray-900 dark:text-white">
												{classItem.subject}
											</p>
											<div className="flex items-center text-sm text-gray-600 dark:text-gray-400 mt-1">
												<ClockIcon className="w-3 h-3 mr-1" />
												{formatTime(classItem.startTime)} -{" "}
												{formatTime(classItem.endTime)}
												{classItem.room && (
													<>
														<MapPinIcon className="w-3 h-3 ml-3 mr-1" />
														{classItem.room}
													</>
												)}
											</div>
										</div>
									</div>
									{classItem.homework && (
										<div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
											<p className="text-sm text-gray-700 dark:text-gray-300">
												<strong>Homework:</strong> {classItem.homework}
											</p>
										</div>
									)}
								</motion.div>
							);
						})}
					</div>
				</div>
			</div>
		);
	};

	const renderError = () => (
		<div className="text-center py-8">
			<AlertCircleIcon className="w-12 h-12 text-red-500 mx-auto mb-3" />
			<p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
			<div className="space-x-2">
				<Button
					onClick={() => setShowAuthForm(true)}
					variant="outline"
					size="sm"
				>
					Reconnect
				</Button>
				<Button onClick={fetchData} variant="outline" size="sm">
					Retry
				</Button>
			</div>
		</div>
	);

	return (
		<Card className="h-full">
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium flex items-center gap-2">
					<BookOpenIcon className="w-4 h-4" />
					Class Schedule
				</CardTitle>
				<div className="flex items-center gap-2">
					{isAuthenticated && (
						<Button
							onClick={fetchData}
							variant="ghost"
							size="sm"
							disabled={isLoading}
						>
							<RefreshCwIcon
								className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
							/>
						</Button>
					)}
					{isAuthenticated && (
						<Button onClick={handleSignOut} variant="ghost" size="sm">
							Sign Out
						</Button>
					)}
				</div>
			</CardHeader>
			<CardContent>
				<AnimatePresence mode="wait">
					{error ? (
						<motion.div
							key="error"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
						>
							{renderError()}
						</motion.div>
					) : !isAuthenticated || showAuthForm ? (
						<motion.div
							key="auth"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
						>
							{renderAuthForm()}
						</motion.div>
					) : (
						<motion.div
							key="schedule"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
						>
							{renderSchedule()}
						</motion.div>
					)}
				</AnimatePresence>
			</CardContent>
		</Card>
	);
};
export default UntisWidget;
