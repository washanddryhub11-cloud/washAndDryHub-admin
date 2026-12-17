import React, { ReactNode } from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  colorClass: string;
}

export default function KpiCard({ title, value, icon, colorClass }: KpiCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl border ${colorClass}`}>
        {icon}
      </div>
      <div>
        <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">{title}</span>
        <h3 className="text-2xl font-black text-gray-900 mt-0.5">{value}</h3>
      </div>
    </div>
  );
}
