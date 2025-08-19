import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePWAUpdate } from "@/hooks/usePWAUpdate";

// Mock service worker manager
const mockServiceWorkerManager = {
	onUpdateAvailable: vi.fn(),
};

vi.mock("@/utils/serviceWorker", () => ({
	serviceWorkerManager: mockServiceWorkerManager,
}));

describe("usePWAUpdate", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should return initial state", () => {
		const { result } = renderHook(() => usePWAUpdate());

		expect(result.current.isUpdateAvailable).toBe(false);
		expect(result.current.isUpdating).toBe(false);
		expect(result.current.updateError).toBe(null);
	});

	it("should register update callback on mount", () => {
		renderHook(() => usePWAUpdate());

		expect(mockServiceWorkerManager.onUpdateAvailable).toHaveBeenCalledWith(
			expect.any(Function)
		);
	});

	it("should update state when update becomes available", () => {
		const { result } = renderHook(() => usePWAUpdate());

		// Simulate update available callback
		const updateCallback =
			mockServiceWorkerManager.onUpdateAvailable.mock.calls[0][0];

		act(() => {
			updateCallback({
				isUpdateAvailable: true,
				updateSW: vi.fn().mockResolvedValue(undefined),
			});
		});

		expect(result.current.isUpdateAvailable).toBe(true);
		expect(result.current.updateError).toBe(null);
	});

	it("should handle successful app update", async () => {
		const mockUpdateSW = vi.fn().mockResolvedValue(undefined);
		const { result } = renderHook(() => usePWAUpdate());

		// Set up update available state
		const updateCallback =
			mockServiceWorkerManager.onUpdateAvailable.mock.calls[0][0];
		act(() => {
			updateCallback({
				isUpdateAvailable: true,
				updateSW: mockUpdateSW,
			});
		});

		// Trigger update
		await act(async () => {
			await result.current.updateApp();
		});

		expect(result.current.isUpdating).toBe(true);
	});

	it("should handle update errors", async () => {
		const mockUpdateSW = vi.fn().mockRejectedValue(new Error("Update failed"));
		const { result } = renderHook(() => usePWAUpdate());

		// Set up update available state
		const updateCallback =
			mockServiceWorkerManager.onUpdateAvailable.mock.calls[0][0];
		act(() => {
			updateCallback({
				isUpdateAvailable: true,
				updateSW: mockUpdateSW,
			});
		});

		// Trigger update that will fail
		await act(async () => {
			try {
				await result.current.updateApp();
			} catch (error) {
				// Expected to fail
			}
		});

		expect(result.current.isUpdating).toBe(false);
		expect(result.current.updateError).toBe("Update failed");
	});

	it("should dismiss update notification", () => {
		const { result } = renderHook(() => usePWAUpdate());

		// Set up update available state
		const updateCallback =
			mockServiceWorkerManager.onUpdateAvailable.mock.calls[0][0];
		act(() => {
			updateCallback({
				isUpdateAvailable: true,
				updateSW: vi.fn(),
			});
		});

		expect(result.current.isUpdateAvailable).toBe(true);

		// Dismiss update
		act(() => {
			result.current.dismissUpdate();
		});

		expect(result.current.isUpdateAvailable).toBe(false);
		expect(result.current.updateError).toBe(null);
	});

	it("should handle update errors with generic message", async () => {
		const mockUpdateSW = vi.fn().mockRejectedValue("String error");
		const { result } = renderHook(() => usePWAUpdate());

		// Set up update available state
		const updateCallback =
			mockServiceWorkerManager.onUpdateAvailable.mock.calls[0][0];
		act(() => {
			updateCallback({
				isUpdateAvailable: true,
				updateSW: mockUpdateSW,
			});
		});

		// Trigger update that will fail
		await act(async () => {
			try {
				await result.current.updateApp();
			} catch (error) {
				// Expected to fail
			}
		});

		expect(result.current.updateError).toBe("Failed to update app");
	});
});
