import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import DailySlotTracker from '../components/DailySlotTracker';
import ReadingList from '../components/ReadingList';
import ReadingFormModal, { getTodayDateString } from '../components/ReadingFormModal';
import { Plus, RefreshCw, AlertCircle } from 'lucide-react';

export default function DashboardPage() {
  const [readings, setReadings] = useState([]);
  const [todayReadings, setTodayReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);

  const todayStr = getTodayDateString();

  const loadData = async (page = 1) => {
    try {
      setIsLoading(true);
      setError('');

      // Fetch paginated recent readings
      const readingsRes = await api.getReadings({ page, limit: 10 });
      setReadings(readingsRes.readings || []);
      if (readingsRes.pagination) {
        setPagination(readingsRes.pagination);
      }

      // Fetch today's readings specifically for the 4-slot tracker
      const todayRes = await api.getReadings({ date: todayStr });
      setTodayReadings(todayRes.readings || []);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError(err.message || 'Failed to load glucose records.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, []);

  const handleOpenAddModal = (presetSlot = null) => {
    setEditingReading(presetSlot ? { slot: presetSlot, date: todayStr } : null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (reading) => {
    setEditingReading(reading);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (formData) => {
    if (editingReading && editingReading.id) {
      await api.updateReading(editingReading.id, formData);
    } else {
      await api.createReading(formData);
    }
    await loadData(pagination.page);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this glucose reading?')) {
      return;
    }
    try {
      await api.deleteReading(id);
      await loadData(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to delete reading.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Patient Dashboard</h1>
          <p className="text-sm text-slate-500">Record and track your blood sugar levels throughout the day</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => loadData(pagination.page)}
            disabled={isLoading}
            className="p-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Refresh records"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => handleOpenAddModal()}
            className="flex items-center space-x-2 px-4 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 rounded-xl shadow-md shadow-teal-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Record Reading</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 4 Daily Slots Tracker */}
      <DailySlotTracker
        todayReadings={todayReadings}
        onAddReadingForSlot={(slot) => handleOpenAddModal(slot)}
        onEditReading={handleOpenEditModal}
      />

      {/* Recent Readings List with Pagination */}
      <ReadingList
        readings={readings}
        pagination={pagination}
        onPageChange={(newPage) => loadData(newPage)}
        onEdit={handleOpenEditModal}
        onDelete={handleDelete}
        onAddNew={() => handleOpenAddModal()}
        title="All Recorded Readings"
        showPagination={true}
      />

      {/* Add / Edit Reading Modal */}
      <ReadingFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        initialData={editingReading}
      />
    </div>
  );
}
