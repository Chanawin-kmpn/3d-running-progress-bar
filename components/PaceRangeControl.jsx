import { useCallback, useMemo } from "react";

// Enhanced Pace Range Component with Live Adjustment
const LivePaceRangeControl = ({
	selectedPace,
	setPace,
	isRunning,
	isPaused,
	speed,
	eta,
	// getRecentPaceChange,
}) => {
	// const recentChange = getRecentPaceChange();

	const handlePaceChange = useCallback(
		(e) => {
			const newPace = parseFloat(e.target.value);
			setPace(newPace);
		},
		[setPace]
	);

	// Get pace level description
	const getPaceDescription = (pace) => {
		if (pace <= 4) return "🏃‍♂️ Elite";
		if (pace <= 5) return "🏃 Fast";
		if (pace <= 7) return "🚶‍♂️ Moderate";
		if (pace <= 10) return "🚶 Easy";
		return "🚶‍♀️ Recovery";
	};

	const paceColor = useMemo(() => {
		if (selectedPace <= 3.5) return "from-red-500 to-orange-500";
		if (selectedPace <= 4.0) return "from-orange-500 to-yellow-500";
		if (selectedPace <= 5.0) return "from-yellow-500 to-green-500";
		if (selectedPace <= 6.0) return "from-green-500 to-blue-500";
		return "from-blue-500 to-purple-500";
	}, [selectedPace]);

	return (
		<div className="space-y-4">
			<div className="flex items-center gap-4">
				<label className="text-sm font-medium min-w-fit">
					Pace:
					{isRunning && (
						<span className="ml-2 text-xs text-green-600 font-normal">
							● LIVE
						</span>
					)}
				</label>

				{/* Range Slider - NOW WORKS DURING RUNNING */}
				<div className="flex-1 space-y-2">
					<div className="relative">
						<input
							type="range"
							min="2.5"
							max="15.0"
							step="0.1"
							value={selectedPace}
							onChange={handlePaceChange}
							// Removed disabled={isRunning} - now works during running!
							disabled={isPaused} // Only disable when paused
							className={`w-full h-3 rounded-lg appearance-none cursor-pointer transition-all duration-200 ${
								isPaused ? "opacity-50 cursor-not-allowed" : ""
							}`}
							style={{
								background: `linear-gradient(to right, #ef4444 0%, #f97316 25%, #eab308 50%, #22c55e 75%, #3b82f6 100%)`,
							}}
						/>

						{/* Enhanced thumb styling with pulse effect when running */}
						<style jsx>{`
							input[type="range"]::-webkit-slider-thumb {
								appearance: none;
								width: ${isRunning ? "24px" : "20px"};
								height: ${isRunning ? "24px" : "20px"};
								border-radius: 50%;
								background: linear-gradient(135deg, ${paceColor});
								cursor: pointer;
								border: 2px solid white;
								box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
								transition: all 0.2s ease;
								${isRunning ? "animation: pulse 2s infinite;" : ""}
							}

							input[type="range"]::-moz-range-thumb {
								width: ${isRunning ? "24px" : "20px"};
								height: ${isRunning ? "24px" : "20px"};
								border-radius: 50%;
								background: linear-gradient(135deg, ${paceColor});
								cursor: pointer;
								border: 2px solid white;
								box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
								transition: all 0.2s ease;
							}

							@keyframes pulse {
								0% {
									box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
								}
								50% {
									box-shadow: 0 2px 16px rgba(0, 0, 0, 0.5),
										0 0 0 4px rgba(34, 197, 94, 0.2);
								}
								100% {
									box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
								}
							}
						`}</style>
					</div>

					{/* Pace markers */}
					<div className="flex justify-between text-xs text-gray-500 px-1">
						<span>2.5</span>
						<span>8.7</span>
						<span>15.0</span>
					</div>
				</div>
			</div>

			{/* Live adjustment indicator */}
			{/* {recentChange && (
				<div className="flex items-center gap-2 p-2 bg-green-100 rounded-lg border border-green-200">
					<div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
					<span className="text-sm text-green-700">
						Pace adjusted {recentChange.timeAgo}s ago • Total changes:{" "}
						{recentChange.changes}
					</span>
				</div>
			)} */}

			{/* Realtime Display */}
			<div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg border-l-4 border-l-blue-500">
				<div className="text-center">
					<div
						className={`text-2xl font-bold bg-gradient-to-r ${paceColor} bg-clip-text text-transparent`}
					>
						{selectedPace.toFixed(1)}
					</div>
					<div className="text-xs text-gray-500">min/km</div>
					<div className="text-sm font-medium text-gray-600">
						{getPaceDescription(selectedPace)}
					</div>
				</div>

				<div className="text-center">
					<div className="text-xl font-bold text-blue-600">
						{speed.toFixed(1)}
					</div>
					<div className="text-xs text-gray-500">km/hr</div>
					<div className="text-sm text-gray-600">Speed</div>
				</div>

				<div className="text-center">
					<div
						className={`text-xl font-bold ${
							isRunning ? "text-green-600" : "text-gray-600"
						}`}
					>
						{eta.toFixed(1)}
					</div>
					<div className="text-xs text-gray-500">minutes</div>
					<div className="text-sm text-gray-600">
						{isRunning ? "ETA (Live)" : "ETA"}
					</div>
				</div>
			</div>

			{/* Instructions */}
			{!isPaused && (
				<div className="text-sm text-gray-600 text-center">
					{isRunning
						? "💡 You can adjust pace while running - ETA will update automatically"
						: "Set your target pace before starting"}
				</div>
			)}
		</div>
	);
};

export default LivePaceRangeControl;
