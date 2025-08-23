import React from "react";

const Stat = ({ label, value }) => {
	return (
		<div>
			<p className="font-bold text-dark-100/70">{label}</p>
			<span className="font-bold text-dark-100 text-2xl">{value}</span>
		</div>
	);
};

export default Stat;
