import { type ReactNode, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { Button } from "../ui/Button";
import { SkeletonWidget } from "../ui/Skeleton";
import { cn } from "../../utils/cn";
import { widgetLoadingVariants, getVariants } from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import type { Widget as WidgetType } from "../../types/store";

interface WidgetProps {
	widget: WidgetType;
	children?: ReactNode;
	loading?: boolean;
	error?: string;
	onRefresh?: () => void;
	onToggleVisibility?: (visible: boolean) => void;
	className?: string;
}

export function Widget({
	widget,
	children,
	loading = false,
	error,
	onRefresh,
	onToggleVisibility,
	className,
}: WidgetProps) {
	const [isHovered, setIsHovered] = useState(false);
	const prefersReducedMotion = useReducedMotion();

	const handleRefresh = () => {
		if (onRefresh && !loading) {
			onRefresh();
		}
	};

	const handleToggleVisibility = () => {
		if (onToggleVisibility) {
			onToggleVisibility(!widget.visible);
		}
	};

	if (!widget.visible) {
		return null;
	}

	const reducedMotionVariants = {
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		exit: { opacity: 0 },
	};

	return (
		<motion.div
			className={cn("relative group", className)}
			style={{
				gridColumn: `span ${widget.size.width}`,
				gridRow: `span ${widget.size.height}`,
			}}
			variants={getVariants(
				widgetLoadingVariants,
				reducedMotionVariants,
				prefersReducedMotion
			)}
			initial="initial"
			animate={isHovered && !prefersReducedMotion ? "hover" : "animate"}
			exit="exit"
			onHoverStart={() => !prefersReducedMotion && setIsHovered(true)}
			onHoverEnd={() => setIsHovered(false)}
			layout={!prefersReducedMotion}
			layoutId={`widget-${widget.id}`}
		>
			<Card
				variant="glass"
				interactive={true}
				className={cn(
					"h-full w-full relative overflow-hidden",
					"transition-all duration-200"
				)}
			>
				{/* Widget Controls */}
				<motion.div
					className="absolute top-2 right-2 z-10 flex gap-1"
					initial={{ opacity: 0 }}
					animate={{ opacity: isHovered ? 1 : 0 }}
					transition={{ duration: 0.2 }}
				>
					{onRefresh && (
						<Button
							size="sm"
							variant="ghost"
							onClick={handleRefresh}
							disabled={loading}
							className="h-6 w-6 p-0 bg-bg-primary/80 backdrop-blur-sm"
							title="Refresh"
						>
							<motion.div
								animate={{ rotate: loading ? 360 : 0 }}
								transition={{
									duration: 1,
									repeat: loading ? Infinity : 0,
									ease: "linear",
								}}
							>
								<RefreshIcon className="h-3 w-3" />
							</motion.div>
						</Button>
					)}
					{onToggleVisibility && (
						<Button
							size="sm"
							variant="ghost"
							onClick={handleToggleVisibility}
							className="h-6 w-6 p-0 bg-bg-primary/80 backdrop-blur-sm"
							title="Hide widget"
						>
							<EyeOffIcon className="h-3 w-3" />
						</Button>
					)}
				</motion.div>

				<CardHeader className="pb-3">
					<CardTitle className="text-base font-medium">
						{widget.title}
					</CardTitle>
				</CardHeader>

				<CardContent className="flex-1 overflow-hidden">
					{error ? (
						<WidgetError error={error} onRetry={handleRefresh} />
					) : loading ? (
						<SkeletonWidget />
					) : (
						children
					)}
				</CardContent>
			</Card>
		</motion.div>
	);
}

function WidgetError({
	error,
	onRetry,
}: {
	error: string;
	onRetry?: () => void;
}) {
	return (
		<div className="flex flex-col items-center justify-center h-full text-center p-4">
			<div className="text-red-500 mb-2">
				<AlertCircleIcon className="h-8 w-8" />
			</div>
			<p className="text-sm text-text-muted mb-3">{error}</p>
			{onRetry && (
				<Button size="sm" variant="outline" onClick={onRetry}>
					Try Again
				</Button>
			)}
		</div>
	);
}

function WidgetLoading() {
	return (
		<div className="flex items-center justify-center h-full">
			<motion.div
				className="flex space-x-1"
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
			>
				{[0, 1, 2].map((i) => (
					<motion.div
						key={i}
						className="w-2 h-2 bg-primary rounded-full"
						animate={{
							scale: [1, 1.2, 1],
							opacity: [0.5, 1, 0.5],
						}}
						transition={{
							duration: 1,
							repeat: Infinity,
							delay: i * 0.2,
						}}
					/>
				))}
			</motion.div>
		</div>
	);
}

// Simple icon components
function RefreshIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={2}
				d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
			/>
		</svg>
	);
}

function EyeOffIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={2}
				d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
			/>
		</svg>
	);
}

function AlertCircleIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<circle cx="12" cy="12" r="10" />
			<line x1="12" y1="8" x2="12" y2="12" />
			<line x1="12" y1="16" x2="12.01" y2="16" />
		</svg>
	);
}
