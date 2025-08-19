# Error Handling System

This document describes the comprehensive error handling system implemented for the Personal Productivity Dashboard.

## Overview

The error handling system provides:

- **Error Boundaries**: Graceful error recovery for React components
- **Toast Notifications**: User-friendly error messages and feedback
- **Retry Mechanisms**: Automatic retry with exponential backoff
- **Error Logging**: Comprehensive error tracking and debugging
- **Circuit Breaker**: Protection against cascading failures

## Components

### 1. Error Boundaries

#### ErrorBoundary

General-purpose error boundary for catching and handling React component errors.

```tsx
import { ErrorBoundary } from "../components/ErrorBoundary";

<ErrorBoundary onError={(error, errorInfo) => console.log(error)}>
	<YourComponent />
</ErrorBoundary>;
```

**Features:**

- Catches JavaScript errors in component tree
- Shows user-friendly error UI
- Provides retry functionality
- Logs errors automatically
- Shows error details in development mode

#### WidgetErrorBoundary

Specialized error boundary for dashboard widgets.

```tsx
import { WidgetErrorBoundary } from "../components/WidgetErrorBoundary";

<WidgetErrorBoundary
	widgetId="calendar-widget"
	widgetTitle="Calendar"
	onRetry={() => refetchData()}
>
	<CalendarWidget />
</WidgetErrorBoundary>;
```

**Features:**

- Widget-specific error handling
- Updates app state with error information
- Provides widget-level retry functionality
- Maintains widget layout during errors

### 2. Toast Notification System

#### Toast Manager

Centralized toast notification management.

```tsx
import { useToastManager } from "../hooks/useToastManager";

const { success, error, warning, info, apiError, networkError } =
	useToastManager();

// Basic toasts
success("Success!", "Operation completed successfully");
error("Error!", "Something went wrong");

// API-specific toasts with retry
apiError("ServiceName", error, true, () => retryOperation());
networkError("ServiceName", () => retryOperation());
```

**Toast Types:**

- `success`: Green toast for successful operations
- `error`: Red toast for errors
- `warning`: Yellow toast for warnings
- `info`: Blue toast for information
- `apiError`: Specialized API error handling
- `networkError`: Network-specific error handling
- `authError`: Authentication error handling
- `rateLimitError`: Rate limit error handling

### 3. Retry Manager

#### Exponential Backoff Retry

Automatic retry with configurable backoff strategy.

```tsx
import { RetryManager } from "../utils/retryManager";

// Basic retry
const result = await RetryManager.withRetry(() => apiCall(), {
	maxRetries: 3,
	baseDelay: 1000,
});

// Create retryable function
const retryableAPICall = RetryManager.createRetryableFunction(apiCall, {
	maxRetries: 3,
	baseDelay: 1000,
});
```

**Configuration Options:**

- `maxRetries`: Maximum number of retry attempts
- `baseDelay`: Base delay in milliseconds
- `maxDelay`: Maximum delay cap
- `backoffFactor`: Exponential backoff multiplier
- `jitter`: Add randomness to prevent thundering herd

#### Circuit Breaker

Prevents cascading failures by temporarily blocking calls to failing services.

```tsx
const circuitBreakerCall = RetryManager.createCircuitBreaker(apiCall, {
	failureThreshold: 5,
	resetTimeout: 60000,
	monitoringPeriod: 60000,
});
```

### 4. Error Logger

#### Comprehensive Error Tracking

Centralized error logging with filtering and statistics.

```tsx
import { errorLogger } from "../utils/errorLogger";

// Log different types of errors
errorLogger.error("Error message", error, { service: "api" }, ["tag1"]);
errorLogger.apiError("ServiceName", error, "/api/endpoint");
errorLogger.componentError("ComponentName", error, props, state);

// Retrieve and filter logs
const logs = errorLogger.getLogs({ level: "error", service: "api" });
const stats = errorLogger.getStats();
```

**Features:**

- Multiple log levels (error, warning, info)
- Context enrichment (service, component, user info)
- Filtering and search capabilities
- Statistics and analytics
- Local storage persistence
- Remote logging support

### 5. Error Handling Hook

#### useErrorHandling

Comprehensive error handling hook that integrates all error handling components.

```tsx
import { useErrorHandling } from "../hooks/useErrorHandling";

const {
	handleAPIError,
	handleComponentError,
	handleNetworkError,
	showSuccess,
	createServiceErrorHandler,
} = useErrorHandling();

// Handle API errors with automatic toast and logging
handleAPIError(error, "serviceName", {}, onRetry, onReauth);

// Create service-specific error handler
const serviceErrorHandler = createServiceErrorHandler(
	"serviceName",
	() => retryOperation(),
	() => reauthenticate()
);
```

## Usage Patterns

### 1. API Service Integration

```tsx
class TodoistService extends BaseAPIService {
	async fetchTasks(): Promise<Task[]> {
		try {
			const response = await this.makeRequest("/tasks");
			return await response.json();
		} catch (error) {
			// Error is automatically handled by BaseAPIService
			// with retry logic and offline queue
			throw error;
		}
	}
}

// In component
const errorHandling = useErrorHandling();

const fetchTasks = async () => {
	try {
		const tasks = await todoistService.fetchTasks();
		setTasks(tasks);
	} catch (error) {
		errorHandling.handleAPIError(
			error,
			"Todoist",
			{},
			() => fetchTasks(), // Retry
			() => reauthenticate() // Reauth
		);
	}
};
```

### 2. Component Error Handling

```tsx
const MyComponent = () => {
	const errorHandling = useErrorHandling();

	const handleOperation = async () => {
		try {
			await riskyOperation();
			errorHandling.showSuccess("Success!", "Operation completed");
		} catch (error) {
			errorHandling.handleComponentError(
				error,
				"MyComponent",
				{},
				{
					/* component props */
				},
				{
					/* component state */
				}
			);
		}
	};

	return (
		<ErrorBoundary>
			<div>
				<button onClick={handleOperation}>Risky Operation</button>
			</div>
		</ErrorBoundary>
	);
};
```

### 3. Widget Implementation

```tsx
const CalendarWidget = () => {
	const [events, setEvents] = useState([]);
	const errorHandling = useErrorHandling();

	const fetchEvents = async () => {
		try {
			const events = await calendarService.fetchEvents();
			setEvents(events);
		} catch (error) {
			errorHandling.handleAPIError(error, "Calendar", {}, fetchEvents);
		}
	};

	return (
		<WidgetErrorBoundary
			widgetId="calendar"
			widgetTitle="Calendar"
			onRetry={fetchEvents}
		>
			<div>
				{events.map((event) => (
					<div key={event.id}>{event.title}</div>
				))}
			</div>
		</WidgetErrorBoundary>
	);
};
```

## Error Types

### API Errors

- `APIError`: Generic API error
- `AuthenticationError`: Authentication/authorization failures
- `NetworkError`: Network connectivity issues
- `RateLimitError`: Rate limiting errors
- `ServiceUnavailableError`: Service downtime

### Component Errors

- JavaScript runtime errors
- React rendering errors
- Async operation failures

### System Errors

- Storage quota exceeded
- Permission denied
- Resource not found

## Configuration

### Environment Variables

```env
VITE_ERROR_LOGGING_ENDPOINT=https://api.example.com/errors
VITE_ENABLE_ERROR_REPORTING=true
```

### Error Logger Configuration

```tsx
const errorLogger = new ErrorLogger({
	maxLogs: 100,
	enableConsoleLogging: true,
	enableLocalStorage: true,
	enableRemoteLogging: process.env.NODE_ENV === "production",
	remoteEndpoint: process.env.VITE_ERROR_LOGGING_ENDPOINT,
});
```

## Best Practices

### 1. Error Boundary Placement

- Place error boundaries at strategic points in component tree
- Use specific error boundaries for critical components
- Provide meaningful fallback UI

### 2. Error Messages

- Use clear, user-friendly error messages
- Provide actionable recovery suggestions
- Avoid technical jargon in user-facing messages

### 3. Retry Logic

- Use exponential backoff for retries
- Limit retry attempts to prevent infinite loops
- Respect rate limiting headers

### 4. Logging

- Include relevant context in error logs
- Use appropriate log levels
- Avoid logging sensitive information

### 5. User Experience

- Show loading states during retry attempts
- Provide clear feedback on error resolution
- Allow users to manually retry operations

## Testing

The error handling system includes comprehensive tests:

- Unit tests for individual components
- Integration tests for error flows
- End-to-end tests for user scenarios

Run tests with:

```bash
npm test src/test/errorHandling.test.tsx
npm test src/test/retryManager.test.ts
npm test src/test/errorLogger.test.ts
```

## Monitoring and Analytics

### Error Statistics

```tsx
const stats = errorLogger.getStats();
console.log({
	total: stats.total,
	byLevel: stats.byLevel,
	byService: stats.byService,
	recentErrors: stats.recentErrors,
});
```

### Error Filtering

```tsx
// Get recent API errors
const apiErrors = errorLogger.getLogs({
	level: "error",
	tags: ["api"],
	since: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
});
```

## Troubleshooting

### Common Issues

1. **Toasts not appearing**: Check ToastContainer is rendered in app root
2. **Retries not working**: Verify error types are correctly identified as retryable
3. **Logs not persisting**: Check localStorage availability and quota
4. **Circuit breaker not opening**: Verify failure threshold configuration

### Debug Mode

Enable debug logging in development:

```tsx
localStorage.setItem("debug", "error-handling");
```

This comprehensive error handling system ensures robust error management throughout the application, providing excellent user experience even when things go wrong.
