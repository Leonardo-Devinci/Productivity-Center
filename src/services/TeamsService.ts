/**
 * TeamsService - Microsoft Teams integration with Microsoft Graph API
 * Implements the Microsoft Graph API for fetching Teams messages and conversations
 */

import {
	type AuthResult,
	type ServiceData,
	AuthenticationError,
	APIError,
} from "./APIService";
import { OAuthService, type OAuthConfig } from "./OAuthService";

export interface TeamsMessage {
	id: string;
	messageType: string;
	createdDateTime: string;
	lastModifiedDateTime: string;
	subject?: string;
	summary?: string;
	importance: string;
	from: {
		user?: {
			id: string;
			displayName: string;
			userIdentityType: string;
		};
	};
	body: {
		contentType: string;
		content: string;
	};
}

export interface TeamsChat {
	id: string;
	topic?: string;
	createdDateTime: string;
	lastUpdatedDateTime: string;
	chatType: string;
	members: Array<{
		id: string;
		displayName: string;
		userId: string;
	}>;
}

export interface TeamsServiceData extends ServiceData {
	unreadMessageCount: number;
	totalChats: number;
	recentMessages: TeamsMessage[];
}

export class TeamsService extends OAuthService {
	private static readonly GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0";
	private static readonly MICROSOFT_AUTH_URL =
		"https://login.microsoftonline.com/common/oauth2/v2.0/authorize";
	private static readonly MICROSOFT_TOKEN_URL =
		"https://login.microsoftonline.com/common/oauth2/v2.0/token";

	constructor(clientId: string, redirectUri: string) {
		// Initialize OAuth service with Microsoft Graph scopes
		const oauthConfig: OAuthConfig = {
			clientId,
			redirectUri,
			authorizationEndpoint: TeamsService.MICROSOFT_AUTH_URL,
			tokenEndpoint: TeamsService.MICROSOFT_TOKEN_URL,
			scopes: [
				"https://graph.microsoft.com/Chat.Read",
				"https://graph.microsoft.com/ChatMessage.Read",
				"https://graph.microsoft.com/User.Read",
			],
			service: "teams",
		};

		super(oauthConfig);
	}

	/**
	 * Start OAuth 2.0 authentication flow
	 */
	async authenticate(): Promise<AuthResult> {
		try {
			const authUrl = await this.startAuthFlow();

			// Open popup window for authentication
			const popup = window.open(
				authUrl,
				"teams-auth",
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

					if (event.data.type === "TEAMS_AUTH_SUCCESS") {
						clearInterval(checkClosed);
						window.removeEventListener("message", messageHandler);
						popup.close();

						try {
							const result = await this.handleCallback(event.data.url);
							resolve(result);
						} catch (error) {
							resolve({
								success: false,
								error: `Authentication failed: ${error}`,
							});
						}
					} else if (event.data.type === "TEAMS_AUTH_ERROR") {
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
	 * Refresh access token and return the token string
	 */
	async refreshToken(): Promise<string | null> {
		try {
			const tokenData = await super.refreshToken();
			return tokenData?.accessToken || null;
		} catch (error) {
			console.error("Failed to refresh Teams token:", error);
			return null;
		}
	}

	/**
	 * Get service name
	 */
	getServiceName(): string {
		return "teams";
	}

	/**
	 * Build full URL from base URL and endpoint
	 */
	private buildURL(endpoint: string): string {
		const baseURL = TeamsService.GRAPH_BASE_URL.endsWith("/")
			? TeamsService.GRAPH_BASE_URL.slice(0, -1)
			: TeamsService.GRAPH_BASE_URL;
		const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
		return `${baseURL}${cleanEndpoint}`;
	}

	/**
	 * Fetch Teams data including message counts and recent messages
	 */
	async fetchData(): Promise<TeamsServiceData> {
		try {
			const [chats, recentMessages] = await Promise.all([
				this.fetchChats(),
				this.fetchRecentMessages(),
			]);

			// Calculate unread message count (simplified approach)
			// In a real implementation, you might need to track read/unread status
			const unreadMessageCount = await this.calculateUnreadMessages(chats);

			return {
				unreadMessageCount,
				totalChats: chats.length,
				recentMessages,
			};
		} catch (error) {
			if (error instanceof AuthenticationError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch Teams data: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch user's chats from Microsoft Graph API
	 */
	async fetchChats(): Promise<TeamsChat[]> {
		try {
			const response = await this.makeAuthenticatedRequest(
				this.buildURL("/me/chats?$top=50&$orderby=lastUpdatedDateTime desc"),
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
						"Teams authentication expired",
						this.getServiceName()
					);
				}
				if (response.status === 429) {
					const retryAfter = response.headers.get("Retry-After");
					throw new APIError(
						`Teams API rate limit exceeded. Retry after ${retryAfter} seconds`,
						this.getServiceName(),
						response.status
					);
				}
				throw new APIError(
					`Teams API error: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			const data = await response.json();
			return data.value || [];
		} catch (error) {
			if (error instanceof AuthenticationError || error instanceof APIError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch chats: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch recent messages across all chats
	 */
	private async fetchRecentMessages(): Promise<TeamsMessage[]> {
		try {
			const chats = await this.fetchChats();
			const recentMessages: TeamsMessage[] = [];

			// Fetch messages from the most recent chats (limit to avoid rate limits)
			const recentChats = chats.slice(0, 10);

			for (const chat of recentChats) {
				try {
					const response = await this.makeAuthenticatedRequest(
						this.buildURL(
							`/me/chats/${chat.id}/messages?$top=5&$orderby=createdDateTime desc`
						),
						{
							method: "GET",
							headers: {
								"Content-Type": "application/json",
							},
						}
					);

					if (response.ok) {
						const data = await response.json();
						const messages: TeamsMessage[] = data.value || [];
						recentMessages.push(...messages);
					}
				} catch (error) {
					// Continue with other chats if one fails
					console.warn(`Failed to fetch messages for chat ${chat.id}:`, error);
				}
			}

			// Sort by creation date and return most recent
			return recentMessages
				.sort(
					(a, b) =>
						new Date(b.createdDateTime).getTime() -
						new Date(a.createdDateTime).getTime()
				)
				.slice(0, 20);
		} catch (error) {
			console.error("Failed to fetch recent messages:", error);
			return [];
		}
	}

	/**
	 * Calculate unread message count (simplified implementation)
	 * In a real implementation, you would need to track read status
	 */
	private async calculateUnreadMessages(chats: TeamsChat[]): Promise<number> {
		try {
			// This is a simplified approach - we'll count messages from the last hour
			// as potentially "unread" since Microsoft Graph doesn't provide read status
			const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
			let unreadCount = 0;

			// Check recent chats for new messages
			const recentChats = chats.slice(0, 5); // Limit to avoid rate limits

			for (const chat of recentChats) {
				try {
					const response = await this.makeAuthenticatedRequest(
						this.buildURL(
							`/me/chats/${chat.id}/messages?$top=10&$orderby=createdDateTime desc`
						),
						{
							method: "GET",
							headers: {
								"Content-Type": "application/json",
							},
						}
					);

					if (response.ok) {
						const data = await response.json();
						const messages: TeamsMessage[] = data.value || [];

						// Count messages newer than one hour
						const recentMessages = messages.filter(
							(msg) => new Date(msg.createdDateTime) > oneHourAgo
						);
						unreadCount += recentMessages.length;
					}
				} catch (error) {
					// Continue with other chats if one fails
					console.warn(`Failed to count messages for chat ${chat.id}:`, error);
				}
			}

			return unreadCount;
		} catch (error) {
			console.error("Failed to calculate unread messages:", error);
			return 0;
		}
	}

	/**
	 * Get user profile information
	 */
	async getUserProfile(): Promise<{
		id: string;
		displayName: string;
		mail: string;
		userPrincipalName: string;
	} | null> {
		try {
			const response = await this.makeAuthenticatedRequest(
				this.buildURL("/me"),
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

			const profile = await response.json();
			return {
				id: profile.id,
				displayName: profile.displayName,
				mail: profile.mail,
				userPrincipalName: profile.userPrincipalName,
			};
		} catch (error) {
			console.error("Failed to get user profile:", error);
			return null;
		}
	}

	/**
	 * Get specific chat details
	 */
	async getChat(chatId: string): Promise<TeamsChat | null> {
		try {
			const response = await this.makeAuthenticatedRequest(
				this.buildURL(`/me/chats/${chatId}`),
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

			return await response.json();
		} catch (error) {
			console.error(`Failed to get chat ${chatId}:`, error);
			return null;
		}
	}

	/**
	 * Get messages from a specific chat
	 */
	async getChatMessages(chatId: string, limit = 20): Promise<TeamsMessage[]> {
		try {
			const response = await this.makeAuthenticatedRequest(
				this.buildURL(
					`/me/chats/${chatId}/messages?$top=${limit}&$orderby=createdDateTime desc`
				),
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
			return data.value || [];
		} catch (error) {
			console.error(`Failed to get messages for chat ${chatId}:`, error);
			return [];
		}
	}
}
