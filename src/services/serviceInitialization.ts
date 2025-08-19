/**
 * Service Initialization - Register and configure all API services
 * Centralizes service registration and configuration
 */

import { serviceRegistry } from "./ServiceRegistry";
import { TodoistService } from "./TodoistService";
import { GoogleCalendarService } from "./GoogleCalendarService";
import { GmailService } from "./GmailService";
import { TeamsService } from "./TeamsService";

// Service configuration - these would typically come from environment variables
const SERVICE_CONFIG = {
	todoist: {
		clientId:
			import.meta.env.VITE_TODOIST_CLIENT_ID || "your-todoist-client-id",
		redirectUri: `${window.location.origin}/auth/callback/todoist`,
	},
	// Add other service configurations here as they are implemented
	googleCalendar: {
		clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || "your-google-client-id",
		redirectUri: `${window.location.origin}/auth/callback/google`,
	},
	gmail: {
		clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || "your-google-client-id",
		redirectUri: `${window.location.origin}/auth/callback/gmail`,
	},
	teams: {
		clientId: import.meta.env.VITE_TEAMS_CLIENT_ID || "your-teams-client-id",
		redirectUri: `${window.location.origin}/auth/callback/teams`,
	},
};

/**
 * Initialize all API services and register them with the service registry
 */
export async function initializeServices(): Promise<void> {
	try {
		console.log("Initializing API services...");

		// Initialize Todoist service
		if (
			SERVICE_CONFIG.todoist.clientId &&
			SERVICE_CONFIG.todoist.clientId !== "your-todoist-client-id"
		) {
			const todoistService = new TodoistService(
				SERVICE_CONFIG.todoist.clientId,
				SERVICE_CONFIG.todoist.redirectUri
			);
			serviceRegistry.registerService("todoist", todoistService);
			console.log("✓ Todoist service registered");
		} else {
			console.warn("⚠ Todoist service not configured - missing client ID");
		}

		// Initialize Google Calendar service
		if (
			SERVICE_CONFIG.googleCalendar.clientId &&
			SERVICE_CONFIG.googleCalendar.clientId !== "your-google-client-id"
		) {
			const googleCalendarService = new GoogleCalendarService(
				SERVICE_CONFIG.googleCalendar.clientId,
				SERVICE_CONFIG.googleCalendar.redirectUri
			);
			serviceRegistry.registerService("google-calendar", googleCalendarService);
			console.log("✓ Google Calendar service registered");
		} else {
			console.warn(
				"⚠ Google Calendar service not configured - missing client ID"
			);
		}

		// Initialize Gmail service
		if (
			SERVICE_CONFIG.gmail.clientId &&
			SERVICE_CONFIG.gmail.clientId !== "your-google-client-id"
		) {
			const gmailService = new GmailService(
				SERVICE_CONFIG.gmail.clientId,
				SERVICE_CONFIG.gmail.redirectUri
			);
			serviceRegistry.registerService("gmail", gmailService);
			console.log("✓ Gmail service registered");
		} else {
			console.warn("⚠ Gmail service not configured - missing client ID");
		}

		// Initialize Teams service
		if (
			SERVICE_CONFIG.teams.clientId &&
			SERVICE_CONFIG.teams.clientId !== "your-teams-client-id"
		) {
			const teamsService = new TeamsService(
				SERVICE_CONFIG.teams.clientId,
				SERVICE_CONFIG.teams.redirectUri
			);
			serviceRegistry.registerService("teams", teamsService);
			console.log("✓ Teams service registered");
		} else {
			console.warn("⚠ Teams service not configured - missing client ID");
		}

		// TODO: Initialize other services as they are implemented
		// Untis service

		// Initialize all registered services
		await serviceRegistry.initializeServices();
		console.log("✓ All services initialized");
	} catch (error) {
		console.error("Failed to initialize services:", error);
		throw error;
	}
}

/**
 * Get service configuration for a specific service
 */
export function getServiceConfig(serviceName: keyof typeof SERVICE_CONFIG) {
	return SERVICE_CONFIG[serviceName];
}

/**
 * Check if a service is properly configured
 */
export function isServiceConfigured(
	serviceName: keyof typeof SERVICE_CONFIG
): boolean {
	const config = SERVICE_CONFIG[serviceName];
	if (!config) return false;

	// Check if client ID is set and not the placeholder value
	return config.clientId && !config.clientId.startsWith("your-");
}

/**
 * Get list of configured services
 */
export function getConfiguredServices(): string[] {
	return Object.keys(SERVICE_CONFIG).filter((serviceName) =>
		isServiceConfigured(serviceName as keyof typeof SERVICE_CONFIG)
	);
}

/**
 * Get OAuth redirect URI for a service
 */
export function getRedirectUri(
	serviceName: keyof typeof SERVICE_CONFIG
): string {
	const config = SERVICE_CONFIG[serviceName];
	return (
		config?.redirectUri ||
		`${window.location.origin}/auth/callback/${serviceName}`
	);
}
