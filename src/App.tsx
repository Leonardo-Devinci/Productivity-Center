import { Routes, Route } from "react-router-dom";

// Simple Dashboard component
function Dashboard() {
	return (
		<div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8">
			<div className="max-w-7xl mx-auto">
				<div className="text-center mb-12">
					<h1 className="text-5xl font-bold text-white mb-4 drop-shadow-lg">
						Personal Productivity Dashboard
					</h1>
					<p className="text-xl text-white/90 max-w-2xl mx-auto">
						Your centralized hub for managing daily productivity and staying
						organized
					</p>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
					{[
						{
							title: "📅 Calendar",
							desc: "View your upcoming events and schedule",
							path: "/calendar",
						},
						{
							title: "✅ Tasks",
							desc: "Manage your to-do list and track progress",
							path: "/todoist",
						},
						{
							title: "📧 Email",
							desc: "Check your latest messages and notifications",
							path: "/email",
						},
						{
							title: "💬 Teams",
							desc: "Stay connected with your team communications",
							path: "/teams",
						},
						{
							title: "🎓 Untis",
							desc: "View your class schedule and academic information",
							path: "/untis",
						},
						{
							title: "📊 Overview",
							desc: "Get a comprehensive summary of your daily activities",
							path: "/overview",
						},
					].map((widget, index) => (
						<a
							key={index}
							href={widget.path}
							className="group bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 hover:bg-white/20 hover:scale-105 transition-all duration-300 cursor-pointer shadow-xl hover:shadow-2xl block"
						>
							<h2 className="text-2xl font-bold text-white mb-4 group-hover:scale-110 transition-transform duration-300">
								{widget.title}
							</h2>
							<p className="text-white/80 text-lg leading-relaxed">
								{widget.desc}
							</p>
						</a>
					))}
				</div>
			</div>
		</div>
	);
}

// Simple Todoist page
function TodoistPage() {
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

				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl mb-8">
					<h2 className="text-2xl font-bold text-white mb-6">
						Connect to Todoist
					</h2>
					<p className="text-white/80 mb-6">
						To see your actual tasks, you need to authenticate with Todoist
						using your API key.
					</p>
					<div className="bg-white/10 rounded-xl p-6 border border-white/20">
						<h3 className="text-lg font-semibold text-white mb-4">
							Your API Configuration:
						</h3>
						<div className="space-y-2 text-sm text-white/70">
							<p>
								• Todoist Client ID:{" "}
								{import.meta.env.VITE_TODOIST_CLIENT_ID
									? "✅ Configured"
									: "❌ Not configured"}
							</p>
							<p>
								• Google Client ID:{" "}
								{import.meta.env.VITE_GOOGLE_CLIENT_ID
									? "✅ Configured"
									: "❌ Not configured"}
							</p>
							<p>
								• Teams Client ID:{" "}
								{import.meta.env.VITE_TEAMS_CLIENT_ID
									? "✅ Configured"
									: "❌ Not configured"}
							</p>
						</div>
					</div>
				</div>

				<div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 shadow-xl">
					<h2 className="text-2xl font-bold text-white mb-6">Sample Tasks</h2>
					<div className="space-y-4">
						{[
							{
								id: 1,
								title: "Complete project proposal",
								priority: "High",
								due: "Today",
							},
							{
								id: 2,
								title: "Review code changes",
								priority: "Medium",
								due: "Tomorrow",
							},
							{
								id: 3,
								title: "Update documentation",
								priority: "Low",
								due: "This week",
							},
						].map((task) => (
							<div
								key={task.id}
								className="bg-white/10 rounded-xl p-4 border border-white/20"
							>
								<div className="flex items-center justify-between">
									<div className="flex items-center gap-3">
										<input type="checkbox" className="w-5 h-5 rounded" />
										<span className="text-white font-medium">{task.title}</span>
									</div>
									<div className="flex items-center gap-2 text-sm">
										<span
											className={`px-2 py-1 rounded ${
												task.priority === "High"
													? "bg-red-500/20 text-red-300"
													: task.priority === "Medium"
													? "bg-yellow-500/20 text-yellow-300"
													: "bg-green-500/20 text-green-300"
											}`}
										>
											{task.priority}
										</span>
										<span className="text-white/70">{task.due}</span>
									</div>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}

function App() {
	return (
		<Routes>
			<Route path="/" element={<Dashboard />} />
			<Route path="/todoist" element={<TodoistPage />} />
			<Route
				path="/calendar"
				element={
					<div className="p-8 text-center">
						<h1 className="text-2xl">Calendar Page - Coming Soon</h1>
					</div>
				}
			/>
			<Route
				path="/email"
				element={
					<div className="p-8 text-center">
						<h1 className="text-2xl">Email Page - Coming Soon</h1>
					</div>
				}
			/>
			<Route
				path="/teams"
				element={
					<div className="p-8 text-center">
						<h1 className="text-2xl">Teams Page - Coming Soon</h1>
					</div>
				}
			/>
			<Route
				path="/untis"
				element={
					<div className="p-8 text-center">
						<h1 className="text-2xl">Untis Page - Coming Soon</h1>
					</div>
				}
			/>
			<Route
				path="/overview"
				element={
					<div className="p-8 text-center">
						<h1 className="text-2xl">Overview Page - Coming Soon</h1>
					</div>
				}
			/>
		</Routes>
	);
}

export default App;
