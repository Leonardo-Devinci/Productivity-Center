/**
 * BriefingService Tests
 * Tests for AI-powered daily briefing generation and speech synthesis
 */

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import {
	BriefingService,
	type BriefingOptions,
} from "../services/BriefingService";
import type {
	BriefingData,
	Task,
	CalendarEvent,
	ClassItem,
} from "../types/store";

// Mock Web Speech API
const mockSpeechSynthesis = {
	speak: vi.fn(),
	cancel: vi.fn(),
	pause: vi.fn(),
	resume: vi.fn(),
	getVoices: vi.fn(() => [
		{
			name: "English Voice",
			lang: "en-US",
			localService: true,
			default: true,
		},
		{
			name: "Spanish Voice",
			lang: "es-ES",
			localService: true,
			default: false,
		},
	]),
	onvoiceschanged: null,
};

const mockSpeechSynthesisUtterance = vi
	.fn()
	.mockImplementation((text: string) => ({
		text,
		rate: 1,
		pitch: 1,
		volume: 1,
		voice: null,
		onstart: null,
		onend: null,
		onerror: null,
	}));

// Mock window.speechSynthesis
Object.defineProperty(window, "speechSynthesis", {
	value: mockSpeechSynthesis,
	writable: true,
});

Object.defineProperty(window, "SpeechSynthesisUtterance", {
	value: mockSpeechSynthesisUtterance,
	writable: true,
});

describe("BriefingService", () => {
	let briefingService: BriefingService;
	let mockBriefingData: BriefingData;

	beforeEach(() => {
		// Reset mocks
		vi.clearAllMocks();

		// Create fresh instance
		briefingService = new BriefingService();

		// Mock current time to ensure consistent tests
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2024-01-15T10:30:00Z"));

		// Create mock briefing data
		mockBriefingData = {
			tasks: [
				{
					id: "1",
					content: "Complete project proposal",
					priority: 4,
					completed: false,
					due: {
						date: "2024-01-15",
						string: "today",
					},
				},
				{
					id: "2",
					content: "Review code changes",
					priority: 2,
					completed: false,
					due: {
						date: "2024-01-15",
						string: "today",
					},
				},
			] as Task[],
			events: [
				{
					id: "1",
					summary: "Team standup",
					start: {
						dateTime: "2024-01-15T11:00:00Z",
						timeZone: "UTC",
					},
					end: {
						dateTime: "2024-01-15T11:30:00Z",
						timeZone: "UTC",
					},
				},
				{
					id: "2",
					summary: "Client meeting",
					start: {
						dateTime: "2024-01-15T14:00:00Z",
						timeZone: "UTC",
					},
					end: {
						dateTime: "2024-01-15T15:00:00Z",
						timeZone: "UTC",
					},
				},
			] as CalendarEvent[],
			emailCounts: {
				gmail: 5,
				proton: 2,
			},
			teamsMessages: 3,
			classSchedule: [
				{
					id: "1",
					subject: "Mathematics",
					startTime: "09:00",
					endTime: "10:00",
					room: "Room 101",
				},
			] as ClassItem[],
			generatedAt: new Date("2024-01-15T10:30:00Z"),
		};
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("generateBriefing", () => {
		it("should generate a complete briefing with all data", () => {
			const options: BriefingOptions = {
				includeGreeting: true,
				timeFormat: "12h",
				personalName: "John",
			};

			const result = briefingService.generateBriefing(
				mockBriefingData,
				options
			);

			expect(result.content).toContain("Good morning, John!");
			expect(result.content).toContain("10:30 AM");
			expect(result.content).toContain("Monday, January 15");
			expect(result.content).toContain("2 tasks for today");
			expect(result.content).toContain("high priority");
			expect(result.content).toContain("Complete project proposal");
			expect(result.content).toContain("2 calendar events today");
			expect(result.content).toContain("Team standup");
			expect(result.content).toContain("7 unread emails");
			expect(result.content).toContain("3 unread messages in Microsoft Teams");
			expect(result.content).toContain("1 class today");

			expect(result.summary).toEqual({
				totalTasks: 2,
				totalEvents: 2,
				totalEmails: 7,
				totalTeamsMessages: 3,
				totalClasses: 1,
			});

			expect(result.generatedAt).toBeInstanceOf(Date);
		});

		it("should generate briefing without greeting when disabled", () => {
			const options: BriefingOptions = {
				includeGreeting: false,
				timeFormat: "24h",
				personalName: "John",
			};

			const result = briefingService.generateBriefing(
				mockBriefingData,
				options
			);

			expect(result.content).not.toContain("Good morning, John!");
			expect(result.content).toContain("10:30");
			expect(result.content).not.toContain("AM");
		});

		it("should use 24-hour time format when specified", () => {
			const options: BriefingOptions = {
				timeFormat: "24h",
			};

			const result = briefingService.generateBriefing(
				mockBriefingData,
				options
			);

			expect(result.content).toContain("10:30");
			expect(result.content).not.toContain("AM");
		});

		it("should handle empty data gracefully", () => {
			const emptyData: BriefingData = {
				tasks: [],
				events: [],
				emailCounts: { gmail: 0, proton: 0 },
				teamsMessages: 0,
				classSchedule: [],
				generatedAt: new Date(),
			};

			const result = briefingService.generateBriefing(emptyData);

			expect(result.content).toContain("Good morning, there!");
			expect(result.content).toContain("Looks like you have a light day ahead");
			expect(result.summary.totalTasks).toBe(0);
			expect(result.summary.totalEvents).toBe(0);
		});

		it("should identify urgent tasks correctly", () => {
			const urgentTaskData = {
				...mockBriefingData,
				tasks: [
					{
						id: "1",
						content: "Urgent task",
						priority: 4,
						completed: false,
					},
					{
						id: "2",
						content: "Normal task",
						priority: 1,
						completed: false,
					},
				] as Task[],
			};

			const result = briefingService.generateBriefing(urgentTaskData);

			expect(result.content).toContain("1 of them is high priority");
			expect(result.content).toContain(
				"Your most important task is: Urgent task"
			);
		});

		it("should handle upcoming events correctly", () => {
			// Set current time to before the first event
			vi.setSystemTime(new Date("2024-01-15T10:00:00Z"));

			const result = briefingService.generateBriefing(mockBriefingData);

			expect(result.content).toContain(
				'Your next event is "Team standup" at 11:00 AM'
			);
		});

		it("should distinguish between email providers", () => {
			const gmailOnlyData = {
				...mockBriefingData,
				emailCounts: { gmail: 5, proton: 0 },
			};

			const protonOnlyData = {
				...mockBriefingData,
				emailCounts: { gmail: 0, proton: 3 },
			};

			const bothData = {
				...mockBriefingData,
				emailCounts: { gmail: 2, proton: 3 },
			};

			const gmailResult = briefingService.generateBriefing(gmailOnlyData);
			const protonResult = briefingService.generateBriefing(protonOnlyData);
			const bothResult = briefingService.generateBriefing(bothData);

			expect(gmailResult.content).toContain("All in Gmail");
			expect(protonResult.content).toContain("All in Proton Mail");
			expect(bothResult.content).toContain("2 in Gmail and 3 in Proton Mail");
		});

		it("should provide appropriate closing messages based on workload", () => {
			const lightData = {
				...mockBriefingData,
				tasks: [],
				events: [],
				classSchedule: [],
			};

			const busyData = {
				...mockBriefingData,
				tasks: Array(2)
					.fill(null)
					.map((_, i) => ({
						id: `${i}`,
						content: `Task ${i}`,
						priority: 1,
						completed: false,
					})) as Task[],
				events: [],
				classSchedule: [],
			};

			const packedData = {
				...mockBriefingData,
				tasks: Array(8)
					.fill(null)
					.map((_, i) => ({
						id: `${i}`,
						content: `Task ${i}`,
						priority: 1,
						completed: false,
					})) as Task[],
			};

			const lightResult = briefingService.generateBriefing(lightData);
			const busyResult = briefingService.generateBriefing(busyData);
			const packedResult = briefingService.generateBriefing(packedData);

			expect(lightResult.content).toContain("light day ahead");
			expect(busyResult.content).toContain("manageable day ahead");
			expect(packedResult.content).toContain("packed day ahead");
		});
	});

	describe("generateFallbackBriefing", () => {
		it("should generate fallback briefing when no data is available", () => {
			const result = briefingService.generateFallbackBriefing("Alice");

			expect(result.content).toContain("Good morning, Alice!");
			expect(result.content).toContain("dashboard is still loading");
			expect(result.content).toContain("set up your integrations");
			expect(result.summary.totalTasks).toBe(0);
			expect(result.summary.totalEvents).toBe(0);
			expect(result.summary.totalEmails).toBe(0);
		});

		it("should use default name when none provided", () => {
			const result = briefingService.generateFallbackBriefing();

			expect(result.content).toContain("Good morning, there!");
		});
	});

	describe("Speech Synthesis", () => {
		it("should speak briefing with default options", async () => {
			const content = "Test briefing content";

			// Mock successful speech with immediate resolution
			mockSpeechSynthesis.speak.mockImplementation((utterance) => {
				// Simulate immediate start and end
				if (utterance.onstart) utterance.onstart();
				if (utterance.onend) utterance.onend();
			});

			await briefingService.speakBriefing(content);

			expect(mockSpeechSynthesisUtterance).toHaveBeenCalledWith(content);
			expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
		});

		it("should apply speech options correctly", async () => {
			const content = "Test content";
			const options = {
				rate: 1.5,
				pitch: 0.8,
				volume: 0.9,
				voice: "English",
			};

			mockSpeechSynthesis.speak.mockImplementation((utterance) => {
				expect(utterance.rate).toBe(1.5);
				expect(utterance.pitch).toBe(0.8);
				expect(utterance.volume).toBe(0.9);

				// Simulate immediate completion
				if (utterance.onstart) utterance.onstart();
				if (utterance.onend) utterance.onend();
			});

			await briefingService.speakBriefing(content, options);
		});

		it("should handle speech synthesis errors", async () => {
			const content = "Test content";

			mockSpeechSynthesis.speak.mockImplementation((utterance) => {
				if (utterance.onerror) {
					utterance.onerror({ error: "synthesis-failed" });
				}
			});

			await expect(briefingService.speakBriefing(content)).rejects.toThrow(
				"Speech synthesis error: synthesis-failed"
			);
		});

		it("should throw error when speech synthesis is not supported", async () => {
			// Create a service without speech synthesis
			const serviceWithoutSpeech = Object.create(BriefingService.prototype);
			serviceWithoutSpeech.speechSynthesis = null;

			await expect(serviceWithoutSpeech.speakBriefing("test")).rejects.toThrow(
				"Speech synthesis not supported in this browser"
			);
		});
	});

	describe("Speech Controls", () => {
		it("should pause and resume speech", () => {
			// Mock that we're currently playing
			briefingService.isPlaying = true;

			briefingService.pauseSpeaking();
			expect(mockSpeechSynthesis.pause).toHaveBeenCalled();

			briefingService.resumeSpeaking();
			expect(mockSpeechSynthesis.resume).toHaveBeenCalled();
		});

		it("should stop speech", () => {
			briefingService.stopSpeaking();
			expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
		});

		it("should get available voices", () => {
			const voices = briefingService.getAvailableVoices();
			expect(voices).toHaveLength(2);
			expect(voices[0].name).toBe("English Voice");
			expect(voices[1].name).toBe("Spanish Voice");
		});
	});

	describe("Time-based functionality", () => {
		it("should generate appropriate greeting for different times of day", () => {
			// Morning
			vi.setSystemTime(new Date("2024-01-15T08:00:00Z"));
			let service = new BriefingService();
			let result = service.generateBriefing(mockBriefingData);
			expect(result.content).toContain("Good morning");

			// Afternoon
			vi.setSystemTime(new Date("2024-01-15T14:00:00Z"));
			service = new BriefingService();
			result = service.generateBriefing(mockBriefingData);
			expect(result.content).toContain("Good afternoon");

			// Evening
			vi.setSystemTime(new Date("2024-01-15T19:00:00Z"));
			service = new BriefingService();
			result = service.generateBriefing(mockBriefingData);
			expect(result.content).toContain("Good evening");
		});

		it("should filter upcoming events correctly", () => {
			// Set time after first event but before second
			vi.setSystemTime(new Date("2024-01-15T12:00:00Z"));

			const result = briefingService.generateBriefing(mockBriefingData);

			expect(result.content).toContain(
				'Your next event is "Client meeting" at 2:00 PM'
			);
		});

		it("should handle upcoming classes correctly", () => {
			// Set time before class
			vi.setSystemTime(new Date("2024-01-15T08:00:00Z"));

			const result = briefingService.generateBriefing(mockBriefingData);

			expect(result.content).toContain(
				"Your next class is Mathematics at 9:00 AM"
			);
		});
	});

	describe("Singleton pattern", () => {
		it("should return the same instance", () => {
			const instance1 = BriefingService.getInstance();
			const instance2 = BriefingService.getInstance();

			expect(instance1).toBe(instance2);
		});
	});
});
