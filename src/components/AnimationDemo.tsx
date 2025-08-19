import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./ui/Button";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/Card";
import {
	SkeletonText,
	SkeletonCard,
	SkeletonList,
	SkeletonWidget,
} from "./ui/Skeleton";
import {
	LoadingSpinner,
	WidgetLoader,
	PageLoader,
	InlineLoader,
} from "./ui/LoadingSpinner";
import {
	InteractiveElement,
	InteractiveCard,
	InteractiveListItem,
	InteractiveIcon,
	InteractiveBadge,
} from "./ui/InteractiveElement";
import { ToastContainer, useToast } from "./ui/Toast";
import { useReducedMotion } from "../hooks/useReducedMotion";
import {
	enhancedPageVariants,
	enhancedStaggerContainer,
	enhancedStaggerItem,
	widgetVariants,
	widgetContentVariants,
	modalVariants,
	getVariants,
} from "../utils/animations";

export function AnimationDemo() {
	const [showSkeletons, setShowSkeletons] = useState(false);
	const [showWidgets, setShowWidgets] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [showInteractiveList, setShowInteractiveList] = useState(false);
	const [loading, setLoading] = useState(false);
	const prefersReducedMotion = useReducedMotion();
	const { toasts, addToast, removeToast } = useToast();

	const handleLoadingDemo = () => {
		setLoading(true);
		setTimeout(() => setLoading(false), 3000);
	};

	const handleAddToast = (type: "success" | "error" | "warning" | "info") => {
		addToast({
			title: `${type.charAt(0).toUpperCase() + type.slice(1)} Toast`,
			description: `This is a ${type} toast notification with animations.`,
			type,
		});
	};

	const reducedMotionVariants = {
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		exit: { opacity: 0 },
	};

	const containerVariants = getVariants(
		{ ...enhancedPageVariants, ...enhancedStaggerContainer },
		reducedMotionVariants,
		prefersReducedMotion
	);

	const itemVariants = getVariants(
		enhancedStaggerItem,
		reducedMotionVariants,
		prefersReducedMotion
	);

	return (
		<>
			<motion.div
				className="p-6 space-y-8"
				variants={containerVariants}
				initial="initial"
				animate="animate"
			>
				<motion.div variants={itemVariants}>
					<Card interactive>
						<CardHeader>
							<CardTitle>
								Enhanced Animation & Micro-interactions Demo
							</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="text-text-secondary mb-4">
								This demo showcases the enhanced animation system with improved
								micro-interactions and respect for reduced motion preferences.
								Current preference:{" "}
								<strong>
									{prefersReducedMotion ? "Reduced Motion" : "Full Animations"}
								</strong>
							</p>
							<div className="flex flex-wrap gap-2">
								<Button
									variant="primary"
									onClick={() => setShowSkeletons(!showSkeletons)}
								>
									Toggle Skeleton Loading
								</Button>
								<Button
									variant="secondary"
									onClick={() => setShowWidgets(!showWidgets)}
								>
									Toggle Widget Animation
								</Button>
								<Button variant="outline" onClick={() => setShowModal(true)}>
									Show Enhanced Modal
								</Button>
								<Button
									variant="ghost"
									onClick={() => setShowInteractiveList(!showInteractiveList)}
								>
									Toggle Interactive List
								</Button>
								<Button
									variant="outline"
									loading={loading}
									onClick={handleLoadingDemo}
								>
									{loading ? "Loading..." : "Start Loading Demo"}
								</Button>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				<motion.div variants={itemVariants}>
					<Card>
						<CardHeader>
							<CardTitle>Button Interactions</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="flex flex-wrap gap-3">
								<Button variant="primary">Primary Button</Button>
								<Button variant="secondary">Secondary Button</Button>
								<Button variant="outline">Outline Button</Button>
								<Button variant="ghost">Ghost Button</Button>
								<Button variant="glass">Glass Button</Button>
								<Button variant="primary" size="sm">
									Small
								</Button>
								<Button variant="primary" size="lg">
									Large
								</Button>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				<motion.div variants={itemVariants}>
					<Card>
						<CardHeader>
							<CardTitle>Toast Notifications</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="flex flex-wrap gap-2">
								<Button
									variant="outline"
									onClick={() => handleAddToast("success")}
								>
									Success Toast
								</Button>
								<Button
									variant="outline"
									onClick={() => handleAddToast("error")}
								>
									Error Toast
								</Button>
								<Button
									variant="outline"
									onClick={() => handleAddToast("warning")}
								>
									Warning Toast
								</Button>
								<Button
									variant="outline"
									onClick={() => handleAddToast("info")}
								>
									Info Toast
								</Button>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				<motion.div variants={itemVariants}>
					<Card interactive>
						<CardHeader>
							<CardTitle>Enhanced Loading States</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-6">
								<div>
									<h4 className="text-sm font-medium mb-3">Loading Spinners</h4>
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
										<div className="text-center space-y-2">
											<p className="text-xs text-text-muted">Spinner</p>
											<LoadingSpinner variant="spinner" size="md" />
										</div>
										<div className="text-center space-y-2">
											<p className="text-xs text-text-muted">Dots</p>
											<LoadingSpinner variant="dots" size="md" />
										</div>
										<div className="text-center space-y-2">
											<p className="text-xs text-text-muted">Pulse</p>
											<LoadingSpinner variant="pulse" size="md" />
										</div>
										<div className="text-center space-y-2">
											<p className="text-xs text-text-muted">Wave</p>
											<LoadingSpinner variant="wave" size="md" />
										</div>
									</div>
								</div>

								<AnimatePresence mode="wait">
									{showSkeletons ? (
										<motion.div
											key="skeletons"
											variants={widgetContentVariants}
											initial="initial"
											animate="animate"
											exit="exit"
											className="space-y-6"
										>
											<div>
												<h4 className="text-sm font-medium mb-3">
													Enhanced Skeleton Text
												</h4>
												<SkeletonText lines={3} />
											</div>
											<div>
												<h4 className="text-sm font-medium mb-3">
													Enhanced Skeleton List (Shimmer)
												</h4>
												<SkeletonList items={3} variant="shimmer" />
											</div>
											<div>
												<h4 className="text-sm font-medium mb-3">
													Enhanced Skeleton Widget (Wave)
												</h4>
												<SkeletonWidget variant="wave" />
											</div>
										</motion.div>
									) : loading ? (
										<motion.div
											key="loading"
											variants={widgetContentVariants}
											initial="initial"
											animate="animate"
											exit="exit"
											className="space-y-4"
										>
											<WidgetLoader />
											<InlineLoader text="Loading data..." />
											<PageLoader />
										</motion.div>
									) : (
										<motion.div
											key="content"
											initial={{ opacity: 0 }}
											animate={{ opacity: 1 }}
											exit={{ opacity: 0 }}
										>
											<p className="text-text-secondary">
												Click buttons above to see enhanced loading animations.
											</p>
										</motion.div>
									)}
								</AnimatePresence>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				<motion.div variants={itemVariants}>
					<Card>
						<CardHeader>
							<CardTitle>Widget Animations</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<AnimatePresence>
									{showWidgets && (
										<motion.div
											variants={widgetVariants}
											initial="initial"
											animate="animate"
											exit="exit"
											className="p-4 bg-bg-secondary rounded-lg"
										>
											<h4 className="font-medium mb-2">Sample Widget 1</h4>
											<p className="text-sm text-text-secondary">
												This widget demonstrates entry and exit animations.
											</p>
										</motion.div>
									)}
								</AnimatePresence>
								<AnimatePresence>
									{showWidgets && (
										<motion.div
											variants={widgetVariants}
											initial="initial"
											animate="animate"
											exit="exit"
											className="p-4 bg-bg-secondary rounded-lg"
										>
											<h4 className="font-medium mb-2">Sample Widget 2</h4>
											<p className="text-sm text-text-secondary">
												Widgets respect reduced motion preferences.
											</p>
										</motion.div>
									)}
								</AnimatePresence>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				<motion.div variants={itemVariants}>
					<Card interactive>
						<CardHeader>
							<CardTitle>Enhanced Interactive Elements</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-6">
								<div>
									<h4 className="text-sm font-medium mb-3">
										Micro-interactions
									</h4>
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
										<InteractiveElement
											variant="card"
											className="p-4 bg-primary text-white rounded-lg text-center"
										>
											Card Hover
										</InteractiveElement>
										<InteractiveElement
											variant="listItem"
											className="p-4 bg-green-500 text-white rounded-lg text-center"
										>
											List Item
										</InteractiveElement>
										<InteractiveElement
											variant="icon"
											className="p-4 bg-purple-500 text-white rounded-lg text-center"
										>
											Icon Hover
										</InteractiveElement>
										<InteractiveElement
											variant="badge"
											className="p-4 bg-orange-500 text-white rounded-lg text-center"
										>
											Badge
										</InteractiveElement>
									</div>
								</div>

								<div>
									<h4 className="text-sm font-medium mb-3">Interactive List</h4>
									<AnimatePresence mode="wait">
										{showInteractiveList && (
											<motion.div
												variants={enhancedStaggerContainer}
												initial="initial"
												animate="animate"
												exit="exit"
												className="space-y-3"
											>
												{[1, 2, 3, 4, 5].map((item) => (
													<InteractiveListItem
														key={item}
														variants={enhancedStaggerItem}
														className="p-4 bg-bg-secondary rounded-lg border border-border"
													>
														<div className="flex items-center justify-between">
															<span className="font-medium">
																Interactive Item {item}
															</span>
															<InteractiveBadge className="px-2 py-1 bg-primary text-white text-xs rounded-full">
																New
															</InteractiveBadge>
														</div>
														<p className="text-sm text-text-muted mt-1">
															Enhanced with micro-interactions and focus states
														</p>
													</InteractiveListItem>
												))}
											</motion.div>
										)}
									</AnimatePresence>
								</div>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				<motion.div variants={itemVariants}>
					<Card interactive>
						<CardHeader>
							<CardTitle>Enhanced Stagger Animations</CardTitle>
						</CardHeader>
						<CardContent>
							<motion.div
								className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
								variants={enhancedStaggerContainer}
								initial="initial"
								animate="animate"
							>
								{Array.from({ length: 6 }).map((_, i) => (
									<InteractiveCard
										key={i}
										variants={enhancedStaggerItem}
										className="p-4 bg-bg-secondary rounded-lg text-center border border-border"
									>
										<InteractiveIcon className="w-8 h-8 bg-primary rounded-full mx-auto mb-2 flex items-center justify-center text-white">
											{i + 1}
										</InteractiveIcon>
										<p className="text-sm font-medium">Enhanced Item {i + 1}</p>
										<p className="text-xs text-text-muted mt-1">
											With micro-interactions
										</p>
									</InteractiveCard>
								))}
							</motion.div>
						</CardContent>
					</Card>
				</motion.div>
			</motion.div>

			<ToastContainer
				toasts={toasts}
				onRemove={removeToast}
				position="top-right"
			/>

			{/* Enhanced Modal */}
			<AnimatePresence>
				{showModal && (
					<motion.div
						className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={() => setShowModal(false)}
					>
						<motion.div
							variants={modalVariants}
							initial="initial"
							animate="animate"
							exit="exit"
							className="bg-bg-primary p-6 rounded-xl max-w-md w-full mx-4 shadow-2xl border border-border"
							onClick={(e) => e.stopPropagation()}
						>
							<motion.div
								variants={widgetContentVariants}
								initial="initial"
								animate="animate"
							>
								<h3 className="text-lg font-semibold mb-4">Enhanced Modal</h3>
								<p className="text-text-muted mb-4">
									This modal features enhanced animations with backdrop blur,
									improved spring physics, and staggered content animations.
								</p>
								<div className="space-y-3">
									<InteractiveElement
										variant="listItem"
										className="p-3 bg-bg-secondary rounded-lg"
									>
										Interactive modal content
									</InteractiveElement>
									<div className="flex gap-2">
										<Button onClick={() => setShowModal(false)}>Close</Button>
										<Button variant="secondary">Action</Button>
									</div>
								</div>
							</motion.div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
