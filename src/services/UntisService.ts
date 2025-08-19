/**
 * UntisService - WebUntis API integration with username/password authentication
 * Implements the WebUntis API for fetching class schedules and homework
 */

import {
	BaseAPIService,
	AuthResult,
	ServiceData,
	AuthenticationError,
	APIError,
} from "./APIService";
import { tokenManager } from "./TokenManager";
import type { ClassItem } from "../types/store";

export interface UntisCredentials {
	username: string;
	password: string;
	school: string;
	server: string;
}

export interface UntisSession {
	sessionId: string;
	personType: number;
	personId: number;
	klasseId: number;
}

export interface UntisLesson {
	id: number;
	date: number; // YYYYMMDD format
	startTime: number; // HHMM format
	endTime: number; // HHMM format
	kl: Array<{ id: number; name: string; longname: string }>;
	te: Array<{ id: number; name: string; longname: string }>;
	su: Array<{ id: number; name: string; longname: string }>;
	ro: Array<{ id: number; name: string; longname: string }>;
	lstype?: string;
	code?: string;
	lstext?: string;
	statflags?: string;
	activityType?: string;
}

export interface UntisHomework {
	id: number;
	lessonId: number;
	date: number;
	dueDate: number;
	text: string;
	remark?: string;
	completed: boolean;
}

export interface UntisServiceData extends ServiceData {
	schedule: ClassItem[];
	totalLessons: number;
	homeworkCount: number;
}

export class UntisService extends BaseAPIService {
	private session: UntisSession | null = null;
	private credentials: UntisCredentials | null = null;
	private static readonly UNTIS_BASE_PATH = "/WebUntis/jsonrpc.do";

	constructor(server: string, school: string) {
		super({
			baseURL: `https://${server}${UntisService.UNTIS_BASE_PATH}`,
			service: "untis",
			defaultTimeout: 15000,
			maxRetries: 2,
			retryDelay: 2000,
		});

		this.credentials = {
			username: "",
			password: "",
			school,
			server,
		};
	}

	/**
	 * Authenticate with WebUntis using username and password
	 */
	async authenticate(
		username?: string,
		password?: string
	): Promise<AuthResult> {
		try {
			// If credentials provided, use them; otherwise try to get from storage
			if (username && password) {
				this.credentials = {
					...this.credentials!,
					username,
					password,
				};
			} else {
				// Try to get stored credentials
				const storedToken = await tokenManager.getToken(this.getServiceName());
				if (storedToken?.accessToken) {
					try {
						const stored = JSON.parse(storedToken.accessToken);
						this.credentials = {
							...this.credentials!,
							username: stored.username,
							password: stored.password,
						};
					} catch (error) {
						return {
							success: false,
							error: "Invalid stored credentials",
						};
					}
				} else {
					return {
						success: false,
						error: "No credentials provided",
					};
				}
			}

			// Perform authentication request
			const authResponse = await this.makeUntisRequest("authenticate", {
				user: this.credentials!.username,
				password: this.credentials!.password,
				client: "ProductivityDashboard",
			});

			if (authResponse.error) {
				return {
					success: false,
					error: `Authentication failed: ${authResponse.error.message}`,
				};
			}

			this.session = authResponse.result;

			// Store credentials securely (encrypted by TokenManager)
			const tokenData = {
				accessToken: JSON.stringify({
					username: this.credentials!.username,
					password: this.credentials!.password,
				}),
				refreshToken: "", // Not used for Untis
				expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
				service: this.getServiceName(),
			};

			await tokenManager.storeToken(this.getServiceName(), tokenData);

			return {
				success: true,
				tokenData,
			};
		} catch (error) {
			return {
				success: false,
				error: `Authentication failed: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
			};
		}
	}

	/**
	 * Refresh session (re-authenticate)
	 */
	async refreshToken(): Promise<string | null> {
		try {
			if (!this.credentials) {
				return null;
			}

			const result = await this.authenticate();
			return result.success ? "refreshed" : null;
		} catch (error) {
			console.error("Failed to refresh Untis session:", error);
			return null;
		}
	}

	/**
	 * Check if user is authenticated
	 */
	async isAuthenticated(): Promise<boolean> {
		try {
			if (!this.session) {
				// Try to restore session from stored credentials
				const result = await this.authenticate();
				return result.success;
			}
			return true;
		} catch (error) {
			return false;
		}
	}

	/**
	 * Sign out user
	 */
	async signOut(): Promise<void> {
		try {
			if (this.session) {
				await this.makeUntisRequest("logout", {});
			}
		} catch (error) {
			console.error("Error during logout:", error);
		} finally {
			this.session = null;
			this.credentials = null;
			await tokenManager.removeToken(this.getServiceName());
		}
	}

	/**
	 * Fetch today's class schedule and homework
	 */
	async fetchData(): Promise<UntisServiceData> {
		try {
			if (!this.session) {
				const authResult = await this.authenticate();
				if (!authResult.success) {
					throw new AuthenticationError(
						"Not authenticated with Untis",
						this.getServiceName()
					);
				}
			}

			const todaysSchedule = await this.fetchTodaysSchedule();
			const homework = await this.fetchHomework();

			return {
				schedule: todaysSchedule,
				totalLessons: todaysSchedule.length,
				homeworkCount: homework.length,
			};
		} catch (error) {
			if (error instanceof AuthenticationError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch Untis data: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch today's class schedule
	 */
	async fetchTodaysSchedule(): Promise<ClassItem[]> {
		try {
			const today = new Date();
			const dateString = this.formatDateForUntis(today);

			const response = await this.makeUntisRequest("getTimetable", {
				options: {
					element: {
						id: this.session!.personId,
						type: this.session!.personType,
					},
					startDate: dateString,
					endDate: dateString,
					showLsText: true,
					showStudentgroup: true,
					showLsNumber: true,
					showSubstText: true,
					klasseFields: ["id", "name", "longname"],
					roomFields: ["id", "name", "longname"],
					subjectFields: ["id", "name", "longname"],
					teacherFields: ["id", "name", "longname"],
				},
			});

			if (response.error) {
				throw new APIError(
					`Failed to fetch timetable: ${response.error.message}`,
					this.getServiceName()
				);
			}

			const lessons: UntisLesson[] = response.result || [];
			return lessons.map((lesson) => this.convertUntisLesson(lesson));
		} catch (error) {
			if (error instanceof APIError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch today's schedule: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}

	/**
	 * Fetch homework assignments
	 */
	private async fetchHomework(): Promise<UntisHomework[]> {
		try {
			const today = new Date();
			const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

			const response = await this.makeUntisRequest("getHomeWorks", {
				options: {
					startDate: this.formatDateForUntis(today),
					endDate: this.formatDateForUntis(nextWeek),
				},
			});

			if (response.error) {
				// Homework might not be available in all Untis installations
				console.warn("Homework not available:", response.error.message);
				return [];
			}

			return response.result || [];
		} catch (error) {
			console.warn("Failed to fetch homework:", error);
			return [];
		}
	}

	/**
	 * Make authenticated request to WebUntis API
	 */
	private async makeUntisRequest(
		method: string,
		params: any
	): Promise<{ result?: any; error?: { code: number; message: string } }> {
		const requestBody = {
			id: Date.now().toString(),
			method,
			params,
			jsonrpc: "2.0",
		};

		const url = `${this.config.baseURL}?school=${this.credentials!.school}`;

		const headers: Record<string, string> = {
			"Content-Type": "application/json",
		};

		// Add session cookie if available
		if (this.session?.sessionId) {
			headers["Cookie"] = `JSESSIONID=${this.session.sessionId}`;
		}

		const response = await this.makeRequest(url, {
			method: "POST",
			headers,
			body: JSON.stringify(requestBody),
		});

		if (!response.ok) {
			throw new APIError(
				`Untis API error: ${response.status}`,
				this.getServiceName(),
				response.status
			);
		}

		return await response.json();
	}

	/**
	 * Convert Untis lesson format to our ClassItem format
	 */
	private convertUntisLesson(lesson: UntisLesson): ClassItem {
		const subject =
			lesson.su?.[0]?.longname || lesson.su?.[0]?.name || "Unknown";
		const room = lesson.ro?.[0]?.name || "";
		const startTime = this.formatUntisTime(lesson.startTime);
		const endTime = this.formatUntisTime(lesson.endTime);

		// Check if there's any homework associated with this lesson
		let homework = "";
		if (lesson.lstext) {
			homework = lesson.lstext;
		}

		return {
			id: lesson.id.toString(),
			subject,
			startTime,
			endTime,
			room,
			homework: homework || undefined,
		};
	}

	/**
	 * Format date for Untis API (YYYYMMDD)
	 */
	private formatDateForUntis(date: Date): string {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, "0");
		const day = String(date.getDate()).padStart(2, "0");
		return `${year}${month}${day}`;
	}

	/**
	 * Format Untis time (HHMM) to readable format (HH:MM)
	 */
	private formatUntisTime(time: number): string {
		const timeStr = time.toString().padStart(4, "0");
		return `${timeStr.slice(0, 2)}:${timeStr.slice(2)}`;
	}

	/**
	 * Get class schedule for a specific date range
	 */
	async getScheduleForDateRange(
		startDate: Date,
		endDate: Date
	): Promise<ClassItem[]> {
		try {
			if (!this.session) {
				const authResult = await this.authenticate();
				if (!authResult.success) {
					throw new AuthenticationError(
						"Not authenticated with Untis",
						this.getServiceName()
					);
				}
			}

			const response = await this.makeUntisRequest("getTimetable", {
				options: {
					element: {
						id: this.session!.personId,
						type: this.session!.personType,
					},
					startDate: this.formatDateForUntis(startDate),
					endDate: this.formatDateForUntis(endDate),
					showLsText: true,
					showStudentgroup: true,
					showLsNumber: true,
					showSubstText: true,
					klasseFields: ["id", "name", "longname"],
					roomFields: ["id", "name", "longname"],
					subjectFields: ["id", "name", "longname"],
					teacherFields: ["id", "name", "longname"],
				},
			});

			if (response.error) {
				throw new APIError(
					`Failed to fetch schedule: ${response.error.message}`,
					this.getServiceName()
				);
			}

			const lessons: UntisLesson[] = response.result || [];
			return lessons.map((lesson) => this.convertUntisLesson(lesson));
		} catch (error) {
			if (error instanceof APIError || error instanceof AuthenticationError) {
				throw error;
			}
			throw new APIError(
				`Failed to fetch schedule for date range: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
				this.getServiceName()
			);
		}
	}
}
