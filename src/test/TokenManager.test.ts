/**
 * Unit tests for TokenManager class
 * Tests encryption, decryption, storage, and token management functionality
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { TokenManager, TokenData } from "../services/TokenManager";

// Mock Web Crypto API for testing
const mockCrypto = {
	subtle: {
		generateKey: vi.fn(),
		importKey: vi.fn(),
		exportKey: vi.fn(),
		encrypt: vi.fn(),
		decrypt: vi.fn(),
		digest: vi.fn(),
	},
	getRandomValues: vi.fn(),
};

// Mock localStorage
const mockLocalStorage = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
	key: vi.fn(),
	length: 0,
};

// Mock sessionStorage
const mockSessionStorage = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
	key: vi.fn(),
	length: 0,
};

// Setup global mocks
Object.defineProperty(global, "crypto", {
	value: mockCrypto,
	writable: true,
});

Object.defineProperty(global, "localStorage", {
	value: mockLocalStorage,
	writable: true,
});

Object.defineProperty(global, "sessionStorage", {
	value: mockSessionStorage,
	writable: true,
});

// Mock TextEncoder/TextDecoder
global.TextEncoder = class {
	encode(input: string) {
		return new Uint8Array(Buffer.from(input, "utf8"));
	}
};

global.TextDecoder = class {
	decode(input: Uint8Array) {
		return Buffer.from(input).toString("utf8");
	}
};

describe("TokenManager", () => {
	let tokenManager: TokenManager;
	let mockCryptoKey: CryptoKey;

	beforeEach(() => {
		tokenManager = new TokenManager();

		// Reset all mocks
		vi.clearAllMocks();

		// Setup mock crypto key
		mockCryptoKey = {} as CryptoKey;

		// Setup default mock implementations
		mockCrypto.subtle.generateKey.mockResolvedValue(mockCryptoKey);
		mockCrypto.subtle.importKey.mockResolvedValue(mockCryptoKey);
		mockCrypto.subtle.exportKey.mockResolvedValue(new ArrayBuffer(32));
		mockCrypto.getRandomValues.mockImplementation((array: Uint8Array) => {
			for (let i = 0; i < array.length; i++) {
				array[i] = Math.floor(Math.random() * 256);
			}
			return array;
		});

		mockSessionStorage.getItem.mockReturnValue(null);
		mockLocalStorage.getItem.mockReturnValue(null);
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describe("initialize", () => {
		it("should generate new master key when none exists", async () => {
			mockSessionStorage.getItem.mockReturnValue(null);

			await tokenManager.initialize();

			expect(mockCrypto.subtle.generateKey).toHaveBeenCalledWith(
				{ name: "AES-GCM", length: 256 },
				true,
				["encrypt", "decrypt"]
			);
			expect(mockCrypto.subtle.exportKey).toHaveBeenCalledWith(
				"raw",
				mockCryptoKey
			);
			expect(mockSessionStorage.setItem).toHaveBeenCalled();
		});

		it("should import existing master key when available", async () => {
			const mockKeyData = JSON.stringify([1, 2, 3, 4]);
			mockSessionStorage.getItem.mockReturnValue(mockKeyData);

			await tokenManager.initialize();

			expect(mockCrypto.subtle.importKey).toHaveBeenCalledWith(
				"raw",
				new Uint8Array([1, 2, 3, 4]),
				{ name: "AES-GCM" },
				false,
				["encrypt", "decrypt"]
			);
			expect(mockCrypto.subtle.generateKey).not.toHaveBeenCalled();
		});

		it("should throw error when initialization fails", async () => {
			mockCrypto.subtle.generateKey.mockRejectedValue(
				new Error("Crypto error")
			);

			await expect(tokenManager.initialize()).rejects.toThrow(
				"Failed to initialize TokenManager"
			);
		});
	});

	describe("storeToken", () => {
		const mockTokenData: TokenData = {
			accessToken: "test-access-token",
			refreshToken: "test-refresh-token",
			expiresAt: Date.now() + 3600000,
			service: "test-service",
		};

		beforeEach(async () => {
			// Initialize with mock key
			mockSessionStorage.getItem.mockReturnValue(JSON.stringify([1, 2, 3, 4]));
			await tokenManager.initialize();
		});

		it("should encrypt and store token data", async () => {
			const mockEncrypted = new ArrayBuffer(16);
			mockCrypto.subtle.encrypt.mockResolvedValue(mockEncrypted);

			await tokenManager.storeToken("test-service", mockTokenData);

			expect(mockCrypto.subtle.encrypt).toHaveBeenCalledWith(
				expect.objectContaining({ name: "AES-GCM" }),
				mockCryptoKey,
				expect.any(Uint8Array)
			);
			expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
				"pdc_token_test-service",
				expect.stringContaining("encrypted")
			);
		});

		it("should initialize if not already initialized", async () => {
			const newTokenManager = new TokenManager();
			mockCrypto.subtle.encrypt.mockResolvedValue(new ArrayBuffer(16));
			// Clear session storage to force initialization
			mockSessionStorage.getItem.mockReturnValue(null);

			await newTokenManager.storeToken("test-service", mockTokenData);

			expect(mockCrypto.subtle.generateKey).toHaveBeenCalled();
		});

		it("should throw error when encryption fails", async () => {
			mockCrypto.subtle.encrypt.mockRejectedValue(
				new Error("Encryption failed")
			);

			await expect(
				tokenManager.storeToken("test-service", mockTokenData)
			).rejects.toThrow("Failed to store token for test-service");
		});
	});

	describe("getToken", () => {
		beforeEach(async () => {
			mockSessionStorage.getItem.mockReturnValue(JSON.stringify([1, 2, 3, 4]));
			await tokenManager.initialize();
		});

		it("should return null when no token exists", async () => {
			mockLocalStorage.getItem.mockReturnValue(null);

			const result = await tokenManager.getToken("test-service");

			expect(result).toBeNull();
		});

		it("should return null and remove expired token", async () => {
			const expiredToken = {
				encrypted: "1234",
				iv: "5678",
				service: "test-service",
				expiresAt: Date.now() - 1000, // Expired
			};
			mockLocalStorage.getItem.mockReturnValue(JSON.stringify(expiredToken));

			const result = await tokenManager.getToken("test-service");

			expect(result).toBeNull();
			expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(
				"pdc_token_test-service"
			);
		});

		it("should decrypt and return valid token", async () => {
			const validToken = {
				encrypted: "1234abcd",
				iv: "5678efgh",
				service: "test-service",
				expiresAt: Date.now() + 3600000,
			};
			const decryptedData = JSON.stringify({
				accessToken: "test-token",
				refreshToken: "refresh-token",
				expiresAt: Date.now() + 3600000,
			});

			mockLocalStorage.getItem.mockReturnValue(JSON.stringify(validToken));
			mockCrypto.subtle.decrypt.mockResolvedValue(
				new TextEncoder().encode(decryptedData)
			);

			const result = await tokenManager.getToken("test-service");

			expect(result).toEqual({
				accessToken: "test-token",
				refreshToken: "refresh-token",
				expiresAt: expect.any(Number),
				service: "test-service",
			});
		});

		it("should remove corrupted token and throw error", async () => {
			const corruptedToken = {
				encrypted: "invalid",
				iv: "invalid",
				service: "test-service",
				expiresAt: Date.now() + 3600000,
			};
			mockLocalStorage.getItem.mockReturnValue(JSON.stringify(corruptedToken));
			mockCrypto.subtle.decrypt.mockRejectedValue(
				new Error("Decryption failed")
			);

			await expect(tokenManager.getToken("test-service")).rejects.toThrow(
				"Failed to retrieve token for test-service"
			);
			expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(
				"pdc_token_test-service"
			);
		});
	});

	describe("hasValidToken", () => {
		beforeEach(async () => {
			mockSessionStorage.getItem.mockReturnValue(JSON.stringify([1, 2, 3, 4]));
			await tokenManager.initialize();
		});

		it("should return true for valid token", async () => {
			const validToken = {
				encrypted: "1234abcd",
				iv: "5678efgh",
				service: "test-service",
				expiresAt: Date.now() + 3600000,
			};
			const decryptedData = JSON.stringify({
				accessToken: "test-token",
				expiresAt: Date.now() + 3600000,
			});

			mockLocalStorage.getItem.mockReturnValue(JSON.stringify(validToken));
			mockCrypto.subtle.decrypt.mockResolvedValue(
				new TextEncoder().encode(decryptedData)
			);

			const result = await tokenManager.hasValidToken("test-service");

			expect(result).toBe(true);
		});

		it("should return false for invalid/missing token", async () => {
			mockLocalStorage.getItem.mockReturnValue(null);

			const result = await tokenManager.hasValidToken("test-service");

			expect(result).toBe(false);
		});

		it("should return false when decryption fails", async () => {
			const corruptedToken = {
				encrypted: "invalid",
				iv: "invalid",
				service: "test-service",
				expiresAt: Date.now() + 3600000,
			};
			mockLocalStorage.getItem.mockReturnValue(JSON.stringify(corruptedToken));
			mockCrypto.subtle.decrypt.mockRejectedValue(
				new Error("Decryption failed")
			);

			const result = await tokenManager.hasValidToken("test-service");

			expect(result).toBe(false);
		});
	});

	describe("removeToken", () => {
		it("should remove token from localStorage", async () => {
			await tokenManager.removeToken("test-service");

			expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(
				"pdc_token_test-service"
			);
		});
	});

	describe("clearAllTokens", () => {
		it("should remove all tokens from localStorage", async () => {
			// Mock localStorage keys
			Object.defineProperty(mockLocalStorage, "length", { value: 3 });
			mockLocalStorage.key = vi
				.fn()
				.mockReturnValueOnce("pdc_token_service1")
				.mockReturnValueOnce("pdc_token_service2")
				.mockReturnValueOnce("other_key");

			Object.keys = vi
				.fn()
				.mockReturnValue([
					"pdc_token_service1",
					"pdc_token_service2",
					"other_key",
				]);

			await tokenManager.clearAllTokens();

			expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(
				"pdc_token_service1"
			);
			expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(
				"pdc_token_service2"
			);
			expect(mockLocalStorage.removeItem).not.toHaveBeenCalledWith("other_key");
		});
	});

	describe("getStoredServices", () => {
		it("should return list of stored service names", () => {
			Object.keys = vi
				.fn()
				.mockReturnValue([
					"pdc_token_service1",
					"pdc_token_service2",
					"other_key",
				]);

			const result = tokenManager.getStoredServices();

			expect(result).toEqual(["service1", "service2"]);
		});
	});

	describe("destroy", () => {
		it("should clear master key and session storage", () => {
			tokenManager.destroy();

			expect(mockSessionStorage.removeItem).toHaveBeenCalledWith(
				"pdc_master_key"
			);
		});
	});
});
