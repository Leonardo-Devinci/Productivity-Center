# Design Document

## Overview

The Personal Productivity Dashboard is architected as a modern React-based Progressive Web App that follows a modular, service-oriented design pattern. The application uses a component-driven architecture with clear separation of concerns between UI components, API services, state management, and authentication layers.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React Components] --> B[State Management]
        B --> C[API Service Layer]
        C --> D[Authentication Layer]
    end

    subgraph "External Services"
        E[Todoist API]
        F[Google Calendar API]
        G[Gmail API]
        H[Microsoft Teams API]
        I[Untis API]
        J[Proton Mail Manual]
    end

    subgraph "PWA Layer"
        K[Service Worker]
        L[Cache Management]
        M[Offline Support]
    end

    D --> E
    D --> F
    D --> G
    D --> H
    D --> I
    C --> J
    A --> K
    K --> L
    L --> M
```

### Technology Stack

- **Frontend Framework**: React 18 with functional components and hooks
- **Build Tool**: Vite for fast development and optimized builds
- **Styling**: Tailwind CSS with custom design system
- **Animations**: Framer Motion for smooth transitions and micro-interactions
- **State Management**: Zustand for lightweight, scalable state management
- **PWA**: Workbox for service worker generation and caching strategies
- **Authentication**: Custom OAuth 2.0 implementation with secure token storage
- **Encryption**: Web Crypto API for client-side token encryption

## Components and Interfaces

### Core Components

#### 1. Dashboard Layout Components

```typescript
// Main dashboard container with Bento Grid layout
interface DashboardProps {
	widgets: Widget[];
	onWidgetReorder: (widgets: Widget[]) => void;
	onWidgetToggle: (widgetId: string, visible: boolean) => void;
}

// Individual widget container with glassmorphism styling
interface WidgetProps {
	id: string;
	title: string;
	content: ReactNode;
	loading?: boolean;
	error?: string;
	onRefresh?: () => void;
}
```

#### 2. Service-Specific Widget Components

```typescript
// Todoist widget displaying today's tasks
interface TodoistWidgetProps {
	tasks: Task[];
	loading: boolean;
	error?: string;
	onTaskClick: (taskId: string) => void;
}

// Calendar widget showing today's events
interface CalendarWidgetProps {
	events: CalendarEvent[];
	loading: boolean;
	error?: string;
	onEventClick: (eventId: string) => void;
}

// Email widget with Gmail and Proton Mail counts
interface EmailWidgetProps {
	gmailCount: number;
	protonCount: number;
	loading: boolean;
	onManualProtonUpdate: (count: number) => void;
}
```

#### 3. Navigation Components

```typescript
// Responsive navigation with sidebar/bottom bar variants
interface NavigationProps {
	currentPage: string;
	onNavigate: (page: string) => void;
	isMobile: boolean;
}

// Navigation item with active state and animations
interface NavItemProps {
	label: string;
	icon: ReactNode;
	active: boolean;
	onClick: () => void;
}
```

### API Service Layer

#### Service Interface Pattern

```typescript
interface APIService {
	authenticate(): Promise<AuthResult>;
	refreshToken(): Promise<string>;
	fetchData(): Promise<ServiceData>;
	isAuthenticated(): boolean;
}

// Todoist service implementation
class TodoistService implements APIService {
	private baseURL = "https://api.todoist.com/rest/v2";
	private tokenManager: TokenManager;

	async fetchTasks(): Promise<Task[]>;
	async authenticate(): Promise<AuthResult>;
}

// Google Calendar service implementation
class GoogleCalendarService implements APIService {
	private baseURL = "https://www.googleapis.com/calendar/v3";
	private tokenManager: TokenManager;

	async fetchEvents(date: string): Promise<CalendarEvent[]>;
	async authenticate(): Promise<AuthResult>;
}
```

#### Authentication & Token Management

```typescript
interface TokenManager {
	storeToken(service: string, token: EncryptedToken): Promise<void>;
	getToken(service: string): Promise<string | null>;
	refreshToken(service: string): Promise<string>;
	clearTokens(): Promise<void>;
}

interface EncryptedToken {
	encrypted: string;
	iv: string;
	service: string;
	expiresAt: number;
}
```

## Data Models

### Core Data Types

```typescript
// Widget configuration and state
interface Widget {
	id: string;
	type: WidgetType;
	title: string;
	visible: boolean;
	position: { x: number; y: number };
	size: { width: number; height: number };
	refreshInterval?: number;
}

// Task data from Todoist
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

// Calendar event data
interface CalendarEvent {
	id: string;
	summary: string;
	start: {
		dateTime: string;
		timeZone: string;
	};
	end: {
		dateTime: string;
		timeZone: string;
	};
	location?: string;
}

// Daily briefing data aggregation
interface BriefingData {
	tasks: Task[];
	events: CalendarEvent[];
	emailCounts: {
		gmail: number;
		proton: number;
	};
	teamsMessages: number;
	classSchedule: ClassItem[];
	generatedAt: Date;
}
```

### State Management Schema

```typescript
interface AppState {
	// Authentication state
	auth: {
		services: Record<string, AuthStatus>;
		isInitialized: boolean;
	};

	// Dashboard configuration
	dashboard: {
		widgets: Widget[];
		layout: LayoutConfig;
		theme: "light" | "dark";
	};

	// Service data cache
	data: {
		todoist: { tasks: Task[]; lastFetch: Date };
		calendar: { events: CalendarEvent[]; lastFetch: Date };
		email: { gmail: number; proton: number; lastFetch: Date };
		teams: { messageCount: number; lastFetch: Date };
		untis: { schedule: ClassItem[]; lastFetch: Date };
	};

	// UI state
	ui: {
		loading: Record<string, boolean>;
		errors: Record<string, string>;
		briefingModal: {
			open: boolean;
			content: string;
			isPlaying: boolean;
		};
	};
}
```

## Error Handling

### Error Classification and Handling Strategy

#### 1. Authentication Errors

```typescript
enum AuthErrorType {
	TOKEN_EXPIRED = "token_expired",
	INVALID_CREDENTIALS = "invalid_credentials",
	NETWORK_ERROR = "network_error",
	OAUTH_CANCELLED = "oauth_cancelled",
}

interface AuthErrorHandler {
	handleError(error: AuthErrorType, service: string): Promise<void>;
	showReauthPrompt(service: string): void;
	clearInvalidTokens(service: string): Promise<void>;
}
```

#### 2. API Errors

```typescript
interface APIErrorHandler {
	handleRateLimit(service: string, retryAfter: number): Promise<void>;
	handleServiceUnavailable(service: string): void;
	handleNetworkError(service: string): void;
	showFallbackContent(service: string): void;
}
```

#### 3. PWA and Offline Errors

```typescript
interface OfflineHandler {
	detectOnlineStatus(): boolean;
	showOfflineIndicator(): void;
	queueFailedRequests(request: APIRequest): void;
	retryQueuedRequests(): Promise<void>;
}
```

## Testing Strategy

### Testing Pyramid Approach

#### 1. Unit Tests (70%)

- **Component Testing**: Test individual React components in isolation
- **Service Testing**: Test API service classes and authentication logic
- **Utility Testing**: Test encryption, token management, and data transformation utilities
- **Hook Testing**: Test custom React hooks for state management and API calls

#### 2. Integration Tests (20%)

- **API Integration**: Test OAuth flows and API service integrations
- **State Management**: Test Zustand store interactions and data flow
- **Component Integration**: Test component interactions and data passing
- **PWA Features**: Test service worker functionality and offline capabilities

#### 3. End-to-End Tests (10%)

- **User Workflows**: Test complete user journeys from authentication to dashboard usage
- **Cross-Browser**: Test PWA installation and functionality across browsers
- **Responsive Design**: Test layout and functionality across device sizes
- **Performance**: Test loading times and animation smoothness

### Testing Tools and Framework

```typescript
// Testing stack configuration
interface TestingConfig {
	unitTests: {
		framework: "Vitest";
		renderer: "@testing-library/react";
		mocking: "vi.mock";
	};

	integrationTests: {
		framework: "Vitest";
		apiMocking: "MSW (Mock Service Worker)";
		stateManagement: "Zustand test utilities";
	};

	e2eTests: {
		framework: "Playwright";
		browsers: ["chromium", "firefox", "webkit"];
		devices: ["desktop", "tablet", "mobile"];
	};
}
```

### Test Coverage Requirements

- **Minimum Coverage**: 80% overall code coverage
- **Critical Paths**: 95% coverage for authentication and data security
- **Component Coverage**: 85% coverage for UI components
- **Service Coverage**: 90% coverage for API services and error handling

## PWA Implementation Details

### Service Worker Strategy

```typescript
// Workbox configuration for caching strategies
interface CacheStrategy {
	// Cache API responses with network-first strategy
	apiCache: {
		strategy: "NetworkFirst";
		cacheName: "api-cache";
		maxEntries: 100;
		maxAgeSeconds: 3600; // 1 hour
	};

	// Cache static assets with cache-first strategy
	staticCache: {
		strategy: "CacheFirst";
		cacheName: "static-cache";
		maxAgeSeconds: 86400; // 24 hours
	};

	// Cache dashboard data for offline access
	dataCache: {
		strategy: "StaleWhileRevalidate";
		cacheName: "dashboard-data";
		maxEntries: 50;
	};
}
```

### Offline Functionality

- **Cached Data Display**: Show last fetched data when offline
- **Offline Indicators**: Visual indicators for offline status
- **Background Sync**: Queue failed requests for retry when online
- **Critical Path Caching**: Ensure core dashboard functionality works offline

## Security Considerations

### Client-Side Security Measures

```typescript
interface SecurityConfig {
	tokenEncryption: {
		algorithm: "AES-GCM";
		keyDerivation: "PBKDF2";
		iterations: 100000;
	};

	storage: {
		tokenStorage: "localStorage with encryption";
		keyStorage: "sessionStorage";
		clearOnClose: false;
	};

	apiSecurity: {
		httpsOnly: true;
		corsHandling: "proxy for development";
		tokenRefresh: "automatic with retry logic";
	};
}
```

### OAuth 2.0 Implementation

- **PKCE Flow**: Use Proof Key for Code Exchange for enhanced security
- **State Parameter**: Implement CSRF protection with random state values
- **Token Rotation**: Automatic refresh token rotation where supported
- **Scope Limitation**: Request minimal required scopes for each service

## Performance Optimization

### Loading and Rendering Strategy

- **Code Splitting**: Lazy load service-specific components and pages
- **Virtual Scrolling**: Implement for large task/event lists
- **Memoization**: Use React.memo and useMemo for expensive computations
- **Bundle Optimization**: Tree shaking and dynamic imports

### Animation Performance

- **GPU Acceleration**: Use transform and opacity for animations
- **Reduced Motion**: Respect user's motion preferences
- **Animation Queuing**: Prevent animation conflicts and janky transitions
- **Performance Monitoring**: Track animation frame rates and optimize accordingly
