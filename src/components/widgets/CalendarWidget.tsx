/**
 * CalendarWidget - Display today's calendar events from Google Calendar
 * Shows events with time, duration, and location information
 */

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	Calendar,
	Clock,
	MapPin,
	RefreshCw,
	ExternalLink,
	CalendarDays,
	AlertCircle,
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
import type { CalendarEvent } from "../../types/store";

export interface CalendarWidgetProps {
	onNavigate?: () => void;
	onEventClick?: (eventId: string) => void;
	className?: string;
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = React.memo(
	({ onNavigate, onEventClick, className }) => {
		const { calendar } = useData();
		const { setCalendarData } = useDataActions();
		const authStatus = useServiceAuth("google-calendar");
		const isLoading = useServiceLoading("google-calendar");
		const error = useServiceError("google-calendar");

		const [refreshing, setRefreshing] = useState(false);

		// Memoize expensive computations
		const sortedEvents = React.useMemo(
			() =>
				[...calendar.events].sort(
					(a, b) =>
						new Date(a.start.dateTime).getTime() -
						new Date(b.start.dateTime).getTime()
				),
			[calendar.events]
		);

		const currentEvents = React.useMemo(
			() =>
				calendar.events.filter((event) => {
					const now = new Date();
					const start = new Date(event.start.dateTime);
					const end = new Date(event.end.dateTime);
					return now >= start && now <= end;
				}),
			[calendar.events]
		);

		const todayEventCount = React.useMemo(
			() => calendar.events.length,
			[calendar.events]
		);

		// Fetch events on mount and when authenticated
		useEffect(() => {
			if (
				authStatus === "authenticated" &&
				!isLoading &&
				!calendar.events.length
			) {
				handleRefresh();
			}
		}, [authStatus]);

		const handleRefresh = async () => {
			if (isLoading || refreshing) return;

			setRefreshing(true);
			try {
				const data = await serviceRegistry.fetchServiceData("google-calendar");
				if (data && data.events) {
					setCalendarData(data.events);
				}
			} catch (error) {
				console.error("Failed to refresh Google Calendar data:", error);
			} finally {
				setRefreshing(false);
			}
		};

		const handleEventClick = (eventId: string) => {
			if (onEventClick) {
				onEventClick(eventId);
			}
		};

		const formatEventTime = (event: CalendarEvent) => {
			const start = new Date(event.start.dateTime);
			const end = new Date(event.end.dateTime);

			// Check if it's an all-day event
			const isAllDay =
				event.start.dateTime.includes("T00:00:00") &&
				event.end.dateTime.includes("T23:59:59");

			if (isAllDay) {
				return "All day";
			}

			const startTime = start.toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
			});

			const endTime = end.toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
			});

			return `${startTime} - ${endTime}`;
		};

		const getEventDuration = (event: CalendarEvent) => {
			const start = new Date(event.start.dateTime);
			const end = new Date(event.end.dateTime);
			const durationMs = end.getTime() - start.getTime();
			const durationMinutes = Math.floor(durationMs / (1000 * 60));

			if (durationMinutes < 60) {
				return `${durationMinutes}m`;
			}

			const hours = Math.floor(durationMinutes / 60);
			const minutes = durationMinutes % 60;

			if (minutes === 0) {
				return `${hours}h`;
			}

			return `${hours}h ${minutes}m`;
		};

		const isEventHappening = (event: CalendarEvent) => {
			const now = new Date();
			const start = new Date(event.start.dateTime);
			const end = new Date(event.end.dateTime);
			return now >= start && now <= end;
		};

		const isEventUpcoming = (event: CalendarEvent) => {
			const now = new Date();
			const start = new Date(event.start.dateTime);
			const timeDiff = start.getTime() - now.getTime();
			return timeDiff > 0 && timeDiff <= 30 * 60 * 1000; // Within 30 minutes
		};

		const renderEventItem = (event: CalendarEvent) => {
			const isHappening = isEventHappening(event);
			const isUpcoming = isEventUpcoming(event);

			return (
				<motion.div
					key={event.id}
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, x: -20 }}
					className={`group flex items-start gap-3 p-3 rounded-lg border transition-all duration-200 cursor-pointer ${
						isHappening
							? "border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20"
							: isUpcoming
							? "border-orange-300 bg-orange-50 dark:border-orange-700 dark:bg-orange-900/20"
							: "border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 hover:bg-white/80 dark:hover:bg-gray-800/80"
					}`}
					onClick={() => handleEventClick(event.id)}
				>
					<div
						className={`flex-shrink-0 mt-0.5 ${
							isHappening
								? "text-green-600 dark:text-green-400"
								: isUpcoming
								? "text-orange-600 dark:text-orange-400"
								: "text-blue-600 dark:text-blue-400"
						}`}
					>
						<Calendar className="w-5 h-5" />
					</div>

					<div className="flex-1 min-w-0">
						<div className="flex items-start justify-between gap-2">
							<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-5">
								{event.summary}
							</h3>

							{(isHappening || isUpcoming) && (
								<div
									className={`flex items-center gap-1 text-xs font-medium ${
										isHappening
											? "text-green-600 dark:text-green-400"
											: "text-orange-600 dark:text-orange-400"
									}`}
								>
									<div
										className={`w-2 h-2 rounded-full ${
											isHappening ? "bg-green-500" : "bg-orange-500"
										}`}
									/>
									{isHappening ? "Now" : "Soon"}
								</div>
							)}
						</div>

						<div className="flex items-center gap-4 mt-1">
							<div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
								<Clock className="w-3 h-3" />
								<span>{formatEventTime(event)}</span>
							</div>

							{!formatEventTime(event).includes("All day") && (
								<div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
									<span>•</span>
									<span>{getEventDuration(event)}</span>
								</div>
							)}
						</div>

						{event.location && (
							<div className="flex items-center gap-1 mt-1 text-xs text-gray-500 dark:text-gray-400">
								<MapPin className="w-3 h-3" />
								<span className="truncate">{event.location}</span>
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
							Connect Google Calendar
						</h3>
						<p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
							Sign in to view your events
						</p>
						<button
							onClick={() => {
								const calendarService =
									serviceRegistry.getService("google-calendar");
								if (calendarService) {
									calendarService.authenticate();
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
				return (
					<div className="flex flex-col items-center justify-center py-8">
						<div className="w-8 h-8 mb-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
						<p className="text-sm text-gray-500 dark:text-gray-400">
							Loading events...
						</p>
					</div>
				);
			}

			if (calendar.events.length === 0) {
				return (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<div className="w-12 h-12 mb-4 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
							<CalendarDays className="w-6 h-6 text-green-600 dark:text-green-400" />
						</div>
						<h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
							No events today
						</h3>
						<p className="text-xs text-gray-500 dark:text-gray-400">
							Enjoy your free day!
						</p>
					</div>
				);
			}

			// Use memoized sorted events

			return (
				<div className="space-y-3">
					<AnimatePresence mode="popLayout">
						{sortedEvents.slice(0, 5).map(renderEventItem)}
					</AnimatePresence>

					{sortedEvents.length > 5 && (
						<motion.button
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							onClick={onNavigate}
							className="w-full py-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
						>
							View {sortedEvents.length - 5} more events
						</motion.button>
					)}
				</div>
			);
		};

		// Use memoized values

		return (
			<Card variant="glass" className={`h-full w-full ${className}`}>
				<CardHeader className="pb-3">
					<div className="flex items-center justify-between">
						<CardTitle className="text-base font-medium">
							Today's Schedule
						</CardTitle>
						<div className="flex items-center gap-2">
							{authStatus === "authenticated" && todayEventCount > 0 && (
								<div className="text-xs text-gray-500 dark:text-gray-400">
									{currentEvents.length > 0 && (
										<span className="text-green-600 dark:text-green-400 font-medium">
											{currentEvents.length} active
										</span>
									)}
									{currentEvents.length > 0 &&
										todayEventCount > currentEvents.length && (
											<span className="mx-1">•</span>
										)}
									{todayEventCount} total
								</div>
							)}
							<button
								onClick={handleRefresh}
								disabled={isLoading || refreshing}
								className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors disabled:opacity-50"
								aria-label="Refresh events"
							>
								<RefreshCw
									className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
								/>
							</button>
							{onNavigate && (
								<button
									onClick={onNavigate}
									className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
									aria-label="View calendar"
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
export default CalendarWidget;
