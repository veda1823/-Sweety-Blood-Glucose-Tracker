import React from 'react';
import ReportSummaryCards from './ReportSummaryCards';
import GlucoseChart from './GlucoseChart';
import EmptyState from './EmptyState';

function getGlucoseBadge(val) {
  if (val < 70) return { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', text: 'Low' };
  if (val <= 140) return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', text: 'Normal' };
  if (val <= 199) return { bg: 'bg-amber-50 text-amber-700 border-amber-200', text: 'Elevated' };
  return { bg: 'bg-rose-50 text-rose-700 border-rose-200', text: 'High' };
}

export default function MonthToDateReportView({ report, onLogReading }) {
  const { stats, readings = [], dateRange, chartData = [] } = report || {};
  const isEmpty = !readings || readings.length === 0;

  return (
    <div className="space-y-6">
      {/* Date banner */}
      <div className="bg-teal-50/60 border border-teal-100 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Month-to-Date Range (1st of month to selected date)
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            {dateRange?.display || `${dateRange?.from} – ${dateRange?.to}`}
          </h2>
        </div>
        <span className="text-xs font-medium px-3 py-1 bg-white border border-teal-200 rounded-full text-teal-700 shadow-sm">
          {stats?.count || 0} total readings
        </span>
      </div>

      {/* Summary Cards */}
      <ReportSummaryCards stats={stats} />

      {/* Chart & Table */}
      {isEmpty ? (
        <EmptyState
          title="No readings in this month-to-date range"
          message="There are no readings recorded from the 1st of the month to your selected date."
          actionLabel="Log a Reading"
          onAction={onLogReading}
        />
      ) : (
        <>
          {/* Chart */}
          <GlucoseChart
            data={chartData}
            title={`Month-to-Date Blood Glucose Trend (${dateRange?.display || ''})`}
          />

          {/* Readings Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">All Month-to-Date Readings</h3>
              <span className="text-xs text-slate-500">{readings.length} entries</span>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 z-10 border-b border-slate-200/70">
                  <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5">Time Slot</th>
                    <th className="py-3 px-5">Value</th>
                    <th className="py-3 px-5">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {readings.map((reading) => {
                    const badge = getGlucoseBadge(reading.value);
                    return (
                      <tr key={reading.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-5 font-medium text-slate-800">{reading.date}</td>
                        <td className="py-3 px-5 text-slate-600">{reading.slot}</td>
                        <td className="py-3 px-5">
                          <span className="font-bold text-slate-900">{reading.value}</span>
                          <span className="text-xs text-slate-400 ml-1">mg/dl</span>
                        </td>
                        <td className="py-3 px-5">
                          <span className={`inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge.bg}`}>
                            {badge.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
