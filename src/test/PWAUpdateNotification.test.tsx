import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { PWAUpdateNotification } from "@/components/ui/PWAUpdateNotification";

// Mock the usePWAUpdate hook
const mockUsePWAUpdate = vi.fn();
vi.mock("@/hooks/usePWAUpdate", () => ({
	usePWAUpdate: mockUsePWAUpdate,
}));

// Mock Framer Motion
vi.mock("framer-motion", () => ({
	motion: {
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
	},
	AnimatePresence: ({ children }: any) => children,
}));

describe("PWAUpdateNotification", () => {
	const mockUpdateApp = vi.fn();
	const mockDismissUpdate = vi.fn();

	beforeEach(() => {
		vi.clearAllMocks();
		mockUpdateApp.mockClear();
		mockDismissUpdate.mockClear();
	});

	it("should not render when no update is available and no error", () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: false,
			isUpdating: false,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		const { container } = render(<PWAUpdateNotification />);
		expect(container.firstChild).toBeNull();
	});

	it("should render when update is available", () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: false,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		expect(screen.getByText("App Update Available")).toBeInTheDocument();
		expect(
			screen.getByText(/A new version of the app is available/)
		).toBeInTheDocument();
		expect(screen.getByText("Update Now")).toBeInTheDocument();
		expect(screen.getByText("Later")).toBeInTheDocument();
	});

	it("should render when there is an update error", () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: false,
			isUpdating: false,
			updateError: "Network connection failed",
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		expect(screen.getByText("Update Failed")).toBeInTheDocument();
		expect(
			screen.getByText("Failed to update: Network connection failed")
		).toBeInTheDocument();
		expect(screen.getByText("Dismiss")).toBeInTheDocument();
		expect(screen.queryByText("Update Now")).not.toBeInTheDocument();
	});

	it("should show updating state when update is in progress", () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: true,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		expect(screen.getByText("Updating...")).toBeInTheDocument();

		const updateButton = screen.getByRole("button", { name: /Updating/ });
		expect(updateButton).toBeDisabled();
	});

	it("should call updateApp when Update Now button is clicked", async () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: false,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		const updateButton = screen.getByText("Update Now");
		fireEvent.click(updateButton);

		await waitFor(() => {
			expect(mockUpdateApp).toHaveBeenCalledTimes(1);
		});
	});

	it("should call dismissUpdate when Later button is clicked", async () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: false,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		const laterButton = screen.getByText("Later");
		fireEvent.click(laterButton);

		await waitFor(() => {
			expect(mockDismissUpdate).toHaveBeenCalledTimes(1);
		});
	});

	it("should call dismissUpdate when Dismiss button is clicked (error state)", async () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: false,
			isUpdating: false,
			updateError: "Update failed",
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		const dismissButton = screen.getByText("Dismiss");
		fireEvent.click(dismissButton);

		await waitFor(() => {
			expect(mockDismissUpdate).toHaveBeenCalledTimes(1);
		});
	});

	it("should call dismissUpdate when X button is clicked", async () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: false,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		// Find the X button (close button)
		const closeButton = screen.getByRole("button", { name: "" }); // X button has no text
		fireEvent.click(closeButton);

		await waitFor(() => {
			expect(mockDismissUpdate).toHaveBeenCalledTimes(1);
		});
	});

	it("should apply custom className", () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: false,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		const { container } = render(
			<PWAUpdateNotification className="custom-class" />
		);
		expect(container.firstChild).toHaveClass("custom-class");
	});

	it("should show loading spinner when updating", () => {
		mockUsePWAUpdate.mockReturnValue({
			isUpdateAvailable: true,
			isUpdating: true,
			updateError: null,
			updateApp: mockUpdateApp,
			dismissUpdate: mockDismissUpdate,
		});

		render(<PWAUpdateNotification />);

		// Check for loading spinner (div with animate-spin class)
		const spinner = document.querySelector(".animate-spin");
		expect(spinner).toBeInTheDocument();
	});
});
