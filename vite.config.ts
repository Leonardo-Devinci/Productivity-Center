import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";
import { visualizer } from "rollup-plugin-visualizer";

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react(),
		VitePWA({
			registerType: "autoUpdate",
			includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
			manifest: {
				name: "Personal Productivity Dashboard",
				short_name: "Productivity Hub",
				description:
					"A centralized dashboard for managing your daily productivity across multiple services",
				theme_color: "#1f2937",
				background_color: "#111827",
				display: "standalone",
				scope: "/",
				start_url: "/",
				icons: [
					{
						src: "icons/icon-192x192.png",
						sizes: "192x192",
						type: "image/png",
					},
					{
						src: "icons/icon-512x512.png",
						sizes: "512x512",
						type: "image/png",
					},
				],
			},
			workbox: {
				globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
				runtimeCaching: [
					{
						urlPattern: /^https:\/\/api\.todoist\.com\/.*/i,
						handler: "NetworkFirst",
						options: {
							cacheName: "todoist-api-cache",
							expiration: {
								maxEntries: 100,
								maxAgeSeconds: 60 * 60, // 1 hour
							},
						},
					},
					{
						urlPattern: /^https:\/\/www\.googleapis\.com\/calendar\/.*/i,
						handler: "NetworkFirst",
						options: {
							cacheName: "google-calendar-api-cache",
							expiration: {
								maxEntries: 100,
								maxAgeSeconds: 60 * 60, // 1 hour
							},
						},
					},
					{
						urlPattern: /^https:\/\/gmail\.googleapis\.com\/.*/i,
						handler: "NetworkFirst",
						options: {
							cacheName: "gmail-api-cache",
							expiration: {
								maxEntries: 50,
								maxAgeSeconds: 60 * 30, // 30 minutes
							},
						},
					},
					{
						urlPattern: /^https:\/\/graph\.microsoft\.com\/.*/i,
						handler: "NetworkFirst",
						options: {
							cacheName: "teams-api-cache",
							expiration: {
								maxEntries: 50,
								maxAgeSeconds: 60 * 30, // 30 minutes
							},
						},
					},
					{
						urlPattern: ({ request }) => request.destination === "image",
						handler: "CacheFirst",
						options: {
							cacheName: "images-cache",
							expiration: {
								maxEntries: 100,
								maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
							},
						},
					},
				],
			},
			devOptions: {
				enabled: true,
			},
		}),
		// Bundle analyzer
		visualizer({
			filename: "dist/stats.html",
			open: false,
			gzipSize: true,
			brotliSize: true,
		}),
	],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
			"@/components": fileURLToPath(
				new URL("./src/components", import.meta.url)
			),
			"@/services": fileURLToPath(new URL("./src/services", import.meta.url)),
			"@/hooks": fileURLToPath(new URL("./src/hooks", import.meta.url)),
			"@/utils": fileURLToPath(new URL("./src/utils", import.meta.url)),
			"@/types": fileURLToPath(new URL("./src/types", import.meta.url)),
			"@/store": fileURLToPath(new URL("./src/store", import.meta.url)),
		},
	},
	build: {
		// Enable tree shaking
		rollupOptions: {
			output: {
				// Manual chunk splitting for better caching
				manualChunks: {
					// Vendor chunks
					"react-vendor": ["react", "react-dom"],
					"router-vendor": ["react-router-dom"],
					"animation-vendor": ["framer-motion"],
					"ui-vendor": ["@heroicons/react", "lucide-react"],
					"calendar-vendor": ["react-calendar"],
					"dnd-vendor": ["@hello-pangea/dnd"],

					// Service chunks
					services: [
						"./src/services/TodoistService.ts",
						"./src/services/GoogleCalendarService.ts",
						"./src/services/GmailService.ts",
						"./src/services/TeamsService.ts",
						"./src/services/UntisService.ts",
					],

					// Store chunk
					store: ["zustand", "./src/store/index.ts"],

					// Utility chunks
					utils: [
						"./src/utils/performance.ts",
						"./src/utils/accessibility.ts",
						"./src/utils/animations.ts",
					],
				},
				// Optimize asset naming for better caching
				assetFileNames: (assetInfo) => {
					const info = assetInfo.name?.split(".") || [];
					const ext = info[info.length - 1];
					if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
						return `assets/images/[name]-[hash][extname]`;
					}
					if (/css/i.test(ext)) {
						return `assets/css/[name]-[hash][extname]`;
					}
					return `assets/[name]-[hash][extname]`;
				},
				chunkFileNames: "assets/js/[name]-[hash].js",
				entryFileNames: "assets/js/[name]-[hash].js",
			},
		},
		// Optimize chunk size warnings
		chunkSizeWarningLimit: 1000,
		// Enable source maps for production debugging (can be disabled for production)
		sourcemap: process.env.NODE_ENV !== "production",
		// Minification options
		minify: "terser",
		terserOptions: {
			compress: {
				drop_console: process.env.NODE_ENV === "production",
				drop_debugger: true,
			},
		},
		// Target modern browsers for better optimization
		target: "es2020",
	},
	// Optimize dependencies
	optimizeDeps: {
		include: [
			"react",
			"react-dom",
			"react-router-dom",
			"framer-motion",
			"zustand",
			"@heroicons/react/24/outline",
			"@heroicons/react/24/solid",
			"lucide-react",
		],
	},
});
