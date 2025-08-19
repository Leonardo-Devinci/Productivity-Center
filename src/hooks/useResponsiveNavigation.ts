import { useEffect } from "react";
import { useUIActions, useIsMobile } from "../store";

const MOBILE_BREAKPOINT = 768; // md breakpoint in Tailwind

export function useResponsiveNavigation() {
	const { setIsMobile } = useUIActions();
	const isMobile = useIsMobile();

	useEffect(() => {
		const checkIsMobile = () => {
			const mobile = window.innerWidth < MOBILE_BREAKPOINT;
			if (mobile !== isMobile) {
				setIsMobile(mobile);
			}
		};

		// Check on mount
		checkIsMobile();

		// Add resize listener
		window.addEventListener("resize", checkIsMobile);

		return () => {
			window.removeEventListener("resize", checkIsMobile);
		};
	}, [setIsMobile, isMobile]);

	return { isMobile };
}
