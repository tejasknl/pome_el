import React, { useState } from 'react';
import { Plane, ChevronDown, ChevronUp, Clock, CheckCircle2, AlertTriangle, AlertCircle, ArrowRight, User, Wrench, FileText } from 'lucide-react';
import { downloadFlightReport } from '../api';

const AIRLINE_BADGES = {
  'Air India': 'bg-red-50 text-red-700 border-red-200',
  'IndiGo': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Vistara': 'bg-purple-50 text-purple-700 border-purple-200',
  'Akasa Air': 'bg-orange-50 text-orange-700 border-orange-200',
  'SpiceJet': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function FlightList({ flights = [], onSelectTaskForDelay }) {
  const [expandedFlightId, setExpandedFlightId] = useState('FL-01');

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Plane className="w-5 h-5 text-blue-600" />
            <span>Active Flights &amp; Turnaround Status</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time turnaround tracking, task progression, and individual audit report downloads
          </p>
        </div>
        <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
          {flights.length} Aircraft Active
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {flights.map((flight) => {
          const isExpanded = expandedFlightId === flight.id;
          const completedTasks = flight.tasks.filter(t => t.status === 'COMPLETED').length;
          const totalTasks = flight.tasks.length;
          const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
          const baselineDur = flight.baseline_duration_minutes;
          const optDur = flight.optimized_duration_minutes || baselineDur;
          const savedMinutes = Math.max(0, baselineDur - optDur);
          const airlineBadge = AIRLINE_BADGES[flight.airline] || 'bg-slate-50 text-slate-700 border-slate-200';

          return (
            <div
              key={flight.id}
              className={`border rounded-xl transition-all ${
                isExpanded
                  ? 'bg-white border-blue-400 shadow-sm ring-1 ring-blue-100'
                  : 'bg-slate-50/50 border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Flight Summary Bar */}
              <div
                onClick={() => setExpandedFlightId(isExpanded ? null : flight.id)}
                className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 cursor-pointer select-none"
              >
                {/* Left: Flight Details */}
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center font-mono font-bold text-blue-700 text-sm shadow-xs">
                    {flight.flight_number.slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-extrabold text-slate-900 font-mono">{flight.flight_number}</span>
                      <span className={`text-xs px-2 py-0.5 rounded font-bold border ${airlineBadge}`}>{flight.airline}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                        {flight.aircraft_model}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1 font-mono">
                      <span className="text-blue-700 font-bold">{flight.gate}</span>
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
                    <span className="text-slate-500">Progress ({completedTasks}/{totalTasks} tasks)</span>
                    <span className="text-slate-900 font-bold">{progressPct}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    ></div>
                  </div>
                </div>

                {/* Right: Metrics & Actions */}
                <div className="flex items-center space-x-3">
                  <div className="text-right text-xs font-mono">
                    <div className="text-slate-400 text-[11px]">Turnaround Time:</div>
                    <div className="flex items-baseline space-x-1.5 justify-end">
                      <span className="text-slate-400 line-through text-[11px]">{baselineDur}m</span>
                      <span className="text-blue-700 font-bold text-sm">{optDur}m</span>
                      {savedMinutes > 0 && (
                        <span className="text-emerald-700 font-semibold text-[11px]">
                          (-{savedMinutes}m)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Individual Download Report Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadFlightReport(flight.id, flight.flight_number);
                    }}
                    className="flex items-center space-x-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs transition-colors"
                    title={`Download individual turnaround report for ${flight.flight_number}`}
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Report</span>
                  </button>

                  <button className="p-1 text-slate-400 hover:text-slate-700 transition-colors">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Expanded Tasks Breakdown Table */}
              {isExpanded && (
                <div className="border-t border-slate-100 p-4 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center justify-between">
                    <span>Turnaround Tasks Workflow &amp; Resource Mapping</span>
                    <span className="text-[11px] font-normal text-slate-500">Click any task to simulate disruption delay</span>
                  </h4>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="text-slate-500 border-b border-slate-200 text-[11px] font-mono bg-white">
                          <th className="py-2 px-2 font-semibold">Task</th>
                          <th className="py-2 px-2 font-semibold">Type</th>
                          <th className="py-2 px-2 font-semibold">Duration</th>
                          <th className="py-2 px-2 font-semibold">Baseline</th>
                          <th className="py-2 px-2 font-semibold">Optimized</th>
                          <th className="py-2 px-2 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {flight.tasks.map((task) => (
                          <tr key={task.id} className="hover:bg-white transition-colors">
                            <td className="py-2.5 px-2 font-sans font-medium text-slate-900 flex items-center space-x-1.5">
                              {task.is_critical_path && (
                                <span className="w-2 h-2 rounded-full bg-red-500" title="On Critical Path"></span>
                              )}
                              <span>{task.name}</span>
                            </td>
                            <td className="py-2.5 px-2 text-slate-600 text-[11px]">
                              {task.task_type.replace('_', ' ')}
                            </td>
                            <td className="py-2.5 px-2 text-slate-800 font-bold">
                              {task.duration_minutes}m
                            </td>
                            <td className="py-2.5 px-2 text-slate-500">
                              T+{task.original_start}m → T+{task.original_end}m
                            </td>
                            <td className="py-2.5 px-2 text-blue-700 font-bold">
                              T+{task.optimized_start ?? task.original_start}m → T+{task.optimized_end ?? task.original_end}m
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <button
                                onClick={() => onSelectTaskForDelay && onSelectTaskForDelay(flight.id, task.id)}
                                className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold transition-colors"
                              >
                                Inject Delay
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