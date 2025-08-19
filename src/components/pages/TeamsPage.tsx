import { useData, useServiceLoading, useServiceError } from "../../store";

function TeamsPage() {
	const { teams } = useData();
	const loading = useServiceLoading("teams");
	const error = useServiceError("teams");

	const openTeams = () => {
		window.open("https://teams.microsoft.com", "_blank");
	};

	const refreshTeams = () => {
		window.location.reload();
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 p-8">
			<div className="max-w-5xl mx-auto">
				<a
					href="/"
					className="inline-block mb-8 px-6 py-3 bg-white/20 backdrop-blur-lg text-white rounded-xl hover:bg-white/30 transition-all duration-300 border border-white/30 font-semibold"
				>
					← Back to Dashboard
				</a>

				<h1 className="text-4xl font-bold text-white mb-8 drop-shadow-lg">
					💬 Microsoft Teams
				</h1>

				{/* Quick Actions */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mb-8">
					<h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
					<div className="flex gap-4">
						<button
							onClick={openTeams}
							className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors duration-300 flex items-center gap-2"
						>
							🔗 Open Microsoft Teams
						</button>
						<button
							onClick={refreshTeams}
							className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold transition-colors duration-300 flex items-center gap-2"
						>
							🔄 Refresh Data
						</button>
					</div>
				</div>

				{/* Teams Overview */}
				<div className="grid gap-8 md:grid-cols-2">
					{/* Message Count */}
					<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
						<div className="flex items-center mb-6">
							<div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mr-4">
								<span className="text-2xl">💬</span>
							</div>
							<div>
								<h2 className="text-2xl font-bold text-white">
									Unread Messages
								</h2>
								<p className="text-white/70">Teams conversations</p>
							</div>
						</div>

						{loading && (
							<div className="animate-pulse mb-6">
								<div className="h-12 bg-white/20 rounded mb-2"></div>
								<div className="h-4 bg-white/20 rounded"></div>
							</div>
						)}

						{error && (
							<div className="mb-6">
								<p className="text-red-300 text-sm">{error}</p>
							</div>
						)}

						{!loading && !error && (
							<div className="text-center mb-6">
								<div className="text-5xl font-bold text-white mb-2">
									{teams.messageCount}
								</div>
								<p className="text-white/80 text-lg">
									New messages and mentions
								</p>
							</div>
						)}
					</div>

					{/* Teams Status */}
					<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
						<div className="flex items-center mb-6">
							<div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center mr-4">
								<span className="text-2xl">👥</span>
							</div>
							<div>
								<h2 className="text-2xl font-bold text-white">Teams Status</h2>
								<p className="text-white/70">Connection status</p>
							</div>
						</div>

						<div className="text-center">
							<div className="flex items-center justify-center gap-3 mb-4">
								<div
									className={`w-4 h-4 rounded-full ${
										error ? "bg-red-400" : "bg-green-400"
									}`}
								></div>
								<span className="text-xl font-semibold text-white">
									{error ? "Disconnected" : "Connected"}
								</span>
							</div>
							<p className="text-white/80">
								{error ? "Authentication required" : "Syncing messages"}
							</p>
						</div>
					</div>
				</div>

				{/* Teams Features */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mt-8">
					<h2 className="text-2xl font-bold text-white mb-6">
						🚀 Teams Integration Features
					</h2>

					<div className="grid gap-6 md:grid-cols-3">
						<div className="bg-blue-500/20 backdrop-blur-sm rounded-xl p-6 border border-blue-400/30">
							<div className="text-3xl mb-3">💬</div>
							<h3 className="text-lg font-semibold text-white mb-3">
								Message Tracking
							</h3>
							<p className="text-white/80 text-sm">
								Keep track of unread messages and mentions across all your Teams
								channels.
							</p>
						</div>

						<div className="bg-green-500/20 backdrop-blur-sm rounded-xl p-6 border border-green-400/30">
							<div className="text-3xl mb-3">👥</div>
							<h3 className="text-lg font-semibold text-white mb-3">
								Team Presence
							</h3>
							<p className="text-white/80 text-sm">
								Monitor your team's availability and presence status in
								real-time.
							</p>
						</div>

						<div className="bg-purple-500/20 backdrop-blur-sm rounded-xl p-6 border border-purple-400/30">
							<div className="text-3xl mb-3">🔗</div>
							<h3 className="text-lg font-semibold text-white mb-3">
								Quick Access
							</h3>
							<p className="text-white/80 text-sm">
								Jump directly to Teams app for full functionality and
								collaboration.
							</p>
						</div>
					</div>
				</div>

				{/* Authentication Help */}
				{error && (
					<div className="bg-orange-500/20 backdrop-blur-sm rounded-2xl p-8 border border-orange-400/30 mt-8">
						<h2 className="text-2xl font-bold text-white mb-4">
							🔐 Authentication Required
						</h2>

						<p className="text-white/80 mb-6">
							To see your Teams messages and data, you need to authenticate with
							Microsoft. Go back to the dashboard and click "Connect" on the
							Teams widget.
						</p>

						<a
							href="/"
							className="inline-block px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold transition-colors duration-300"
						>
							Back to Dashboard
						</a>
					</div>
				)}
			</div>
		</div>
	);
}

export default TeamsPage;
