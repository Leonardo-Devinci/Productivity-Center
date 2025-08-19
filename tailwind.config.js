/** @type {import('tailwindcss').Config} */
export default {
	content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
	darkMode: ["selector", '[data-theme="dark"]'],
	theme: {
		extend: {
			colors: {
				// Theme-aware colors using CSS custom properties
				primary: {
					DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
					hover: "rgb(var(--color-primary-hover) / <alpha-value>)",
				},
				secondary: "rgb(var(--color-secondary) / <alpha-value>)",
				accent: "rgb(var(--color-accent) / <alpha-value>)",

				// Background colors
				bg: {
					primary: "rgb(var(--color-bg-primary) / <alpha-value>)",
					secondary: "rgb(var(--color-bg-secondary) / <alpha-value>)",
					tertiary: "rgb(var(--color-bg-tertiary) / <alpha-value>)",
				},

				// Text colors
				text: {
					primary: "rgb(var(--color-text-primary) / <alpha-value>)",
					secondary: "rgb(var(--color-text-secondary) / <alpha-value>)",
					muted: "rgb(var(--color-text-muted) / <alpha-value>)",
				},

				// Border colors
				border: {
					DEFAULT: "rgb(var(--color-border) / <alpha-value>)",
					hover: "rgb(var(--color-border-hover) / <alpha-value>)",
				},
			},
			backdropBlur: {
				xs: "2px",
			},
			animation: {
				"fade-in": "fadeIn 0.5s ease-in-out",
				"slide-up": "slideUp 0.3s ease-out",
				"slide-down": "slideDown 0.3s ease-out",
				"scale-in": "scaleIn 0.2s ease-out",
				"bounce-subtle": "bounceSubtle 0.6s ease-out",
			},
			keyframes: {
				fadeIn: {
					"0%": { opacity: "0" },
					"100%": { opacity: "1" },
				},
				slideUp: {
					"0%": { transform: "translateY(10px)", opacity: "0" },
					"100%": { transform: "translateY(0)", opacity: "1" },
				},
				slideDown: {
					"0%": { transform: "translateY(-10px)", opacity: "0" },
					"100%": { transform: "translateY(0)", opacity: "1" },
				},
				scaleIn: {
					"0%": { transform: "scale(0.95)", opacity: "0" },
					"100%": { transform: "scale(1)", opacity: "1" },
				},
				bounceSubtle: {
					"0%, 20%, 50%, 80%, 100%": { transform: "translateY(0)" },
					"40%": { transform: "translateY(-4px)" },
					"60%": { transform: "translateY(-2px)" },
				},
			},
		},
	},
	plugins: [],
};
