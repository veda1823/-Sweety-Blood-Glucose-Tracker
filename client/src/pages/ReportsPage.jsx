import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import DailyReportView from '../components/DailyReportView';
import MonthToDateReportView from '../components/MonthToDateReportView';
import MonthlyReportView from '../components/MonthlyReportView';
import ReadingFormModal, { getTodayDateString } from '../components/ReadingFormModal';
import { Calendar, RefreshCw, BarChart2, CalendarDays, History } from 'lucide-react';

export default function ReportsPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [activeReportTab, setActiveReportTab] = useState('daily'); // 'daily', 'month-to-date', 'monthly'
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const todayStr = getTodayDateString();

  const loadReport = async () => {
    try {
      setIsLoading(true);
      setError('');
      let data;
      if (activeReportTab === 'daily') {
        data = await api.getDailyReport(selectedDate);
      } else if (activeReportTab === 'month-to-date') {
        data = await api.getMonthToDateReport(selectedDate);
      } else if (activeReportTab === 'monthly') {
        data = await api.getMonthlyReport(selectedDate);
      }
      setReportData(data);
    } catch (err) {
      console.error('Error fetching report:', err);
      setError(err.message || 'Failed to generate report.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [selectedDate, activeReportTab]);

  const handleModalSubmit = async (formData) => {
    await api.createReading(formData);
    await loadReport();
  };

  // Quick date presets
  const handleSetPreset = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() - offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${day}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
      {/* Page Title & Date Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Glucose Analytics & Reports</h1>
          <p className="text-sm text-slate-500">View daily breakdowns, month-to-date trends, and full monthly summaries</p>
        </div>

        {/* Date Selector with Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              max={todayStr}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-medium text-slate-800 bg-transparent focus:outline-none"
            />
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => handleSetPreset(0)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedDate === todayStr
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => handleSetPreset(1)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Yesterday
            </button>
            <button
              onClick={() => setSelectedDate('2026-10-15')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
              title="Example Date from assignment"
            >
              15 Oct 2026
            </button>
          </div>

          <button
            onClick={loadReport}
            disabled={isLoading}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Refresh Report"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveReportTab('daily')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeReportTab === 'daily'
              ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Daily Report</span>
        </button>

        <button
          onClick={() => setActiveReportTab('month-to-date')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeReportTab === 'month-to-date'
              ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Month-to-Date</span>
        </button>

        <button
          onClick={() => setActiveReportTab('monthly')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeReportTab === 'monthly'
              ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Monthly (Previous Month)</span>
        </button>
      </div>

      {/* Loading & Error States */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">Generating glucose report...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      ) : (
        <>
          {activeReportTab === 'daily' && (
            <DailyReportView
              report={reportData}
              onLogReading={() => setIsModalOpen(true)}
            />
          )}

          {activeReportTab === 'month-to-date' && (
            <MonthToDateReportView
              report={reportData}
              onLogReading={() => setIsModalOpen(true)}
            />
          )}

          {activeReportTab === 'monthly' && (
            <MonthlyReportView
              report={reportData}
              onLogReading={() => setIsModalOpen(true)}
            />
          )}
        </>
      )}

      {/* Log Reading Modal */}
      <ReadingFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        initialData={{ date: selectedDate }}
      />
    </div>
  );
}
