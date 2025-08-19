/**
 * TokenManager - Secure token storage and encryption using Web Crypto API
 * Handles encryption/decryption of OAuth tokens before storing in localStorage
 */

export interface EncryptedToken {
	encrypted: string;
	iv: string;
	service: string;
	expiresAt: number;
	refreshToken?: string;
}

export interface TokenData {
	accessToken: string;
	refreshToken?: string;
	expiresAt: number;
	service: string;
}

export class TokenManager {
	private static readonly ALGORITHM = "AES-GCM";
	private static readonly KEY_LENGTH = 256;
	private static readonly IV_LENGTH = 12;
	private static readonly STORAGE_PREFIX = "pdc_token_";
	private static readonly KEY_STORAGE_KEY = "pdc_master_key";

	private masterKey: CryptoKey | null = null;

	/**
	 * Initialize the TokenManager and generate/retrieve master key
	 */
	async initialize(): Promise<void> {
		try {
			// Try to get existing key from sessionStorage
			const existingKeyData = sessionStorage.getItem(
				TokenManager.KEY_STORAGE_KEY
			);

			if (existingKeyData) {
				// Import existing key
				const keyData = JSON.parse(existingKeyData);
				this.masterKey = await crypto.subtle.importKey(
					"raw",
					new Uint8Array(keyData),
					{ name: TokenManager.ALGORITHM },
					false,
					["encrypt", "decrypt"]
				);
			} else {
				// Generate new master key
				this.masterKey = await crypto.subtle.generateKey(
					{
						name: TokenManager.ALGORITHM,
						length: TokenManager.KEY_LENGTH,
					},
					true,
					["encrypt", "decrypt"]
				);

				// Export and store key in sessionStorage
				const exportedKey = await crypto.subtle.exportKey(
					"raw",
					this.masterKey
				);
				sessionStorage.setItem(
					TokenManager.KEY_STORAGE_KEY,
					JSON.stringify(Array.from(new Uint8Array(exportedKey)))
				);
			}
		} catch (error) {
			throw new Error(`Failed to initialize TokenManager: ${error}`);
		}
	}

	/**
	 * Store encrypted token in localStorage
	 */
	async storeToken(service: string, tokenData: TokenData): Promise<void> {
		if (!this.masterKey) {
			await this.initialize();
		}

		try {
			const tokenJson = JSON.stringify({
				accessToken: tokenData.accessToken,
				refreshToken: tokenData.refreshToken,
				expiresAt: tokenData.expiresAt,
			});

			// Generate random IV
			const iv = crypto.getRandomValues(new Uint8Array(TokenManager.IV_LENGTH));

			// Encrypt token data
			const encrypted = await crypto.subtle.encrypt(
				{
					name: TokenManager.ALGORITHM,
					iv: iv,
				},
				this.masterKey!,
				new TextEncoder().encode(tokenJson)
			);

			const encryptedToken: EncryptedToken = {
				encrypted: Array.from(new Uint8Array(encrypted))
					.map((b) => b.toString(16).padStart(2, "0"))
					.join(""),
				iv: Array.from(iv)
					.map((b) => b.toString(16).padStart(2, "0"))
					.join(""),
				service,
				expiresAt: tokenData.expiresAt,
				refreshToken: tokenData.refreshToken ? "encrypted" : undefined,
			};

			localStorage.setItem(
				`${TokenManager.STORAGE_PREFIX}${service}`,
				JSON.stringify(encryptedToken)
			);
		} catch (error) {
			throw new Error(`Failed to store token for ${service}: ${error}`);
		}
	}

	/**
	 * Retrieve and decrypt token from localStorage
	 */
	async getToken(service: string): Promise<TokenData | null> {
		if (!this.masterKey) {
			await this.initialize();
		}

		try {
			const storedData = localStorage.getItem(
				`${TokenManager.STORAGE_PREFIX}${service}`
			);
			if (!storedData) {
				return null;
			}

			const encryptedToken: EncryptedToken = JSON.parse(storedData);

			// Check if token is expired
			if (Date.now() >= encryptedToken.expiresAt) {
				await this.removeToken(service);
				return null;
			}

			// Convert hex strings back to Uint8Array
			const encrypted = new Uint8Array(
				encryptedToken.encrypted
					.match(/.{2}/g)!
					.map((byte) => parseInt(byte, 16))
			);
			const iv = new Uint8Array(
				encryptedToken.iv.match(/.{2}/g)!.map((byte) => parseInt(byte, 16))
			);

			// Decrypt token data
			const decrypted = await crypto.subtle.decrypt(
				{
					name: TokenManager.ALGORITHM,
					iv: iv,
				},
				this.masterKey!,
				encrypted
			);

			const tokenJson = new TextDecoder().decode(decrypted);
			const tokenData = JSON.parse(tokenJson);

			return {
				accessToken: tokenData.accessToken,
				refreshToken: tokenData.refreshToken,
				expiresAt: tokenData.expiresAt,
				service,
			};
		} catch (error) {
			// If decryption fails, remove corrupted token
			await this.removeToken(service);
			throw new Error(`Failed to retrieve token for ${service}: ${error}`);
		}
	}

	/**
	 * Check if a valid token exists for the service
	 */
	async hasValidToken(service: string): Promise<boolean> {
		try {
			const token = await this.getToken(service);
			return token !== null && Date.now() < token.expiresAt;
		} catch {
			return false;
		}
	}

	/**
	 * Remove token for a specific service
	 */
	async removeToken(service: string): Promise<void> {
		localStorage.removeItem(`${TokenManager.STORAGE_PREFIX}${service}`);
	}

	/**
	 * Clear all stored tokens
	 */
	async clearAllTokens(): Promise<void> {
		const keys = Object.keys(localStorage);
		keys.forEach((key) => {
			if (key.startsWith(TokenManager.STORAGE_PREFIX)) {
				localStorage.removeItem(key);
			}
		});
	}

	/**
	 * Get all stored service names
	 */
	getStoredServices(): string[] {
		const keys = Object.keys(localStorage);
		return keys
			.filter((key) => key.startsWith(TokenManager.STORAGE_PREFIX))
			.map((key) => key.replace(TokenManager.STORAGE_PREFIX, ""));
	}

	/**
	 * Clear master key from memory and session storage
	 */
	destroy(): void {
		this.masterKey = null;
		sessionStorage.removeItem(TokenManager.KEY_STORAGE_KEY);
	}
}

// Singleton instance
export const tokenManager = new TokenManager();
