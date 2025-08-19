import { motion } from "framer-motion";
import { cn } from "../../utils/cn";
import {
	skeletonPulse,
	skeletonShimmer,
	getVariants,
	enhancedStaggerContainer,
	enhancedStaggerItem,
} from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface SkeletonProps {
	className?: string;
	variant?: "pulse" | "shimmer" | "wave";
	children?: React.ReactNode;
	delay?: number;
}

export function Skeleton({
	className,
	variant = "pulse",
	children,
	delay = 0,
}: SkeletonProps) {
	const prefersReducedMotion = useReducedMotion();

	const baseClasses = "bg-bg-tertiary rounded-md overflow-hidden";
	const shimmerClasses =
		variant === "shimmer"
			? "bg-gradient-to-r from-bg-tertiary via-bg-secondary to-bg-tertiary bg-[length:200%_100%]"
			: "";

	const getSkeletonVariants = () => {
		if (variant === "wave") {
			return {
				animate: {
					backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
					transition: {
						duration: 2,
						repeat: Infinity,
						ease: "linear",
						delay,
					},
				},
			};
		}
		return variant === "shimmer" ? skeletonShimmer : skeletonPulse;
	};

	const variants = getSkeletonVariants();
	const reducedVariants = { animate: { opacity: 0.7 } };

	return (
		<motion.div
			className={cn(baseClasses, shimmerClasses, className)}
			variants={getVariants(variants, reducedVariants, prefersReducedMotion)}
			animate="animate"
			style={
				variant === "shimmer" || variant === "wave"
					? {
							backgroundImage:
								"linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)",
					  }
					: undefined
			}
		>
			{children}
		</motion.div>
	);
}

// Predefined skeleton components for common use cases
export function SkeletonText({
	lines = 1,
	className,
}: {
	lines?: number;
	className?: string;
}) {
	return (
		<div className={cn("space-y-2", className)}>
			{Array.from({ length: lines }).map((_, i) => (
				<Skeleton
					key={i}
					className={cn(
						"h-4",
						i === lines - 1 && lines > 1 ? "w-3/4" : "w-full"
					)}
				/>
			))}
		</div>
	);
}

export function SkeletonCard({ className }: { className?: string }) {
	return (
		<div className={cn("p-4 space-y-3", className)}>
			<Skeleton className="h-6 w-3/4" />
			<SkeletonText lines={3} />
			<div className="flex space-x-2">
				<Skeleton className="h-8 w-16" />
				<Skeleton className="h-8 w-20" />
			</div>
		</div>
	);
}

export function SkeletonList({
	items = 3,
	className,
	variant = "pulse",
}: {
	items?: number;
	className?: string;
	variant?: "pulse" | "shimmer" | "wave";
}) {
	const prefersReducedMotion = useReducedMotion();

	const containerVariants = getVariants(
		enhancedStaggerContainer,
		{ animate: {} },
		prefersReducedMotion
	);

	const itemVariants = getVariants(
		enhancedStaggerItem,
		{ initial: { opacity: 0 }, animate: { opacity: 1 } },
		prefersReducedMotion
	);

	return (
		<motion.div
			className={cn("space-y-3", className)}
			variants={containerVariants}
			initial="initial"
			animate="animate"
		>
			{Array.from({ length: items }).map((_, i) => (
				<motion.div
					key={i}
					className="flex items-center space-x-3"
					variants={itemVariants}
				>
					<Skeleton
						className="h-10 w-10 rounded-full"
						variant={variant}
						delay={i * 0.1}
					/>
					<div className="flex-1 space-y-2">
						<Skeleton
							className="h-4 w-full"
							variant={variant}
							delay={i * 0.1 + 0.05}
						/>
						<Skeleton
							className="h-3 w-2/3"
							variant={variant}
							delay={i * 0.1 + 0.1}
						/>
					</div>
				</motion.div>
			))}
		</motion.div>
	);
}

export function SkeletonWidget({
	className,
	variant = "pulse",
}: {
	className?: string;
	variant?: "pulse" | "shimmer" | "wave";
}) {
	const prefersReducedMotion = useReducedMotion();

	const containerVariants = getVariants(
		enhancedStaggerContainer,
		{ animate: {} },
		prefersReducedMotion
	);

	const itemVariants = getVariants(
		enhancedStaggerItem,
		{ initial: { opacity: 0 }, animate: { opacity: 1 } },
		prefersReducedMotion
	);

	return (
		<motion.div
			className={cn("p-4 space-y-4", className)}
			variants={containerVariants}
			initial="initial"
			animate="animate"
		>
			<motion.div
				className="flex items-center justify-between"
				variants={itemVariants}
			>
				<Skeleton className="h-5 w-24" variant={variant} />
				<Skeleton className="h-4 w-4 rounded" variant={variant} delay={0.1} />
			</motion.div>
			<motion.div className="space-y-3" variants={itemVariants}>
				<Skeleton className="h-8 w-full" variant={variant} delay={0.2} />
				<Skeleton className="h-6 w-4/5" variant={variant} delay={0.3} />
				<Skeleton className="h-6 w-3/5" variant={variant} delay={0.4} />
			</motion.div>
		</motion.div>
	);
}
