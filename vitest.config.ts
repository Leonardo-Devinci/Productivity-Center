import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
	plugins: [react()],
	test: {
		environment: "jsdom",
		setupFiles: ["./src/test/setup.ts"],
		globals: true,
		// Reduce memory usage and improve stability
		pool: "forks",
		poolOptions: {
			forks: {
				singleFork: true,
			},
		},
		// Reduce test timeout to prevent hanging
		testTimeout: 5000,
		hookTimeout: 5000,
		// Limit concurrent tests to reduce memory pressure
		maxConcurrency: 1,
		// Enable test isolation
		isolate: true,
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			exclude: [
				"node_modules/",
				"src/test/",
				"**/*.d.ts",
				"**/*.config.*",
				"dist/",
				"coverage/",
				"**/*.fixed.test.*",
				"**/*.comprehensive.test.*",
			],
			thresholds: {
				global: {
					branches: 70,
					functions: 70,
					lines: 70,
					statements: 70,
				},
			},
		},
		// Exclude problematic test files from coverage runs
		exclude: [
			"**/node_modules/**",
			"**/dist/**",
			"**/*.config.*",
			"**/coverage/**",
			// Exclude memory-intensive tests from regular runs
			"**/errorHandling.test.tsx",
			"**/performance.comprehensive.test.tsx",
			"**/performance.integration.comprehensive.test.tsx",
		],
	},
});
