/**
 * BriefingModal - Modal component for displaying and playing daily briefings
 * Integrates with Web Speech API for audio playback
 */

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	XMarkIcon,
	PlayIcon,
	PauseIcon,
	StopIcon,
	SpeakerWaveIcon,
	SpeakerXMarkIcon,
} from "@heroicons/react/24/outline";
import {
	briefingService,
	type GeneratedBriefing,
} from "../services/BriefingService";
import { useUIActions } from "../store";

interface BriefingModalProps {
	isOpen: boolean;
	briefing: GeneratedBriefing | null;
	onClose: () => void;
}

interface SpeechControls {
	isPlaying: boolean;
	isPaused: boolean;
	canSpeak: boolean;
	volume: number;
	rate: number;
	pitch: number;
}

export const BriefingModal: React.FC<BriefingModalProps> = ({
	isOpen,
	briefing,
	onClose,
}) => {
	const { setBriefingModal } = useUIActions();

	const [speechControls, setSpeechControls] = useState<SpeechControls>({
		isPlaying: false,
		isPaused: false,
		canSpeak: typeof window !== "undefined" && "speechSynthesis" in window,
		volume: 1.0,
		rate: 1.0,
		pitch: 1.0,
	});

	const [availableVoices, setAvailableVoices] = useState<
		SpeechSynthesisVoice[]
	>([]);
	const [selectedVoice, setSelectedVoice] = useState<string>("");

	// Load available voices
	useEffect(() => {
		if (speechControls.canSpeak) {
			const loadVoices = () => {
				const voices = briefingService.getAvailableVoices();
				setAvailableVoices(voices);

				// Set default voice (prefer English voices)
				const englishVoice = voices.find(
					(voice) => voice.lang.startsWith("en") && voice.localService
				);
				if (englishVoice && !selectedVoice) {
					setSelectedVoice(englishVoice.name);
				}
			};

			// Load voices immediately
			loadVoices();

			// Also listen for voices changed event (some browsers load voices asynchronously)
			if (window.speechSynthesis) {
				window.speechSynthesis.onvoiceschanged = loadVoices;
			}
		}
	}, [speechControls.canSpeak, selectedVoice]);

	// Update playing state
	useEffect(() => {
		const checkPlayingState = () => {
			const isPlaying = briefingService.isSpeaking();
			setSpeechControls((prev) => ({
				...prev,
				isPlaying,
				isPaused: false, // Reset pause state when checking
			}));
		};

		const interval = setInterval(checkPlayingState, 100);
		return () => clearInterval(interval);
	}, []);

	// Handle play/pause
	const handlePlayPause = useCallback(async () => {
		if (!briefing || !speechControls.canSpeak) return;

		try {
			if (speechControls.isPlaying) {
				if (speechControls.isPaused) {
					briefingService.resumeSpeaking();
					setSpeechControls((prev) => ({ ...prev, isPaused: false }));
				} else {
					briefingService.pauseSpeaking();
					setSpeechControls((prev) => ({ ...prev, isPaused: true }));
				}
			} else {
				// Start speaking
				setBriefingModal(true, briefing.content, true);

				await briefingService.speakBriefing(briefing.content, {
					rate: speechControls.rate,
					pitch: speechControls.pitch,
					volume: speechControls.volume,
					voice: selectedVoice,
				});

				// Update state when speech ends
				setBriefingModal(true, briefing.content, false);
				setSpeechControls((prev) => ({
					...prev,
					isPlaying: false,
					isPaused: false,
				}));
			}
		} catch (error) {
			console.error("Speech synthesis error:", error);
			setBriefingModal(true, briefing.content, false);
			setSpeechControls((prev) => ({
				...prev,
				isPlaying: false,
				isPaused: false,
			}));
		}
	}, [briefing, speechControls, selectedVoice, setBriefingModal]);

	// Handle stop
	const handleStop = useCallback(() => {
		briefingService.stopSpeaking();
		setBriefingModal(true, briefing?.content || "", false);
		setSpeechControls((prev) => ({
			...prev,
			isPlaying: false,
			isPaused: false,
		}));
	}, [briefing, setBriefingModal]);

	// Handle close
	const handleClose = useCallback(() => {
		handleStop();
		onClose();
	}, [handleStop, onClose]);

	// Handle escape key
	useEffect(() => {
		const handleEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape" && isOpen) {
				handleClose();
			}
		};

		document.addEventListener("keydown", handleEscape);
		return () => document.removeEventListener("keydown", handleEscape);
	}, [isOpen, handleClose]);

	if (!briefing) return null;

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					{/* Backdrop */}
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
						onClick={handleClose}
					/>

					{/* Modal */}
					<motion.div
						initial={{ opacity: 0, scale: 0.95, y: 20 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: 20 }}
						className="fixed inset-4 md:inset-8 lg:inset-16 z-50 flex items-center justify-center"
					>
						<div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/50 w-full max-w-4xl max-h-full overflow-hidden">
							{/* Header */}
							<div className="flex items-center justify-between p-6 border-b border-gray-200/50 dark:border-gray-700/50">
								<div className="flex items-center space-x-3">
									<SpeakerWaveIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
									<h2 className="text-xl font-semibold text-gray-900 dark:text-white">
										Daily Briefing
									</h2>
									<span className="text-sm text-gray-500 dark:text-gray-400">
										{briefing.generatedAt.toLocaleTimeString("en-US", {
											hour: "numeric",
											minute: "2-digit",
										})}
									</span>
								</div>
								<button
									onClick={handleClose}
									className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
									aria-label="Close briefing"
								>
									<XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
								</button>
							</div>

							{/* Content */}
							<div className="p-6 overflow-y-auto max-h-96">
								<div className="prose prose-gray dark:prose-invert max-w-none">
									<p className="text-lg leading-relaxed text-gray-700 dark:text-gray-300">
										{briefing.content}
									</p>
								</div>

								{/* Summary Stats */}
								<div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-4">
									{[
										{
											label: "Tasks",
											value: briefing.summary.totalTasks,
											color: "text-blue-600",
										},
										{
											label: "Events",
											value: briefing.summary.totalEvents,
											color: "text-green-600",
										},
										{
											label: "Emails",
											value: briefing.summary.totalEmails,
											color: "text-purple-600",
										},
										{
											label: "Teams",
											value: briefing.summary.totalTeamsMessages,
											color: "text-orange-600",
										},
										{
											label: "Classes",
											value: briefing.summary.totalClasses,
											color: "text-red-600",
										},
									].map((stat) => (
										<div
											key={stat.label}
											className="text-center p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
										>
											<div className={`text-2xl font-bold ${stat.color}`}>
												{stat.value}
											</div>
											<div className="text-sm text-gray-500 dark:text-gray-400">
												{stat.label}
											</div>
										</div>
									))}
								</div>
							</div>

							{/* Audio Controls */}
							{speechControls.canSpeak && (
								<div className="p-6 border-t border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/50">
									<div className="flex items-center justify-between">
										{/* Playback Controls */}
										<div className="flex items-center space-x-3">
											<button
												onClick={handlePlayPause}
												className="flex items-center justify-center w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors shadow-lg"
												aria-label={speechControls.isPlaying ? "Pause" : "Play"}
											>
												{speechControls.isPlaying &&
												!speechControls.isPaused ? (
													<PauseIcon className="w-6 h-6" />
												) : (
													<PlayIcon className="w-6 h-6 ml-0.5" />
												)}
											</button>

											<button
												onClick={handleStop}
												disabled={!speechControls.isPlaying}
												className="flex items-center justify-center w-10 h-10 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
												aria-label="Stop"
											>
												<StopIcon className="w-5 h-5" />
											</button>

											{speechControls.isPlaying && (
												<div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
													<SpeakerWaveIcon className="w-4 h-4" />
													<span>
														{speechControls.isPaused ? "Paused" : "Playing"}
													</span>
												</div>
											)}
										</div>

										{/* Voice Selection */}
										{availableVoices.length > 0 && (
											<div className="flex items-center space-x-3">
												<label className="text-sm text-gray-600 dark:text-gray-400">
													Voice:
												</label>
												<select
													value={selectedVoice}
													onChange={(e) => setSelectedVoice(e.target.value)}
													disabled={speechControls.isPlaying}
													className="px-3 py-1 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
												>
													{availableVoices
														.filter((voice) => voice.lang.startsWith("en"))
														.map((voice) => (
															<option key={voice.name} value={voice.name}>
																{voice.name} ({voice.lang})
															</option>
														))}
												</select>
											</div>
										)}
									</div>

									{/* Audio Settings */}
									<div className="mt-4 grid grid-cols-3 gap-4">
										{/* Rate */}
										<div>
											<label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
												Speed: {speechControls.rate.toFixed(1)}x
											</label>
											<input
												type="range"
												min="0.5"
												max="2"
												step="0.1"
												value={speechControls.rate}
												onChange={(e) =>
													setSpeechControls((prev) => ({
														...prev,
														rate: parseFloat(e.target.value),
													}))
												}
												disabled={speechControls.isPlaying}
												className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50"
											/>
										</div>

										{/* Pitch */}
										<div>
											<label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
												Pitch: {speechControls.pitch.toFixed(1)}
											</label>
											<input
												type="range"
												min="0.5"
												max="2"
												step="0.1"
												value={speechControls.pitch}
												onChange={(e) =>
													setSpeechControls((prev) => ({
														...prev,
														pitch: parseFloat(e.target.value),
													}))
												}
												disabled={speechControls.isPlaying}
												className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50"
											/>
										</div>

										{/* Volume */}
										<div>
											<label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
												Volume: {Math.round(speechControls.volume * 100)}%
											</label>
											<input
												type="range"
												min="0"
												max="1"
												step="0.1"
												value={speechControls.volume}
												onChange={(e) =>
													setSpeechControls((prev) => ({
														...prev,
														volume: parseFloat(e.target.value),
													}))
												}
												className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
											/>
										</div>
									</div>
								</div>
							)}

							{/* No Speech Support Message */}
							{!speechControls.canSpeak && (
								<div className="p-6 border-t border-gray-200/50 dark:border-gray-700/50 bg-yellow-50/50 dark:bg-yellow-900/20">
									<div className="flex items-center space-x-2 text-yellow-700 dark:text-yellow-300">
										<SpeakerXMarkIcon className="w-5 h-5" />
										<span className="text-sm">
											Audio playback is not supported in your browser.
										</span>
									</div>
								</div>
							)}
						</div>
					</motion.div>
				</>
			)}
		</AnimatePresence>
	);
};
