import React from "react";

const ControlButton = React.memo(
	({ onClick, disabled, children, variant = "primary" }) => {
		const baseClasses =
			"px-4 py-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
		const variants = {
			primary: "bg-pink-500 hover:bg-pink-600 text-white",
			secondary: "bg-gray-200 hover:bg-gray-300 text-gray-700",
		};

		return (
			<button
				onClick={onClick}
				disabled={disabled}
				className={`${baseClasses} ${variants[variant]}`}
			>
				{children}
			</button>
		);
	}
);
export default ControlButton;
