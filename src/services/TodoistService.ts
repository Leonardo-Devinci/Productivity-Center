/**
 * TodoistService - Todoist API integration with OAuth 2.0 authentication
 * Implements the Todoist REST API v2 for fetching tasks and managing authentication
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
import type { Task } from "../types/store";

export interface TodoistTask {
	id: string;
	content: string;
	description: string;
	is_completed: boolean;
	labels: string[];
	order: number;
	priority: number;
	project_id: string;
	section_id?: string;
	parent_id?: string;
	url: string;
	comment_count: number;
	assignee_id?: string;
	assigner_id?: string;
	created_at: string;
	due?: {
		date: string;
		datetime?: string;
		string: string;
		timezone?: string;
		is_recurring: boolean;
	};
}

export interface TodoistServiceData extends ServiceData {
	tasks: Task[];
	totalCount: number;
	completedToday: number;
}

export class TodoistService extends BaseAPIService {
	private oauthService: OAuthService;
	private static readonly TODOIST_BASE_URL = "https://api.todoist.com/rest/v2";
	private static readonly TODOIST_AUTH_URL =
		"https://todoist.com/oauth/authorize";
	private static readonly TODOIST_TOKEN_URL =
		"https://todoist.com/oauth/access_token";

	constructor(clientId: string, redirectUri: string) {
		super({
			baseURL: TodoistService.TODOIST_BASE_URL,
			service: "todoist",
			defaultTimeout: 10000,
			maxRetries: 3,
			retryDelay: 1000,
		});

		// Initialize OAuth service
		const oauthConfig: OAuthConfig = {
			clientId,
			redirectUri,
			authorizationEndpoint: TodoistService.TODOIST_AUTH_URL,
			tokenEndpoint: TodoistService.TODOIST_TOKEN_URL,
			scopes: ["data:read", "data:read_write"],
			service: "todoist",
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
				"todoist-auth",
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

					if (event.data.type === "TODOIST_AUTH_SUCCESS") {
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
					} else if (event.data.type === "TODOIST_AUTH_ERROR") {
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
			console.error("Failed to refresh Todoist token:", error);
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
	 * Fetch today's tasks from Todoist API
	 */
	async fetchData(): Promise<TodoistServiceData> {
		try {
			const todaysTasks = await this.fetchTodaysTasks();
			const allTasks = await this.fetchAllActiveTasks();

			// Count completed tasks for today
			const completedToday = allTasks.filter(
				(task) => task.is_completed && this.isCompletedToday(task)
			).length;

			return {
				tasks: todaysTasks,
				totalCount: allTasks.length,
				completedToday,
			};
		} catch (error) {
			if (error instanceof AuthenticationError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch Todoist data: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch tasks due today
	 */
	async fetchTodaysTasks(): Promise<Task[]> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL("/tasks"),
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
						"Todoist authentication expired",
						this.getServiceName()
					);
				}
				throw new APIError(
					`Todoist API error: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			const todoistTasks: TodoistTask[] = await response.json();

			// Filter tasks due today and convert to our Task format
			const today = new Date().toISOString().split("T")[0];
			const todaysTasks = todoistTasks
				.filter(
					(task) => !task.is_completed && this.isTaskDueToday(task, today)
				)
				.map(this.convertTodoistTask);

			return todaysTasks;
		} catch (error) {
			if (error instanceof AuthenticationError || error instanceof APIError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch today's tasks: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch all active tasks (for statistics)
	 */
	private async fetchAllActiveTasks(): Promise<TodoistTask[]> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL("/tasks"),
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				throw new APIError(
					`Failed to fetch all tasks: ${response.status}`,
					this.getServiceName(),
					response.status
				);
			}

			return await response.json();
		} catch (error) {
			console.error("Failed to fetch all tasks:", error);
			return [];
		}
	}

	/**
	 * Check if a task is due today
	 */
	private isTaskDueToday(task: TodoistTask, today: string): boolean {
		if (!task.due) {
			return false;
		}

		// Handle different due date formats
		if (task.due.date) {
			return task.due.date === today;
		}

		if (task.due.datetime) {
			const taskDate = new Date(task.due.datetime).toISOString().split("T")[0];
			return taskDate === today;
		}

		return false;
	}

	/**
	 * Check if a task was completed today
	 */
	private isCompletedToday(task: TodoistTask): boolean {
		// This is a simplified check - Todoist API doesn't provide completion date
		// In a real implementation, you might need to use the activity API or sync API
		return task.is_completed;
	}

	/**
	 * Convert Todoist task format to our internal Task format
	 */
	private convertTodoistTask(todoistTask: TodoistTask): Task {
		return {
			id: todoistTask.id,
			content: todoistTask.content,
			due: todoistTask.due
				? {
						date: todoistTask.due.date,
						datetime: todoistTask.due.datetime,
						string: todoistTask.due.string,
				  }
				: undefined,
			priority: todoistTask.priority,
			completed: todoistTask.is_completed,
		};
	}

	/**
	 * Mark a task as completed
	 */
	async completeTask(taskId: string): Promise<boolean> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL(`/tasks/${taskId}/close`),
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			return response.ok;
		} catch (error) {
			console.error(`Failed to complete task ${taskId}:`, error);
			return false;
		}
	}

	/**
	 * Get task details by ID
	 */
	async getTask(taskId: string): Promise<Task | null> {
		try {
			const response = await this.oauthService.makeAuthenticatedRequest(
				this.buildURL(`/tasks/${taskId}`),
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

			const todoistTask: TodoistTask = await response.json();
			return this.convertTodoistTask(todoistTask);
		} catch (error) {
			console.error(`Failed to get task ${taskId}:`, error);
			return null;
		}
	}
}
