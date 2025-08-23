import React, { useMemo } from "react";

// Progress Bar Component
const ProgressBar = React.memo(({ progress }) => {
	const progressStyle = useMemo(
		() => ({
			width: `${Math.min(progress, 100)}%`,
		}),
		[progress]
	);

	return (
		<div className="relative w-full h-4 bg-primary/20 rounded-full overflow-hidden">
			<div
				className="h-full bg-gradient-to-r from-pink-500 to-purple-600 transition-all duration-300 ease-out rounded-full"
				style={progressStyle}
			/>
		</div>
	);
});

export default ProgressBar;
