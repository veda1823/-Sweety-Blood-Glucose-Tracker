import React from 'react';
import { SLOTS } from './ReadingFormModal';
import { CheckCircle2, CircleDashed, Plus, Edit2, Sunrise, Coffee, Utensils, Moon } from 'lucide-react';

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

export default function DailySlotTracker({ todayReadings = [], onAddReadingForSlot, onEditReading }) {
  const loggedCount = todayReadings.length;
  const progressPercent = (loggedCount / 4) * 100;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Today's Schedule (4 Slots)</h2>
          <p className="text-xs text-slate-500">Record your 4 daily blood glucose checks</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-600">
            {loggedCount} of 4 completed
          </span>
          <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SLOTS.map((slot) => {
          const reading = todayReadings.find((r) => r.slot === slot);
          const IconComponent = SLOT_ICONS[slot] || CircleDashed;
          const badge = reading ? getGlucoseBadge(reading.value) : null;

          return (
            <div
              key={slot}
              className={`p-4 rounded-xl border transition-all ${
                reading
                  ? 'bg-slate-50/70 border-slate-200'
                  : 'bg-white border-dashed border-slate-300 hover:border-teal-400'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${reading ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-400'}`}>
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">{slot}</span>
                </div>
                {reading ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <CircleDashed className="w-4 h-4 text-slate-300 flex-shrink-0" />
                )}
              </div>

              {reading ? (
                <div className="mt-2 flex items-baseline justify-between">
                  <div className="flex items-baseline space-x-1.5">
                    <span className="text-2xl font-bold text-slate-900">{reading.value}</span>
                    <span className="text-xs font-medium text-slate-500">mg/dl</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                      {badge.text}
                    </span>
                  </div>
                  <button
                    onClick={() => onEditReading(reading)}
                    title="Edit reading"
                    className="p-1 text-slate-400 hover:text-teal-600 rounded hover:bg-white transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-2">
                  <button
                    onClick={() => onAddReadingForSlot(slot)}
                    className="w-full flex items-center justify-center space-x-1.5 py-1.5 px-3 rounded-lg text-xs font-medium text-teal-700 bg-teal-50/70 hover:bg-teal-100 border border-teal-200/60 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log {slot.split(' ')[0]}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
