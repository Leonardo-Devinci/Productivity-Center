import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { cn } from "../../utils/cn";
import { toastVariants, getVariants } from "../../utils/animations";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export interface Toast {
	id: string;
	title: string;
	description?: string;
	type: "success" | "error" | "warning" | "info";
	duration?: number;
	action?: {
		label: string;
		onClick: () => void;
	};
}

interface ToastProps {
	toast: Toast;
	onRemove: (id: string) => void;
}

export function ToastComponent({ toast, onRemove }: ToastProps) {
	const prefersReducedMotion = useReducedMotion();
	const [isVisible, setIsVisible] = useState(true);

	useEffect(() => {
		const timer = setTimeout(() => {
			setIsVisible(false);
			setTimeout(() => onRemove(toast.id), prefersReducedMotion ? 50 : 200);
		}, toast.duration || 5000);

		return () => clearTimeout(timer);
	}, [toast.id, toast.duration, onRemove, prefersReducedMotion]);

	const reducedMotionVariants = {
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		exit: { opacity: 0 },
	};

	const variants = getVariants(
		toastVariants,
		reducedMotionVariants,
		prefersReducedMotion
	);

	const typeStyles = {
		success:
			"bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-300",
		error: "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-300",
		warning:
			"bg-yellow-500/10 border-yellow-500/20 text-yellow-700 dark:text-yellow-300",
		info: "bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-300",
	};

	const iconMap = {
		success: "✓",
		error: "✕",
		warning: "⚠",
		info: "ℹ",
	};

	if (!isVisible) return null;

	return (
		<motion.div
			variants={variants}
			initial="initial"
			animate="animate"
			exit="exit"
			className={cn(
				"glass rounded-lg border p-4 shadow-lg backdrop-blur-md",
				"max-w-sm w-full pointer-events-auto",
				typeStyles[toast.type]
			)}
			onClick={() => {
				setIsVisible(false);
				setTimeout(() => onRemove(toast.id), prefersReducedMotion ? 50 : 200);
			}}
		>
			<div className="flex items-start gap-3">
				<div className="flex-shrink-0 text-lg">{iconMap[toast.type]}</div>
				<div className="flex-1 min-w-0">
					<p className="font-medium text-sm">{toast.title}</p>
					{toast.description && (
						<p className="text-sm opacity-80 mt-1">{toast.description}</p>
					)}
					{toast.action && (
						<button
							onClick={(e) => {
								e.stopPropagation();
								toast.action!.onClick();
							}}
							className="mt-2 text-xs font-medium underline hover:no-underline transition-all"
						>
							{toast.action.label}
						</button>
					)}
				</div>
				<button
					onClick={(e) => {
						e.stopPropagation();
						setIsVisible(false);
						setTimeout(
							() => onRemove(toast.id),
							prefersReducedMotion ? 50 : 200
						);
					}}
					className="flex-shrink-0 text-sm opacity-60 hover:opacity-100 transition-opacity"
				>
					✕
				</button>
			</div>
		</motion.div>
	);
}

interface ToastContainerProps {
	toasts: Toast[];
	onRemove: (id: string) => void;
	position?:
		| "top-right"
		| "top-left"
		| "bottom-right"
		| "bottom-left"
		| "top-center";
}

export function ToastContainer({
	toasts,
	onRemove,
	position = "top-right",
}: ToastContainerProps) {
	const positionClasses = {
		"top-right": "top-4 right-4",
		"top-left": "top-4 left-4",
		"bottom-right": "bottom-4 right-4",
		"bottom-left": "bottom-4 left-4",
		"top-center": "top-4 left-1/2 -translate-x-1/2",
	};

	return (
		<div
			className={cn(
				"fixed z-50 flex flex-col gap-2 pointer-events-none",
				positionClasses[position]
			)}
		>
			<AnimatePresence mode="popLayout">
				{toasts.map((toast) => (
					<ToastComponent key={toast.id} toast={toast} onRemove={onRemove} />
				))}
			</AnimatePresence>
		</div>
	);
}

// Hook for managing toasts
export function useToast() {
	const [toasts, setToasts] = useState<Toast[]>([]);

	const addToast = (toast: Omit<Toast, "id">) => {
		const id = Math.random().toString(36).substr(2, 9);
		setToasts((prev) => [...prev, { ...toast, id }]);
	};

	const removeToast = (id: string) => {
		setToasts((prev) => prev.filter((toast) => toast.id !== id));
	};

	const clearToasts = () => {
		setToasts([]);
	};

	return {
		toasts,
		addToast,
		removeToast,
		clearToasts,
	};
}
