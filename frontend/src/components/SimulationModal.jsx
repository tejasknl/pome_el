import React, { useState } from 'react';
import { X, AlertTriangle, Clock, Play } from 'lucide-react';

export default function SimulationModal({ isOpen, onClose, flights = [], equipment = [], onInjectDelay, onToggleEquipment, onOptimize, preselectedFlightId, preselectedTaskId }) {
  if (!isOpen) return null;

  const [selectedFlightId, setSelectedFlightId] = useState(preselectedFlightId || flights[0]?.id || '');
  const [selectedTaskId, setSelectedTaskId] = useState(preselectedTaskId || '');
  const [delayMinutes, setDelayMinutes] = useState(15);
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentFlight = flights.find(f => f.id === selectedFlightId);
  const availableTasks = currentFlight ? currentFlight.tasks : [];
  const activeTaskId = selectedTaskId && availableTasks.some(t => t.id === selectedTaskId) ? selectedTaskId : availableTasks[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFlightId || !activeTaskId) return;
    setIsSubmitting(true); setStatusMessage(null);
    try {
      await onInjectDelay(selectedFlightId, activeTaskId, parseInt(delayMinutes, 10));
      setStatusMessage({ type: 'success', text: `+${delayMinutes}m delay injected. Schedule re-solved.` });
    } catch (err) { setStatusMessage({ type: 'error', text: err.message }); }
    finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm">
      <div className="bg-white border border-zinc-200 rounded-xl max-w-md w-full p-5 shadow-2xl relative">
        <button onClick={onClose} className="absolute top-3 right-3 p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors">
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <AlertTriangle className="w-5 h-5 text-zinc-400" />
          <div>
            <h3 className="text-sm font-bold text-zinc-900">Disruption Simulator</h3>
            <p className="text-[11px] text-zinc-400">Inject delays and test schedule resilience</p>
          </div>
        </div>

        {statusMessage && (
          <div className={`p-2.5 rounded-lg mb-3 text-xs ${statusMessage.type === 'success' ? 'bg-zinc-50 border border-zinc-200 text-zinc-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
            {statusMessage.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Aircraft</label>
            <select
              value={selectedFlightId}
              onChange={e => { setSelectedFlightId(e.target.value); setSelectedTaskId(''); }}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
            >
              {flights.map(f => <option key={f.id} value={f.id}>{f.flight_number} — {f.airline}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Activity</label>
            <select
              value={activeTaskId}
              onChange={e => setSelectedTaskId(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
            >
              {availableTasks.map(t => <option key={t.id} value={t.id}>{t.name} ({t.duration_minutes}m) {t.is_critical_path ? '★' : ''}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1 flex items-center justify-between">
              <span>Delay</span>
              <span className="font-mono text-zinc-900">+{delayMinutes}m</span>
            </label>
            <input
              type="range" min="5" max="45" step="5" value={delayMinutes}
              onChange={e => setDelayMinutes(e.target.value)}
              className="w-full accent-zinc-900 h-1.5 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-400 font-mono mt-0.5">
              <span>+5m</span><span>+25m</span><span>+45m</span>
            </div>
          </div>

          <div className="pt-1 flex items-center gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border border-zinc-200 text-xs font-medium transition-all flex items-center justify-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Apply Delay</span>
            </button>
            <button
              type="button"
              onClick={async () => { await onOptimize(); onClose(); }}
              className="flex-1 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-all flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Optimize</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
