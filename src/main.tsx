import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

// Simple performance monitoring
if (import.meta.env.DEV) {
	console.log("🚀 Productivity Dashboard starting in development mode");

	// Log bundle info
	setTimeout(() => {
		const scripts = document.querySelectorAll("script[src]");
		console.log(`📦 Loaded ${scripts.length} script bundles`);
	}, 1000);
}

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<BrowserRouter>
			<App />
		</BrowserRouter>
	</StrictMode>
);
