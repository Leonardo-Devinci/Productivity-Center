import type { Variants } from "framer-motion";

// Page transition animations
export const pageVariants: Variants = {
	initial: {
		opacity: 0,
		y: 20,
	},
	animate: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.4,
			ease: [0.25, 0.46, 0.45, 0.94],
		},
	},
	exit: {
		opacity: 0,
		y: -20,
		transition: {
			duration: 0.3,
			ease: [0.25, 0.46, 0.45, 0.94],
		},
	},
};

// Stagger container for lists
export const staggerContainer: Variants = {
	animate: {
		transition: {
			staggerChildren: 0.1,
		},
	},
};

// Stagger item for list items
export const staggerItem: Variants = {
	initial: {
		opacity: 0,
		y: 20,
	},
	animate: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.4,
			ease: [0.25, 0.46, 0.45, 0.94],
		},
	},
};

// Scale animation for interactive elements
export const scaleOnHover = {
	whileHover: { scale: 1.02 },
	whileTap: { scale: 0.98 },
	transition: { type: "spring", stiffness: 400, damping: 17 },
};

// Fade in animation
export const fadeIn: Variants = {
	initial: {
		opacity: 0,
	},
	animate: {
		opacity: 1,
		transition: {
			duration: 0.3,
		},
	},
	exit: {
		opacity: 0,
		transition: {
			duration: 0.2,
		},
	},
};

// Slide up animation
export const slideUp: Variants = {
	initial: {
		opacity: 0,
		y: 30,
	},
	animate: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.4,
			ease: [0.25, 0.46, 0.45, 0.94],
		},
	},
	exit: {
		opacity: 0,
		y: -30,
		transition: {
			duration: 0.3,
			ease: [0.25, 0.46, 0.45, 0.94],
		},
	},
};

// Modal animation
export const modalVariants: Variants = {
	initial: {
		opacity: 0,
		scale: 0.95,
		y: 20,
	},
	animate: {
		opacity: 1,
		scale: 1,
		y: 0,
		transition: {
			type: "spring",
			stiffness: 300,
			damping: 30,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.95,
		y: 20,
		transition: {
			duration: 0.2,
		},
	},
};

// Loading spinner animation
export const spinnerVariants: Variants = {
	animate: {
		rotate: 360,
		transition: {
			duration: 1,
			repeat: Infinity,
			ease: "linear",
		},
	},
};

// Bounce animation for notifications
export const bounceIn: Variants = {
	initial: {
		opacity: 0,
		scale: 0.3,
	},
	animate: {
		opacity: 1,
		scale: 1,
		transition: {
			type: "spring",
			stiffness: 500,
			damping: 15,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.3,
		transition: {
			duration: 0.2,
		},
	},
};

// Glassmorphism hover effect
export const glassHover = {
	whileHover: {
		backdropFilter: "blur(20px)",
		transition: { duration: 0.2 },
	},
};

// Widget animation presets
export const widgetVariants: Variants = {
	initial: {
		opacity: 0,
		scale: 0.9,
		y: 20,
	},
	animate: {
		opacity: 1,
		scale: 1,
		y: 0,
		transition: {
			type: "spring",
			stiffness: 300,
			damping: 25,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.9,
		y: -20,
		transition: {
			duration: 0.2,
		},
	},
};

// Micro-interaction presets
export const microInteractions = {
	tap: { scale: 0.95 },
	hover: { scale: 1.02 },
	focus: { scale: 1.01 },
};

// Reduced motion variants (respects user preferences)
export const reducedMotionVariants: Variants = {
	initial: { opacity: 0 },
	animate: { opacity: 1 },
	exit: { opacity: 0 },
};

// Skeleton loading animations
export const skeletonPulse: Variants = {
	animate: {
		opacity: [0.5, 1, 0.5],
		transition: {
			duration: 1.5,
			repeat: Infinity,
			ease: "easeInOut",
		},
	},
};

export const skeletonShimmer: Variants = {
	animate: {
		backgroundPosition: ["200% 0", "-200% 0"],
		transition: {
			duration: 2,
			repeat: Infinity,
			ease: "linear",
		},
	},
};

// Enhanced widget loading states
export const widgetLoadingVariants: Variants = {
	initial: {
		opacity: 0,
		scale: 0.95,
		y: 20,
	},
	animate: {
		opacity: 1,
		scale: 1,
		y: 0,
		transition: {
			type: "spring",
			stiffness: 300,
			damping: 25,
			staggerChildren: 0.1,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.95,
		y: -10,
		transition: {
			duration: 0.2,
		},
	},
	hover: {
		scale: 1.02,
		y: -2,
		transition: {
			type: "spring",
			stiffness: 400,
			damping: 25,
		},
	},
};

// Layout change animations
export const layoutChangeVariants: Variants = {
	initial: {
		opacity: 0,
		scale: 0.9,
	},
	animate: {
		opacity: 1,
		scale: 1,
		transition: {
			type: "spring",
			stiffness: 400,
			damping: 30,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.9,
		transition: {
			duration: 0.15,
		},
	},
};

// Button interaction animations
export const buttonInteractions = {
	primary: {
		whileHover: { scale: 1.02, y: -1 },
		whileTap: { scale: 0.98, y: 0 },
		transition: { type: "spring", stiffness: 400, damping: 17 },
	},
	secondary: {
		whileHover: { scale: 1.01, borderColor: "rgb(var(--color-border-hover))" },
		whileTap: { scale: 0.99 },
		transition: { type: "spring", stiffness: 400, damping: 17 },
	},
	ghost: {
		whileHover: { backgroundColor: "rgb(var(--color-bg-secondary))" },
		whileTap: { scale: 0.95 },
		transition: { duration: 0.2 },
	},
};

// Navigation item animations
export const navItemVariants: Variants = {
	inactive: {
		scale: 1,
		opacity: 0.7,
	},
	active: {
		scale: 1.05,
		opacity: 1,
		transition: {
			type: "spring",
			stiffness: 400,
			damping: 25,
		},
	},
	hover: {
		scale: 1.02,
		opacity: 1,
		transition: {
			duration: 0.2,
		},
	},
};

// Toast notification animations
export const toastVariants: Variants = {
	initial: {
		opacity: 0,
		y: -50,
		scale: 0.9,
	},
	animate: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: {
			type: "spring",
			stiffness: 500,
			damping: 30,
		},
	},
	exit: {
		opacity: 0,
		y: -50,
		scale: 0.9,
		transition: {
			duration: 0.2,
		},
	},
};

// Utility function to get appropriate variants based on reduced motion preference
export function getVariants(
	normalVariants: Variants,
	reducedMotionVariants: Variants,
	prefersReducedMotion: boolean
): Variants {
	return prefersReducedMotion ? reducedMotionVariants : normalVariants;
}

// Utility function to get appropriate transition based on reduced motion preference
export function getTransition(
	normalTransition: any,
	prefersReducedMotion: boolean
) {
	return prefersReducedMotion
		? { duration: 0.01 } // Nearly instant for reduced motion
		: normalTransition;
}

// Enhanced micro-interactions for different element types
export const microInteractionPresets = {
	card: {
		whileHover: {
			scale: 1.02,
			y: -2,
			boxShadow:
				"0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
		},
		whileTap: { scale: 0.98, y: 0 },
		transition: { type: "spring", stiffness: 400, damping: 25 },
	},
	listItem: {
		whileHover: {
			scale: 1.01,
			x: 4,
			backgroundColor: "rgba(var(--color-bg-secondary), 0.8)",
		},
		whileTap: { scale: 0.99, x: 2 },
		transition: { type: "spring", stiffness: 400, damping: 25 },
	},
	icon: {
		whileHover: {
			scale: 1.1,
			rotate: 5,
		},
		whileTap: { scale: 0.9, rotate: -5 },
		transition: { type: "spring", stiffness: 500, damping: 20 },
	},
	badge: {
		whileHover: {
			scale: 1.05,
			y: -1,
		},
		whileTap: { scale: 0.95 },
		transition: { type: "spring", stiffness: 600, damping: 25 },
	},
};

// Loading state animations with different patterns
export const loadingPatterns = {
	dots: {
		animate: {
			scale: [1, 1.2, 1],
			opacity: [0.5, 1, 0.5],
		},
		transition: {
			duration: 1,
			repeat: Infinity,
			ease: "easeInOut",
		},
	},
	pulse: {
		animate: {
			scale: [1, 1.05, 1],
			opacity: [0.7, 1, 0.7],
		},
		transition: {
			duration: 2,
			repeat: Infinity,
			ease: "easeInOut",
		},
	},
	wave: {
		animate: {
			y: [0, -10, 0],
		},
		transition: {
			duration: 1.5,
			repeat: Infinity,
			ease: "easeInOut",
		},
	},
};

// Enhanced page transition variants
export const enhancedPageVariants: Variants = {
	initial: {
		opacity: 0,
		y: 20,
		scale: 0.98,
	},
	animate: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: {
			duration: 0.4,
			ease: [0.25, 0.46, 0.45, 0.94],
			staggerChildren: 0.1,
		},
	},
	exit: {
		opacity: 0,
		y: -20,
		scale: 0.98,
		transition: {
			duration: 0.3,
			ease: [0.25, 0.46, 0.45, 0.94],
		},
	},
};

// Widget content animation variants
export const widgetContentVariants: Variants = {
	initial: {
		opacity: 0,
		y: 10,
	},
	animate: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.3,
			ease: "easeOut",
			staggerChildren: 0.05,
		},
	},
	exit: {
		opacity: 0,
		y: -10,
		transition: {
			duration: 0.2,
		},
	},
};

// Interactive element focus animations
export const focusAnimations = {
	scale: {
		whileFocus: {
			scale: 1.02,
			boxShadow: "0 0 0 3px rgba(59, 130, 246, 0.1)",
		},
		transition: { duration: 0.2 },
	},
	glow: {
		whileFocus: {
			boxShadow:
				"0 0 0 3px rgba(59, 130, 246, 0.3), 0 0 20px rgba(59, 130, 246, 0.1)",
		},
		transition: { duration: 0.2 },
	},
};

// Staggered list animations with enhanced timing
export const enhancedStaggerContainer: Variants = {
	animate: {
		transition: {
			staggerChildren: 0.08,
			delayChildren: 0.1,
		},
	},
};

export const enhancedStaggerItem: Variants = {
	initial: {
		opacity: 0,
		y: 20,
		scale: 0.95,
	},
	animate: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: {
			type: "spring",
			stiffness: 400,
			damping: 25,
		},
	},
	exit: {
		opacity: 0,
		y: -10,
		scale: 0.95,
		transition: {
			duration: 0.2,
		},
	},
};
