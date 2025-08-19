import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import * as Icons from "lucide-react";
import { cn } from "../../utils";
import { navItemVariants, getTransition } from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import type { NavigationItem as NavigationItemType } from "../../types/store";

interface NavigationItemProps {
	item: NavigationItemType;
	isActive: boolean;
	isMobile: boolean;
	onClick?: () => void;
}

export function NavigationItem({
	item,
	isActive,
	isMobile,
	onClick,
}: NavigationItemProps) {
	const prefersReducedMotion = useReducedMotion();

	// Get the icon component dynamically
	const getIconComponent = (iconName: string) => {
		const iconMap: Record<
			string,
			React.ComponentType<{ className?: string; size?: number }>
		> = {
			home: Icons.Home,
			calendar: Icons.Calendar,
			"check-square": Icons.CheckSquare,
			mail: Icons.Mail,
			"message-circle": Icons.MessageCircle,
			"book-open": Icons.BookOpen,
		};

		return iconMap[iconName] || Icons.Home;
	};

	const IconComponent = getIconComponent(item.icon);

	const baseClasses = cn(
		"flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200",
		"hover:bg-white/10 dark:hover:bg-white/5",
		"focus:outline-none focus:ring-2 focus:ring-blue-500/50",
		isActive && "bg-white/20 dark:bg-white/10 text-blue-600 dark:text-blue-400",
		!isActive && "text-gray-600 dark:text-gray-300",
		isMobile && "flex-col gap-1 px-2 py-3 text-xs"
	);

	const iconSize = isMobile ? 20 : 18;

	const getAnimations = () => {
		if (prefersReducedMotion) {
			return {
				whileHover: { opacity: 0.8 },
				whileTap: { opacity: 0.6 },
				transition: { duration: 0.1 },
			};
		}

		return {
			whileHover: "hover",
			whileTap: { scale: 0.98 },
			transition: { duration: 0.1 },
		};
	};

	return (
		<motion.div
			variants={navItemVariants}
			animate={isActive ? "active" : "inactive"}
			{...getAnimations()}
		>
			<Link
				to={item.path}
				className={baseClasses}
				onClick={onClick}
				aria-current={isActive ? "page" : undefined}
			>
				<motion.div
					animate={{
						scale: isActive && !prefersReducedMotion ? 1.1 : 1,
						color: isActive ? "rgb(37, 99, 235)" : undefined,
					}}
					transition={getTransition({ duration: 0.2 }, prefersReducedMotion)}
				>
					<IconComponent size={iconSize} />
				</motion.div>

				<span
					className={cn(
						"font-medium",
						isMobile && "text-xs",
						!isMobile && "text-sm"
					)}
				>
					{item.label}
				</span>

				{/* Active indicator */}
				{isActive && (
					<motion.div
						layoutId="activeIndicator"
						className={cn(
							"absolute bg-blue-500 rounded-full",
							isMobile
								? "bottom-0 left-1/2 -translate-x-1/2 w-1 h-1"
								: "left-0 top-1/2 -translate-y-1/2 w-1 h-6"
						)}
						transition={getTransition(
							{ type: "spring", stiffness: 300, damping: 30 },
							prefersReducedMotion
						)}
					/>
				)}
			</Link>
		</motion.div>
	);
}
