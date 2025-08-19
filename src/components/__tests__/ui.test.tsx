import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "../ui/Button";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { Input } from "../ui/Input";
import { Modal, ModalHeader, ModalTitle, ModalContent } from "../ui/Modal";

// Mock framer-motion to avoid animation issues in tests
vi.mock("framer-motion", () => ({
	motion: {
		button: ({ children, ...props }: any) => (
			<button {...props}>{children}</button>
		),
		div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
		input: ({ children, ...props }: any) => (
			<input {...props}>{children}</input>
		),
		textarea: ({ children, ...props }: any) => (
			<textarea {...props}>{children}</textarea>
		),
		label: ({ children, ...props }: any) => (
			<label {...props}>{children}</label>
		),
		p: ({ children, ...props }: any) => <p {...props}>{children}</p>,
	},
	AnimatePresence: ({ children }: any) => children,
}));

describe("Button Component", () => {
	it("renders with default props", () => {
		render(<Button>Click me</Button>);
		expect(screen.getByRole("button")).toHaveTextContent("Click me");
	});

	it("applies variant classes correctly", () => {
		render(<Button variant="secondary">Secondary</Button>);
		const button = screen.getByRole("button");
		expect(button).toHaveClass("bg-bg-secondary");
	});

	it("shows loading state", () => {
		render(<Button loading>Loading</Button>);
		expect(screen.getByRole("button")).toBeDisabled();
	});

	it("handles click events", () => {
		const handleClick = vi.fn();
		render(<Button onClick={handleClick}>Click</Button>);
		fireEvent.click(screen.getByRole("button"));
		expect(handleClick).toHaveBeenCalledTimes(1);
	});
});

describe("Card Component", () => {
	it("renders with children", () => {
		render(
			<Card>
				<CardHeader>
					<CardTitle>Test Title</CardTitle>
				</CardHeader>
				<CardContent>Test content</CardContent>
			</Card>
		);

		expect(screen.getByText("Test Title")).toBeInTheDocument();
		expect(screen.getByText("Test content")).toBeInTheDocument();
	});

	it("applies variant classes", () => {
		render(
			<Card variant="glass" data-testid="card">
				Content
			</Card>
		);
		expect(screen.getByTestId("card")).toHaveClass("glass");
	});
});

describe("Input Component", () => {
	it("renders with label", () => {
		render(<Input label="Test Label" />);
		expect(screen.getByLabelText("Test Label")).toBeInTheDocument();
	});

	it("shows error message", () => {
		render(<Input error="This field is required" />);
		expect(screen.getByText("This field is required")).toBeInTheDocument();
	});

	it("handles value changes", () => {
		const handleChange = vi.fn();
		render(<Input onChange={handleChange} />);
		const input = screen.getByRole("textbox");
		fireEvent.change(input, { target: { value: "test" } });
		expect(handleChange).toHaveBeenCalled();
	});
});

describe("Modal Component", () => {
	it("renders when open", () => {
		render(
			<Modal open={true} onClose={() => {}}>
				<ModalHeader>
					<ModalTitle>Test Modal</ModalTitle>
				</ModalHeader>
				<ModalContent>Modal content</ModalContent>
			</Modal>
		);

		expect(screen.getByText("Test Modal")).toBeInTheDocument();
		expect(screen.getByText("Modal content")).toBeInTheDocument();
	});

	it("does not render when closed", () => {
		render(
			<Modal open={false} onClose={() => {}}>
				<ModalContent>Modal content</ModalContent>
			</Modal>
		);

		expect(screen.queryByText("Modal content")).not.toBeInTheDocument();
	});
});
