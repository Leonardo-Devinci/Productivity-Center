/**
 * GoogleCalendarService - Google Calendar API v3 integration with OAuth 2.0 authentication
 * Implements the Google Calendar API for fetching calendar events
 */

import {
	BaseAPIService,
	AuthResult,
	ServiceData,
	AuthenticationError,
	APIError,
} from "./APIService";
import { OAuthService, OAuthConfig } from "./OAuthService";
import { tokenManager } from "./TokenManager";
import type { CalendarEvent } from "../types/store";

export interface GoogleCalendarEvent {
	id: string;
	summary: string;
	description?: string;
	location?: string;
	start: {
		dateTime?: string;
		date?: string;
		timeZone?: string;
	};
	end: {
		dateTime?: string;
		date?: string;
		timeZone?: string;
	};
	status: string;
	htmlLink: string;
	created: string;
	updated: string;
	creator?: {
		email: string;
		displayName?: string;
	};
	organizer?: {
		email: string;
		displayName?: string;
	};
	attendees?: Array<{
		email: string;
		displayName?: string;
		responseStatus: string;
	}>;
}

export interface GoogleCalendarServiceData extends ServiceData {
	events: CalendarEvent[];
	totalCount: number;
	upcomingCount: number;
}

export class GoogleCalendarService extends BaseAPIService {
	private oauthService: OAuthService;
	private static readonly GOOGLE_CALENDAR_BASE_URL =
		"https://www.googleapis.com/calendar/v3";
	private static readonly GOOGLE_AUTH_URL =
		"https://accounts.google.com/o/oauth2/v2/auth";
	private static readonly GOOGLE_TOKEN_URL =
		"https://oauth2.googleapis.com/token";

	constructor(clientId: string, redirectUri: string) {
		super({
			baseURL: GoogleCalendarService.GOOGLE_CALENDAR_BASE_URL,
			service: "google-calendar",
			defaultTimeout: 10000,
			maxRetries: 3,
			retryDelay: 1000,
		});

		// Initialize OAuth service
		const oauthConfig: OAuthConfig = {
			clientId,
			redirectUri,
			authorizationEndpoint: GoogleCalendarService.GOOGLE_AUTH_URL,
			tokenEndpoint: GoogleCalendarService.GOOGLE_TOKEN_URL,
			scopes: ["https://www.googleapis.com/auth/calendar.readonly"],
			service: "google-calendar",
		};

		this.oauthService = new OAuthService(oauthConfig);
	}

	/**
	 * Start OAuth 2.0 authentication flow
	 */
	async authenticate(): Promise<AuthResult> {
		try {
			const authUrl = await this.oauthService.startAuthFlow();

			// Open popup window for authentication
			const popup = window.open(
				authUrl,
				"google-calendar-auth",
				"width=600,height=700,scrollbars=yes,resizable=yes"
			);

			if (!popup) {
				return {
					success: false,
					error:
						"Failed to open authentication popup. Please allow popups for this site.",
				};
			}

			// Wait for authentication to complete
			return new Promise((resolve) => {
				const checkClosed = setInterval(() => {
					if (popup.closed) {
						clearInterval(checkClosed);
						resolve({
							success: false,
							error: "Authentication was cancelled by user",
						});
					}
				}, 1000);

				// Listen for message from popup
				const messageHandler = async (event: MessageEvent) => {
					if (event.origin !== window.location.origin) {
						return;
					}

					if (event.data.type === "GOOGLE_AUTH_SUCCESS") {
						clearInterval(checkClosed);
						window.removeEventListener("message", messageHandler);
						popup.close();

						try {
							const result = await this.oauthService.handleCallback(
								event.data.url
							);
							resolve(result);
						} catch (error) {
							resolve({
								success: false,
								error: `Authentication failed: ${error}`,
							});
						}
					} else if (event.data.type === "GOOGLE_AUTH_ERROR") {
						clearInterval(checkClosed);
						window.removeEventListener("message", messageHandler);
						popup.close();
						resolve({
							success: false,
							error: event.data.error || "Authentication failed",
						});
					}
				};

				window.addEventListener("message", messageHandler);
			});
		} catch (error) {
			return {
				success: false,
				error: `Failed to start authentication: ${error}`,
			};
		}
	}

	/**
	 * Refresh access token
	 */
	async refreshToken(): Promise<string | null> {
		try {
			const tokenData = await this.oauthService.refreshToken();
			return tokenData?.accessToken || null;
		} catch (error) {
			console.error("Failed to refresh Google Calendar token:", error);
			return null;
		}
	}

	/**
	 * Check if user is authenticated
	 */
	async isAuthenticated(): Promise<boolean> {
		return await this.oauthService.isAuthenticated();
	}

	/**
	 * Sign out user
	 */
	async signOut(): Promise<void> {
		await this.oauthService.signOut();
	}

	/**
	 * Fetch today's events from Google Calendar API
	 */
	async fetchData(): Promise<GoogleCalendarServiceData> {
		try {
			const todaysEvents = await this.fetchTodaysEvents();
			const upcomingEvents = await this.fetchUpcomingEvents();

			return {
				events: todaysEvents,
				totalCount: todaysEvents.length,
				upcomingCount: upcomingEvents.length,
			};
		} catch (error) {
			if (error instanceof AuthenticationError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch Google Calendar data: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch events for today
	 */
	async fetchTodaysEvents(): Promise<CalendarEvent[]> {
		try {
			const today = new Date();
			const startOfDay = new Date(
				today.getFullYear(),
				today.getMonth(),
				today.getDate()
			);
			const endOfDay = new Date(
				today.getFullYear(),
				today.getMonth(),
				today.getDate() + 1
			);

			const params = new URLSearchParams({
				timeMin: startOfDay.toISOString(),
				timeMax: endOfDay.toISOString(),
				singleEvents: "true",
				orderBy: "startTime",
				maxResults: "50",
			});

			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL(`/calendars/primary/events?${params}`),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				if (response.status === 401) {
					throw new AuthenticationError(
						"Google Calendar authentication expired",
						this.getServiceName()
					);
				}
				throw new APIError(
					`Google Calendar API error: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			const data = await response.json();
			const googleEvents: GoogleCalendarEvent[] = data.items || [];

			// Convert to our CalendarEvent format
			const todaysEvents = googleEvents
				.filter((event) => event.status !== "cancelled")
				.map(this.convertGoogleCalendarEvent);

			return todaysEvents;
		} catch (error) {
			if (error instanceof AuthenticationError || error instanceof APIError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch today's events: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch upcoming events (next 7 days) for statistics
	 */
	private async fetchUpcomingEvents(): Promise<CalendarEvent[]> {
		try {
			const today = new Date();
			const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

			const params = new URLSearchParams({
				timeMin: today.toISOString(),
				timeMax: nextWeek.toISOString(),
				singleEvents: "true",
				orderBy: "startTime",
				maxResults: "100",
			});

			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL(`/calendars/primary/events?${params}`),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				throw new APIError(
					`Failed to fetch upcoming events: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			const data = await response.json();
			const googleEvents: GoogleCalendarEvent[] = data.items || [];

			return googleEvents
				.filter((event) => event.status !== "cancelled")
				.map(this.convertGoogleCalendarEvent);
		} catch (error) {
			console.error("Failed to fetch upcoming events:", error);
			return [];
		}
	}

	/**
	 * Convert Google Calendar event format to our internal CalendarEvent format
	 */
	private convertGoogleCalendarEvent(
		googleEvent: GoogleCalendarEvent
	): CalendarEvent {
		// Handle all-day events
		const startDateTime =
			googleEvent.start.dateTime || `${googleEvent.start.date}T00:00:00`;
		const endDateTime =
			googleEvent.end.dateTime || `${googleEvent.end.date}T23:59:59`;
		const timeZone =
			googleEvent.start.timeZone ||
			Intl.DateTimeFormat().resolvedOptions().timeZone;

		return {
			id: googleEvent.id,
			summary: googleEvent.summary || "Untitled Event",
			start: {
				dateTime: startDateTime,
				timeZone,
			},
			end: {
				dateTime: endDateTime,
				timeZone,
			},
			location: googleEvent.location,
		};
	}

	/**
	 * Get event details by ID
	 */
	async getEvent(eventId: string): Promise<CalendarEvent | null> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL(`/calendars/primary/events/${eventId}`),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				return null;
			}

			const googleEvent: GoogleCalendarEvent = await response.json();
			return this.convertGoogleCalendarEvent(googleEvent);
		} catch (error) {
			console.error(`Failed to get event ${eventId}:`, error);
			return null;
		}
	}

	/**
	 * Get calendar list (for future multi-calendar support)
	 */
	async getCalendarList(): Promise<
		Array<{ id: string; summary: string; primary?: boolean }>
	> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL("/users/me/calendarList"),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				return [];
			}

			const data = await response.json();
			return (
				data.items?.map((cal: any) => ({
					id: cal.id,
					summary: cal.summary,
					primary: cal.primary,
				})) || []
			);
		} catch (error) {
			console.error("Failed to get calendar list:", error);
			return [];
		}
	}
}
