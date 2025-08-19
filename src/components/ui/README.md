# UI Component Library

A comprehensive set of reusable UI components built with React, TypeScript, Tailwind CSS, and Framer Motion. Features glassmorphism effects, dark/light theme support, and smooth animations.

## Components

### Button

A versatile button component with multiple variants and states.

```tsx
import { Button } from './ui';

// Basic usage
<Button>Click me</Button>

// Variants
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="glass">Glass</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>

// States
<Button loading>Loading...</Button>
<Button disabled>Disabled</Button>
```

**Props:**

- `variant`: 'primary' | 'secondary' | 'ghost' | 'glass'
- `size`: 'sm' | 'md' | 'lg'
- `loading`: boolean
- All standard button HTML attributes

### Card

A flexible card component with glassmorphism support.

```tsx
import {
	Card,
	CardHeader,
	CardTitle,
	CardDescription,
	CardContent,
	CardFooter,
} from "./ui";

<Card variant="glass">
	<CardHeader>
		<CardTitle>Card Title</CardTitle>
		<CardDescription>Card description</CardDescription>
	</CardHeader>
	<CardContent>
		<p>Card content goes here</p>
	</CardContent>
	<CardFooter>
		<Button>Action</Button>
	</CardFooter>
</Card>;
```

**Props:**

- `variant`: 'default' | 'glass' | 'elevated'
- `padding`: 'none' | 'sm' | 'md' | 'lg'

### Modal

A modal dialog with backdrop blur and smooth animations.

```tsx
import {
	Modal,
	ModalHeader,
	ModalTitle,
	ModalContent,
	ModalFooter,
	ModalClose,
} from "./ui";

const [open, setOpen] = useState(false);

<Modal open={open} onClose={() => setOpen(false)} size="md">
	<ModalClose onClose={() => setOpen(false)} />
	<ModalHeader>
		<ModalTitle>Modal Title</ModalTitle>
	</ModalHeader>
	<ModalContent>
		<p>Modal content</p>
	</ModalContent>
	<ModalFooter>
		<Button onClick={() => setOpen(false)}>Close</Button>
	</ModalFooter>
</Modal>;
```

**Props:**

- `open`: boolean
- `onClose`: () => void
- `size`: 'sm' | 'md' | 'lg' | 'xl'

### Input & Textarea

Form input components with validation states and glassmorphism variants.

```tsx
import { Input, Textarea } from './ui';

// Basic input
<Input
  label="Email"
  placeholder="Enter your email"
  type="email"
/>

// Glass variant
<Input
  variant="glass"
  label="Username"
  placeholder="Enter username"
/>

// With error
<Input
  label="Password"
  type="password"
  error="Password is required"
/>

// Textarea
<Textarea
  label="Message"
  placeholder="Enter your message"
  rows={4}
/>
```

**Props:**

- `label`: string
- `error`: string
- `helperText`: string
- `variant`: 'default' | 'glass'
- All standard input/textarea HTML attributes

## Theme System

The component library uses CSS custom properties for theming with automatic dark/light mode support.

### Using the Theme Hook

```tsx
import { useTheme } from "../hooks/useTheme";

function MyComponent() {
	const { theme, toggleTheme, setTheme } = useTheme();

	return (
		<Button onClick={toggleTheme}>
			Switch to {theme === "light" ? "dark" : "light"} mode
		</Button>
	);
}
```

### Theme Colors

The theme system provides semantic color tokens:

- `--color-primary`: Primary brand color
- `--color-secondary`: Secondary color
- `--color-accent`: Accent color
- `--color-bg-primary`: Primary background
- `--color-bg-secondary`: Secondary background
- `--color-text-primary`: Primary text
- `--color-text-secondary`: Secondary text
- `--color-border`: Border color

## Glassmorphism Effects

Three glassmorphism utility classes are available:

```css
.glass        /* Standard glass effect */
/* Standard glass effect */
.glass-strong /* Enhanced glass effect */
.glass-subtle; /* Subtle glass effect */
```

## Animation Presets

Pre-built animation variants for common use cases:

```tsx
import { pageVariants, staggerContainer, staggerItem, fadeIn } from '../utils/animations';

// Page transitions
<motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
  Content
</motion.div>

// Staggered list animations
<motion.div variants={staggerContainer} initial="initial" animate="animate">
  {items.map(item => (
    <motion.div key={item.id} variants={staggerItem}>
      {item.content}
    </motion.div>
  ))}
</motion.div>
```

## Accessibility

All components include:

- Proper ARIA labels and roles
- Keyboard navigation support
- Focus management
- Screen reader compatibility
- Reduced motion support

## Testing

Components are tested with Vitest and React Testing Library:

```bash
npm run test        # Run tests in watch mode
npm run test:run    # Run tests once
```

## Browser Support

- Chrome/Edge 88+
- Firefox 78+
- Safari 14+

Glassmorphism effects require backdrop-filter support. Fallbacks are provided for older browsers.
