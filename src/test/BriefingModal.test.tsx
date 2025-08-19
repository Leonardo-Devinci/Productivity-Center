/**
 * BriefingModal Tests
 * Tests for the briefing modal component with speech synthesis integration
 */

import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BriefingModal } from "../components/BriefingModal";
import type { GeneratedBriefing } from "../services/BriefingService";

// Mock Framer Motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: unknown) => <>{children}</>,
}));

// Mock Heroicons
vi.mock("@heroicons/react/24/outline", () => ({
	XMarkIcon: () => <div data-testid="x-mark-icon" />,
	PlayIcon: () => <div data-testid="play-icon" />,
	PauseIcon: () => <div data-testid="pause-icon" />,
	StopIcon: () => <div data-testid="stop-icon" />,
	SpeakerWaveIcon: () => <div data-testid="speaker-wave-icon" />,
	SpeakerXMarkIcon: () => <div data-testid="speaker-x-mark-icon" />,
}));

// Mock store hooks
const mockSetBriefingModal = vi.fn();
vi.mock("../store", () => ({
	useUIActions: () => ({
		setBriefingModal: mockSetBriefingModal,
	}),
}));

// Mock BriefingService
vi.mock("../services/BriefingService", () => ({
	briefingService: {
		speakBriefing: vi.fn().mockResolvedValue(undefined),
		pauseSpeaking: vi.fn(),
		resumeSpeaking: vi.fn(),
		stopSpeaking: vi.fn(),
		isSpeaking: vi.fn(() => false),
		getAvailableVoices: vi.fn(() => [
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
	},
}));

// Mock Web Speech API
Object.defineProperty(window, "speechSynthesis", {
	value: {
		speak: vi.fn(),
		cancel: vi.fn(),
		pause: vi.fn(),
		resume: vi.fn(),
		getVoices: vi.fn(() => []),
		onvoiceschanged: null,
	},
	writable: true,
});

describe("BriefingModal", () => {
	const mockBriefing: GeneratedBriefing = {
		content:
			"Good morning! You have 3 tasks for today. Your most important task is: Complete project proposal. You have 2 calendar events today. Your next event is Team standup at 11:00 AM.",
		summary: {
			totalTasks: 3,
			totalEvents: 2,
			totalEmails: 5,
			totalTeamsMessages: 2,
			totalClasses: 1,
		},
		generatedAt: new Date("2024-01-15T10:30:00Z"),
	};

	const defaultProps = {
		isOpen: true,
		briefing: mockBriefing,
		onClose: vi.fn(),
	};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2024-01-15T10:30:00Z"));
	});

	describe("Rendering", () => {
		it("should render modal when open with briefing content", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByText("Daily Briefing")).toBeInTheDocument();
			expect(screen.getByText(mockBriefing.content)).toBeInTheDocument();
			expect(screen.getByText("10:30 AM")).toBeInTheDocument();
		});

		it("should not render when closed", () => {
			render(<BriefingModal {...defaultProps} isOpen={false} />);

			expect(screen.queryByText("Daily Briefing")).not.toBeInTheDocument();
		});

		it("should not render when briefing is null", () => {
			render(<BriefingModal {...defaultProps} briefing={null} />);

			expect(screen.queryByText("Daily Briefing")).not.toBeInTheDocument();
		});

		it("should display summary statistics", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByText("3")).toBeInTheDocument(); // Tasks
			expect(screen.getByText("2")).toBeInTheDocument(); // Events
			expect(screen.getByText("5")).toBeInTheDocument(); // Emails
			expect(screen.getByText("1")).toBeInTheDocument(); // Classes

			expect(screen.getByText("Tasks")).toBeInTheDocument();
			expect(screen.getByText("Events")).toBeInTheDocument();
			expect(screen.getByText("Emails")).toBeInTheDocument();
			expect(screen.getByText("Teams")).toBeInTheDocument();
			expect(screen.getByText("Classes")).toBeInTheDocument();
		});
	});

	describe("Modal Controls", () => {
		it("should call onClose when close button is clicked", () => {
			const onClose = vi.fn();
			render(<BriefingModal {...defaultProps} onClose={onClose} />);

			const closeButton = screen.getByLabelText("Close briefing");
			fireEvent.click(closeButton);

			expect(onClose).toHaveBeenCalled();
		});

		it("should handle escape key press", () => {
			const onClose = vi.fn();
			render(<BriefingModal {...defaultProps} onClose={onClose} />);

			fireEvent.keyDown(document, { key: "Escape" });

			expect(onClose).toHaveBeenCalled();
		});
	});

	describe("Speech Controls", () => {
		it("should show play button initially", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByTestId("play-icon")).toBeInTheDocument();
			expect(screen.getByLabelText("Play")).toBeInTheDocument();
		});

		it("should show stop button", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByLabelText("Stop")).toBeInTheDocument();
		});

		it("should disable stop button when not playing", () => {
			render(<BriefingModal {...defaultProps} />);

			const stopButton = screen.getByLabelText("Stop");
			expect(stopButton).toBeDisabled();
		});
	});

	describe("Voice Selection", () => {
		it("should display voice selection dropdown", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByText("Voice:")).toBeInTheDocument();

			const select = screen.getByRole("combobox");
			expect(select).toBeInTheDocument();
		});

		it("should populate voice options", () => {
			render(<BriefingModal {...defaultProps} />);

			const select = screen.getByRole("combobox");
			const options = select.querySelectorAll("option");

			expect(options).toHaveLength(2);
			expect(options[0]).toHaveTextContent("English Voice (en-US)");
			expect(options[1]).toHaveTextContent("Spanish Voice (es-ES)");
		});
	});

	describe("Audio Settings", () => {
		it("should display speed, pitch, and volume controls", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByText("Speed: 1.0x")).toBeInTheDocument();
			expect(screen.getByText("Pitch: 1.0")).toBeInTheDocument();
			expect(screen.getByText("Volume: 100%")).toBeInTheDocument();

			const sliders = screen.getAllByRole("slider");
			expect(sliders).toHaveLength(3);
		});

		it("should update speed setting", () => {
			render(<BriefingModal {...defaultProps} />);

			const speedSlider = screen.getAllByRole("slider")[0];
			fireEvent.change(speedSlider, { target: { value: "1.5" } });

			expect(screen.getByText("Speed: 1.5x")).toBeInTheDocument();
		});

		it("should update pitch setting", () => {
			render(<BriefingModal {...defaultProps} />);

			const pitchSlider = screen.getAllByRole("slider")[1];
			fireEvent.change(pitchSlider, { target: { value: "0.8" } });

			expect(screen.getByText("Pitch: 0.8")).toBeInTheDocument();
		});

		it("should update volume setting", () => {
			render(<BriefingModal {...defaultProps} />);

			const volumeSlider = screen.getAllByRole("slider")[2];
			fireEvent.change(volumeSlider, { target: { value: "0.7" } });

			expect(screen.getByText("Volume: 70%")).toBeInTheDocument();
		});
	});

	describe("Speech Synthesis Support", () => {
		it("should show unsupported message when speech synthesis is not available", () => {
			// Mock no speech synthesis support
			Object.defineProperty(window, "speechSynthesis", {
				value: undefined,
				writable: true,
			});

			render(<BriefingModal {...defaultProps} />);

			expect(
				screen.getByText("Audio playback is not supported in your browser.")
			).toBeInTheDocument();
			expect(screen.getByTestId("speaker-x-mark-icon")).toBeInTheDocument();
		});

		it("should not show audio controls when speech synthesis is not supported", () => {
			// Mock no speech synthesis support
			Object.defineProperty(window, "speechSynthesis", {
				value: undefined,
				writable: true,
			});

			render(<BriefingModal {...defaultProps} />);

			expect(screen.queryByLabelText("Play")).not.toBeInTheDocument();
			expect(screen.queryByText("Voice:")).not.toBeInTheDocument();
		});
	});

	describe("Accessibility", () => {
		it("should have proper ARIA labels", () => {
			render(<BriefingModal {...defaultProps} />);

			expect(screen.getByLabelText("Close briefing")).toBeInTheDocument();
			expect(screen.getByLabelText("Play")).toBeInTheDocument();
			expect(screen.getByLabelText("Stop")).toBeInTheDocument();
		});
	});

	describe("State Management", () => {
		it("should clear briefing modal state when closed", () => {
			const onClose = vi.fn();
			render(<BriefingModal {...defaultProps} onClose={onClose} />);

			const closeButton = screen.getByLabelText("Close briefing");
			fireEvent.click(closeButton);

			expect(mockSetBriefingModal).toHaveBeenCalledWith(false);
			expect(onClose).toHaveBeenCalled();
		});
	});
});
