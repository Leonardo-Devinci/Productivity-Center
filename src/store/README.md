# State Management with Zustand

This directory contains the application's state management implementation using Zustand with TypeScript.

## Architecture

The store is organized into separate slices for better maintainability:

- **authSlice**: Manages authentication state for all services
- **dashboardSlice**: Handles dashboard configuration, widgets, layout, and theme
- **dataSlice**: Stores cached data from external services
- **uiSlice**: Manages UI state like loading states, errors, and modals

## Usage

### Basic Store Usage

```typescript
import { useAppStore } from "@/store";

function MyComponent() {
	// Get state
	const theme = useAppStore((state) => state.dashboard.theme);

	// Get actions
	const setTheme = useAppStore((state) => state.setTheme);

	return (
		<button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
			Toggle Theme
		</button>
	);
}
```

### Using Selector Hooks

For better performance and type safety, use the provided selector hooks:

```typescript
import { useTheme, useDashboardActions } from "@/store";

function ThemeToggle() {
	const theme = useTheme();
	const { setTheme } = useDashboardActions();

	return (
		<button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
			Current theme: {theme}
		</button>
	);
}
```

### Service-Specific Selectors

```typescript
import { useServiceAuth, useServiceLoading, useServiceError } from "@/store";

function TodoistWidget() {
	const authStatus = useServiceAuth("todoist");
	const isLoading = useServiceLoading("todoist");
	const error = useServiceError("todoist");

	if (authStatus !== "authenticated") {
		return <div>Please authenticate with Todoist</div>;
	}

	if (isLoading) {
		return <div>Loading tasks...</div>;
	}

	if (error) {
		return <div>Error: {error}</div>;
	}

	return <div>Todoist tasks will be displayed here</div>;
}
```

### Managing Widget State

```typescript
import { useVisibleWidgets, useDashboardActions } from "@/store";

function WidgetManager() {
	const visibleWidgets = useVisibleWidgets();
	const { toggleWidget } = useDashboardActions();

	return (
		<div>
			{visibleWidgets.map((widget) => (
				<div key={widget.id}>
					<h3>{widget.title}</h3>
					<button onClick={() => toggleWidget(widget.id, false)}>
						Hide Widget
					</button>
				</div>
			))}
		</div>
	);
}
```

### Working with Service Data

```typescript
import { useData, useDataActions } from "@/store";

function TodoistService() {
	const { todoist } = useData();
	const { setTodoistData } = useDataActions();

	const fetchTasks = async () => {
		try {
			// Fetch tasks from API
			const tasks = await todoistAPI.getTasks();
			setTodoistData(tasks);
		} catch (error) {
			console.error("Failed to fetch tasks:", error);
		}
	};

	return (
		<div>
			<button onClick={fetchTasks}>Refresh Tasks</button>
			<div>Last updated: {todoist.lastFetch?.toLocaleString()}</div>
			<div>Tasks: {todoist.tasks.length}</div>
		</div>
	);
}
```

## Persistence

The store automatically persists dashboard preferences (layout, theme, widget configuration) to localStorage. This includes:

- Widget visibility and positioning
- Theme preference (light/dark)
- Layout configuration
- Widget sizes and positions

The persistence is handled by the custom middleware in `persistence.ts` and only saves relevant UI preferences, not sensitive data or cached API responses.

## Testing

The store includes comprehensive tests covering all slices and their interactions. Run tests with:

```bash
npm run test:run src/store/__tests__/useAppStore.test.ts
```

## Type Safety

All store actions and state are fully typed with TypeScript. The store exports specific types for each slice and provides type-safe selector hooks for common use cases.
