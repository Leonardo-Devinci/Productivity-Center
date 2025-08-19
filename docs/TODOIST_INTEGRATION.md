# Todoist Integration

This document describes the Todoist integration implementation for the Personal Productivity Dashboard.

## Overview

The Todoist integration provides:

- OAuth 2.0 authentication with PKCE flow
- Secure token storage with encryption
- Today's tasks fetching and display
- Task completion functionality
- Error handling and retry logic
- Responsive widget component

## Components

### TodoistService

The `TodoistService` class handles all API interactions with Todoist:

```typescript
import { TodoistService } from "../services/TodoistService";

const todoistService = new TodoistService(
	"your-client-id",
	"http://localhost:3000/auth/callback/todoist"
);
```

**Key Methods:**

- `authenticate()` - Start OAuth 2.0 flow
- `fetchData()` - Get today's tasks and statistics
- `completeTask(taskId)` - Mark a task as completed
- `isAuthenticated()` - Check authentication status
- `signOut()` - Clear stored tokens

### TodoistWidget

The `TodoistWidget` component provides a complete UI for displaying and interacting with Todoist tasks:

```tsx
import { TodoistWidget } from "../components/widgets/TodoistWidget";

<TodoistWidget
	onTaskClick={(taskId) => console.log("Task clicked:", taskId)}
	onNavigate={() => console.log("Navigate to full view")}
/>;
```

**Features:**

- Displays today's tasks with priority indicators
- Shows due times and completion status
- Handles task completion with optimistic updates
- Provides authentication prompts
- Shows loading and error states
- Responsive design with glassmorphism effects

## Setup

### 1. Environment Configuration

Create a `.env` file with your Todoist API credentials:

```env
VITE_TODOIST_CLIENT_ID=your-todoist-client-id
```

### 2. Service Registration

The service is automatically registered when you initialize services:

```typescript
import { initializeServices } from "../services/serviceInitialization";

await initializeServices();
```

### 3. OAuth Callback Route

Ensure your routing includes the OAuth callback route:

```tsx
import { Routes, Route } from "react-router-dom";
import { OAuthCallback } from "../components/auth/OAuthCallback";

<Routes>
	<Route
		path="/auth/callback/todoist"
		element={<OAuthCallback service="todoist" />}
	/>
</Routes>;
```

## Authentication Flow

1. User clicks "Connect Account" in the widget
2. Service opens popup window with Todoist OAuth URL
3. User authenticates with Todoist
4. Todoist redirects to callback URL with authorization code
5. Callback page posts message to parent window
6. Service exchanges code for access token using PKCE
7. Token is encrypted and stored in localStorage
8. Widget updates to show authenticated state

## API Integration

### Todoist REST API v2

The integration uses the official Todoist REST API v2:

- **Base URL:** `https://api.todoist.com/rest/v2`
- **Authentication:** OAuth 2.0 with Bearer tokens
- **Scopes:** `data:read`, `data:read_write`

### Key Endpoints

- `GET /tasks` - Fetch all tasks
- `POST /tasks/{id}/close` - Complete a task
- `GET /tasks/{id}` - Get task details

## Data Models

### Task Interface

```typescript
interface Task {
	id: string;
	content: string;
	due?: {
		date: string;
		datetime?: string;
		string: string;
	};
	priority: number;
	completed: boolean;
}
```

### Service Data

```typescript
interface TodoistServiceData {
	tasks: Task[];
	totalCount: number;
	completedToday: number;
}
```

## Error Handling

The integration handles various error scenarios:

### Authentication Errors

- Expired tokens → Automatic refresh attempt
- Invalid credentials → Re-authentication prompt
- OAuth cancellation → User-friendly message

### API Errors

- Rate limiting → Exponential backoff retry
- Network errors → Connection status display
- Service unavailable → Retry with delay

### UI Error States

- Connection errors show retry button
- Loading states with spinners
- Empty states for no tasks
- Graceful degradation for offline use

## Security

### Token Storage

- Access tokens encrypted using Web Crypto API
- AES-GCM encryption with random IV
- Master key stored in sessionStorage
- Automatic token cleanup on expiration

### OAuth Security

- PKCE (Proof Key for Code Exchange) flow
- State parameter for CSRF protection
- Secure popup-based authentication
- Origin validation for callback messages

## Testing

The integration includes comprehensive tests:

### TodoistService Tests

- OAuth authentication flow
- API request/response handling
- Error scenarios and recovery
- Token management operations

### TodoistWidget Tests

- Component rendering states
- User interactions
- Authentication flows
- Error handling
- Accessibility compliance

Run tests with:

```bash
npm test -- --run Todoist
```

## Usage Examples

### Basic Widget Usage

```tsx
import { TodoistWidget } from "../components/widgets/TodoistWidget";

function Dashboard() {
	return (
		<div className="grid grid-cols-2 gap-4">
			<TodoistWidget
				onTaskClick={(taskId) => {
					// Handle task click
					console.log("Task clicked:", taskId);
				}}
				onNavigate={() => {
					// Navigate to full Todoist view
					window.location.href = "/todoist";
				}}
			/>
		</div>
	);
}
```

### Manual Service Usage

```typescript
import { serviceRegistry } from "../services/ServiceRegistry";

// Get service instance
const todoistService = serviceRegistry.getService("todoist");

// Check authentication
const isAuth = await todoistService.isAuthenticated();

// Fetch data
if (isAuth) {
	const data = await serviceRegistry.fetchServiceData("todoist");
	console.log("Today's tasks:", data.tasks);
}

// Authenticate if needed
if (!isAuth) {
	const result = await todoistService.authenticate();
	if (result.success) {
		console.log("Authentication successful");
	}
}
```

### Error Handling

```typescript
try {
	const data = await serviceRegistry.fetchServiceData("todoist");
	// Handle successful data
} catch (error) {
	if (error.name === "AuthenticationError") {
		// Prompt for re-authentication
	} else if (error.name === "RateLimitError") {
		// Wait and retry
		setTimeout(() => retry(), error.retryAfter * 1000);
	} else {
		// Handle other errors
		console.error("Todoist error:", error);
	}
}
```

## Troubleshooting

### Common Issues

1. **Authentication popup blocked**

   - Ensure popups are allowed for your domain
   - Check browser popup blocker settings

2. **OAuth callback not working**

   - Verify redirect URI matches Todoist app settings
   - Check routing configuration includes callback route

3. **API requests failing**

   - Verify client ID is correct
   - Check network connectivity
   - Ensure tokens haven't expired

4. **Widget not loading tasks**
   - Check authentication status
   - Verify service is properly registered
   - Check browser console for errors

### Debug Mode

Enable debug logging by setting:

```typescript
localStorage.setItem("debug", "todoist:*");
```

This will log detailed information about:

- Authentication flows
- API requests/responses
- Token operations
- Error conditions

## Future Enhancements

Potential improvements for the Todoist integration:

1. **Enhanced Task Management**

   - Task creation and editing
   - Project and label support
   - Recurring task handling
   - Task comments and attachments

2. **Advanced Features**

   - Task filtering and search
   - Custom date ranges
   - Productivity analytics
   - Collaboration features

3. **Performance Optimizations**

   - Background sync
   - Offline task caching
   - Incremental updates
   - Request batching

4. **UI Improvements**
   - Drag-and-drop task reordering
   - Keyboard shortcuts
   - Custom themes
   - Mobile-optimized interface
