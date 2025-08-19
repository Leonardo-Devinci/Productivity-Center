import type { ReactNode } from "react";
import { useIsMobile } from "../../store";
import { Navigation } from "./Navigation";
import { PageTransition } from "./PageTransition";
import { cn } from "../../utils";

interface AppLayoutProps {
	children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
	const isMobile = useIsMobile();

	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
			<Navigation />

			<main
				className={cn(
					"transition-all duration-300",
					isMobile
						? "pb-20" // Space for bottom navigation
						: "ml-64" // Space for sidebar navigation
				)}
			>
				<div className="min-h-screen p-4 md:p-6 lg:p-8">
					<PageTransition>{children}</PageTransition>
				</div>
			</main>
		</div>
	);
}
