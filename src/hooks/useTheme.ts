import { useState, useEffect } from "react";

type Theme = "light" | "dark";

export function useTheme() {
	const [theme, setTheme] = useState<Theme>(() => {
		// Check localStorage first
		const stored = localStorage.getItem("theme") as Theme;
		if (stored) return stored;

		// Check system preference
		if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
			return "dark";
		}

		return "light";
	});

	useEffect(() => {
		const root = document.documentElement;

		// Remove previous theme
		root.removeAttribute("data-theme");

		// Apply new theme
		if (theme === "dark") {
			root.setAttribute("data-theme", "dark");
		}

		// Store in localStorage
		localStorage.setItem("theme", theme);
	}, [theme]);

	const toggleTheme = () => {
		setTheme((prev) => (prev === "light" ? "dark" : "light"));
	};

	return { theme, setTheme, toggleTheme };
}
