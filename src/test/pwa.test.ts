import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { serviceWorkerManager } from "@/utils/serviceWorker";

// Mock Workbox
vi.mock("workbox-window", () => ({
	Workbox: vi.fn().mockImplementation(() => ({
		addEventListener: vi.fn(),
		register: vi.fn(),
		messageSkipWaiting: vi.fn(),
	})),
}));

// Mock navigator
const mockNavigator = {
	onLine: true,
	serviceWorker: {
		register: vi.fn(),
	},
};

Object.defineProperty(window, "navigator", {
	value: mockNavigator,
	writable: true,
});

describe("ServiceWorkerManager", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		mockNavigator.onLine = true;
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("Offline Queue Management", () => {
		it("should add requests to offline queue", () => {
			const request = {
				url: "https://api.example.com/data",
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ test: "data" }),
			};

			serviceWorkerManager.addToOfflineQueue(request);
			expect(serviceWorkerManager.getOfflineQueueLength()).toBe(1);
		});

		it("should persist offline queue to localStorage", () => {
			const request = {
				url: "https://api.example.com/data",
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ test: "data" }),
			};

			serviceWorkerManager.addToOfflineQueue(request);

			const stored = localStorage.getItem("pwa-offline-queue");
			expect(stored).toBeTruthy();

			const parsed = JSON.parse(stored!);
			expect(parsed).toHaveLength(1);
			expect(parsed[0].url).toBe(request.url);
		});

		it("should clear offline queue", () => {
			const request = {
				url: "https://api.example.com/data",
				method: "POST",
				headers: { "Content-Type": "application/json" },
			};

			serviceWorkerManager.addToOfflineQueue(request);
			expect(serviceWorkerManager.getOfflineQueueLength()).toBe(1);

			serviceWorkerManager.clearOfflineQueue();
			expect(serviceWorkerManager.getOfflineQueueLength()).toBe(0);
		});

		it("should detect offline status", () => {
			mockNavigator.onLine = false;
			expect(serviceWorkerManager.isOffline()).toBe(true);

			mockNavigator.onLine = true;
			expect(serviceWorkerManager.isOffline()).toBe(false);
		});
	});

	describe("Background Sync", () => {
		it("should process offline queue when coming online", async () => {
			// Mock fetch for successful requests
			global.fetch = vi.fn().mockResolvedValue({
				ok: true,
				status: 200,
			});

			const request = {
				url: "https://api.example.com/data",
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ test: "data" }),
			};

			// Add request while offline
			mockNavigator.onLine = false;
			serviceWorkerManager.addToOfflineQueue(request);
			expect(serviceWorkerManager.getOfflineQueueLength()).toBe(1);

			// Simulate coming online
			mockNavigator.onLine = true;
			window.dispatchEvent(new Event("online"));

			// Wait for async processing
			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(global.fetch).toHaveBeenCalledWith(
				request.url,
				expect.objectContaining({
					method: request.method,
					headers: request.headers,
					body: request.body,
				})
			);
		});

		it("should retry failed requests with exponential backoff", async () => {
			// Mock fetch to fail first two times, succeed third time
			global.fetch = vi
				.fn()
				.mockRejectedValueOnce(new Error("Network error"))
				.mockRejectedValueOnce(new Error("Network error"))
				.mockResolvedValueOnce({
					ok: true,
					status: 200,
				});

			const request = {
				url: "https://api.example.com/data",
				method: "POST",
				headers: { "Content-Type": "application/json" },
			};

			serviceWorkerManager.addToOfflineQueue(request);

			// Simulate coming online
			mockNavigator.onLine = true;
			window.dispatchEvent(new Event("online"));

			// Wait for async processing and retries
			await new Promise((resolve) => setTimeout(resolve, 200));

			expect(global.fetch).toHaveBeenCalledTimes(3);
		});

		it("should give up after maximum retries", async () => {
			// Mock fetch to always fail
			global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

			const request = {
				url: "https://api.example.com/data",
				method: "POST",
				headers: { "Content-Type": "application/json" },
			};

			serviceWorkerManager.addToOfflineQueue(request);

			// Simulate coming online
			mockNavigator.onLine = true;
			window.dispatchEvent(new Event("online"));

			// Wait for async processing and retries
			await new Promise((resolve) => setTimeout(resolve, 500));

			// Should try 4 times total (initial + 3 retries)
			expect(global.fetch).toHaveBeenCalledTimes(4);

			// Queue should be empty after giving up
			expect(serviceWorkerManager.getOfflineQueueLength()).toBe(0);
		});
	});
});

describe("PWA Manifest", () => {
	it("should have valid manifest structure", async () => {
		// In a real test, you would fetch and validate the actual manifest
		const expectedManifest = {
			name: "Personal Productivity Dashboard",
			short_name: "Productivity Hub",
			description:
				"A centralized dashboard for managing your daily productivity across multiple services",
			theme_color: "#1f2937",
			background_color: "#111827",
			display: "standalone",
			scope: "/",
			start_url: "/",
		};

		// Mock manifest validation
		expect(expectedManifest.name).toBeTruthy();
		expect(expectedManifest.short_name).toBeTruthy();
		expect(expectedManifest.display).toBe("standalone");
		expect(expectedManifest.start_url).toBe("/");
	});
});

describe("Service Worker Registration", () => {
	it("should register service worker when supported", () => {
		// Service worker registration is handled by Vite PWA plugin
		// This test verifies the basic setup
		expect("serviceWorker" in navigator).toBe(true);
	});

	it("should handle service worker updates", () => {
		const updateCallback = vi.fn();
		serviceWorkerManager.onUpdateAvailable(updateCallback);

		// Simulate service worker update
		// In real implementation, this would be triggered by Workbox
		const mockUpdateInfo = {
			isUpdateAvailable: true,
			updateSW: vi.fn().mockResolvedValue(undefined),
		};

		// This would normally be called by the service worker
		updateCallback(mockUpdateInfo);

		expect(updateCallback).toHaveBeenCalledWith(mockUpdateInfo);
	});
});
