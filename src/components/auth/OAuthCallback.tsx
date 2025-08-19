import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface OAuthCallbackProps {
	service: string;
}

export function OAuthCallback({ service }: OAuthCallbackProps) {
	const navigate = useNavigate();
	const [status, setStatus] = useState<"processing" | "success" | "error">(
		"processing"
	);
	const [message, setMessage] = useState("");

	useEffect(() => {
		const handleCallback = async () => {
			try {
				const currentUrl = window.location.href;
				const urlParams = new URLSearchParams(window.location.search);
				const error = urlParams.get("error");
				const code = urlParams.get("code");

				if (error) {
					setStatus("error");
					setMessage(`Authentication failed: ${error}`);

					// Send error message to parent window if this is a popup
					if (window.opener) {
						window.opener.postMessage(
							{
								type: `${service.toUpperCase()}_AUTH_ERROR`,
								error: error,
							},
							window.location.origin
						);
						window.close();
					} else {
						setTimeout(
							() => navigate("/?error=" + encodeURIComponent(error)),
							2000
						);
					}
					return;
				}

				if (code) {
					setStatus("success");
					setMessage(`Successfully connected to ${service}`);

					// Send success message to parent window if this is a popup
					if (window.opener) {
						window.opener.postMessage(
							{
								type: `${service.toUpperCase()}_AUTH_SUCCESS`,
								url: currentUrl,
							},
							window.location.origin
						);
						window.close();
					} else {
						setTimeout(
							() =>
								navigate(
									"/?success=" + encodeURIComponent(`${service} connected`)
								),
							2000
						);
					}
				} else {
					setStatus("error");
					setMessage("No authorization code received");

					if (window.opener) {
						window.opener.postMessage(
							{
								type: `${service.toUpperCase()}_AUTH_ERROR`,
								error: "No authorization code received",
							},
							window.location.origin
						);
						window.close();
					} else {
						setTimeout(() => navigate("/"), 2000);
					}
				}
			} catch (error) {
				setStatus("error");
				setMessage(
					`Authentication failed: ${
						error instanceof Error ? error.message : "Unknown error"
					}`
				);

				if (window.opener) {
					window.opener.postMessage(
						{
							type: `${service.toUpperCase()}_AUTH_ERROR`,
							error: error instanceof Error ? error.message : "Unknown error",
						},
						window.location.origin
					);
					window.close();
				} else {
					setTimeout(
						() =>
							navigate(
								"/?error=" + encodeURIComponent("Authentication failed")
							),
						2000
					);
				}
			}
		};

		handleCallback();
	}, [service, navigate]);

	const getStatusIcon = () => {
		switch (status) {
			case "processing":
				return (
					<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
				);
			case "success":
				return <div className="text-6xl mb-4">✅</div>;
			case "error":
				return <div className="text-6xl mb-4">❌</div>;
		}
	};

	const getStatusColor = () => {
		switch (status) {
			case "processing":
				return "from-blue-50 via-white to-purple-50";
			case "success":
				return "from-green-50 via-white to-blue-50";
			case "error":
				return "from-red-50 via-white to-orange-50";
		}
	};

	return (
		<div
			className={`min-h-screen flex items-center justify-center bg-gradient-to-br ${getStatusColor()}`}
		>
			<div className="text-center max-w-md mx-auto p-8">
				{getStatusIcon()}
				<h2 className="text-2xl font-bold text-gray-800 mb-4 capitalize">
					{status === "processing"
						? `Connecting to ${service}...`
						: status === "success"
						? "Connection Successful!"
						: "Connection Failed"}
				</h2>
				<p className="text-gray-600 mb-6">
					{message ||
						(status === "processing"
							? "Please wait while we complete the authentication process."
							: "")}
				</p>
				{status !== "processing" && !window.opener && (
					<p className="text-sm text-gray-500">
						Redirecting you back to the dashboard...
					</p>
				)}
			</div>
		</div>
	);
}
