import { useData, useServiceLoading, useServiceError } from "../../store";

function TodoistPage() {
	const { todoist } = useData();
	const loading = useServiceLoading("todoist");
	const error = useServiceError("todoist");

	const openTodoist = () => {
		window.open("https://todoist.com", "_blank");
	};

	const getPriorityColor = (priority: number) => {
		switch (priority) {
			case 4:
				return "bg-red-500/20 border-red-400";
			case 3:
				return "bg-orange-500/20 border-orange-400";
			case 2:
				return "bg-yellow-500/20 border-yellow-400";
			default:
				return "bg-green-500/20 border-green-400";
		}
	};

	const getPriorityLabel = (priority: number) => {
		switch (priority) {
			case 4:
				return "🔥 Urgent";
			case 3:
				return "⚡ High";
			case 2:
				return "📝 Medium";
			default:
				return "✅ Normal";
		}
	};

	const formatDueDate = (task: any) => {
		if (!task.due?.date) return null;

		const dueDate = new Date(task.due.date);
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		dueDate.setHours(0, 0, 0, 0);

		const diffTime = dueDate.getTime() - today.getTime();
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

		if (diffDays === 0) return "Today";
		if (diffDays === 1) return "Tomorrow";
		if (diffDays === -1) return "Yesterday";
		if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
		if (diffDays <= 7) return `In ${diffDays} days`;

		return dueDate.toLocaleDateString();
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-rose-500 via-pink-500 to-purple-500 p-8">
			<div className="max-w-5xl mx-auto">
				<a
					href="/"
					className="inline-block mb-8 px-6 py-3 bg-white/20 backdrop-blur-lg text-white rounded-xl hover:bg-white/30 transition-all duration-300 border border-white/30 font-semibold"
				>
					← Back to Dashboard
				</a>

				<h1 className="text-4xl font-bold text-white mb-8 drop-shadow-lg">
					✅ Tasks
				</h1>

				{/* Quick Actions */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mb-8">
					<h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
					<button
						onClick={openTodoist}
						className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors duration-300 flex items-center gap-2"
					>
						🔗 Open Todoist
					</button>
				</div>

				{/* Tasks List */}
				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
					<h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
						✅ All Tasks
						<span className="text-lg text-white/70">
							({todoist.tasks.length})
						</span>
					</h2>

					{loading && (
						<div className="space-y-4">
							{[...Array(5)].map((_, i) => (
								<div key={i} className="animate-pulse">
									<div className="h-16 bg-white/20 rounded-lg"></div>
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

					{!loading && !error && todoist.tasks.length === 0 && (
						<div className="text-center py-8">
							<div className="text-6xl mb-4">✅</div>
							<p className="text-white/70 text-lg">No tasks found</p>
						</div>
					)}

					{!loading && !error && todoist.tasks.length > 0 && (
						<div className="space-y-4">
							{todoist.tasks.map((task: unknown) => (
								<div
									key={task.id}
									className={`backdrop-blur-sm rounded-xl p-6 border-l-4 ${getPriorityColor(
										task.priority
									)}`}
								>
									<div className="flex items-start gap-4">
										<input type="checkbox" className="mt-2 w-5 h-5 rounded" />
										<div className="flex-1">
											<h3 className="text-xl font-semibold text-white mb-2">
												{task.content}
											</h3>
											<div className="flex items-center gap-4 text-white/80">
												<span className="text-sm">
													{getPriorityLabel(task.priority)}
												</span>
												{task.due && (
													<span className="text-sm flex items-center gap-1">
														🗓️ {formatDueDate(task)}
													</span>
												)}
											</div>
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

export default TodoistPage;
