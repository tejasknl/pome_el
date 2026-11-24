import React, { useState } from 'react';
import { X, AlertTriangle, Clock, Wrench, Play, CheckCircle2 } from 'lucide-react';

export default function SimulationModal({ isOpen, onClose, flights, equipment, onInjectDelay, onToggleEquipment, onOptimize, preselectedFlightId, preselectedTaskId }) {
  if (!isOpen) return null;

  const [selectedFlightId, setSelectedFlightId] = useState(preselectedFlightId || flights[0]?.id || '');
  const [selectedTaskId, setSelectedTaskId] = useState(preselectedTaskId || '');
  const [delayMinutes, setDelayMinutes] = useState(15);
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentFlight = flights.find(f => f.id === selectedFlightId);
  const availableTasks = currentFlight ? currentFlight.tasks : [];

  // Update selected task when flight changes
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
        text: `Injected +${delayMinutes}m delay to task. Run optimizer to resolve critical path.`
      });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Disruption & Delay Simulation Engine</h3>
            <p className="text-xs text-slate-400">Test CP-SAT resilience under unexpected apron delays and equipment outages</p>
          </div>
        </div>

        {statusMessage && (
          <div className={`p-3 rounded-xl mb-4 text-xs flex items-center space-x-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
              : 'bg-rose-950/80 text-rose-300 border border-rose-800'
          }`}>
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleInjectDelay} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1.5">Select Flight</label>
            <select
              value={selectedFlightId}
              onChange={(e) => {
                setSelectedFlightId(e.target.value);
                setSelectedTaskId('');
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              {flights.map(f => (
                <option key={f.id} value={f.id}>
                  {f.flight_number} - {f.aircraft_model} ({f.gate})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1.5">Select Turnaround Task</label>
            <select
              value={activeTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              {availableTasks.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} (Current: {t.duration_minutes}m) {t.is_critical_path ? '★ [Critical Path]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1.5 flex items-center justify-between">
              <span>Added Delay (Minutes)</span>
              <span className="text-amber-400 font-bold font-mono">+{delayMinutes} mins</span>
            </label>
            <input
              type="range"
              min="5"
              max="45"
              step="5"
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(e.target.value)}
              className="w-full accent-amber-400 bg-slate-800 h-2 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>+5m (Minor)</span>
              <span>+25m (Spill/Baggage Jam)</span>
              <span>+45m (Major Refuel Delay)</span>
            </div>
          </div>

          <div className="pt-2 flex items-center space-x-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
            >
              <Clock className="w-4 h-4" />
              <span>Apply Delay to Task</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await onOptimize();
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center space-x-1.5"
            >
              <Play className="w-4 h-4" />
              <span>Re-Solve with CP-SAT</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

