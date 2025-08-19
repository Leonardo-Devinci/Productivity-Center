import { useData, useServiceLoading, useServiceError } from "../../store";

function EmailPage() {
	const { email } = useData();
	const gmailLoading = useServiceLoading("gmail");
	const gmailError = useServiceError("gmail");

	const openGmail = () => {
		window.open("https://mail.google.com", "_blank");
	};

	const openProtonMail = () => {
		window.open("https://mail.proton.me", "_blank");
	};

	const refreshEmails = () => {
		window.location.reload();
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-cyan-500 via-blue-500 to-indigo-500 p-8">
			<div className="max-w-5xl mx-auto">
				<a
					href="/"
					className="inline-block mb-8 px-6 py-3 bg-white/20 backdrop-blur-lg text-white rounded-xl hover:bg-white/30 transition-all duration-300 border border-white/30 font-semibold"
				>
					← Back to Dashboard
				</a>

				<h1 className="text-4xl font-bold text-white mb-8 drop-shadow-lg">
					📧 Email
				</h1>

				{/* Quick Actions */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mb-8">
					<h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
					<button
						onClick={refreshEmails}
						className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors duration-300 flex items-center gap-2"
					>
						🔄 Refresh Counts
					</button>
				</div>

				{/* Email Accounts */}
				<div className="grid gap-8 md:grid-cols-2">
					{/* Gmail */}
					<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
						<div className="flex items-center mb-6">
							<div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center mr-4">
								<span className="text-2xl">📧</span>
							</div>
							<div>
								<h2 className="text-2xl font-bold text-white">Gmail</h2>
								<p className="text-white/70">Google Mail</p>
							</div>
						</div>

						{gmailLoading && (
							<div className="animate-pulse mb-6">
								<div className="h-8 bg-white/20 rounded mb-4"></div>
								<div className="h-10 bg-white/20 rounded"></div>
							</div>
						)}

						{gmailError && (
							<div className="mb-6">
								<p className="text-red-300 text-sm mb-2">{gmailError}</p>
							</div>
						)}

						{!gmailLoading && !gmailError && (
							<div className="text-center mb-6">
								<div className="text-5xl font-bold text-white mb-2">
									{email.gmail}
								</div>
								<p className="text-white/80 text-lg">Unread messages</p>
							</div>
						)}

						<button
							onClick={openGmail}
							className="w-full px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors duration-300"
						>
							Open Gmail
						</button>
					</div>

					{/* Proton Mail */}
					<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
						<div className="flex items-center mb-6">
							<div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center mr-4">
								<span className="text-2xl">🔒</span>
							</div>
							<div>
								<h2 className="text-2xl font-bold text-white">Proton Mail</h2>
								<p className="text-white/70">Secure Email</p>
							</div>
						</div>

						<div className="text-center mb-6">
							<div className="text-5xl font-bold text-white mb-2">
								{email.proton}
							</div>
							<p className="text-white/80 text-lg">Unread messages (manual)</p>
						</div>

						<button
							onClick={openProtonMail}
							className="w-full px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-xl font-semibold transition-colors duration-300"
						>
							Open Proton Mail
						</button>
					</div>
				</div>

				{/* Email Management Tips */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mt-8">
					<h2 className="text-2xl font-bold text-white mb-6">
						📋 Email Management Tips
					</h2>

					<div className="grid gap-6 md:grid-cols-2">
						<div className="bg-blue-500/20 backdrop-blur-sm rounded-xl p-6 border border-blue-400/30">
							<h3 className="text-lg font-semibold text-white mb-3">
								Gmail Integration
							</h3>
							<p className="text-white/80 text-sm">
								Your Gmail unread count is automatically synced through the
								Gmail API. Make sure you're authenticated to see real-time
								updates.
							</p>
						</div>

						<div className="bg-purple-500/20 backdrop-blur-sm rounded-xl p-6 border border-purple-400/30">
							<h3 className="text-lg font-semibold text-white mb-3">
								Proton Mail
							</h3>
							<p className="text-white/80 text-sm">
								Proton Mail doesn't provide a public API, so the count is
								manually managed. Update it through the dashboard widget when
								needed.
							</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default EmailPage;
