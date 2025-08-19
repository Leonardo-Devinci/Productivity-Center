import type { ReactNode } from "react";

interface CardProps {
	children: ReactNode;
	className?: string;
	variant?: string;
}

export function Card({ children, className = "", variant }: CardProps) {
	const baseClasses = "bg-white rounded-lg shadow-md border border-gray-200";
	const variantClasses =
		variant === "glass" ? "bg-white/10 backdrop-blur-lg border-white/20" : "";

	return (
		<div className={`${baseClasses} ${variantClasses} ${className}`}>
			{children}
		</div>
	);
}

interface CardHeaderProps {
	children: ReactNode;
	className?: string;
}

export function CardHeader({ children, className = "" }: CardHeaderProps) {
	return (
		<div className={`p-4 border-b border-gray-200 ${className}`}>
			{children}
		</div>
	);
}

interface CardTitleProps {
	children: ReactNode;
	className?: string;
}

export function CardTitle({ children, className = "" }: CardTitleProps) {
	return (
		<h3 className={`text-lg font-semibold text-gray-900 ${className}`}>
			{children}
		</h3>
	);
}

interface CardContentProps {
	children: ReactNode;
	className?: string;
}

export function CardContent({ children, className = "" }: CardContentProps) {
	return <div className={`p-4 ${className}`}>{children}</div>;
}
