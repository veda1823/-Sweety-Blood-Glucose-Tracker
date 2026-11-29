import React from 'react';
import { Edit2, Trash2, ChevronLeft, ChevronRight, Activity } from 'lucide-react';
import EmptyState from './EmptyState';

function getGlucoseBadge(val) {
  if (val < 70) return { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', text: 'Low' };
  if (val <= 140) return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', text: 'Normal' };
  if (val <= 199) return { bg: 'bg-amber-50 text-amber-700 border-amber-200', text: 'Elevated' };
  return { bg: 'bg-rose-50 text-rose-700 border-rose-200', text: 'High' };
}

export default function ReadingList({
  readings = [],
  pagination = null,
  onPageChange = null,
  onEdit,
  onDelete,
  onAddNew,
  title = "Recent Readings",
  showPagination = true
}) {
  if (!readings || readings.length === 0) {
    return (
      <EmptyState
        title="No readings found"
        message="Start recording your daily glucose readings to track your health progress."
        actionLabel="Log First Reading"
        onAction={onAddNew}
      />
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Activity className="w-4 h-4 text-teal-600" />
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {pagination ? `${pagination.total} entries total` : `${readings.length} entries`}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-5">Date</th>
              <th className="py-3 px-5">Time Slot</th>
              <th className="py-3 px-5">Blood Glucose</th>
              <th className="py-3 px-5">Status</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {readings.map((reading) => {
              const badge = getGlucoseBadge(reading.value);
              return (
                <tr key={reading.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3.5 px-5 font-medium text-slate-800 whitespace-nowrap">
                    {reading.date}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 font-medium whitespace-nowrap">
                    {reading.slot}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className="text-base font-bold text-slate-900">{reading.value}</span>
                    <span className="text-xs text-slate-400 ml-1">mg/dl</span>
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className={`inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge.bg}`}>
                      {badge.text}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center space-x-1">
                      <button
                        onClick={() => onEdit(reading)}
                        title="Edit reading"
                        className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(reading.id)}
                        title="Delete reading"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar (Bonus Feature) */}
      {showPagination && pagination && pagination.totalPages > 1 && (
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Showing Page <span className="font-semibold text-slate-700">{pagination.page}</span> of{' '}
            <span className="font-semibold text-slate-700">{pagination.totalPages}</span>
          </p>
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs px-2 font-medium text-slate-700">{pagination.page}</span>
            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
