import { forwardRef, type HTMLAttributes, useEffect } from "react";
import { motion, AnimatePresence, type HTMLMotionProps } from "framer-motion";
import { createPortal } from "react-dom";
import { cn } from "../../utils/cn";

interface ModalProps
	extends Omit<HTMLAttributes<HTMLDivElement>, keyof HTMLMotionProps<"div">> {
	open: boolean;
	onClose: () => void;
	size?: "sm" | "md" | "lg" | "xl";
	children: React.ReactNode;
}

const Modal = forwardRef<HTMLDivElement, ModalProps & HTMLMotionProps<"div">>(
	({ className, open, onClose, size = "md", children, ...props }, ref) => {
		const sizes = {
			sm: "max-w-sm",
			md: "max-w-md",
			lg: "max-w-lg",
			xl: "max-w-xl",
		};

		// Handle escape key
		useEffect(() => {
			const handleEscape = (e: KeyboardEvent) => {
				if (e.key === "Escape" && open) {
					onClose();
				}
			};

			if (open) {
				document.addEventListener("keydown", handleEscape);
				document.body.style.overflow = "hidden";
			}

			return () => {
				document.removeEventListener("keydown", handleEscape);
				document.body.style.overflow = "unset";
			};
		}, [open, onClose]);

		const modalContent = (
			<AnimatePresence>
				{open && (
					<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
						{/* Backdrop */}
						<motion.div
							className="absolute inset-0 bg-black/50 backdrop-blur-sm"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.2 }}
							onClick={onClose}
						/>

						{/* Modal */}
						<motion.div
							ref={ref}
							className={cn(
								"relative w-full glass rounded-2xl shadow-2xl",
								sizes[size],
								className
							)}
							initial={{ opacity: 0, scale: 0.95, y: 20 }}
							animate={{ opacity: 1, scale: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.95, y: 20 }}
							transition={{ type: "spring", stiffness: 300, damping: 30 }}
							{...props}
						>
							{children}
						</motion.div>
					</div>
				)}
			</AnimatePresence>
		);

		return createPortal(modalContent, document.body);
	}
);

Modal.displayName = "Modal";

const ModalHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
	({ className, ...props }, ref) => (
		<div
			ref={ref}
			className={cn("flex flex-col space-y-1.5 p-6 pb-4", className)}
			{...props}
		/>
	)
);
ModalHeader.displayName = "ModalHeader";

const ModalTitle = forwardRef<
	HTMLHeadingElement,
	HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
	<h2
		ref={ref}
		className={cn(
			"text-xl font-semibold leading-none tracking-tight text-text-primary",
			className
		)}
		{...props}
	/>
));
ModalTitle.displayName = "ModalTitle";

const ModalDescription = forwardRef<
	HTMLParagraphElement,
	HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
	<p
		ref={ref}
		className={cn("text-sm text-text-muted", className)}
		{...props}
	/>
));
ModalDescription.displayName = "ModalDescription";

const ModalContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
	({ className, ...props }, ref) => (
		<div ref={ref} className={cn("px-6 py-4", className)} {...props} />
	)
);
ModalContent.displayName = "ModalContent";

const ModalFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
	({ className, ...props }, ref) => (
		<div
			ref={ref}
			className={cn(
				"flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 p-6 pt-4",
				className
			)}
			{...props}
		/>
	)
);
ModalFooter.displayName = "ModalFooter";

const ModalClose = forwardRef<
	HTMLButtonElement,
	HTMLAttributes<HTMLButtonElement> & { onClose: () => void }
>(({ className, onClose, ...props }, ref) => (
	<button
		ref={ref}
		className={cn(
			"absolute right-4 top-4 rounded-sm opacity-70 ring-offset-bg-primary transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:pointer-events-none",
			className
		)}
		onClick={onClose}
		{...props}
	>
		<svg
			className="h-4 w-4"
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={2}
				d="M6 18L18 6M6 6l12 12"
			/>
		</svg>
		<span className="sr-only">Close</span>
	</button>
));
ModalClose.displayName = "ModalClose";

export {
	Modal,
	ModalHeader,
	ModalTitle,
	ModalDescription,
	ModalContent,
	ModalFooter,
	ModalClose,
};
export type { ModalProps };
