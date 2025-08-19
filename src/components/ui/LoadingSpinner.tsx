import { motion } from "framer-motion";
import { cn } from "../../utils/cn";
import { loadingPatterns, getTransition } from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface LoadingSpinnerProps {
	size?: "sm" | "md" | "lg";
	variant?: "spinner" | "dots" | "pulse" | "wave";
	className?: string;
	color?: "primary" | "secondary" | "muted";
}

export function LoadingSpinner({
	size = "md",
	variant = "spinner",
	className,
	color = "primary",
}: LoadingSpinnerProps) {
	const prefersReducedMotion = useReducedMotion();

	const sizes = {
		sm: "w-4 h-4",
		md: "w-6 h-6",
		lg: "w-8 h-8",
	};

	const colors = {
		primary: "text-primary",
		secondary: "text-text-secondary",
		muted: "text-text-muted",
	};

	if (variant === "spinner") {
		return (
			<motion.div
				className={cn(
					"border-2 border-current border-t-transparent rounded-full",
					sizes[size],
					colors[color],
					className
				)}
				animate={{ rotate: prefersReducedMotion ? 0 : 360 }}
				transition={getTransition(
					{ duration: 1, repeat: Infinity, ease: "linear" },
					prefersReducedMotion
				)}
			/>
		);
	}

	if (variant === "dots") {
		return (
			<div className={cn("flex space-x-1", className)}>
				{[0, 1, 2].map((i) => (
					<motion.div
						key={i}
						className={cn(
							"rounded-full bg-current",
							size === "sm" ? "w-1 h-1" : size === "md" ? "w-2 h-2" : "w-3 h-3",
							colors[color]
						)}
						variants={loadingPatterns.dots}
						animate={prefersReducedMotion ? {} : "animate"}
						transition={
							prefersReducedMotion
								? {}
								: {
										...loadingPatterns.dots.transition,
										delay: i * 0.2,
								  }
						}
					/>
				))}
			</div>
		);
	}

	if (variant === "pulse") {
		return (
			<motion.div
				className={cn(
					"rounded-full bg-current",
					sizes[size],
					colors[color],
					className
				)}
				variants={loadingPatterns.pulse}
				animate={prefersReducedMotion ? {} : "animate"}
			/>
		);
	}

	if (variant === "wave") {
		return (
			<div className={cn("flex space-x-1", className)}>
				{[0, 1, 2, 3].map((i) => (
					<motion.div
						key={i}
						className={cn(
							"rounded-full bg-current",
							size === "sm" ? "w-1 h-3" : size === "md" ? "w-1 h-4" : "w-2 h-6",
							colors[color]
						)}
						variants={loadingPatterns.wave}
						animate={prefersReducedMotion ? {} : "animate"}
						transition={
							prefersReducedMotion
								? {}
								: {
										...loadingPatterns.wave.transition,
										delay: i * 0.1,
								  }
						}
					/>
				))}
			</div>
		);
	}

	return null;
}

// Specialized loading components for different contexts
export function WidgetLoader({ className }: { className?: string }) {
	return (
		<div className={cn("flex items-center justify-center py-8", className)}>
			<LoadingSpinner variant="dots" size="md" />
		</div>
	);
}

export function PageLoader({ className }: { className?: string }) {
	return (
		<div
			className={cn(
				"flex items-center justify-center min-h-[200px]",
				className
			)}
		>
			<div className="flex flex-col items-center space-y-4">
				<LoadingSpinner variant="spinner" size="lg" />
				<p className="text-sm text-text-muted">Loading...</p>
			</div>
		</div>
	);
}

export function InlineLoader({
	text,
	className,
}: {
	text?: string;
	className?: string;
}) {
	return (
		<div className={cn("flex items-center space-x-2", className)}>
			<LoadingSpinner variant="spinner" size="sm" />
			{text && <span className="text-sm text-text-muted">{text}</span>}
		</div>
	);
}
