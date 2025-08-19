/**
 * Authentication-related TypeScript type definitions
 * Shared types for OAuth services and authentication state
 */

export interface TokenData {
	accessToken: string;
	refreshToken?: string;
	expiresAt: number;
	service: string;
}

export interface EncryptedToken {
	encrypted: string;
	iv: string;
	service: string;
	expiresAt: number;
	refreshToken?: string;
}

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

export interface AuthStatus {
	isAuthenticated: boolean;
	isLoading: boolean;
	error: string | null;
	lastRefresh: number | null;
}

export interface ServiceAuthConfig {
	name: string;
	displayName: string;
	config: OAuthConfig;
	enabled: boolean;
}

// OAuth error types
export enum OAuthErrorType {
	ACCESS_DENIED = "access_denied",
	INVALID_REQUEST = "invalid_request",
	INVALID_CLIENT = "invalid_client",
	INVALID_GRANT = "invalid_grant",
	UNAUTHORIZED_CLIENT = "unauthorized_client",
	UNSUPPORTED_GRANT_TYPE = "unsupported_grant_type",
	INVALID_SCOPE = "invalid_scope",
	SERVER_ERROR = "server_error",
	TEMPORARILY_UNAVAILABLE = "temporarily_unavailable",
}

// Authentication events for inter-window communication
export interface AuthMessageEvent {
	type: "oauth_success" | "oauth_error" | "oauth_cancelled";
	service: string;
	error?: string;
	data?: any;
}

// Token refresh configuration
export interface TokenRefreshConfig {
	refreshThreshold: number; // Minutes before expiry to refresh
	maxRetries: number;
	retryDelay: number; // Milliseconds
}

export const DEFAULT_REFRESH_CONFIG: TokenRefreshConfig = {
	refreshThreshold: 10, // 10 minutes
	maxRetries: 3,
	retryDelay: 1000, // 1 second
};
