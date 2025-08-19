/**
 * BriefingService - AI-powered daily briefing system
 * Aggregates data from all dashboard widgets and generates personalized briefings
 */

import type {
	BriefingData,
	Task,
	CalendarEvent,
	ClassItem,
} from "../types/store";

export interface BriefingOptions {
	includeGreeting?: boolean;
	includeWeather?: boolean;
	timeFormat?: "12h" | "24h";
	personalName?: string;
}

export interface GeneratedBriefing {
	content: string;
	summary: {
		totalTasks: number;
		totalEvents: number;
		totalEmails: number;
		totalTeamsMessages: number;
		totalClasses: number;
	};
	generatedAt: Date;
}

export class BriefingService {
	private static instance: BriefingService;
	private speechSynthesis: SpeechSynthesis | null = null;
	private currentUtterance: SpeechSynthesisUtterance | null = null;
	private isPlaying: boolean = false;

	constructor() {
		// Initialize speech synthesis if available
		if (typeof window !== "undefined" && "speechSynthesis" in window) {
			this.speechSynthesis = window.speechSynthesis;
		}
	}

	/**
	 * Get singleton instance
	 */
	static getInstance(): BriefingService {
		if (!BriefingService.instance) {
			BriefingService.instance = new BriefingService();
		}
		return BriefingService.instance;
	}

	/**
	 * Generate a personalized daily briefing from dashboard data
	 */
	generateBriefing(
		data: BriefingData,
		options: BriefingOptions = {}
	): GeneratedBriefing {
		const {
			includeGreeting = true,
			timeFormat = "12h",
			personalName = "there",
		} = options;

		const sections: string[] = [];

		// Add greeting
		if (includeGreeting) {
			sections.push(this.generateGreeting(personalName));
		}

		// Add current time
		sections.push(this.generateTimeSection(timeFormat));

		// Add tasks summary
		if (data.tasks.length > 0) {
			sections.push(this.generateTasksSection(data.tasks));
		}

		// Add calendar events
		if (data.events.length > 0) {
			sections.push(this.generateEventsSection(data.events, timeFormat));
		}

		// Add email summary
		if (data.emailCounts.gmail > 0 || data.emailCounts.proton > 0) {
			sections.push(this.generateEmailSection(data.emailCounts));
		}

		// Add Teams messages
		if (data.teamsMessages > 0) {
			sections.push(this.generateTeamsSection(data.teamsMessages));
		}

		// Add class schedule
		if (data.classSchedule.length > 0) {
			sections.push(this.generateClassSection(data.classSchedule, timeFormat));
		}

		// Add closing
		sections.push(this.generateClosing(data));

		const content = sections.join(" ");

		return {
			content,
			summary: {
				totalTasks: data.tasks.length,
				totalEvents: data.events.length,
				totalEmails: data.emailCounts.gmail + data.emailCounts.proton,
				totalTeamsMessages: data.teamsMessages,
				totalClasses: data.classSchedule.length,
			},
			generatedAt: new Date(),
		};
	}

	/**
	 * Generate fallback briefing when no data is available
	 */
	generateFallbackBriefing(personalName: string = "there"): GeneratedBriefing {
		const greeting = this.generateGreeting(personalName);
		const time = this.generateTimeSection("12h");
		const fallbackMessage =
			"It looks like your dashboard is still loading or you haven't connected any services yet. Take a moment to set up your integrations, and I'll have a personalized briefing ready for you soon!";

		const content = `${greeting} ${time} ${fallbackMessage}`;

		return {
			content,
			summary: {
				totalTasks: 0,
				totalEvents: 0,
				totalEmails: 0,
				totalTeamsMessages: 0,
				totalClasses: 0,
			},
			generatedAt: new Date(),
		};
	}

	/**
	 * Speak the briefing using Web Speech API
	 */
	async speakBriefing(
		content: string,
		options: {
			rate?: number;
			pitch?: number;
			volume?: number;
			voice?: string;
		} = {}
	): Promise<void> {
		if (!this.speechSynthesis) {
			throw new Error("Speech synthesis not supported in this browser");
		}

		// Stop any current speech
		this.stopSpeaking();

		return new Promise((resolve, reject) => {
			const utterance = new SpeechSynthesisUtterance(content);

			// Configure speech options
			utterance.rate = options.rate ?? 1.0;
			utterance.pitch = options.pitch ?? 1.0;
			utterance.volume = options.volume ?? 1.0;

			// Set voice if specified
			if (options.voice) {
				const voices = this.speechSynthesis!.getVoices();
				const selectedVoice = voices.find((voice) =>
					voice.name.toLowerCase().includes(options.voice!.toLowerCase())
				);
				if (selectedVoice) {
					utterance.voice = selectedVoice;
				}
			}

			// Set up event handlers
			utterance.onstart = () => {
				this.isPlaying = true;
			};

			utterance.onend = () => {
				this.isPlaying = false;
				this.currentUtterance = null;
				resolve();
			};

			utterance.onerror = (event) => {
				this.isPlaying = false;
				this.currentUtterance = null;
				reject(new Error(`Speech synthesis error: ${event.error}`));
			};

			this.currentUtterance = utterance;
			this.speechSynthesis!.speak(utterance);
		});
	}

	/**
	 * Pause speech synthesis
	 */
	pauseSpeaking(): void {
		if (this.speechSynthesis && this.isPlaying) {
			this.speechSynthesis.pause();
		}
	}

	/**
	 * Resume speech synthesis
	 */
	resumeSpeaking(): void {
		if (this.speechSynthesis && this.isPlaying) {
			this.speechSynthesis.resume();
		}
	}

	/**
	 * Stop speech synthesis
	 */
	stopSpeaking(): void {
		if (this.speechSynthesis) {
			this.speechSynthesis.cancel();
			this.isPlaying = false;
			this.currentUtterance = null;
		}
	}

	/**
	 * Check if speech is currently playing
	 */
	isSpeaking(): boolean {
		return this.isPlaying;
	}

	/**
	 * Get available voices
	 */
	getAvailableVoices(): SpeechSynthesisVoice[] {
		if (!this.speechSynthesis) {
			return [];
		}
		return this.speechSynthesis.getVoices();
	}

	/**
	 * Generate personalized greeting
	 */
	private generateGreeting(personalName: string): string {
		const hour = new Date().getHours();
		let timeOfDay: string;

		if (hour < 12) {
			timeOfDay = "morning";
		} else if (hour < 17) {
			timeOfDay = "afternoon";
		} else {
			timeOfDay = "evening";
		}

		return `Good ${timeOfDay}, ${personalName}!`;
	}

	/**
	 * Generate current time section
	 */
	private generateTimeSection(timeFormat: "12h" | "24h"): string {
		const now = new Date();
		const timeString = now.toLocaleTimeString("en-US", {
			hour12: timeFormat === "12h",
			hour: "numeric",
			minute: "2-digit",
		});

		const dateString = now.toLocaleDateString("en-US", {
			weekday: "long",
			month: "long",
			day: "numeric",
		});

		return `It's ${timeString} on ${dateString}.`;
	}

	/**
	 * Generate tasks section
	 */
	private generateTasksSection(tasks: Task[]): string {
		const urgentTasks = tasks.filter((task) => task.priority >= 3);
		const regularTasks = tasks.filter((task) => task.priority < 3);

		let section = `You have ${tasks.length} task${
			tasks.length === 1 ? "" : "s"
		} for today.`;

		if (urgentTasks.length > 0) {
			section += ` ${urgentTasks.length} of them ${
				urgentTasks.length === 1 ? "is" : "are"
			} high priority.`;

			// Mention the first urgent task
			if (urgentTasks[0]) {
				section += ` Your most important task is: ${urgentTasks[0].content}.`;
			}
		}

		return section;
	}

	/**
	 * Generate calendar events section
	 */
	private generateEventsSection(
		events: CalendarEvent[],
		timeFormat: "12h" | "24h"
	): string {
		const now = new Date();
		const upcomingEvents = events
			.filter((event) => new Date(event.start.dateTime) > now)
			.sort(
				(a, b) =>
					new Date(a.start.dateTime).getTime() -
					new Date(b.start.dateTime).getTime()
			);

		let section = `You have ${events.length} calendar event${
			events.length === 1 ? "" : "s"
		} today.`;

		if (upcomingEvents.length > 0) {
			const nextEvent = upcomingEvents[0];
			const startTime = new Date(nextEvent.start.dateTime).toLocaleTimeString(
				"en-US",
				{
					hour12: timeFormat === "12h",
					hour: "numeric",
					minute: "2-digit",
				}
			);

			section += ` Your next event is "${nextEvent.summary}" at ${startTime}.`;
		}

		return section;
	}

	/**
	 * Generate email section
	 */
	private generateEmailSection(emailCounts: {
		gmail: number;
		proton: number;
	}): string {
		const totalEmails = emailCounts.gmail + emailCounts.proton;
		let section = `You have ${totalEmails} unread email${
			totalEmails === 1 ? "" : "s"
		}.`;

		if (emailCounts.gmail > 0 && emailCounts.proton > 0) {
			section += ` ${emailCounts.gmail} in Gmail and ${emailCounts.proton} in Proton Mail.`;
		} else if (emailCounts.gmail > 0) {
			section += ` All in Gmail.`;
		} else if (emailCounts.proton > 0) {
			section += ` All in Proton Mail.`;
		}

		return section;
	}

	/**
	 * Generate Teams section
	 */
	private generateTeamsSection(messageCount: number): string {
		return `You have ${messageCount} unread message${
			messageCount === 1 ? "" : "s"
		} in Microsoft Teams.`;
	}

	/**
	 * Generate class schedule section
	 */
	private generateClassSection(
		schedule: ClassItem[],
		timeFormat: "12h" | "24h"
	): string {
		const now = new Date();
		const upcomingClasses = schedule
			.filter((classItem) => {
				const classTime = new Date(
					`${new Date().toDateString()} ${classItem.startTime}`
				);
				return classTime > now;
			})
			.sort((a, b) => a.startTime.localeCompare(b.startTime));

		let section = `You have ${schedule.length} class${
			schedule.length === 1 ? "" : "es"
		} today.`;

		if (upcomingClasses.length > 0) {
			const nextClass = upcomingClasses[0];
			const startTime = new Date(
				`${new Date().toDateString()} ${nextClass.startTime}`
			).toLocaleTimeString("en-US", {
				hour12: timeFormat === "12h",
				hour: "numeric",
				minute: "2-digit",
			});

			section += ` Your next class is ${nextClass.subject} at ${startTime}.`;
		}

		return section;
	}

	/**
	 * Generate closing section
	 */
	private generateClosing(data: BriefingData): string {
		const totalItems =
			data.tasks.length + data.events.length + data.classSchedule.length;

		if (totalItems === 0) {
			return "Looks like you have a light day ahead. Enjoy!";
		} else if (totalItems <= 3) {
			return "You have a manageable day ahead. Make it count!";
		} else if (totalItems <= 6) {
			return "You have a busy day ahead, but you've got this!";
		} else {
			return "You have a packed day ahead. Take it one step at a time, and remember to take breaks!";
		}
	}
}

// Export singleton instance
export const briefingService = BriefingService.getInstance();
