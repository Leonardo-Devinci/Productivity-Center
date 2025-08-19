import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface BasePageProps {
	title: string;
	subtitle?: string;
	children: ReactNode;
	showBackButton?: boolean;
}

export function BasePage({
	title,
	subtitle,
	children,
	showBackButton = true,
}: BasePageProps) {
	return (
		<div className="max-w-7xl mx-auto p-6">
			{/* Header */}
			<div className="mb-8">
				<div className="flex items-center gap-4 mb-4">
					{showBackButton && (
						<Link
							to="/"
							className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
						>
							← Back to Dashboard
						</Link>
					)}
				</div>

				<h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>

				{subtitle && <p className="text-gray-600">{subtitle}</p>}
			</div>

			{/* Content */}
			<div>{children}</div>
		</div>
	);
}
