import React, { useState } from 'react';
import { X, AlertTriangle, Clock, Play, CheckCircle2 } from 'lucide-react';

export default function SimulationModal({ isOpen, onClose, flights = [], equipment = [], onInjectDelay, onToggleEquipment, onOptimize, preselectedFlightId, preselectedTaskId }) {
  if (!isOpen) return null;

  const [selectedFlightId, setSelectedFlightId] = useState(preselectedFlightId || flights[0]?.id || '');
  const [selectedTaskId, setSelectedTaskId] = useState(preselectedTaskId || '');
  const [delayMinutes, setDelayMinutes] = useState(15);
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentFlight = flights.find(f => f.id === selectedFlightId);
  const availableTasks = currentFlight ? currentFlight.tasks : [];

  const activeTaskId = selectedTaskId && availableTasks.some(t => t.id === selectedTaskId)
    ? selectedTaskId
    : availableTasks[0]?.id || '';

  const handleInjectDelay = async (e) => {
    e.preventDefault();
    if (!selectedFlightId || !activeTaskId) return;

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      await onInjectDelay(selectedFlightId, activeTaskId, parseInt(delayMinutes, 10));
      setStatusMessage({
        type: 'success',
        text: `Injected +${delayMinutes}m delay to task. CP-SAT schedule re-solved dynamically!`
      });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative text-slate-800">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Apron Disruption &amp; Delay Simulator</h3>
            <p className="text-xs text-slate-500">Inject unexpected operational delays to test schedule resilience and recovery</p>
          </div>
        </div>

        {statusMessage && (
          <div className={`p-3 rounded-xl mb-4 text-xs flex items-center space-x-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleInjectDelay} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Select Aircraft</label>
            <select
              value={selectedFlightId}
              onChange={(e) => {
                setSelectedFlightId(e.target.value);
                setSelectedTaskId('');
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              {flights.map(f => (
                <option key={f.id} value={f.id}>
                  {f.flight_number} - {f.airline} ({f.aircraft_model})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Select Turnaround Activity</label>
            <select
              value={activeTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              {availableTasks.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} (Duration: {t.duration_minutes}m) {t.is_critical_path ? '★ [Critical Path]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center justify-between">
              <span>Added Disruption Delay</span>
              <span className="text-amber-700 font-bold font-mono">+{delayMinutes} mins</span>
            </label>
            <input
              type="range"
              min="5"
              max="45"
              step="5"
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(e.target.value)}
              className="w-full accent-amber-500 bg-slate-200 h-2 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
              <span>+5m (Minor)</span>
              <span>+25m (Spill/Baggage Jam)</span>
              <span>+45m (Major Refuel Outage)</span>
            </div>
          </div>

          <div className="pt-2 flex items-center space-x-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
            >
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Apply Delay &amp; Re-Solve</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await onOptimize();
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center space-x-1.5"
            >
              <Play className="w-4 h-4" />
              <span>Run CP-SAT Optimizer</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}