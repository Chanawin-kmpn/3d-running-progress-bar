import { useCallback, useEffect } from "react";
import ProgressBar from "../components/ProgressBar";
import Stat from "../components/Stat";
import ControlButton from "../components/ControlButton";
import { create } from "zustand";
import PaceRangeControl from "../components/PaceRangeControl";
import LivePaceRangeControl from "../components/PaceRangeControl";
import { Runner3D } from "../components/Runner3D";
import { Canvas } from "@react-three/fiber";

// Define percentage markers with their positions
const markers = [
	{ percentage: 25, label: "25%" },
	{ percentage: 50, label: "50%" },
	{ percentage: 75, label: "75%" },
];

// Animation mapping based on pace (min/km)
const getAnimationFromPace = (pace, isRunning, isPaused, status) => {
	// Handle special states first
	if (status === "Completed") return "celebrate";
	if (isPaused) return "idle";
	if (!isRunning) return "idle";

	// Map pace to animation (min/km)
	if (pace <= 3) return "sprint"; // Elite sprint pace
	if (pace <= 5) return "tempoRun"; // Fast tempo/race pace
	if (pace <= 6) return "standardRun"; // Standard running pace
	if (pace <= 8) return "jog"; // Jogging pace
	if (pace <= 10) return "walk"; // Fast walk/slow jog
	return "standardWalk"; // Walking pace
};

// Animation descriptions for UI
const getAnimationDescription = (animation) => {
	const descriptions = {
		celebrate: "🎉 Celebration!",
		idle: "😴 Resting",
		jog: "🏃‍♂️ Jogging",
		sprint: "💨 Sprinting",
		standardRun: "🏃 Running",
		standardWalk: "🚶‍♂️ Walking",
		tempoRun: "⚡ Tempo Run",
		walk: "🚶 Fast Walk",
	};
	return descriptions[animation] || "🤔 Unknown";
};

const useRunningStore = create((set, get) => ({
	// Session data
	sessionId: "Session ID",
	status: "Ready",

	// Running metrics
	distance: 0.0,
	targetDistance: 5.0,
	progress: 0,
	pace: 4.0, // min/km
	speed: 15.0, // km/hr
	eta: 20.0, // minutes

	// Control state
	isRunning: false,
	isPaused: false,
	selectedPace: 4.0,
	selectedDistance: 5,

	// Animation
	currentAnimation: "idle",

	// Actions
	startSession: () => {
		const state = get();
		const newAnimation = getAnimationFromPace(
			state.pace,
			true,
			false,
			"Running"
		);
		set({
			isRunning: true,
			isPaused: false,
			status: "Running",
			currentAnimation: newAnimation,
			lastPaceChange: Date.now(),
			paceHistory: [{ pace: state.selectedPace, timestamp: Date.now() }],
		});
	},

	pauseSession: () =>
		set({ isPaused: true, status: "Paused", currentAnimation: "idle" }),

	restartSession: () => {
		const state = get();
		set({
			isRunning: false,
			isPaused: false,
			distance: 0.0,
			progress: 0,
			status: "Ready",
			currentAnimation: "idle",
			eta: state.targetDistance / (state.selectedPace / 60),
			paceHistory: [],
			lastPaceChange: null,
		});
	},

	updateProgress: () => {
		const state = get();
		if (!state.isRunning || state.isPaused) return;

		// Use current speed for distance calculation
		const distanceIncrement = (state.speed / 3600) * 0.1; // 0.1 second increment
		const newDistance = Math.min(
			state.distance + distanceIncrement,
			state.targetDistance
		);
		const newProgress = (newDistance / state.targetDistance) * 100;

		// Recalculate ETA based on remaining distance and current speed
		const remainingDistance = state.targetDistance - newDistance;
		const newEta =
			remainingDistance > 0 ? (remainingDistance / state.speed) * 60 : 0;

		const newStatus =
			newDistance >= state.targetDistance ? "Completed" : "Running";
		const newAnimation = getAnimationFromPace(
			state.pace,
			true,
			false,
			newStatus
		);

		set({
			distance: newDistance,
			progress: newProgress,
			eta: newEta,
			status: newStatus,
			currentAnimation: newAnimation,
		});

		// Auto-stop when target reached
		if (newDistance >= state.targetDistance) {
			// Keep celebrate animation for a few seconds, then switch to idle
			setTimeout(() => {
				const currentState = get();
				if (currentState.status === "Completed") {
					set({ isRunning: false, isPaused: false, currentAnimation: "idle" });
				}
			}, 3000); // Celebrate for 3 seconds
		}
	},

	// Enhanced setPace with live adjustment tracking
	// Enhanced setPace with animation update
	setPace: (pace) => {
		const speed = 60 / pace; // Convert min/km to km/hr
		const state = get();
		const eta = ((state.targetDistance - state.distance) / speed) * 60; // ETA based on remaining distance

		// Update animation based on new pace
		const newAnimation = getAnimationFromPace(
			pace,
			state.isRunning,
			state.isPaused,
			state.status
		);

		// Track pace change if running
		const newPaceHistory = state.isRunning
			? [...state.paceHistory, { pace, timestamp: Date.now() }].slice(-20) // Keep last 20 changes
			: state.paceHistory;

		set({
			selectedPace: pace,
			pace,
			speed,
			eta: eta > 0 ? eta : 0,
			currentAnimation: newAnimation,
			paceHistory: newPaceHistory,
			lastPaceChange: state.isRunning ? Date.now() : state.lastPaceChange,
		});
	},

	setDistance: (distance) => {
		const state = get();
		const remainingDistance = distance - state.distance;
		const eta =
			remainingDistance > 0 ? (remainingDistance / state.speed) * 60 : 0;

		set({
			selectedDistance: distance,
			targetDistance: distance,
			eta,
		});
	},

	// Get pace change indicator
	getRecentPaceChange: () => {
		const state = get();
		if (!state.isRunning || !state.lastPaceChange) return null;

		const timeSinceChange = Date.now() - state.lastPaceChange;
		if (timeSinceChange < 3000) {
			// Show for 3 seconds
			return {
				isRecent: true,
				timeAgo: Math.floor(timeSinceChange / 1000),
				changes: state.paceHistory.length,
			};
		}
		return null;
	},

	getAnimationInfo: () => {
		const state = get();
		return {
			animation: state.currentAnimation,
			description: getAnimationDescription(state.currentAnimation),
			paceRange: getPaceRangeForAnimation(state.currentAnimation),
		};
	},
}));

const getPaceRangeForAnimation = (animation) => {
	const ranges = {
		sprint: "≤ 2.5 min/km",
		tempoRun: "2.5 - 3.5 min/km",
		standardRun: "3.5 - 4.5 min/km",
		jog: "4.5 - 5.5 min/km",
		standardWalk: "5.5 - 7.0 min/km",
		walk: "> 7.0 min/km",
		celebrate: "Finished!",
		idle: "Not running",
	};
	return ranges[animation] || "Unknown";
};

// Animation Display Component
const AnimationDisplay = ({ currentAnimation, pace }) => {
	const description = getAnimationDescription(currentAnimation);
	const paceRange = getPaceRangeForAnimation(currentAnimation);

	const getAnimationColor = (animation) => {
		const colors = {
			celebrate: "from-yellow-400 to-orange-500",
			sprint: "from-red-500 to-pink-600",
			tempoRun: "from-orange-500 to-red-500",
			standardRun: "from-blue-500 to-cyan-500",
			jog: "from-green-500 to-blue-500",
			standardWalk: "from-gray-500 to-green-500",
			walk: "from-gray-400 to-gray-600",
			idle: "from-gray-300 to-gray-500",
		};
		return colors[animation] || "from-gray-400 to-gray-600";
	};

	return (
		<div className="flex items-center gap-4 p-4 bg-white rounded-lg border-l-4 border-l-indigo-500 shadow-sm">
			<div className="text-center">
				<div className="text-sm text-gray-500 mb-1">Current Animation</div>
				<div
					className={`text-lg font-bold bg-gradient-to-r ${getAnimationColor(
						currentAnimation
					)} bg-clip-text text-transparent`}
				>
					{currentAnimation}
				</div>
				<div className="text-sm text-gray-600">{description}</div>
			</div>

			<div className="h-8 w-[1px] bg-gray-300"></div>

			<div className="text-center">
				<div className="text-sm text-gray-500 mb-1">Pace Range</div>
				<div className="text-sm font-medium text-gray-700">{paceRange}</div>
				<div className="text-xs text-gray-500">
					Current: {pace.toFixed(1)} min/km
				</div>
			</div>
		</div>
	);
};

function App() {
	const {
		sessionId,
		status,
		distance,
		targetDistance,
		progress,
		pace,
		speed,
		eta,
		isRunning,
		isPaused,
		selectedPace,
		selectedDistance,
		startSession,
		pauseSession,
		restartSession,
		updateProgress,
		setPace,
		setDistance,
		getRecentPaceChange,
		currentAnimation,
	} = useRunningStore();

	useEffect(() => {
		let interval;
		if (isRunning && !isPaused) {
			interval = setInterval(updateProgress, 100); // Update every 100ms for smooth progress
		}
		return () => clearInterval(interval);
	}, [isRunning, isPaused, updateProgress]);

	// Control handlers
	const handleStart = useCallback(() => {
		if (isPaused) {
			startSession();
		} else {
			startSession();
		}
	}, [isPaused, startSession]);

	const handlePause = useCallback(() => {
		pauseSession();
	}, [pauseSession]);

	const handleRestart = useCallback(() => {
		restartSession();
	}, [restartSession]);

	// Distance options
	const distanceOptions = [1, 3, 5, 10];

	// const currentAnimationInfo = useMemo(() => {
	// 	return {
	// 		animation: currentAnimation,
	// 		description: getAnimationDescription(currentAnimation),
	// 		paceRange: getPaceRangeForAnimation(currentAnimation),
	// 	};
	// }, [currentAnimation]);

	return (
		<div className="h-dvh container mx-auto flex flex-col gap-8">
			{/* Head */}
			<section>
				<div className="space-y-8">
					<div className="flex justify-between items-center">
						<div className="flex flex-col gap-2">
							<span className="text-5xl font-bold gradient-text">
								Session ID
							</span>
							<span>{sessionId}</span>
						</div>
						<div className="flex flex-col gap-2">
							<span className="text-3xl font-bold gradient-text">Status</span>
							<span>{status}</span>
						</div>
					</div>
					<div className="flex justify-between">
						<div className="flex gap-16">
							<Stat label="Distance" value={`${distance.toFixed(2)} km.`} />
							<Stat label="Target" value={`${targetDistance.toFixed(2)} km.`} />
							<Stat label="Progress" value={`${Math.round(progress)} %`} />
						</div>
						<div className="flex gap-16">
							<Stat label="Pace" value={`${pace.toFixed(2)} min/km.`} />
							<Stat label="Speed" value={`${speed.toFixed(1)} km./hr.`} />
							<Stat label="ETA" value={`${eta.toFixed(2)} min.`} />
						</div>
					</div>
				</div>
			</section>

			{/* Stage */}
			<section className="flex-1">
				<div className="p-2 size-full flex-col flex">
					<div className="relative  bg-gradient-to-b from-primary/10 to-white rounded-lg  h-full">
						<div className="relative">
							<div className=" absolute text-5xl font-bold text-dark-100 top-8 left-4">
								Start
							</div>
							<div className=" absolute top-4 right-4 text-5xl font-bold text-dark-100">
								Finish
							</div>
						</div>
						{/* 3D Runner */}
						<div
							className="absolute top-0 bottom-0 w-fit transition-all duration-300 ease-out z-10"
							style={{
								left: `${Math.min(progress, 100)}%`,
								transform: "translateX(-50%)",
							}}
						>
							<Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
								<ambientLight intensity={1} />
								<directionalLight position={[0, 0, 1]} intensity={2} />
								<Runner3D
									progress={progress}
									position-y={-1}
									position-x={0}
									rotation-y={Math.PI / 2}
									animation={currentAnimation} // Pass current animation
									isRunning={isRunning}
									isPaused={isPaused}
									pace={pace}
								/>
							</Canvas>
						</div>

						{/* Positioned percentage markers */}
						{markers.map(({ percentage, label }) => (
							<>
								<div
									className="absolute h-full w-[1px] bg-secondery/10"
									style={{ left: `${percentage - 0.75}%` }}
								/>
								<span
									key={percentage}
									className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2  text-dark-100/25 font-bold text-[2rem]"
									style={{ left: `${percentage}%` }}
								>
									{label}
								</span>
							</>
						))}

						{/* Progress Track */}
						<div className="absolute bottom-0 left-0 right-0 h-4">
							<ProgressBar progress={progress} />
						</div>
					</div>
				</div>
			</section>
			{/* Controls */}
			<section>
				<div className="mb-4">
					<span className="text-3xl font-bold gradient-text">Data Control</span>
				</div>
				<div className="flex flex-col gap-8">
					{/* Animation Display */}
					<AnimationDisplay currentAnimation={currentAnimation} pace={pace} />
					{/* Control Buttons */}
					<div className="flex gap-2">
						<ControlButton
							onClick={handleStart}
							disabled={isRunning && !isPaused}
						>
							Start
						</ControlButton>

						<ControlButton
							onClick={handlePause}
							disabled={!isRunning}
							variant="secondary"
						>
							Pause
						</ControlButton>

						<ControlButton onClick={handleRestart} variant="secondary">
							Restart
						</ControlButton>
					</div>

					{/* Live Pace Control */}
					<LivePaceRangeControl
						selectedPace={selectedPace}
						setPace={setPace}
						isRunning={isRunning}
						isPaused={isPaused}
						speed={speed}
						eta={eta}
						getRecentPaceChange={getRecentPaceChange}
					/>

					{/* Distance Control */}
					<div className="flex items-center gap-2">
						<label className="text-sm font-medium">Distance:</label>
						<div className="flex gap-1">
							{distanceOptions.map((dist) => (
								<button
									key={dist}
									onClick={() => setDistance(dist)}
									disabled={isRunning}
									className={`px-2 py-1 text-sm rounded border transition-colors ${
										selectedDistance === dist
											? "bg-pink-500 text-white border-pink-500"
											: "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
									} disabled:opacity-50 disabled:cursor-not-allowed`}
								>
									{dist}k
								</button>
							))}
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}

export default App;
