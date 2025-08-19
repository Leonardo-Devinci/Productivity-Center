/**
 * BriefingWidget - Widget for triggering daily briefings
 * Provides a button to generate and display AI-powered briefings
 */

import React, { useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
	SpeakerWaveIcon,
	SparklesIcon,
	ClockIcon,
	ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { Widget } from "../dashboard/Widget";
import { BriefingModal } from "../BriefingModal";
import {
	briefingService,
	type GeneratedBriefing,
	type BriefingOptions,
} from "../../services/BriefingService";
import { useData, useUIActions } from "../../store";
import type { BriefingData, Widget as WidgetType } from "../../types/store";

interface BriefingWidgetProps {
	widget: WidgetType;
	onRefresh?: () => void;
}

export const BriefingWidget: React.FC<BriefingWidgetProps> = ({
	widget,
	onRefresh,
}) => {
	const data = useData();
	const { setBriefingModal } = useUIActions();

	const [isGenerating, setIsGenerating] = useState(false);
	const [currentBriefing, setCurrentBriefing] =
		useState<GeneratedBriefing | null>(null);
	const [showModal, setShowModal] = useState(false);
	const [lastGenerated, setLastGenerated] = useState<Date | null>(null);

	// Check if we have any data to generate a briefing from
	const hasData = useCallback(() => {
		return (
			data.todoist.tasks.length > 0 ||
			data.calendar.events.length > 0 ||
			data.email.gmail > 0 ||
			data.email.proton > 0 ||
			data.teams.messageCount > 0 ||
			data.untis.schedule.length > 0
		);
	}, [data]);

	// Generate briefing data from store
	const generateBriefingData = useCallback((): BriefingData => {
		return {
			tasks: data.todoist.tasks,
			events: data.calendar.events,
			emailCounts: {
				gmail: data.email.gmail,
				proton: data.email.proton,
			},
			teamsMessages: data.teams.messageCount,
			classSchedule: data.untis.schedule,
			generatedAt: new Date(),
		};
	}, [data]);

	// Handle briefing generation
	const handleGenerateBriefing = useCallback(async () => {
		setIsGenerating(true);

		try {
			const briefingOptions: BriefingOptions = {
				includeGreeting: true,
				timeFormat: "12h",
				personalName: "there", // Could be made configurable
			};

			let briefing: GeneratedBriefing;

			if (hasData()) {
				const briefingData = generateBriefingData();
				briefing = briefingService.generateBriefing(
					briefingData,
					briefingOptions
				);
			} else {
				briefing = briefingService.generateFallbackBriefing(
					briefingOptions.personalName
				);
			}

			setCurrentBriefing(briefing);
			setLastGenerated(new Date());
			setShowModal(true);
			setBriefingModal(true, briefing.content, false);
		} catch (error) {
			console.error("Failed to generate briefing:", error);
		} finally {
			setIsGenerating(false);
		}
	}, [hasData, generateBriefingData, setBriefingModal]);

	// Handle modal close
	const handleCloseModal = useCallback(() => {
		setShowModal(false);
		setBriefingModal(false);
	}, [setBriefingModal]);

	// Get time since last briefing
	const getTimeSinceLastBriefing = useCallback(() => {
		if (!lastGenerated) return null;

		const now = new Date();
		const diffMs = now.getTime() - lastGenerated.getTime();
		const diffMins = Math.floor(diffMs / (1000 * 60));

		if (diffMins < 1) return "Just now";
		if (diffMins < 60) return `${diffMins}m ago`;

		const diffHours = Math.floor(diffMins / 60);
		if (diffHours < 24) return `${diffHours}h ago`;

		const diffDays = Math.floor(diffHours / 24);
		return `${diffDays}d ago`;
	}, [lastGenerated]);

	const dataAvailable = hasData();
	const timeSince = getTimeSinceLastBriefing();

	return (
		<>
			<Widget widget={widget} onRefresh={onRefresh}>
				<div className="space-y-4">
					{/* Status Information */}
					<div className="space-y-2">
						{dataAvailable ? (
							<div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
								<SparklesIcon className="w-4 h-4" />
								<span className="text-sm font-medium">
									Ready to generate briefing
								</span>
							</div>
						) : (
							<div className="flex items-center space-x-2 text-yellow-600 dark:text-yellow-400">
								<ExclamationTriangleIcon className="w-4 h-4" />
								<span className="text-sm font-medium">
									Limited data available
								</span>
							</div>
						)}

						{timeSince && (
							<div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
								<ClockIcon className="w-4 h-4" />
								<span className="text-sm">Last briefing: {timeSince}</span>
							</div>
						)}
					</div>

					{/* Data Summary */}
					<div className="grid grid-cols-2 gap-2 text-xs">
						<div className="flex justify-between">
							<span className="text-gray-600 dark:text-gray-400">Tasks:</span>
							<span className="font-medium">{data.todoist.tasks.length}</span>
						</div>
						<div className="flex justify-between">
							<span className="text-gray-600 dark:text-gray-400">Events:</span>
							<span className="font-medium">{data.calendar.events.length}</span>
						</div>
						<div className="flex justify-between">
							<span className="text-gray-600 dark:text-gray-400">Emails:</span>
							<span className="font-medium">
								{data.email.gmail + data.email.proton}
							</span>
						</div>
						<div className="flex justify-between">
							<span className="text-gray-600 dark:text-gray-400">Teams:</span>
							<span className="font-medium">{data.teams.messageCount}</span>
						</div>
					</div>

					{/* Generate Button */}
					<motion.button
						onClick={handleGenerateBriefing}
						disabled={isGenerating}
						whileHover={{ scale: 1.02 }}
						whileTap={{ scale: 0.98 }}
						className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
					>
						<div className="flex items-center justify-center space-x-2">
							{isGenerating ? (
								<>
									<motion.div
										animate={{ rotate: 360 }}
										transition={{
											duration: 1,
											repeat: Infinity,
											ease: "linear",
										}}
										className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
									/>
									<span>Generating...</span>
								</>
							) : (
								<>
									<SpeakerWaveIcon className="w-4 h-4" />
									<span>Get My Briefing</span>
								</>
							)}
						</div>
					</motion.button>

					{/* Quick Stats */}
					{currentBriefing && (
						<div className="pt-2 border-t border-gray-200 dark:border-gray-700">
							<div className="text-xs text-gray-500 dark:text-gray-400 text-center">
								Last briefing:{" "}
								{currentBriefing.summary.totalTasks +
									currentBriefing.summary.totalEvents +
									currentBriefing.summary.totalEmails +
									currentBriefing.summary.totalTeamsMessages +
									currentBriefing.summary.totalClasses}{" "}
								items
							</div>
						</div>
					)}
				</div>
			</Widget>

			{/* Briefing Modal */}
			<BriefingModal
				isOpen={showModal}
				briefing={currentBriefing}
				onClose={handleCloseModal}
			/>
		</>
	);
};
export default BriefingWidget;
