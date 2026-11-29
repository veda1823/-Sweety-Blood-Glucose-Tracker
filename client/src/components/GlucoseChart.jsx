import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-900 text-white text-xs rounded-xl p-3 shadow-xl border border-slate-700">
        <p className="font-semibold text-teal-300 mb-1.5">{data.displayDate || label}</p>
        <div className="space-y-1">
          <p className="flex justify-between space-x-4">
            <span className="text-slate-400">Average:</span>
            <span className="font-bold text-teal-400">{data.average} mg/dl</span>
          </p>
          {data.highest !== undefined && (
            <p className="flex justify-between space-x-4">
              <span className="text-slate-400">Highest:</span>
              <span className="font-medium text-rose-300">{data.highest} mg/dl</span>
            </p>
          )}
          {data.lowest !== undefined && (
            <p className="flex justify-between space-x-4">
              <span className="text-slate-400">Lowest:</span>
              <span className="font-medium text-emerald-300">{data.lowest} mg/dl</span>
            </p>
          )}
          <p className="flex justify-between space-x-4">
            <span className="text-slate-400">Readings:</span>
            <span className="font-medium">{data.count}</span>
          </p>
        </div>
      </div>
    );
  }
  return null;
}

export default function GlucoseChart({ data, title = "Blood Glucose Trend" }) {
  if (!data || data.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          <p className="text-xs text-slate-500">Daily average values over time</p>
        </div>
        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block"></span>
            <span>Avg Glucose</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-0.5 bg-emerald-500 inline-block"></span>
            <span className="text-[11px] text-slate-400">Target Range (70-140)</span>
          </span>
        </div>
      </div>

      <div className="h-64 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis
              dataKey="date"
              tickFormatter={(str) => {
                const parts = str.split('-');
                return parts.length === 3 ? `${parts[2]}/${parts[1]}` : str;
              }}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              domain={[60, 'dataMax + 20']}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            {/* Target glucose zone highlight */}
            <ReferenceArea y1={70} y2={140} fill="#10b981" fillOpacity={0.06} />
            <ReferenceLine y={140} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1} />
            <ReferenceLine y={70} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1} />
            <Line
              type="monotone"
              dataKey="average"
              stroke="#0d9488"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#0d9488', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 6, fill: '#0f766e', stroke: '#ccfbf1', strokeWidth: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
