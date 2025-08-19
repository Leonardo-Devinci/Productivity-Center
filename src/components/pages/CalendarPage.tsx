import { useData, useServiceLoading, useServiceError } from "../../store";

function CalendarPage() {
	const { calendar } = useData();
	const loading = useServiceLoading("calendar");
	const error = useServiceError("calendar");

	const openGoogleCalendar = () => {
		window.open("https://calendar.google.com", "_blank");
	};

	const formatEventTime = (event: any) => {
		const start = new Date(event.start.dateTime);
		const end = new Date(event.end.dateTime);

		return `${start.toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		})} - ${end.toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		})}`;
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-500 via-cyan-500 to-teal-500 p-8">
			<div className="max-w-5xl mx-auto">
				<a
					href="/"
					className="inline-block mb-8 px-6 py-3 bg-white/20 backdrop-blur-lg text-white rounded-xl hover:bg-white/30 transition-all duration-300 border border-white/30 font-semibold"
				>
					← Back to Dashboard
				</a>

				<h1 className="text-4xl font-bold text-white mb-8 drop-shadow-lg">
					📅 Calendar
				</h1>

				{/* Quick Actions */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mb-8">
					<h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
					<button
						onClick={openGoogleCalendar}
						className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors duration-300 flex items-center gap-2"
					>
						🔗 Open Google Calendar
					</button>
				</div>

				{/* Today's Events */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
					<h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
						📅 Today's Events
					</h2>

					{loading && (
						<div className="space-y-4">
							{[...Array(3)].map((_, i) => (
								<div key={i} className="animate-pulse">
									<div className="h-20 bg-white/20 rounded-lg"></div>
								</div>
							))}
						</div>
					)}

					{error && (
						<div className="text-center py-8">
							<p className="text-red-300 mb-4">{error}</p>
							<button
								onClick={() => window.location.reload()}
								className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
							>
								Try Again
							</button>
						</div>
					)}

					{!loading && !error && calendar.events.length === 0 && (
						<div className="text-center py-8">
							<div className="text-6xl mb-4">📅</div>
							<p className="text-white/70 text-lg">
								No events scheduled for today
							</p>
						</div>
					)}

					{!loading && !error && calendar.events.length > 0 && (
						<div className="space-y-4">
							{calendar.events.map((event: unknown) => (
								<div
									key={event.id}
									className="bg-emerald-500/20 backdrop-blur-sm rounded-xl p-6 border-l-4 border-emerald-400"
								>
									<h3 className="text-xl font-semibold text-white mb-2">
										{event.summary}
									</h3>
									<div className="flex items-center gap-4 text-white/80">
										<div className="flex items-center gap-2">
											<span>🕐</span>
											{formatEventTime(event)}
										</div>
										{event.location && (
											<div className="flex items-center gap-2">
												<span>📍</span>
												{event.location}
											</div>
										)}
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

export default CalendarPage;
