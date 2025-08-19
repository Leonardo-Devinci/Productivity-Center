import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useOffline } from "@/hooks/useOffline";

// Mock service worker manager
vi.mock("@/utils/serviceWorker", () => ({
	serviceWorkerManager: {
		addToOfflineQueue: vi.fn(),
		getOfflineQueueLength: vi.fn().mockReturnValue(0),
		clearOfflineQueue: vi.fn(),
	},
}));

// Mock navigator
const mockNavigator = {
	onLine: true,
	connection: {
		effectiveType: "4g",
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	},
};

Object.defineProperty(window, "navigator", {
	value: mockNavigator,
	writable: true,
});

describe("useOffline", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockNavigator.onLine = true;
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should return initial online state", () => {
		const { result } = renderHook(() => useOffline());

		expect(result.current.isOnline).toBe(true);
		expect(result.current.isOffline).toBe(false);
		expect(result.current.queueLength).toBe(0);
		expect(result.current.connectionType).toBe("4g");
	});

	it("should return initial offline state", () => {
		mockNavigator.onLine = false;

		const { result } = renderHook(() => useOffline());

		expect(result.current.isOnline).toBe(false);
		expect(result.current.isOffline).toBe(true);
	});

	it("should update state when going offline", () => {
		const { result } = renderHook(() => useOffline());

		expect(result.current.isOnline).toBe(true);

		// Simulate going offline
		act(() => {
			mockNavigator.onLine = false;
			window.dispatchEvent(new Event("offline"));
		});

		expect(result.current.isOnline).toBe(false);
		expect(result.current.isOffline).toBe(true);
	});

	it("should update state when coming online", () => {
		mockNavigator.onLine = false;
		const { result } = renderHook(() => useOffline());

		expect(result.current.isOffline).toBe(true);

		// Simulate coming online
		act(() => {
			mockNavigator.onLine = true;
			window.dispatchEvent(new Event("online"));
		});

		expect(result.current.isOnline).toBe(true);
		expect(result.current.isOffline).toBe(false);
		expect(result.current.lastOnline).toBeInstanceOf(Date);
	});

	it("should handle connection type changes", () => {
		const { result } = renderHook(() => useOffline());

		expect(result.current.connectionType).toBe("4g");

		// Simulate connection change
		act(() => {
			mockNavigator.connection.effectiveType = "3g";
			mockNavigator.connection.addEventListener.mock.calls[0][1]();
		});

		expect(result.current.connectionType).toBe("3g");
	});

	it("should add requests to offline queue", () => {
		const { result } = renderHook(() => useOffline());
		const { serviceWorkerManager } = require("@/utils/serviceWorker");

		const request = {
			url: "https://api.example.com/data",
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ test: "data" }),
		};

		act(() => {
			result.current.addToOfflineQueue(request);
		});

		expect(serviceWorkerManager.addToOfflineQueue).toHaveBeenCalledWith(
			request
		);
	});

	it("should clear offline queue", () => {
		const { result } = renderHook(() => useOffline());
		const { serviceWorkerManager } = require("@/utils/serviceWorker");

		act(() => {
			result.current.clearOfflineQueue();
		});

		expect(serviceWorkerManager.clearOfflineQueue).toHaveBeenCalled();
	});

	it("should handle missing connection API gracefully", () => {
		const originalConnection = mockNavigator.connection;
		delete (mockNavigator as any).connection;

		const { result } = renderHook(() => useOffline());

		expect(result.current.connectionType).toBe(null);

		// Restore connection for other tests
		mockNavigator.connection = originalConnection;
	});

	it("should update queue length periodically", async () => {
		const { serviceWorkerManager } = require("@/utils/serviceWorker");
		serviceWorkerManager.getOfflineQueueLength
			.mockReturnValueOnce(0)
			.mockReturnValueOnce(2)
			.mockReturnValueOnce(1);

		const { result } = renderHook(() => useOffline());

		expect(result.current.queueLength).toBe(0);

		// Wait for periodic update
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 5100));
		});

		expect(result.current.queueLength).toBe(1);
	});
});
