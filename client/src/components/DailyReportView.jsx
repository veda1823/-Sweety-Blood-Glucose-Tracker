import React from 'react';
import ReportSummaryCards from './ReportSummaryCards';
import EmptyState from './EmptyState';
import { Sunrise, Coffee, Utensils, Moon, CheckCircle2 } from 'lucide-react';

const SLOT_ICONS = {
  'Morning (fasting)': Sunrise,
  'After breakfast': Coffee,
  'After lunch': Utensils,
  'After dinner': Moon
};

function getGlucoseBadge(val) {
  if (val < 70) return { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', text: 'Low' };
  if (val <= 140) return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', text: 'Normal' };
  if (val <= 199) return { bg: 'bg-amber-50 text-amber-700 border-amber-200', text: 'Elevated' };
  return { bg: 'bg-rose-50 text-rose-700 border-rose-200', text: 'High' };
}

export default function DailyReportView({ report, onLogReading }) {
  const { stats, readings = [], dateRange, selectedDate } = report || {};

  const isEmpty = !readings || readings.length === 0;

  return (
    <div className="space-y-6">
      {/* Date banner */}
      <div className="bg-teal-50/60 border border-teal-100 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Daily Report Range
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            {dateRange?.display || selectedDate}
          </h2>
        </div>
        <span className="text-xs font-medium px-3 py-1 bg-white border border-teal-200 rounded-full text-teal-700 shadow-sm">
          {readings.length} / 4 slots logged
        </span>
      </div>

      {/* Stats Cards */}
      <ReportSummaryCards stats={stats} />

      {/* Daily Readings Breakdown (Required: lists each reading with its slot) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          Time Slot Breakdown for {dateRange?.display || selectedDate}
        </h3>

        {isEmpty ? (
          <EmptyState
            title="No readings recorded for this day"
            message={`There are no blood glucose readings on ${selectedDate}. You can record a reading anytime.`}
            actionLabel="Log a Reading for this Day"
            onAction={onLogReading}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {readings.map((reading) => {
              const IconComponent = SLOT_ICONS[reading.slot] || CheckCircle2;
              const badge = getGlucoseBadge(reading.value);
              return (
                <div
                  key={reading.id || reading.slot}
                  className="bg-slate-50/80 rounded-xl p-4 border border-slate-200/80 flex flex-col justify-between"
                >
                  <div className="flex items-center space-x-2.5 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{reading.slot}</p>
                      <p className="text-[11px] text-slate-400">Scheduled Check</p>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-2 border-t border-slate-200/50">
                    <div className="flex items-baseline space-x-1">
                      <span className="text-2xl font-bold text-slate-900">{reading.value}</span>
                      <span className="text-xs font-medium text-slate-500">mg/dl</span>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                      {badge.text}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
