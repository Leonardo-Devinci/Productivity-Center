# Authentication System

This directory contains the authentication and token management system for the Personal Productivity Dashboard. The system provides secure OAuth 2.0 authentication with PKCE flow and encrypted token storage.

## Components

### TokenManager (`TokenManager.ts`)

Handles secure storage and encryption of OAuth tokens using the Web Crypto API.

**Features:**

- AES-GCM encryption for token storage
- Automatic token expiration handling
- Secure key management using sessionStorage
- Support for multiple services

**Usage:**

```typescript
import { tokenManager } from "./TokenManager";

// Initialize the token manager
await tokenManager.initialize();

// Store a token
await tokenManager.storeToken("service-name", {
	accessToken: "token",
	refreshToken: "refresh",
	expiresAt: Date.now() + 3600000,
	service: "service-name",
});

// Retrieve a token
const token = await tokenManager.getToken("service-name");

// Check if token is valid
const isValid = await tokenManager.hasValidToken("service-name");
```

### OAuthService (`OAuthService.ts`)

Abstract base class for OAuth 2.0 authentication with PKCE flow implementation.

**Features:**

- PKCE (Proof Key for Code Exchange) flow
- CSRF protection with state parameter
- Automatic token refresh
- Authenticated API requests
- Secure random string generation

**Usage:**

```typescript
import { OAuthService, OAuthConfig } from "./OAuthService";

class MyOAuthService extends OAuthService {
	constructor() {
		super({
			clientId: "your-client-id",
			redirectUri: "http://localhost:3000/callback",
			authorizationEndpoint: "https://auth.example.com/oauth/authorize",
			tokenEndpoint: "https://auth.example.com/oauth/token",
			scopes: ["read", "write"],
			service: "my-service",
		});
	}

	async fetchUserData() {
		const response = await this.makeAuthenticatedRequest(
			"https://api.example.com/user"
		);
		return response.json();
	}
}

// Start authentication flow
const authUrl = await service.startAuthFlow();
window.open(authUrl, "oauth_popup");

// Handle callback
const result = await service.handleCallback(callbackUrl);
```

### Authentication Store (`../store/authStore.ts`)

Zustand store for managing authentication state across the application.

**Features:**

- Centralized authentication state management
- OAuth flow orchestration
- Automatic token refresh
- Popup-based authentication
- Persistent authentication status

**Usage:**

```typescript
import { useAuthStore } from "../store/authStore";

function MyComponent() {
	const {
		services,
		isInitialized,
		initializeAuth,
		authenticateService,
		signOutService,
	} = useAuthStore();

	// Initialize on mount
	useEffect(() => {
		if (!isInitialized) {
			initializeAuth();
		}
	}, [isInitialized, initializeAuth]);

	// Authenticate with a service
	const handleAuth = async () => {
		const success = await authenticateService("my-service", oauthService);
		if (success) {
			console.log("Authentication successful");
		}
	};

	return (
		<div>
			<p>
				Status:{" "}
				{services["my-service"]?.isAuthenticated
					? "Authenticated"
					: "Not authenticated"}
			</p>
			<button onClick={handleAuth}>Sign In</button>
		</div>
	);
}
```

## Security Features

### Token Encryption

- Uses AES-GCM encryption with 256-bit keys
- Generates unique initialization vectors (IV) for each token
- Master key stored in sessionStorage (cleared on browser close)
- Encrypted tokens stored in localStorage

### PKCE Flow

- Implements OAuth 2.0 PKCE extension for enhanced security
- Uses SHA256 for code challenge generation
- Cryptographically secure random string generation
- Base64URL encoding without padding

### CSRF Protection

- State parameter validation
- Origin verification for popup messages
- Secure session storage for PKCE data

### Token Management

- Automatic token expiration checking
- Proactive token refresh (5 minutes before expiry)
- Secure token removal on errors
- Cleanup of corrupted tokens

## Error Handling

The system includes comprehensive error handling for:

- **Authentication Errors**: Invalid credentials, expired tokens, OAuth errors
- **Network Errors**: API failures, timeout issues, connectivity problems
- **Security Errors**: CSRF attacks, invalid state parameters, corrupted tokens
- **Crypto Errors**: Encryption/decryption failures, key generation issues

## Testing

Comprehensive unit tests are provided for all components:

- `TokenManager.test.ts`: Tests encryption, storage, and token management
- `OAuthService.test.ts`: Tests PKCE flow, token exchange, and API requests
- `authStore.test.ts`: Tests state management and OAuth orchestration

Run tests with:

```bash
npm run test:run
```

## Configuration

### OAuth Service Configuration

Each OAuth service requires a configuration object:

```typescript
interface OAuthConfig {
	clientId: string; // OAuth client ID
	redirectUri: string; // Callback URL
	authorizationEndpoint: string; // OAuth authorization URL
	tokenEndpoint: string; // Token exchange URL
	scopes: string[]; // Required permissions
	service: string; // Unique service identifier
}
```

### Environment Variables

For production deployment, consider using environment variables:

```typescript
const config: OAuthConfig = {
	clientId: process.env.VITE_GOOGLE_CLIENT_ID!,
	redirectUri: `${window.location.origin}/oauth/callback`,
	authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
	tokenEndpoint: "https://oauth2.googleapis.com/token",
	scopes: ["openid", "profile", "email"],
	service: "google",
};
```

## Best Practices

1. **Always initialize** the TokenManager before use
2. **Handle errors gracefully** with user-friendly messages
3. **Use HTTPS** in production for secure token transmission
4. **Implement proper scopes** - request minimal required permissions
5. **Monitor token expiration** and refresh proactively
6. **Clear tokens** on sign-out for security
7. **Test OAuth flows** thoroughly across different browsers

## Browser Compatibility

The authentication system requires:

- Web Crypto API support (all modern browsers)
- localStorage and sessionStorage
- Popup window support
- ES2017+ features (async/await, etc.)

Supported browsers:

- Chrome 60+
- Firefox 57+
- Safari 11+
- Edge 79+

## Troubleshooting

### Common Issues

1. **Popup Blocked**: Ensure popups are allowed for your domain
2. **CORS Errors**: Configure proper CORS settings on OAuth provider
3. **Token Refresh Fails**: Check refresh token validity and endpoint configuration
4. **Encryption Errors**: Verify Web Crypto API support and HTTPS usage

### Debug Mode

Enable debug logging by setting localStorage flag:

```javascript
localStorage.setItem("auth_debug", "true");
```

This will log authentication flows and token operations to the console.
