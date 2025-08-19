import React, { type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";
import {
	layoutChangeVariants,
	staggerContainer,
	getVariants,
} from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import type { LayoutConfig } from "../../types/store";

interface BentoGridProps {
	children: ReactNode;
	layout: LayoutConfig;
	className?: string;
}

export const BentoGrid = React.memo<BentoGridProps>(
	({ children, layout, className }) => {
		const { columns, gap, padding } = layout;
		const prefersReducedMotion = useReducedMotion();

		// Memoize expensive variant calculations
		const reducedMotionVariants = React.useMemo(
			() => ({
				initial: { opacity: 0 },
				animate: { opacity: 1 },
			}),
			[]
		);

		const containerVariants = React.useMemo(
			() =>
				getVariants(
					{ ...layoutChangeVariants, ...staggerContainer },
					reducedMotionVariants,
					prefersReducedMotion
				),
			[reducedMotionVariants, prefersReducedMotion]
		);

		// Memoize grid styles
		const gridStyles = React.useMemo(
			() => ({
				gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
				gap: `${gap}px`,
			}),
			[columns, gap]
		);

		const containerStyles = React.useMemo(
			() => ({
				padding: `${padding}px`,
			}),
			[padding]
		);

		const transition = React.useMemo(
			() => (prefersReducedMotion ? { duration: 0.01 } : { duration: 0.3 }),
			[prefersReducedMotion]
		);

		return (
			<motion.div
				className={cn("w-full h-full overflow-auto", className)}
				style={containerStyles}
				variants={containerVariants}
				initial="initial"
				animate="animate"
			>
				<motion.div
					className="grid w-full auto-rows-fr"
					style={gridStyles}
					layout={!prefersReducedMotion}
					transition={transition}
				>
					{children}
				</motion.div>
			</motion.div>
		);
	}
);
