import React from 'react';
import { ArrowUp, ArrowDown, Activity, Hash } from 'lucide-react';

export default function ReportSummaryCards({ stats }) {
  const { highest, lowest, average, count } = stats || {};

  const cards = [
    {
      label: 'Average Glucose',
      value: average !== null && average !== undefined ? `${average} mg/dl` : '—',
      icon: Activity,
      color: 'text-teal-600 bg-teal-50 border-teal-100',
      description: 'Mean reading for period'
    },
    {
      label: 'Highest Reading',
      value: highest !== null && highest !== undefined ? `${highest} mg/dl` : '—',
      icon: ArrowUp,
      color: 'text-rose-600 bg-rose-50 border-rose-100',
      description: 'Maximum blood sugar'
    },
    {
      label: 'Lowest Reading',
      value: lowest !== null && lowest !== undefined ? `${lowest} mg/dl` : '—',
      icon: ArrowDown,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
      description: 'Minimum blood sugar'
    },
    {
      label: 'Total Readings',
      value: count !== null && count !== undefined ? count : 0,
      icon: Hash,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
      description: 'Entries recorded'
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, idx) => {
        const IconComponent = c.icon;
        return (
          <div
            key={idx}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {c.label}
              </span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${c.color}`}>
                <IconComponent className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">
                {c.value}
              </div>
              <p className="text-xs text-slate-400 mt-1">{c.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
