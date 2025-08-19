import { useState } from "react";
import { motion } from "framer-motion";
import {
	Button,
	Card,
	CardHeader,
	CardTitle,
	CardDescription,
	CardContent,
	CardFooter,
	Modal,
	ModalHeader,
	ModalTitle,
	ModalDescription,
	ModalContent,
	ModalFooter,
	ModalClose,
	Input,
	Textarea,
} from "./ui";
import { useTheme } from "../hooks/useTheme";
import { staggerContainer, staggerItem } from "../utils/animations";

export function ComponentShowcase() {
	const { theme, toggleTheme } = useTheme();
	const [modalOpen, setModalOpen] = useState(false);
	const [loading, setLoading] = useState(false);
	const [inputValue, setInputValue] = useState("");
	const [textareaValue, setTextareaValue] = useState("");

	const handleLoadingDemo = () => {
		setLoading(true);
		setTimeout(() => setLoading(false), 2000);
	};

	return (
		<div className="min-h-screen bg-bg-primary transition-colors duration-300">
			<div className="container mx-auto px-4 py-8">
				{/* Header */}
				<motion.div
					className="text-center mb-12"
					initial={{ opacity: 0, y: -20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
				>
					<h1 className="text-4xl font-bold text-text-primary mb-4">
						Component Library Showcase
					</h1>
					<p className="text-text-secondary mb-6">
						Demonstrating the core UI components with glassmorphism effects and
						theme support
					</p>

					<Button onClick={toggleTheme} variant="glass" size="lg">
						{theme === "light" ? "🌙" : "☀️"} Toggle{" "}
						{theme === "light" ? "Dark" : "Light"} Mode
					</Button>
				</motion.div>

				<motion.div
					className="grid gap-8"
					variants={staggerContainer}
					initial="initial"
					animate="animate"
				>
					{/* Button Showcase */}
					<motion.div variants={staggerItem}>
						<Card variant="glass">
							<CardHeader>
								<CardTitle>Button Components</CardTitle>
								<CardDescription>
									Various button styles with hover animations and loading states
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="flex flex-wrap gap-4">
									<Button variant="primary">Primary Button</Button>
									<Button variant="secondary">Secondary Button</Button>
									<Button variant="ghost">Ghost Button</Button>
									<Button variant="glass">Glass Button</Button>
									<Button variant="primary" size="sm">
										Small
									</Button>
									<Button variant="primary" size="lg">
										Large
									</Button>
									<Button
										variant="primary"
										loading={loading}
										onClick={handleLoadingDemo}
									>
										{loading ? "Loading..." : "Test Loading"}
									</Button>
									<Button variant="primary" disabled>
										Disabled
									</Button>
								</div>
							</CardContent>
						</Card>
					</motion.div>

					{/* Card Showcase */}
					<motion.div variants={staggerItem}>
						<Card variant="glass">
							<CardHeader>
								<CardTitle>Card Components</CardTitle>
								<CardDescription>
									Different card variants with glassmorphism effects
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="grid md:grid-cols-3 gap-4">
									<Card variant="default">
										<CardHeader>
											<CardTitle>Default Card</CardTitle>
											<CardDescription>
												Standard card with subtle shadow
											</CardDescription>
										</CardHeader>
										<CardContent>
											<p className="text-text-secondary">
												This is a default card with standard styling.
											</p>
										</CardContent>
									</Card>

									<Card variant="glass">
										<CardHeader>
											<CardTitle>Glass Card</CardTitle>
											<CardDescription>
												Card with glassmorphism effect
											</CardDescription>
										</CardHeader>
										<CardContent>
											<p className="text-text-secondary">
												This card uses glassmorphism styling.
											</p>
										</CardContent>
									</Card>

									<Card variant="elevated">
										<CardHeader>
											<CardTitle>Elevated Card</CardTitle>
											<CardDescription>
												Card with enhanced shadow
											</CardDescription>
										</CardHeader>
										<CardContent>
											<p className="text-text-secondary">
												This card has an elevated appearance.
											</p>
										</CardContent>
									</Card>
								</div>
							</CardContent>
						</Card>
					</motion.div>

					{/* Input Showcase */}
					<motion.div variants={staggerItem}>
						<Card variant="glass">
							<CardHeader>
								<CardTitle>Input Components</CardTitle>
								<CardDescription>
									Form inputs with validation states and glassmorphism variants
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="grid md:grid-cols-2 gap-6">
									<div className="space-y-4">
										<Input
											label="Default Input"
											placeholder="Enter some text..."
											value={inputValue}
											onChange={(e) => setInputValue(e.target.value)}
											helperText="This is a helper text"
										/>

										<Input
											label="Glass Input"
											variant="glass"
											placeholder="Glass variant input..."
										/>

										<Input
											label="Error State"
											placeholder="Input with error..."
											error="This field is required"
										/>
									</div>

									<div className="space-y-4">
										<Textarea
											label="Default Textarea"
											placeholder="Enter a longer message..."
											value={textareaValue}
											onChange={(e) => setTextareaValue(e.target.value)}
											rows={4}
										/>

										<Textarea
											label="Glass Textarea"
											variant="glass"
											placeholder="Glass variant textarea..."
											rows={3}
										/>
									</div>
								</div>
							</CardContent>
						</Card>
					</motion.div>

					{/* Modal Showcase */}
					<motion.div variants={staggerItem}>
						<Card variant="glass">
							<CardHeader>
								<CardTitle>Modal Component</CardTitle>
								<CardDescription>
									Modal dialogs with glassmorphism backdrop and smooth
									animations
								</CardDescription>
							</CardHeader>
							<CardContent>
								<Button onClick={() => setModalOpen(true)}>
									Open Modal Demo
								</Button>
							</CardContent>
						</Card>
					</motion.div>

					{/* Theme Colors Showcase */}
					<motion.div variants={staggerItem}>
						<Card variant="glass">
							<CardHeader>
								<CardTitle>Theme System</CardTitle>
								<CardDescription>
									CSS custom properties with light/dark mode support
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
									<div className="space-y-2">
										<div className="w-full h-12 bg-primary rounded-lg"></div>
										<p className="text-sm text-text-secondary">Primary</p>
									</div>
									<div className="space-y-2">
										<div className="w-full h-12 bg-secondary rounded-lg"></div>
										<p className="text-sm text-text-secondary">Secondary</p>
									</div>
									<div className="space-y-2">
										<div className="w-full h-12 bg-accent rounded-lg"></div>
										<p className="text-sm text-text-secondary">Accent</p>
									</div>
									<div className="space-y-2">
										<div className="w-full h-12 glass rounded-lg"></div>
										<p className="text-sm text-text-secondary">Glass</p>
									</div>
								</div>
							</CardContent>
						</Card>
					</motion.div>
				</motion.div>
			</div>

			{/* Modal Demo */}
			<Modal open={modalOpen} onClose={() => setModalOpen(false)} size="md">
				<ModalClose onClose={() => setModalOpen(false)} />
				<ModalHeader>
					<ModalTitle>Modal Demo</ModalTitle>
					<ModalDescription>
						This is a demonstration of the modal component with glassmorphism
						effects.
					</ModalDescription>
				</ModalHeader>
				<ModalContent>
					<p className="text-text-secondary mb-4">
						This modal demonstrates the glassmorphism styling and smooth
						animations. It includes proper focus management and keyboard
						navigation support.
					</p>
					<Input label="Test Input in Modal" placeholder="Try typing here..." />
				</ModalContent>
				<ModalFooter>
					<Button variant="ghost" onClick={() => setModalOpen(false)}>
						Cancel
					</Button>
					<Button variant="primary" onClick={() => setModalOpen(false)}>
						Confirm
					</Button>
				</ModalFooter>
			</Modal>
		</div>
	);
}
