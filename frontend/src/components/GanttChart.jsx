import React, { useState } from 'react';
import { Layers, Eye, Zap, Info, Clock, UserCheck, Wrench, AlertCircle, ArrowRight } from 'lucide-react';

const TASK_COLORS = {
  DEBARKATION: {
    bg: 'bg-blue-600/80',
    border: 'border-blue-400',
    text: 'text-blue-200',
    label: 'Debarkation'
  },
  BAGGAGE_UNLOAD: {
    bg: 'bg-amber-600/80',
    border: 'border-amber-400',
    text: 'text-amber-200',
    label: 'Baggage Unload'
  },
  CABIN_CLEANING: {
    bg: 'bg-emerald-600/80',
    border: 'border-emerald-400',
    text: 'text-emerald-200',
    label: 'Cabin Cleaning'
  },
  REFUELING: {
    bg: 'bg-purple-600/80',
    border: 'border-purple-400',
    text: 'text-purple-200',
    label: 'Refueling'
  },
  CATERING: {
    bg: 'bg-orange-600/80',
    border: 'border-orange-400',
    text: 'text-orange-200',
    label: 'Catering'
  },
  MAINTENANCE_INSPECTION: {
    bg: 'bg-cyan-600/80',
    border: 'border-cyan-400',
    text: 'text-cyan-200',
    label: 'Inspection'
  },
  BAGGAGE_LOAD: {
    bg: 'bg-yellow-600/80',
    border: 'border-yellow-400',
    text: 'text-yellow-200',
    label: 'Baggage Load'
  },
  BOARDING: {
    bg: 'bg-indigo-600/80',
    border: 'border-indigo-400',
    text: 'text-indigo-200',
    label: 'Boarding'
  },
  PUSHBACK_PREP: {
    bg: 'bg-rose-600/80',
    border: 'border-rose-400',
    text: 'text-rose-200',
    label: 'Pushback Prep'
  },
};

export default function GanttChart({ flights, staff, equipment, isOptimized, onSelectTaskForDelay }) {
  const [selectedFlightId, setSelectedFlightId] = useState('ALL');
  const [viewMode, setViewMode] = useState('COMPARISON'); // 'COMPARISON', 'OPTIMIZED', 'ORIGINAL'
  const [hoveredTask, setHoveredTask] = useState(null);

  const staffMap = React.useMemo(() => {
    const map = {};
    (staff || []).forEach(s => { map[s.id] = s; });
    return map;
  }, [staff]);

  const eqMap = React.useMemo(() => {
    const map = {};
    (equipment || []).forEach(e => { map[e.id] = e; });
    return map;
  }, [equipment]);

  const filteredFlights = selectedFlightId === 'ALL'
    ? (flights || [])
    : (flights || []).filter(f => f.id === selectedFlightId);

  // Time scale configuration: 0 to 160 minutes
  const maxMinutes = 160;
  const timeMarks = Array.from({ length: 17 }, (_, i) => i * 10);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl backdrop-blur-sm">
      {/* Chart Controls & Flight Selector */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>Aircraft Turnaround Gantt Schedule</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Visualize parallel task execution, critical paths, and baseline vs CP-SAT optimized timelines
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          {/* Flight Filter */}
          <div className="flex items-center space-x-1.5 bg-slate-950/70 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setSelectedFlightId('ALL')}
              className={`px-2.5 py-1 rounded font-medium transition-all ${
                selectedFlightId === 'ALL'
                  ? 'bg-cyan-500 text-white font-semibold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Flights
            </button>
            {(flights || []).map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedFlightId(f.id)}
                className={`px-2.5 py-1 rounded font-medium transition-all ${
                  selectedFlightId === f.id
                    ? 'bg-cyan-500 text-white font-semibold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f.flight_number}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center space-x-1 bg-slate-950/70 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setViewMode('COMPARISON')}
              className={`px-2.5 py-1 rounded font-medium transition-all ${
                viewMode === 'COMPARISON'
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Original vs Optimised
            </button>
            <button
              onClick={() => setViewMode('OPTIMIZED')}
              className={`px-2.5 py-1 rounded font-medium transition-all ${
                viewMode === 'OPTIMIZED'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Optimised Only
            </button>
            <button
              onClick={() => setViewMode('ORIGINAL')}
              className={`px-2.5 py-1 rounded font-medium transition-all ${
                viewMode === 'ORIGINAL'
                  ? 'bg-slate-700 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Original Only
            </button>
          </div>
        </div>
      </div>

      {/* Gantt Legend */}
      <div className="flex flex-wrap items-center gap-3 py-3 border-b border-slate-800/60 text-xs">
        <span className="text-slate-400 font-medium">Activity Legend:</span>
        {Object.entries(TASK_COLORS).map(([key, style]) => (
          <div key={key} className="flex items-center space-x-1.5">
            <span className={`w-3 h-3 rounded-sm ${style.bg} border ${style.border}`}></span>
            <span className="text-slate-300 text-[11px]">{style.label}</span>
          </div>
        ))}
        <div className="ml-auto flex items-center space-x-3 text-[11px]">
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
            Critical Path
          </span>
          {viewMode === 'COMPARISON' && (
            <span className="flex items-center gap-2 text-slate-400 font-mono text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600">Top: Original</span>
              <span className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500 text-cyan-300">Bottom: Optimised</span>
            </span>
          )}
        </div>
      </div>

      {/* Gantt Timeline Container */}
      <div className="overflow-x-auto mt-4 pb-2">
        <div className="min-w-[850px]">
          {/* Time axis header */}
          <div className="grid grid-cols-[180px_1fr] items-center pb-2 text-xs font-mono text-slate-400 border-b border-slate-800">
            <div className="font-semibold text-slate-300">Flight & Gate</div>
            <div className="relative h-6 flex items-center">
              {timeMarks.map((minute) => {
                const leftPct = (minute / maxMinutes) * 100;
                return (
                  <div
                    key={minute}
                    style={{ left: `${leftPct}%` }}
                    className="absolute -translate-x-1/2 flex flex-col items-center"
                  >
                    <span className="text-[10px] text-slate-500">T+{minute}m</span>
                    <span className="h-1.5 w-px bg-slate-700"></span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Flights and Task Bars */}
          <div className="divide-y divide-slate-800/60">
            {filteredFlights.map((flight) => {
              const baselineDur = flight.baseline_duration_minutes;
              const optDur = flight.optimized_duration_minutes || baselineDur;
              const saved = Math.max(0, baselineDur - optDur);

              return (
                <div key={flight.id} className="py-4 hover:bg-slate-800/20 transition-colors rounded-lg px-1">
                  {/* Flight Info Row */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2.5">
                      <span className="text-sm font-bold text-white font-mono">{flight.flight_number}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium border border-slate-700">
                        {flight.aircraft_model}
                      </span>
                      <span className="text-xs text-cyan-400 font-mono">{flight.gate}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        flight.current_status === 'ON_TIME' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' :
                        flight.current_status === 'AT_RISK' ? 'bg-amber-950 text-amber-400 border border-amber-800/60' :
                        flight.current_status === 'DELAYED' ? 'bg-rose-950 text-rose-400 border border-rose-800/60' :
                        'bg-blue-950 text-blue-400 border border-blue-800/60'
                      }`}>
                        {flight.current_status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs font-mono">
                      <span className="text-slate-400">Target: <span className="text-white font-medium">{flight.target_turnaround_minutes}m</span></span>
                      <span className="text-slate-400">Baseline: <span className="text-slate-300 line-through">{baselineDur}m</span></span>
                      <span className="text-cyan-400 font-bold">Optimised: {optDur}m</span>
                      {saved > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 font-semibold border border-emerald-700/50">
                          -{saved}m ({(saved / baselineDur * 100).toFixed(0)}%)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tasks Timeline Track */}
                  <div className="grid grid-cols-[180px_1fr] items-center gap-3">
                    <div className="text-xs text-slate-400 flex flex-col justify-center">
                      <span className="text-[11px] text-slate-500 font-mono">Arrived: {flight.actual_arrival}</span>
                      <span className="text-[11px] text-slate-500 font-mono">Depart: {flight.scheduled_departure}</span>
                      <span className="text-[11px] text-slate-400 font-medium mt-1">{flight.tasks.length} Turnaround Tasks</span>
                    </div>

                    {/* Timeline bar area */}
                    <div className="relative h-24 bg-slate-950/60 rounded-xl border border-slate-800/80 p-2 overflow-hidden">
                      {/* Vertical grid lines */}
                      {timeMarks.map((minute) => {
                        const leftPct = (minute / maxMinutes) * 100;
                        return (
                          <div
                            key={minute}
                            style={{ left: `${leftPct}%` }}
                            className="absolute top-0 bottom-0 w-px bg-slate-800/30 pointer-events-none"
                          ></div>
                        );
                      })}

                      {/* Render Tasks */}
                      {flight.tasks.map((task) => {
                        const color = TASK_COLORS[task.task_type] || {
                          bg: 'bg-slate-600',
                          border: 'border-slate-400',
                          text: 'text-slate-200'
                        };

                        // Calculate positions
                        const origLeftPct = (task.original_start / maxMinutes) * 100;
                        const origWidthPct = (task.duration_minutes / maxMinutes) * 100;

                        const optStart = task.optimized_start !== null ? task.optimized_start : task.original_start;
                        const optLeftPct = (optStart / maxMinutes) * 100;
                        const optWidthPct = (task.duration_minutes / maxMinutes) * 100;

                        const isCritical = task.is_critical_path;

                        return (
                          <React.Fragment key={task.id}>
                            {/* Original / Baseline Task Bar */}
                            {(viewMode === 'COMPARISON' || viewMode === 'ORIGINAL') && (
                              <div
                                style={{
                                  left: `${origLeftPct}%`,
                                  width: `${Math.max(1.8, origWidthPct)}%`,
                                  top: viewMode === 'COMPARISON' ? '4px' : '22px',
                                  height: viewMode === 'COMPARISON' ? '32px' : '42px',
                                }}
                                onMouseEnter={() => setHoveredTask({ task, flight, type: 'ORIGINAL' })}
                                onMouseLeave={() => setHoveredTask(null)}
                                onClick={() => onSelectTaskForDelay && onSelectTaskForDelay(flight.id, task.id)}
                                className={`absolute cursor-pointer rounded-md transition-all opacity-75 hover:opacity-100 hover:z-20 border ${color.border} ${
                                  viewMode === 'COMPARISON' ? 'bg-slate-800/80 border-dashed' : color.bg
                                } p-1 overflow-hidden shadow-sm flex flex-col justify-center`}
                              >
                                <div className="truncate text-[10px] font-medium leading-none text-slate-200">
                                  {task.name}
                                </div>
                                <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                                  {task.original_start}-{task.original_end}m
                                </div>
                              </div>
                            )}

                            {/* Optimised Task Bar */}
                            {(viewMode === 'COMPARISON' || viewMode === 'OPTIMIZED') && (
                              <div
                                style={{
                                  left: `${optLeftPct}%`,
                                  width: `${Math.max(1.8, optWidthPct)}%`,
                                  top: viewMode === 'COMPARISON' ? '42px' : '22px',
                                  height: viewMode === 'COMPARISON' ? '36px' : '42px',
                                }}
                                onMouseEnter={() => setHoveredTask({ task, flight, type: 'OPTIMIZED' })}
                                onMouseLeave={() => setHoveredTask(null)}
                                onClick={() => onSelectTaskForDelay && onSelectTaskForDelay(flight.id, task.id)}
                                className={`absolute cursor-pointer rounded-md transition-all hover:scale-[1.02] hover:z-30 border ${
                                  isCritical ? 'border-rose-400 critical-glow shadow-rose-900/50' : color.border
                                } ${color.bg} p-1 overflow-hidden shadow-md flex flex-col justify-center`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="truncate text-[10px] font-semibold leading-tight text-white">
                                    {task.name}
                                  </span>
                                  {isCritical && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block animate-ping"></span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between text-[9px] text-slate-200 font-mono mt-0.5">
                                  <span>{optStart}-{optStart + task.duration_minutes}m</span>
                                  <span className="text-cyan-200">{task.duration_minutes}m</span>
                                </div>
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Task Tooltip / Detail Card */}
      {hoveredTask && (
        <div className="mt-4 p-3.5 bg-slate-950/90 border border-cyan-500/40 rounded-xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs animate-in fade-in">
          <div className="flex items-start space-x-3">
            <div className={`p-2 rounded-lg ${TASK_COLORS[hoveredTask.task.task_type]?.bg || 'bg-slate-800'}`}>
              <Info className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-white text-sm">{hoveredTask.task.name}</span>
                <span className="font-mono text-cyan-400">[{hoveredTask.flight.flight_number}]</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300">
                  {hoveredTask.type}
                </span>
                {hoveredTask.task.is_critical_path && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-950 text-rose-300 border border-rose-800">
                    CRITICAL PATH
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-4 text-slate-300 mt-1 font-mono text-[11px]">
                <span>Duration: <strong className="text-white">{hoveredTask.task.duration_minutes}m</strong></span>
                <span>Scheduled: <strong>T+{hoveredTask.task.optimized_start ?? hoveredTask.task.original_start}m → T+{hoveredTask.task.optimized_end ?? hoveredTask.task.original_end}m</strong></span>
                <span>Required Skill: <strong className="text-cyan-300">{hoveredTask.task.required_skill}</strong></span>
              </div>
            </div>
          </div>

          {/* Assigned Staff & Equipment */}
          <div className="flex items-center space-x-4 border-t md:border-t-0 md:border-l border-slate-800 pt-2 md:pt-0 md:pl-4 font-mono text-[11px]">
            <div>
              <span className="text-slate-400 block text-[10px]">ASSIGNED STAFF:</span>
              <div className="flex items-center gap-1 mt-0.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-white font-medium">
                  {hoveredTask.task.assigned_staff_ids.length > 0
                    ? hoveredTask.task.assigned_staff_ids.map(id => staffMap[id]?.name || id).join(', ')
                    : 'Auto-allocating'}
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px]">GROUND EQUIPMENT:</span>
              <div className="flex items-center gap-1 mt-0.5">
                <Wrench className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-white font-medium">
                  {hoveredTask.task.assigned_equipment_ids.length > 0
                    ? hoveredTask.task.assigned_equipment_ids.map(id => eqMap[id]?.name || id).join(', ')
                    : (hoveredTask.task.required_equipment_type || 'None')}
                </span>
              </div>
            </div>

            <button
              onClick={() => onSelectTaskForDelay && onSelectTaskForDelay(hoveredTask.flight.id, hoveredTask.task.id)}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-sans text-xs flex items-center gap-1 transition-all"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Simulate Delay</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

