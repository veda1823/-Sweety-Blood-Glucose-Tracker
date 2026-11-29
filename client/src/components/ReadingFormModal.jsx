import React, { useState, useEffect } from 'react';
import { X, AlertCircle, Calendar, Clock, Activity, Check } from 'lucide-react';

export const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner'
];

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateForm(date, slot, value) {
  // 1. Value is required
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }

  // 2. Value must be a whole number between 40 and 600
  const num = Number(value);
  if (!Number.isInteger(num) || num < 40 || num > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  // Date required
  if (!date || !date.trim()) {
    return 'Please select a date.';
  }

  // 5. Date cannot be in the future
  const today = getTodayDateString();
  if (date > today) {
    return 'Date cannot be in the future.';
  }

  // Slot required
  if (!slot || !SLOTS.includes(slot)) {
    return 'Please select a valid time slot.';
  }

  return null;
}

export default function ReadingFormModal({ isOpen, onClose, onSubmit, initialData = null }) {
  const [date, setDate] = useState(getTodayDateString());
  const [slot, setSlot] = useState('Morning (fasting)');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setDate(initialData.date || getTodayDateString());
      setSlot(initialData.slot || 'Morning (fasting)');
      setValue(initialData.value !== undefined ? String(initialData.value) : '');
    } else {
      setDate(getTodayDateString());
      setSlot('Morning (fasting)');
      setValue('');
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm(date, slot, value);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        date,
        slot,
        value: parseInt(value, 10)
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save reading. Please check your entries.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper indicator for glucose category
  const numVal = parseInt(value, 10);
  let glucoseFeedback = null;
  if (!isNaN(numVal) && numVal >= 40 && numVal <= 600) {
    if (numVal < 70) {
      glucoseFeedback = { label: 'Low (Hypoglycemia)', color: 'text-indigo-600 bg-indigo-50 border-indigo-200' };
    } else if (numVal <= 140) {
      glucoseFeedback = { label: 'Normal / Target Range', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    } else if (numVal <= 199) {
      glucoseFeedback = { label: 'Elevated', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    } else {
      glucoseFeedback = { label: 'High (Hyperglycemia)', color: 'text-rose-700 bg-rose-50 border-rose-200' };
    }
  }

  const todayStr = getTodayDateString();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-7 overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {initialData ? 'Edit Glucose Reading' : 'Log Blood Glucose'}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error notification */}
        {error && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start space-x-2.5 animate-fadeIn"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Date Picker */}
          <div>
            <label htmlFor="reading-date" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Reading Date
            </label>
            <div className="relative">
              <input
                id="reading-date"
                type="date"
                value={date}
                max={todayStr}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                required
              />
              <Calendar className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Date cannot be in the future.</p>
          </div>

          {/* Time Slot Selector */}
          <div>
            <label htmlFor="reading-slot" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Time Slot (Up to 4 readings per day)
            </label>
            <div className="relative">
              <select
                id="reading-slot"
                value={slot}
                onChange={(e) => {
                  setSlot(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all appearance-none"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <Clock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Value Input */}
          <div>
            <label htmlFor="glucose-value" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Blood Glucose Value (mg/dl)
            </label>
            <div className="relative">
              <input
                id="glucose-value"
                type="number"
                placeholder="e.g. 105"
                value={value}
                min="40"
                max="600"
                step="1"
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-base font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
              />
              <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400 tracking-wider">
                mg/dl
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Accepts whole numbers between 40 and 600 mg/dl.</p>

            {/* Range feedback badge */}
            {glucoseFeedback && (
              <div className={`mt-2 px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center space-x-1.5 ${glucoseFeedback.color}`}>
                <Check className="w-3.5 h-3.5" />
                <span>{glucoseFeedback.label}</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="pt-3 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 rounded-xl shadow-md shadow-teal-600/20 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 transition-all disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Save Changes' : 'Record Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
