import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// Mock the store
const mockSetIsMobile = vi.fn();
let mockIsMobile = false;

vi.mock("../store", () => ({
	useUIActions: () => ({
		setIsMobile: mockSetIsMobile,
	}),
	useIsMobile: () => mockIsMobile,
}));

// Mock window.innerWidth
Object.defineProperty(window, "innerWidth", {
	writable: true,
	configurable: true,
	value: 1024,
});

describe("useResponsiveNavigation", () => {
	beforeEach(async () => {
		vi.clearAllMocks();
		mockIsMobile = false;
		// Reset window width to desktop size
		window.innerWidth = 1024;

		// Clear module cache to ensure fresh imports
		vi.resetModules();
	});

	afterEach(() => {
		// Clean up event listeners
		const listeners = (window as any)._listeners?.resize || [];
		listeners.forEach((listener: any) => {
			window.removeEventListener("resize", listener);
		});
	});

	it("returns isMobile state", async () => {
		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		const { result } = renderHook(() => useResponsiveNavigation());

		expect(result.current).toEqual({
			isMobile: false,
		});
	});

	it("calls setIsMobile on mount if window width indicates mobile", async () => {
		// Set mobile width
		window.innerWidth = 600;
		mockIsMobile = false; // Different from expected mobile state

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation());

		expect(mockSetIsMobile).toHaveBeenCalledWith(true);
	});

	it("calls setIsMobile on mount if window width indicates desktop", async () => {
		// Set desktop width
		window.innerWidth = 1024;
		mockIsMobile = true; // Different from expected desktop state

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation());

		expect(mockSetIsMobile).toHaveBeenCalledWith(false);
	});

	it("adds resize event listener on mount", async () => {
		const addEventListenerSpy = vi.spyOn(window, "addEventListener");

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation());

		expect(addEventListenerSpy).toHaveBeenCalledWith(
			"resize",
			expect.any(Function)
		);
	});

	it("removes resize event listener on unmount", async () => {
		const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		const { unmount } = renderHook(() => useResponsiveNavigation());

		unmount();

		expect(removeEventListenerSpy).toHaveBeenCalledWith(
			"resize",
			expect.any(Function)
		);
	});

	it("updates isMobile state when window is resized", async () => {
		// Start with desktop width
		window.innerWidth = 1024;
		mockIsMobile = false;

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation());

		// Clear the initial call
		mockSetIsMobile.mockClear();

		// Simulate resize to mobile
		act(() => {
			window.innerWidth = 600;
			mockIsMobile = false; // Still false, so should trigger update
			window.dispatchEvent(new Event("resize"));
		});

		expect(mockSetIsMobile).toHaveBeenCalledWith(true);
	});

	it("does not call setIsMobile if state hasn't changed", async () => {
		// Start with mobile width and mobile state
		window.innerWidth = 600;
		mockIsMobile = true;

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation());

		// Clear the initial call (if any)
		mockSetIsMobile.mockClear();

		// Simulate resize but keep mobile width
		act(() => {
			window.innerWidth = 500; // Still mobile
			window.dispatchEvent(new Event("resize"));
		});

		// Should not call setIsMobile since state hasn't changed
		expect(mockSetIsMobile).not.toHaveBeenCalled();
	});

	it("uses correct mobile breakpoint (768px)", async () => {
		// Test just above breakpoint (desktop)
		window.innerWidth = 769;
		mockIsMobile = true; // Different from expected

		const { useResponsiveNavigation } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation());
		expect(mockSetIsMobile).toHaveBeenCalledWith(false);

		mockSetIsMobile.mockClear();
		vi.resetModules();

		// Test just below breakpoint (mobile)
		window.innerWidth = 767;
		mockIsMobile = false; // Different from expected

		const { useResponsiveNavigation: useResponsiveNavigation2 } = await import(
			"../hooks/useResponsiveNavigation"
		);
		renderHook(() => useResponsiveNavigation2());
		expect(mockSetIsMobile).toHaveBeenCalledWith(true);
	});
});
