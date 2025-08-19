/**
 * OAuthService - Base class for OAuth 2.0 authentication with PKCE flow
 * Provides secure authentication flow for external services
 */

import { tokenManager, TokenData } from "./TokenManager";

export interface OAuthConfig {
	clientId: string;
	redirectUri: string;
	authorizationEndpoint: string;
	tokenEndpoint: string;
	scopes: string[];
	service: string;
}

export interface AuthResult {
	success: boolean;
	error?: string;
	tokenData?: TokenData;
}

export interface PKCEChallenge {
	codeVerifier: string;
	codeChallenge: string;
	state: string;
}

export abstract class OAuthService {
	protected config: OAuthConfig;
	private static readonly CODE_VERIFIER_LENGTH = 128;
	private static readonly STATE_LENGTH = 32;

	constructor(config: OAuthConfig) {
		this.config = config;
	}

	/**
	 * Generate PKCE code verifier and challenge
	 */
	private async generatePKCEChallenge(): Promise<PKCEChallenge> {
		// Generate code verifier (random string)
		const codeVerifier = this.generateRandomString(
			OAuthService.CODE_VERIFIER_LENGTH
		);

		// Generate code challenge (SHA256 hash of verifier, base64url encoded)
		const encoder = new TextEncoder();
		const data = encoder.encode(codeVerifier);
		const digest = await crypto.subtle.digest("SHA-256", data);
		const codeChallenge = this.base64URLEncode(new Uint8Array(digest));

		// Generate state parameter for CSRF protection
		const state = this.generateRandomString(OAuthService.STATE_LENGTH);

		return {
			codeVerifier,
			codeChallenge,
			state,
		};
	}

	/**
	 * Generate cryptographically secure random string
	 */
	private generateRandomString(length: number): string {
		const charset =
			"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
		const randomValues = crypto.getRandomValues(new Uint8Array(length));
		return Array.from(
			randomValues,
			(byte) => charset[byte % charset.length]
		).join("");
	}

	/**
	 * Base64URL encode without padding
	 */
	private base64URLEncode(buffer: Uint8Array): string {
		const base64 = btoa(String.fromCharCode(...buffer));
		return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
	}

	/**
	 * Start OAuth 2.0 authorization flow with PKCE
	 */
	async startAuthFlow(): Promise<string> {
		try {
			const pkce = await this.generatePKCEChallenge();

			// Store PKCE data in sessionStorage for later use
			sessionStorage.setItem(
				`oauth_${this.config.service}_pkce`,
				JSON.stringify(pkce)
			);

			// Build authorization URL
			const authUrl = new URL(this.config.authorizationEndpoint);
			authUrl.searchParams.set("client_id", this.config.clientId);
			authUrl.searchParams.set("redirect_uri", this.config.redirectUri);
			authUrl.searchParams.set("response_type", "code");
			authUrl.searchParams.set("scope", this.config.scopes.join(" "));
			authUrl.searchParams.set("code_challenge", pkce.codeChallenge);
			authUrl.searchParams.set("code_challenge_method", "S256");
			authUrl.searchParams.set("state", pkce.state);

			return authUrl.toString();
		} catch (error) {
			throw new Error(
				`Failed to start auth flow for ${this.config.service}: ${error}`
			);
		}
	}

	/**
	 * Handle OAuth callback and exchange code for tokens
	 */
	async handleCallback(callbackUrl: string): Promise<AuthResult> {
		try {
			const url = new URL(callbackUrl);
			const code = url.searchParams.get("code");
			const state = url.searchParams.get("state");
			const error = url.searchParams.get("error");

			// Check for OAuth errors
			if (error) {
				return {
					success: false,
					error: `OAuth error: ${error}`,
				};
			}

			if (!code || !state) {
				return {
					success: false,
					error: "Missing authorization code or state parameter",
				};
			}

			// Retrieve stored PKCE data
			const storedPKCE = sessionStorage.getItem(
				`oauth_${this.config.service}_pkce`
			);
			if (!storedPKCE) {
				return {
					success: false,
					error: "Missing PKCE data - possible CSRF attack",
				};
			}

			const pkce: PKCEChallenge = JSON.parse(storedPKCE);

			// Verify state parameter
			if (state !== pkce.state) {
				return {
					success: false,
					error: "Invalid state parameter - possible CSRF attack",
				};
			}

			// Exchange code for tokens
			const tokenData = await this.exchangeCodeForTokens(
				code,
				pkce.codeVerifier
			);

			// Store tokens securely
			await tokenManager.storeToken(this.config.service, tokenData);

			// Clean up session storage
			sessionStorage.removeItem(`oauth_${this.config.service}_pkce`);

			return {
				success: true,
				tokenData,
			};
		} catch (error) {
			return {
				success: false,
				error: `Failed to handle OAuth callback: ${error}`,
			};
		}
	}

	/**
	 * Exchange authorization code for access tokens
	 */
	private async exchangeCodeForTokens(
		code: string,
		codeVerifier: string
	): Promise<TokenData> {
		const tokenRequest = {
			grant_type: "authorization_code",
			client_id: this.config.clientId,
			code,
			redirect_uri: this.config.redirectUri,
			code_verifier: codeVerifier,
		};

		const response = await fetch(this.config.tokenEndpoint, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
				Accept: "application/json",
			},
			body: new URLSearchParams(tokenRequest),
		});

		if (!response.ok) {
			const errorData = await response.text();
			throw new Error(`Token exchange failed: ${response.status} ${errorData}`);
		}

		const tokenResponse = await response.json();

		if (tokenResponse.error) {
			throw new Error(
				`Token exchange error: ${
					tokenResponse.error_description || tokenResponse.error
				}`
			);
		}

		const expiresAt = Date.now() + tokenResponse.expires_in * 1000;

		return {
			accessToken: tokenResponse.access_token,
			refreshToken: tokenResponse.refresh_token,
			expiresAt,
			service: this.config.service,
		};
	}

	/**
	 * Refresh access token using refresh token
	 */
	async refreshToken(): Promise<TokenData | null> {
		try {
			const currentToken = await tokenManager.getToken(this.config.service);
			if (!currentToken?.refreshToken) {
				return null;
			}

			const refreshRequest = {
				grant_type: "refresh_token",
				client_id: this.config.clientId,
				refresh_token: currentToken.refreshToken,
			};

			const response = await fetch(this.config.tokenEndpoint, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Accept: "application/json",
				},
				body: new URLSearchParams(refreshRequest),
			});

			if (!response.ok) {
				// If refresh fails, remove invalid token
				await tokenManager.removeToken(this.config.service);
				return null;
			}

			const tokenResponse = await response.json();
			const expiresAt = Date.now() + tokenResponse.expires_in * 1000;

			const newTokenData: TokenData = {
				accessToken: tokenResponse.access_token,
				refreshToken: tokenResponse.refresh_token || currentToken.refreshToken,
				expiresAt,
				service: this.config.service,
			};

			await tokenManager.storeToken(this.config.service, newTokenData);
			return newTokenData;
		} catch (error) {
			console.error(
				`Failed to refresh token for ${this.config.service}:`,
				error
			);
			await tokenManager.removeToken(this.config.service);
			return null;
		}
	}

	/**
	 * Get valid access token, refreshing if necessary
	 */
	async getValidToken(): Promise<string | null> {
		try {
			let tokenData = await tokenManager.getToken(this.config.service);

			if (!tokenData) {
				return null;
			}

			// Check if token is about to expire (within 5 minutes)
			const fiveMinutes = 5 * 60 * 1000;
			if (Date.now() >= tokenData.expiresAt - fiveMinutes) {
				tokenData = await this.refreshToken();
				if (!tokenData) {
					return null;
				}
			}

			return tokenData.accessToken;
		} catch (error) {
			console.error(
				`Failed to get valid token for ${this.config.service}:`,
				error
			);
			return null;
		}
	}

	/**
	 * Check if user is authenticated
	 */
	async isAuthenticated(): Promise<boolean> {
		return await tokenManager.hasValidToken(this.config.service);
	}

	/**
	 * Sign out user and clear tokens
	 */
	async signOut(): Promise<void> {
		await tokenManager.removeToken(this.config.service);
	}

	/**
	 * Make authenticated API request
	 */
	protected async makeAuthenticatedRequest(
		url: string,
		options: RequestInit = {}
	): Promise<Response> {
		const token = await this.getValidToken();
		if (!token) {
			throw new Error(`No valid token available for ${this.config.service}`);
		}

		const headers = {
			...options.headers,
			Authorization: `Bearer ${token}`,
		};

		const response = await fetch(url, {
			...options,
			headers,
		});

		// If unauthorized, try to refresh token once
		if (response.status === 401) {
			const refreshedToken = await this.refreshToken();
			if (refreshedToken) {
				const retryHeaders = {
					...options.headers,
					Authorization: `Bearer ${refreshedToken.accessToken}`,
				};

				return fetch(url, {
					...options,
					headers: retryHeaders,
				});
			}
		}

		return response;
	}
}
