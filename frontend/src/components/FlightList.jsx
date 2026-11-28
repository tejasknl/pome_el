import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { downloadFlightReport } from '../api';

export default function FlightList({ flights = [], onSelectTaskForDelay }) {
  const [expandedFlightId, setExpandedFlightId] = useState(flights[0]?.id || null);

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5">
      <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
        <div>
          <h2 className="text-base font-bold text-zinc-900">Active Flights</h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">Turnaround tracking and task breakdown</p>
        </div>
        <span className="text-xs font-mono text-zinc-500">{flights.length} aircraft</span>
      </div>

      <div className="mt-3 space-y-2">
        {flights.map(flight => {
          const isExpanded = expandedFlightId === flight.id;
          const baseDur = flight.baseline_duration_minutes;
          const optDur = flight.optimized_duration_minutes || baseDur;
          const saved = Math.max(0, baseDur - optDur);
          const completed = flight.tasks.filter(t => t.status === 'COMPLETED').length;
          const pct = flight.tasks.length > 0 ? Math.round((completed / flight.tasks.length) * 100) : 0;

          return (
            <div key={flight.id} className={`border rounded-lg transition-all ${isExpanded ? 'border-zinc-300' : 'border-zinc-200'}`}>
              <div
                onClick={() => setExpandedFlightId(isExpanded ? null : flight.id)}
                className="p-3 flex items-center justify-between cursor-pointer select-none hover:bg-zinc-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-zinc-900 text-sm">{flight.flight_number}</span>
                  <span className="text-xs text-zinc-400">{flight.airline} · {flight.aircraft_model}</span>
                  <span className="text-xs font-mono text-zinc-500">{flight.gate}</span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Progress */}
                  <div className="hidden md:flex items-center gap-2 w-32">
                    <div className="flex-1 h-1 bg-zinc-100 rounded-full overflow-hidden">
                      <div className="h-full bg-zinc-900 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[11px] font-mono text-zinc-500">{pct}%</span>
                  </div>

                  {/* Duration */}
                  <div className="text-right text-xs font-mono">
                    <span className="text-zinc-400 line-through mr-1">{baseDur}m</span>
                    <span className="font-bold text-zinc-900">{optDur}m</span>
                    {saved > 0 && <span className="text-zinc-500 ml-1">−{saved}m</span>}
                  </div>

                  <button
                    onClick={e => { e.stopPropagation(); downloadFlightReport(flight.id, flight.flight_number); }}
                    className="p-1 rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                  </button>

                  {isExpanded ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-zinc-100 p-3">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="text-zinc-400 border-b border-zinc-100 text-[11px] font-mono">
                        <th className="py-1.5 px-2 font-medium">Task</th>
                        <th className="py-1.5 px-2 font-medium">Duration</th>
                        <th className="py-1.5 px-2 font-medium">Baseline</th>
                        <th className="py-1.5 px-2 font-medium">Optimized</th>
                        <th className="py-1.5 px-2 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50 font-mono">
                      {flight.tasks.map(task => (
                        <tr key={task.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="py-2 px-2 font-sans text-zinc-800 flex items-center gap-1.5">
                            {task.is_critical_path && <span className="w-1.5 h-1.5 rounded-full bg-zinc-900" />}
                            <span>{task.name}</span>
                          </td>
                          <td className="py-2 px-2 text-zinc-700 font-bold">{task.duration_minutes}m</td>
                          <td className="py-2 px-2 text-zinc-400">T+{task.original_start}m → T+{task.original_end}m</td>
                          <td className="py-2 px-2 text-zinc-900 font-bold">T+{task.optimized_start ?? task.original_start}m → T+{task.optimized_end ?? task.original_end}m</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              onClick={() => onSelectTaskForDelay?.(flight.id, task.id)}
                              className="px-2 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-semibold transition-colors"
                            >Inject Delay</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
