import { useState, useEffect } from "react";
import { useData, useServiceLoading, useServiceError } from "../../store";

function UntisPage() {
	const { untis } = useData();
	const loading = useServiceLoading("untis");
	const error = useServiceError("untis");
	const [todaySchedule, setTodaySchedule] = useState<any[]>([]);

	useEffect(() => {
		setTodaySchedule(untis.schedule);
	}, [untis.schedule]);

	const formatTime = (timeString: string) => {
		try {
			const time = new Date(`2000-01-01T${timeString}`);
			return time.toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
			});
		} catch {
			return timeString;
		}
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-orange-500 via-red-500 to-pink-500 p-8">
			<div className="max-w-5xl mx-auto">
				<a
					href="/"
					className="inline-block mb-8 px-6 py-3 bg-white/20 backdrop-blur-lg text-white rounded-xl hover:bg-white/30 transition-all duration-300 border border-white/30 font-semibold"
				>
					← Back to Dashboard
				</a>

				<h1 className="text-4xl font-bold text-white mb-8 drop-shadow-lg">
					🎓 Class Schedule
				</h1>

				{/* Today's Schedule */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mb-8">
					<h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
						📚 Today's Classes
					</h2>

					{loading && (
						<div className="space-y-4">
							{[...Array(4)].map((_, i) => (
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

					{!loading && !error && todaySchedule.length === 0 && (
						<div className="text-center py-8">
							<div className="text-6xl mb-4">🎓</div>
							<p className="text-white/70 text-lg">
								No classes scheduled for today
							</p>
						</div>
					)}

					{!loading && !error && todaySchedule.length > 0 && (
						<div className="space-y-4">
							{todaySchedule.map((classItem: any) => (
								<div
									key={classItem.id}
									className="bg-blue-500/20 backdrop-blur-sm rounded-xl p-6 border-l-4 border-blue-400"
								>
									<div className="flex items-start justify-between">
										<div className="flex-1">
											<h3 className="text-xl font-semibold text-white mb-2">
												{classItem.subject}
											</h3>

											<div className="flex items-center gap-4 text-white/80 mb-3">
												<div className="flex items-center gap-2">
													<span>🕐</span>
													{formatTime(classItem.startTime)} -{" "}
													{formatTime(classItem.endTime)}
												</div>

												{classItem.room && (
													<div className="flex items-center gap-2">
														<span>📍</span>
														{classItem.room}
													</div>
												)}
											</div>

											{classItem.homework && (
												<div className="bg-yellow-500/20 backdrop-blur-sm rounded-lg p-4 border border-yellow-400/30">
													<div className="flex items-center gap-2 mb-2">
														<span>📝</span>
														<span className="font-semibold text-yellow-200">
															Homework
														</span>
													</div>
													<p className="text-white/90 text-sm">
														{classItem.homework}
													</p>
												</div>
											)}
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>

				{/* Homework Summary */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
					<h2 className="text-2xl font-bold text-white mb-6">
						📋 Homework Overview
					</h2>

					{todaySchedule.filter((item) => item.homework).length === 0 ? (
						<div className="text-center py-8">
							<div className="text-6xl mb-4">✅</div>
							<p className="text-white/70 text-lg">
								No homework assignments for today
							</p>
						</div>
					) : (
						<div className="space-y-4">
							{todaySchedule
								.filter((item) => item.homework)
								.map((classItem: unknown) => (
									<div
										key={`homework-${classItem.id}`}
										className="bg-orange-500/20 backdrop-blur-sm rounded-xl p-6 border-l-4 border-orange-400"
									>
										<div className="flex items-start gap-4">
											<span className="text-2xl">📝</span>
											<div>
												<h4 className="text-lg font-semibold text-white mb-2">
													{classItem.subject}
												</h4>
												<p className="text-white/80">{classItem.homework}</p>
											</div>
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

export default UntisPage;
