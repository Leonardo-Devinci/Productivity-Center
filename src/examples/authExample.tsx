/**
 * Example usage of the authentication system
 * Demonstrates how to set up and use OAuth services with the TokenManager
 */

import React from "react";
import { OAuthService, type OAuthConfig } from "../services/OAuthService";
import { useAuthStore } from "../store/authStore";
import { tokenManager } from "../services/TokenManager";

// Example OAuth configuration for Google
const googleConfig: OAuthConfig = {
	clientId: "your-google-client-id",
	redirectUri: "http://localhost:5173/auth/callback",
	scope: "https://www.googleapis.com/auth/calendar.readonly",
	authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
	tokenUrl: "https://oauth2.googleapis.com/token",
};

// Example OAuth configuration for Todoist
const todoistConfig: OAuthConfig = {
	clientId: "your-todoist-client-id",
	redirectUri: "http://localhost:5173/auth/callback",
	scope: "data:read_write",
	authUrl: "https://todoist.com/oauth/authorize",
	tokenUrl: "https://todoist.com/oauth/access_token",
};

export function AuthExample() {
	const { services, isInitialized, setServiceAuth, setInitialized } =
		useAuthStore();

	// Initialize OAuth services
	React.useEffect(() => {
		const initializeAuth = async () => {
			try {
				// Initialize token manager
				await tokenManager.initialize();

				// Check existing tokens
				const googleToken = await tokenManager.getToken("google");
				const todoistToken = await tokenManager.getToken("todoist");

				// Update auth status based on existing tokens
				setServiceAuth(
					"google",
					googleToken ? "authenticated" : "unauthenticated"
				);
				setServiceAuth(
					"todoist",
					todoistToken ? "authenticated" : "unauthenticated"
				);

				setInitialized(true);
			} catch (error) {
				console.error("Failed to initialize authentication:", error);
				setInitialized(true);
			}
		};

		initializeAuth();
	}, [setServiceAuth, setInitialized]);

	const handleGoogleAuth = async () => {
		setServiceAuth("google", "pending");
		try {
			const googleService = new OAuthService(googleConfig);
			const result = await googleService.authenticate();

			if (result.success && result.token) {
				await tokenManager.storeToken("google", result.token);
				setServiceAuth("google", "authenticated");
			} else {
				setServiceAuth("google", "error");
			}
		} catch (error) {
			console.error("Google authentication failed:", error);
			setServiceAuth("google", "error");
		}
	};

	const handleTodoistAuth = async () => {
		setServiceAuth("todoist", "pending");
		try {
			const todoistService = new OAuthService(todoistConfig);
			const result = await todoistService.authenticate();

			if (result.success && result.token) {
				await tokenManager.storeToken("todoist", result.token);
				setServiceAuth("todoist", "authenticated");
			} else {
				setServiceAuth("todoist", "error");
			}
		} catch (error) {
			console.error("Todoist authentication failed:", error);
			setServiceAuth("todoist", "error");
		}
	};

	const handleSignOut = async (service: string) => {
		try {
			await tokenManager.clearToken(service);
			setServiceAuth(service, "unauthenticated");
		} catch (error) {
			console.error(`Failed to sign out from ${service}:`, error);
		}
	};

	if (!isInitialized) {
		return (
			<div className="p-6 space-y-4">
				<h2 className="text-2xl font-bold">Authentication Example</h2>
				<p>Initializing authentication system...</p>
			</div>
		);
	}

	return (
		<div className="p-6 space-y-4">
			<h2 className="text-2xl font-bold">Authentication Example</h2>
			<div className="space-y-4">
				{/* Google Authentication */}
				<div className="border p-4 rounded">
					<h3 className="text-lg font-semibold">Google</h3>
					<p className="text-sm text-gray-600">
						Status: {services.google || "unauthenticated"}
					</p>
					{services.google === "error" && (
						<p className="text-red-500">Error: Authentication failed</p>
					)}
					<div className="mt-2 space-x-2">
						{services.google !== "authenticated" ? (
							<button
								onClick={handleGoogleAuth}
								disabled={services.google === "pending"}
								className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
							>
								{services.google === "pending"
									? "Authenticating..."
									: "Sign in with Google"}
							</button>
						) : (
							<button
								onClick={() => handleSignOut("google")}
								className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
							>
								Sign out
							</button>
						)}
					</div>
				</div>

				{/* Todoist Authentication */}
				<div className="border p-4 rounded">
					<h3 className="text-lg font-semibold">Todoist</h3>
					<p className="text-sm text-gray-600">
						Status: {services.todoist || "unauthenticated"}
					</p>
					{services.todoist === "error" && (
						<p className="text-red-500">Error: Authentication failed</p>
					)}
					<div className="mt-2 space-x-2">
						{services.todoist !== "authenticated" ? (
							<button
								onClick={handleTodoistAuth}
								disabled={services.todoist === "pending"}
								className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50"
							>
								{services.todoist === "pending"
									? "Authenticating..."
									: "Sign in with Todoist"}
							</button>
						) : (
							<button
								onClick={() => handleSignOut("todoist")}
								className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
							>
								Sign out
							</button>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
