import { forwardRef, type HTMLAttributes } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "../../utils/cn";
import {
	microInteractionPresets,
	focusAnimations,
} from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface InteractiveElementProps
	extends Omit<HTMLAttributes<HTMLDivElement>, keyof HTMLMotionProps<"div">> {
	variant?: "card" | "listItem" | "icon" | "badge" | "button";
	focusStyle?: "scale" | "glow" | "none";
	disabled?: boolean;
	children: React.ReactNode;
}

const InteractiveElement = forwardRef<
	HTMLDivElement,
	InteractiveElementProps & HTMLMotionProps<"div">
>(
	(
		{
			className,
			variant = "card",
			focusStyle = "scale",
			disabled = false,
			children,
			...props
		},
		ref
	) => {
		const prefersReducedMotion = useReducedMotion();

		const getAnimations = () => {
			if (disabled) {
				return {
					whileHover: {},
					whileTap: {},
					whileFocus: {},
					transition: { duration: 0.1 },
				};
			}

			const baseAnimations =
				microInteractionPresets[variant] || microInteractionPresets.card;

			if (prefersReducedMotion) {
				return {
					whileHover: { opacity: 0.8 },
					whileTap: { opacity: 0.6 },
					whileFocus: { opacity: 0.9 },
					transition: { duration: 0.1 },
				};
			}

			const focusAnimation =
				focusStyle !== "none"
					? focusAnimations[focusStyle] || focusAnimations.scale
					: {};

			return {
				...baseAnimations,
				...focusAnimation,
			};
		};

		return (
			<motion.div
				ref={ref}
				className={cn(
					"focus:outline-none",
					disabled && "opacity-50 cursor-not-allowed",
					!disabled && "cursor-pointer",
					className
				)}
				tabIndex={disabled ? -1 : 0}
				{...getAnimations()}
				{...props}
			>
				{children}
			</motion.div>
		);
	}
);

InteractiveElement.displayName = "InteractiveElement";

export { InteractiveElement };
export type { InteractiveElementProps };

// Specialized interactive components
export const InteractiveCard = forwardRef<
	HTMLDivElement,
	Omit<InteractiveElementProps, "variant"> & HTMLMotionProps<"div">
>((props, ref) => <InteractiveElement ref={ref} variant="card" {...props} />);

export const InteractiveListItem = forwardRef<
	HTMLDivElement,
	Omit<InteractiveElementProps, "variant"> & HTMLMotionProps<"div">
>((props, ref) => (
	<InteractiveElement ref={ref} variant="listItem" {...props} />
));

export const InteractiveIcon = forwardRef<
	HTMLDivElement,
	Omit<InteractiveElementProps, "variant"> & HTMLMotionProps<"div">
>((props, ref) => <InteractiveElement ref={ref} variant="icon" {...props} />);

export const InteractiveBadge = forwardRef<
	HTMLDivElement,
	Omit<InteractiveElementProps, "variant"> & HTMLMotionProps<"div">
>((props, ref) => <InteractiveElement ref={ref} variant="badge" {...props} />);

InteractiveCard.displayName = "InteractiveCard";
InteractiveListItem.displayName = "InteractiveListItem";
InteractiveIcon.displayName = "InteractiveIcon";
InteractiveBadge.displayName = "InteractiveBadge";
