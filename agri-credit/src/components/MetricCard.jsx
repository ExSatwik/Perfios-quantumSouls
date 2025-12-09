import React from 'react';

const MetricCard = ({ title, value, subtext, icon, color }) => {
  // Define color styles
  const colorStyles = {
    green: "bg-emerald-50 text-emerald-600 border-emerald-100",
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    orange: "bg-orange-50 text-orange-600 border-orange-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100"
  };

  const activeStyle = colorStyles[color] || colorStyles.green;

  return (
    <div className={`rounded-xl p-4 border shadow-sm ${activeStyle} flex flex-col justify-between`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs font-bold opacity-70 uppercase tracking-wider">{title}</span>
        <div className="p-1.5 rounded-full bg-white/50">
            {icon}
        </div>
      </div>
      
      <div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-xs opacity-80 mt-1">{subtext}</div>
      </div>
    </div>
  );
};

export default MetricCard;