import React, { useState } from 'react';
import { Plane, ChevronDown, ChevronUp, Clock, CheckCircle2, AlertTriangle, AlertCircle, ArrowRight, User, Wrench } from 'lucide-react';

export default function FlightList({ flights, onSelectTaskForDelay }) {
  const [expandedFlightId, setExpandedFlightId] = useState('FL-01');

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl backdrop-blur-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Plane className="w-5 h-5 text-cyan-400" />
            <span>Active Flights & Turnaround Status</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time flight turnaround monitoring, gate assignments, and task progression
          </p>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700">
          {(flights || []).length} Aircraft Active
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {(flights || []).map((flight) => {
          const isExpanded = expandedFlightId === flight.id;
          const completedTasks = flight.tasks.filter(t => t.status === 'COMPLETED').length;
          const totalTasks = flight.tasks.length;
          const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
          const baselineDur = flight.baseline_duration_minutes;
          const optDur = flight.optimized_duration_minutes || baselineDur;
          const savedMinutes = Math.max(0, baselineDur - optDur);

          return (
            <div
              key={flight.id}
              className={`border rounded-xl transition-all ${
                isExpanded
                  ? 'bg-slate-950/70 border-cyan-500/40 shadow-lg ring-1 ring-cyan-500/20'
                  : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              {/* Flight Summary Bar */}
              <div
                onClick={() => setExpandedFlightId(isExpanded ? null : flight.id)}
                className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 cursor-pointer select-none"
              >
                {/* Left: Flight Details */}
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 flex items-center justify-center font-mono font-bold text-cyan-400 text-sm shadow">
                    {flight.flight_number.slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-bold text-white font-mono">{flight.flight_number}</span>
                      <span className="text-xs text-slate-400 font-medium">{flight.airline}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        {flight.aircraft_model}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-xs text-slate-400 mt-1 font-mono">
                      <span className="text-cyan-400 font-semibold">{flight.gate}</span>
                      <span>•</span>
                      <span>STA: {flight.scheduled_arrival}</span>
                      <span>•</span>
                      <span>STD: {flight.scheduled_departure}</span>
                    </div>
                  </div>
                </div>

                {/* Center: Turnaround Progress */}
                <div className="flex-1 max-w-xs">
                  <div className="flex items-center justify-between text-xs font-mono mb-1">
                    <span className="text-slate-400">Progress ({completedTasks}/{totalTasks} tasks)</span>
                    <span className="text-cyan-300 font-bold">{progressPct}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700/50">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    ></div>
                  </div>
                </div>

                {/* Right: Metrics & Status */}
                <div className="flex items-center space-x-3.5">
                  <div className="text-right text-xs font-mono">
                    <div className="text-slate-400 text-[11px]">Turnaround Time:</div>
                    <div className="flex items-baseline space-x-1.5 justify-end">
                      <span className="text-slate-500 line-through text-[11px]">{baselineDur}m</span>
                      <span className="text-white font-bold text-sm">{optDur}m</span>
                      {savedMinutes > 0 && (
                        <span className="text-emerald-400 text-[11px] font-semibold">
                          (-{savedMinutes}m)
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider font-mono ${
                    flight.current_status === 'ON_TIME' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                    flight.current_status === 'AT_RISK' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
                    flight.current_status === 'DELAYED' ? 'bg-rose-950 text-rose-400 border border-rose-800' :
                    'bg-cyan-950 text-cyan-400 border border-cyan-800'
                  }`}>
                    {flight.current_status.replace('_', ' ')}
                  </span>

                  <button className="p-1 text-slate-400 hover:text-white transition-colors">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Expanded Tasks Breakdown Table */}
              {isExpanded && (
                <div className="border-t border-slate-800/80 p-4 bg-slate-900/50">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center justify-between">
                    <span>Turnaround Tasks Workflow & Resource Mapping</span>
                    <span className="text-[11px] font-normal text-slate-400">Click any task to inject simulated operational delay</span>
                  </h4>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-800 text-[11px] font-mono">
                          <th className="pb-2 font-medium">Task</th>
                          <th className="pb-2 font-medium">Type</th>
                          <th className="pb-2 font-medium">Duration</th>
                          <th className="pb-2 font-medium">Original Window</th>
                          <th className="pb-2 font-medium">Optimised Window</th>
                          <th className="pb-2 font-medium">Assigned Staff</th>
                          <th className="pb-2 font-medium">Equipment</th>
                          <th className="pb-2 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50 font-mono">
                        {flight.tasks.map((task) => (
                          <tr key={task.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="py-2.5 font-sans font-medium text-white flex items-center space-x-1.5">
                              {task.is_critical_path && (
                                <span className="w-2 h-2 rounded-full bg-rose-500" title="On Critical Path"></span>
                              )}
                              <span>{task.name}</span>
                            </td>
                            <td className="py-2.5 text-slate-400 text-[11px]">
                              {task.task_type}
                            </td>
                            <td className="py-2.5 text-slate-200">
                              {task.duration_minutes}m
                            </td>
                            <td className="py-2.5 text-slate-400">
                              T+{task.original_start}m → T+{task.original_end}m
                            </td>
                            <td className="py-2.5 text-cyan-300 font-semibold">
                              T+{task.optimized_start ?? task.original_start}m → T+{task.optimized_end ?? task.original_end}m
                            </td>
                            <td className="py-2.5 text-slate-300">
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3 text-emerald-400" />
                                {task.assigned_staff_ids.length > 0 ? task.assigned_staff_ids.join(', ') : 'Pending'}
                              </span>
                            </td>
                            <td className="py-2.5 text-slate-300">
                              <span className="flex items-center gap-1">
                                <Wrench className="w-3 h-3 text-cyan-400" />
                                {task.assigned_equipment_ids.length > 0 ? task.assigned_equipment_ids.join(', ') : (task.required_equipment_type || '—')}
                              </span>
                            </td>
                            <td className="py-2.5 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectTaskForDelay && onSelectTaskForDelay(flight.id, task.id);
                                }}
                                className="px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-sans font-semibold transition-all"
                              >
                                + Delay
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

