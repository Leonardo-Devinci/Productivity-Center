/**
 * TodoistWidget - Display today's tasks from Todoist with completion status
 * Shows tasks due today with priority indicators and completion actions
 */

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	CheckCircle2,
	Circle,
	AlertCircle,
	Calendar,
	RefreshCw,
	ExternalLink,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { SkeletonList } from "../ui/Skeleton";
import {
	useData,
	useDataActions,
	useServiceAuth,
	useServiceLoading,
	useServiceError,
} from "../../store";
import { serviceRegistry } from "../../services/ServiceRegistry";
import {
	enhancedStaggerContainer,
	enhancedStaggerItem,
	microInteractionPresets,
	widgetContentVariants,
	getVariants,
} from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import type { Task } from "../../types/store";

export interface TodoistWidgetProps {
	onNavigate?: () => void;
	onTaskClick?: (taskId: string) => void;
	className?: string;
}

export const TodoistWidget: React.FC<TodoistWidgetProps> = React.memo(
	({ onNavigate, onTaskClick, className }) => {
		const { todoist } = useData();
		const { setTodoistData } = useDataActions();
		const authStatus = useServiceAuth("todoist");
		const isLoading = useServiceLoading("todoist");
		const error = useServiceError("todoist");
		const prefersReducedMotion = useReducedMotion();

		// Memoize expensive computations
		const activeTasks = React.useMemo(
			() => todoist.tasks.filter((task) => !task.completed),
			[todoist.tasks]
		);

		const completedCount = React.useMemo(
			() => todoist.tasks.filter((task) => task.completed).length,
			[todoist.tasks]
		);

		const totalCount = React.useMemo(
			() => todoist.tasks.length,
			[todoist.tasks]
		);

		const [refreshing, setRefreshing] = useState(false);

		// Fetch tasks on mount and when authenticated
		useEffect(() => {
			if (
				authStatus === "authenticated" &&
				!isLoading &&
				!todoist.tasks.length
			) {
				handleRefresh();
			}
		}, [authStatus]);

		const handleRefresh = async () => {
			if (isLoading || refreshing) return;

			setRefreshing(true);
			try {
				const data = await serviceRegistry.fetchServiceData("todoist");
				if (data && data.tasks) {
					setTodoistData(data.tasks);
				}
			} catch (error) {
				console.error("Failed to refresh Todoist data:", error);
			} finally {
				setRefreshing(false);
			}
		};

		const handleTaskComplete = async (taskId: string) => {
			const todoistService = serviceRegistry.getService("todoist");
			if (!todoistService || !("completeTask" in todoistService)) return;

			try {
				const success = await (todoistService as any).completeTask(taskId);
				if (success) {
					// Update local state to mark task as completed
					const updatedTasks = todoist.tasks.map((task) =>
						task.id === taskId ? { ...task, completed: true } : task
					);
					setTodoistData(updatedTasks);
				}
			} catch (error) {
				console.error("Failed to complete task:", error);
			}
		};

		const handleTaskClick = (taskId: string) => {
			if (onTaskClick) {
				onTaskClick(taskId);
			}
		};

		const getPriorityColor = (priority: number) => {
			switch (priority) {
				case 4:
					return "text-red-500"; // Urgent
				case 3:
					return "text-orange-500"; // High
				case 2:
					return "text-yellow-500"; // Medium
				default:
					return "text-gray-500"; // Normal
			}
		};

		const getPriorityLabel = (priority: number) => {
			switch (priority) {
				case 4:
					return "Urgent";
				case 3:
					return "High";
				case 2:
					return "Medium";
				default:
					return "Normal";
			}
		};

		const formatDueDate = (due?: Task["due"]) => {
			if (!due) return null;

			if (due.datetime) {
				const date = new Date(due.datetime);
				return date.toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				});
			}

			return due.string || "Today";
		};

		const renderTaskItem = (task: Task) => {
			const reducedMotionVariants = {
				initial: { opacity: 0 },
				animate: { opacity: 1 },
				exit: { opacity: 0 },
			};

			const itemVariants = getVariants(
				enhancedStaggerItem,
				reducedMotionVariants,
				prefersReducedMotion
			);

			const getItemAnimations = () => {
				if (prefersReducedMotion) {
					return {
						whileHover: { opacity: 0.8 },
						whileTap: { opacity: 0.6 },
					};
				}
				return microInteractionPresets.listItem;
			};

			return (
				<motion.div
					key={task.id}
					variants={itemVariants}
					exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -20 }}
					className={`group flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 
					bg-white/50 dark:bg-gray-800/50 transition-all duration-200 cursor-pointer ${
						task.completed ? "opacity-60" : ""
					}`}
					onClick={() => handleTaskClick(task.id)}
					{...getItemAnimations()}
				>
					<button
						onClick={(e) => {
							e.stopPropagation();
							if (!task.completed) {
								handleTaskComplete(task.id);
							}
						}}
						className={`flex-shrink-0 mt-0.5 transition-colors duration-200 ${
							task.completed
								? "text-green-500"
								: "text-gray-400 hover:text-green-500"
						}`}
						disabled={task.completed}
					>
						{task.completed ? (
							<CheckCircle2 className="w-5 h-5" />
						) : (
							<Circle className="w-5 h-5" />
						)}
					</button>

					<div className="flex-1 min-w-0">
						<div className="flex items-start justify-between gap-2">
							<p
								className={`text-sm font-medium leading-5 ${
									task.completed
										? "line-through text-gray-500 dark:text-gray-400"
										: "text-gray-900 dark:text-gray-100"
								}`}
							>
								{task.content}
							</p>

							{task.priority > 1 && (
								<div
									className={`flex items-center gap-1 ${getPriorityColor(
										task.priority
									)}`}
								>
									<AlertCircle className="w-3 h-3" />
									<span className="text-xs font-medium">
										{getPriorityLabel(task.priority)}
									</span>
								</div>
							)}
						</div>

						{task.due && (
							<div className="flex items-center gap-1 mt-1 text-xs text-gray-500 dark:text-gray-400">
								<Calendar className="w-3 h-3" />
								<span>{formatDueDate(task.due)}</span>
							</div>
						)}
					</div>
				</motion.div>
			);
		};

		const renderContent = () => {
			if (authStatus === "unauthenticated") {
				return (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<div className="w-12 h-12 mb-4 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
							<ExternalLink className="w-6 h-6 text-blue-600 dark:text-blue-400" />
						</div>
						<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
							Connect Todoist
						</h3>
						<p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
							Sign in to view your tasks
						</p>
						<button
							onClick={() => {
								const todoistService = serviceRegistry.getService("todoist");
								if (todoistService) {
									todoistService.authenticate();
								}
							}}
							className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
						>
							Connect Account
						</button>
					</div>
				);
			}

			if (error) {
				return (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<div className="w-12 h-12 mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
							<AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
						</div>
						<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
							Connection Error
						</h3>
						<p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
							{error}
						</p>
						<button
							onClick={handleRefresh}
							className="px-4 py-2 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
							aria-label="Try again"
						>
							Try Again
						</button>
					</div>
				);
			}

			if (isLoading || refreshing) {
				return <SkeletonList items={3} className="space-y-3" />;
			}

			// Use memoized activeTasks

			if (activeTasks.length === 0) {
				return (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<div className="w-12 h-12 mb-4 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
							<CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
						</div>
						<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
							All caught up!
						</h3>
						<p className="text-xs text-gray-500 dark:text-gray-400">
							No tasks due today
						</p>
					</div>
				);
			}

			const containerVariants = getVariants(
				enhancedStaggerContainer,
				{ animate: {} },
				prefersReducedMotion
			);

			return (
				<motion.div
					className="space-y-3"
					variants={containerVariants}
					initial="initial"
					animate="animate"
				>
					<AnimatePresence mode="popLayout">
						{activeTasks.slice(0, 5).map(renderTaskItem)}
					</AnimatePresence>

					{activeTasks.length > 5 && (
						<motion.button
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							onClick={onNavigate}
							className="w-full py-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
						>
							View {activeTasks.length - 5} more tasks
						</motion.button>
					)}
				</motion.div>
			);
		};

		// Use memoized counts

		return (
			<Card variant="glass" className={`h-full w-full ${className}`}>
				<CardHeader className="pb-3">
					<div className="flex items-center justify-between">
						<CardTitle className="text-base font-medium">
							Today's Tasks
						</CardTitle>
						<div className="flex items-center gap-2">
							{authStatus === "authenticated" && totalCount > 0 && (
								<div className="text-xs text-gray-500 dark:text-gray-400">
									{completedCount}/{totalCount} completed
								</div>
							)}
							<button
								onClick={handleRefresh}
								disabled={isLoading || refreshing}
								className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors disabled:opacity-50"
								aria-label="Refresh tasks"
							>
								<RefreshCw
									className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
								/>
							</button>
							{onNavigate && (
								<button
									onClick={onNavigate}
									className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
									aria-label="View all tasks"
								>
									<ExternalLink className="w-4 h-4" />
								</button>
							)}
						</div>
					</div>
				</CardHeader>

				<CardContent className="flex-1 overflow-hidden">
					{renderContent()}
				</CardContent>
			</Card>
		);
	}
);
