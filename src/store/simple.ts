import { useState, useEffect } from "react";

// Enhanced data with connection status
const createDataStore = () => {
	const [data, setData] = useState({
		calendar: {
			events: [],
			connected: false,
			lastSync: null,
		},
		todoist: {
			tasks: [],
			connected: false,
			lastSync: null,
		},
		email: {
			gmail: 0,
			proton: 2, // Proton doesn't have API, so keep manual count
			connected: false,
			lastSync: null,
		},
		teams: {
			messageCount: 0,
			connected: false,
			lastSync: null,
		},
		untis: {
			schedule: [],
			connected: false,
			lastSync: null,
		},
	});

	const [loading, setLoading] = useState({});
	const [errors, setErrors] = useState({});

	// Function to connect to Gmail API
	const connectGmail = async () => {
		setLoading((prev) => ({ ...prev, gmail: true }));
		try {
			// This would be your actual Gmail API integration
			console.log("Connecting to Gmail API...");

			// For now, simulate API call
			await new Promise((resolve) => setTimeout(resolve, 1000));

			// Simulate getting unread count
			const unreadCount = Math.floor(Math.random() * 20) + 1;

			setData((prev) => ({
				...prev,
				email: {
					...prev.email,
					gmail: unreadCount,
					connected: true,
					lastSync: new Date().toISOString(),
				},
			}));

			setErrors((prev) => ({ ...prev, gmail: null }));
		} catch (error) {
			setErrors((prev) => ({ ...prev, gmail: "Failed to connect to Gmail" }));
		} finally {
			setLoading((prev) => ({ ...prev, gmail: false }));
		}
	};

	// Function to connect to Google Calendar API
	const connectCalendar = async () => {
		setLoading((prev) => ({ ...prev, calendar: true }));
		try {
			console.log("Connecting to Google Calendar API...");

			// Simulate API call
			await new Promise((resolve) => setTimeout(resolve, 1000));

			// Simulate getting today's events
			const mockEvents = [
				{
					id: "1",
					summary: "Team Meeting",
					start: { dateTime: new Date().toISOString() },
					end: { dateTime: new Date(Date.now() + 3600000).toISOString() },
					location: "Conference Room A",
				},
				{
					id: "2",
					summary: "Project Review",
					start: { dateTime: new Date(Date.now() + 18000000).toISOString() },
					end: { dateTime: new Date(Date.now() + 23400000).toISOString() },
					location: "Online",
				},
			];

			setData((prev) => ({
				...prev,
				calendar: {
					events: mockEvents,
					connected: true,
					lastSync: new Date().toISOString(),
				},
			}));

			setErrors((prev) => ({ ...prev, calendar: null }));
		} catch (error) {
			setErrors((prev) => ({
				...prev,
				calendar: "Failed to connect to Calendar",
			}));
		} finally {
			setLoading((prev) => ({ ...prev, calendar: false }));
		}
	};

	// Function to connect to Todoist API
	const connectTodoist = async () => {
		setLoading((prev) => ({ ...prev, todoist: true }));
		try {
			console.log("Connecting to Todoist API...");

			// Simulate API call
			await new Promise((resolve) => setTimeout(resolve, 1000));

			// Simulate getting tasks
			const mockTasks = [
				{
					id: "1",
					content: "Complete project proposal",
					priority: 4,
					due: { date: new Date().toISOString().split("T")[0] },
				},
				{
					id: "2",
					content: "Review code changes",
					priority: 3,
					due: {
						date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
					},
				},
				{
					id: "3",
					content: "Update documentation",
					priority: 2,
					due: {
						date: new Date(Date.now() + 172800000).toISOString().split("T")[0],
					},
				},
			];

			setData((prev) => ({
				...prev,
				todoist: {
					tasks: mockTasks,
					connected: true,
					lastSync: new Date().toISOString(),
				},
			}));

			setErrors((prev) => ({ ...prev, todoist: null }));
		} catch (error) {
			setErrors((prev) => ({
				...prev,
				todoist: "Failed to connect to Todoist",
			}));
		} finally {
			setLoading((prev) => ({ ...prev, todoist: false }));
		}
	};

	return {
		data,
		loading,
		errors,
		connectGmail,
		connectCalendar,
		connectTodoist,
	};
};

// Global store instance
let storeInstance = null;

// Hook to use the data store
export const useData = () => {
	if (!storeInstance) {
		storeInstance = createDataStore();
	}
	return storeInstance.data;
};

export const useServiceLoading = (service) => {
	if (!storeInstance) {
		storeInstance = createDataStore();
	}
	return storeInstance.loading[service] || false;
};

export const useServiceError = (service) => {
	if (!storeInstance) {
		storeInstance = createDataStore();
	}
	return storeInstance.errors[service];
};

// Hook to get connection functions
export const useServiceActions = () => {
	if (!storeInstance) {
		storeInstance = createDataStore();
	}
	return {
		connectGmail: storeInstance.connectGmail,
		connectCalendar: storeInstance.connectCalendar,
		connectTodoist: storeInstance.connectTodoist,
	};
};
