import { forwardRef, type InputHTMLAttributes } from "react";
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
	label?: string;
	error?: string;
	helperText?: string;
	variant?: "default" | "glass";
}

const Input = forwardRef<HTMLInputElement, InputProps>(
	(
		{
			className,
			type = "text",
			label,
			error,
			helperText,
			variant = "default",
			...props
		},
		ref
	) => {
		const baseStyles =
			"flex h-10 w-full rounded-lg border px-3 py-2 text-sm transition-all duration-200 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

		const variants = {
			default:
				"bg-bg-primary border-border text-text-primary focus:border-primary focus:ring-primary/50",
			glass:
				"glass border-opacity-20 text-text-primary focus:border-primary focus:ring-primary/50 backdrop-blur-md",
		};

		const inputId =
			props.id || `input-${Math.random().toString(36).substr(2, 9)}`;

		return (
			<div className="w-full">
				{label && (
					<motion.label
						htmlFor={inputId}
						className="block text-sm font-medium text-text-primary mb-2"
						initial={{ opacity: 0, y: -10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2 }}
					>
						{label}
					</motion.label>
				)}

				<motion.input
					type={type}
					className={cn(
						baseStyles,
						variants[variant],
						error &&
							"border-red-500 focus:border-red-500 focus:ring-red-500/50",
						className
					)}
					ref={ref}
					id={inputId}
					initial={{ opacity: 0, scale: 0.95 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.2 }}
					{...props}
				/>

				{(error || helperText) && (
					<motion.p
						className={cn(
							"mt-2 text-sm",
							error ? "text-red-500" : "text-text-muted"
						)}
						initial={{ opacity: 0, y: -5 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2, delay: 0.1 }}
					>
						{error || helperText}
					</motion.p>
				)}
			</div>
		);
	}
);

Input.displayName = "Input";

const Textarea = forwardRef<
	HTMLTextAreaElement,
	InputProps & { rows?: number }
>(
	(
		{
			className,
			label,
			error,
			helperText,
			variant = "default",
			rows = 3,
			...props
		},
		ref
	) => {
		const baseStyles =
			"flex min-h-[80px] w-full rounded-lg border px-3 py-2 text-sm transition-all duration-200 placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none";

		const variants = {
			default:
				"bg-bg-primary border-border text-text-primary focus:border-primary focus:ring-primary/50",
			glass:
				"glass border-opacity-20 text-text-primary focus:border-primary focus:ring-primary/50 backdrop-blur-md",
		};

		const textareaId =
			props.id || `textarea-${Math.random().toString(36).substr(2, 9)}`;

		return (
			<div className="w-full">
				{label && (
					<motion.label
						htmlFor={textareaId}
						className="block text-sm font-medium text-text-primary mb-2"
						initial={{ opacity: 0, y: -10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2 }}
					>
						{label}
					</motion.label>
				)}

				<motion.textarea
					className={cn(
						baseStyles,
						variants[variant],
						error &&
							"border-red-500 focus:border-red-500 focus:ring-red-500/50",
						className
					)}
					ref={ref}
					id={textareaId}
					rows={rows}
					initial={{ opacity: 0, scale: 0.95 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.2 }}
					{...props}
				/>

				{(error || helperText) && (
					<motion.p
						className={cn(
							"mt-2 text-sm",
							error ? "text-red-500" : "text-text-muted"
						)}
						initial={{ opacity: 0, y: -5 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2, delay: 0.1 }}
					>
						{error || helperText}
					</motion.p>
				)}
			</div>
		);
	}
);

Textarea.displayName = "Textarea";

export { Input, Textarea };
export type { InputProps };
