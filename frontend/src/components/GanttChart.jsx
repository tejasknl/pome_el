import React, { useState, useMemo } from 'react';
import { Layers, Download, Clock, UserCheck, Wrench, AlertCircle, ArrowRight, CheckCircle2, ChevronRight, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import { downloadFlightReport } from '../api';

// Rich Complementary Color Harmonization for Turnaround Activities
const TASK_STYLES = {
  DEBARKATION: {
    bg: 'bg-cyan-600 hover:bg-cyan-700',
    border: 'border-cyan-700',
    text: 'text-white',
    badge: 'bg-cyan-950/40 text-cyan-100',
    dot: 'bg-cyan-500',
    short: 'Debark',
    label: 'Debarkation'
  },
  BAGGAGE_UNLOAD: {
    bg: 'bg-amber-500 hover:bg-amber-600',
    border: 'border-amber-600',
    text: 'text-slate-950 font-bold',
    badge: 'bg-amber-900/30 text-amber-950',
    dot: 'bg-amber-500',
    short: 'Bag Offload',
    label: 'Inbound Baggage'
  },
  CABIN_CLEANING: {
    bg: 'bg-emerald-600 hover:bg-emerald-700',
    border: 'border-emerald-700',
    text: 'text-white',
    badge: 'bg-emerald-950/40 text-emerald-100',
    dot: 'bg-emerald-500',
    short: 'Cabin Clean',
    label: 'Cabin Cleaning'
  },
  REFUELING: {
    bg: 'bg-purple-600 hover:bg-purple-700',
    border: 'border-purple-700',
    text: 'text-white',
    badge: 'bg-purple-950/40 text-purple-100',
    dot: 'bg-purple-500',
    short: 'Refueling',
    label: 'Jet-A1 Fuel'
  },
  CATERING: {
    bg: 'bg-orange-500 hover:bg-orange-600',
    border: 'border-orange-600',
    text: 'text-white',
    badge: 'bg-orange-950/40 text-orange-100',
    dot: 'bg-orange-500',
    short: 'Catering',
    label: 'Galley Catering'
  },
  MAINTENANCE_INSPECTION: {
    bg: 'bg-indigo-600 hover:bg-indigo-700',
    border: 'border-indigo-700',
    text: 'text-white',
    badge: 'bg-indigo-950/40 text-indigo-100',
    dot: 'bg-indigo-500',
    short: 'Inspection',
    label: 'Transit Inspection'
  },
  BAGGAGE_LOAD: {
    bg: 'bg-yellow-400 hover:bg-yellow-500',
    border: 'border-yellow-600',
    text: 'text-slate-950 font-black',
    badge: 'bg-yellow-900/30 text-slate-950',
    dot: 'bg-yellow-400',
    short: 'Bag Load',
    label: 'Outbound Baggage'
  },
  BOARDING: {
    bg: 'bg-blue-600 hover:bg-blue-700',
    border: 'border-blue-700',
    text: 'text-white',
    badge: 'bg-blue-950/40 text-blue-100',
    dot: 'bg-blue-600',
    short: 'Boarding',
    label: 'Passenger Boarding'
  },
  PUSHBACK_PREP: {
    bg: 'bg-rose-600 hover:bg-rose-700',
    border: 'border-rose-700',
    text: 'text-white',
    badge: 'bg-rose-950/40 text-rose-100',
    dot: 'bg-rose-600',
    short: 'Pushback',
    label: 'Pushback Clearance'
  },
};

const AIRLINE_BADGES = {
  'Air India': 'bg-red-50 text-red-700 border-red-200',
  'IndiGo': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Vistara': 'bg-purple-50 text-purple-700 border-purple-200',
  'Akasa Air': 'bg-orange-50 text-orange-700 border-orange-200',
  'SpiceJet': 'bg-rose-50 text-rose-700 border-rose-200',
};

// Greedy sub-lane packing: assigns concurrent tasks to non-colliding vertical lanes
function computeNonOverlappingLanes(tasks, isOriginal = false) {
  const sorted = [...tasks].sort((a, b) => {
    const startA = isOriginal ? a.original_start : (a.optimized_start ?? a.original_start);
    const startB = isOriginal ? b.original_start : (b.optimized_start ?? b.original_start);
    return startA - startB;
  });

  const laneEndTimes = [];
  const taskLaneMap = {};

  sorted.forEach(task => {
    const start = isOriginal ? task.original_start : (task.optimized_start ?? task.original_start);
    const end = start + task.duration_minutes;
    let placed = false;

    for (let i = 0; i < laneEndTimes.length; i++) {
      if (laneEndTimes[i] <= start) {
        taskLaneMap[task.id] = i;
        laneEndTimes[i] = end;
        placed = true;
        break;
      }
    }

    if (!placed) {
      taskLaneMap[task.id] = laneEndTimes.length;
      laneEndTimes.push(end);
    }
  });

  return { taskLaneMap, laneCount: Math.max(1, laneEndTimes.length) };
}

export default function GanttChart({ flights = [], staff = [], equipment = [], isOptimized, onSelectTaskForDelay }) {
  const [selectedFlightId, setSelectedFlightId] = useState('ALL');
  const [viewMode, setViewMode] = useState('OPTIMIZED'); // 'OPTIMIZED', 'BASELINE', 'COMPARISON'
  const [zoomScale, setZoomScale] = useState('AUTO'); // 'AUTO' (100m for opt, 160m for base), '100m', '160m'
  const [hoveredTask, setHoveredTask] = useState(null);

  const staffMap = useMemo(() => {
    const map = {};
    (staff || []).forEach(s => { map[s.id] = s; });
    return map;
  }, [staff]);

  const eqMap = useMemo(() => {
    const map = {};
    (equipment || []).forEach(e => { map[e.id] = e; });
    return map;
  }, [equipment]);

  const filteredFlights = selectedFlightId === 'ALL'
    ? flights
    : flights.filter(f => f.id === selectedFlightId);

  // Dynamic Responsive Timeline Scale
  // In Optimized mode, all flights complete within ~77m. Setting horizon to 100m expands task width by 60%,
  // completely eliminating tag truncation and making every task immediately readable without clicking!
  const maxMinutes = useMemo(() => {
    if (zoomScale === '100m') return 100;
    if (zoomScale === '160m') return 160;
    // AUTO:
    return viewMode === 'OPTIMIZED' ? 100 : 160;
  }, [zoomScale, viewMode]);

  const timeMarks = useMemo(() => {
    if (maxMinutes <= 100) {
      return [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    }
    return [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150];
  }, [maxMinutes]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      {/* Top Controls & Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
              Operations Timeline
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Collision-Free Parallel Schedule</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>Aircraft Turnaround Gantt Schedule</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sequential and concurrent ramp servicing timeline with direct readable task tags and audit report exports
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          {/* Flight Filter */}
          <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
            <button
              onClick={() => setSelectedFlightId('ALL')}
              className={`px-2.5 py-1 rounded font-semibold transition-all ${
                selectedFlightId === 'ALL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Aircraft ({flights.length})
            </button>
            {flights.map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedFlightId(f.id)}
                className={`px-2 py-1 rounded font-mono font-medium transition-all ${
                  selectedFlightId === f.id
                    ? 'bg-blue-600 text-white shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.flight_number}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
            <button
              onClick={() => setViewMode('OPTIMIZED')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                viewMode === 'OPTIMIZED'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Optimized (Parallel)
            </button>
            <button
              onClick={() => setViewMode('BASELINE')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                viewMode === 'BASELINE'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Baseline (Serialized)
            </button>
          </div>

          {/* Timeline Horizon Scale Toggle */}
          <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
            <button
              onClick={() => setZoomScale(maxMinutes === 100 ? '160m' : '100m')}
              className="px-2.5 py-1 rounded font-semibold text-slate-700 hover:bg-slate-200/70 transition-all flex items-center gap-1"
              title="Toggle timeline zoom between focused 100m and full 160m"
            >
              {maxMinutes <= 100 ? <ZoomOut className="w-3.5 h-3.5 text-blue-600" /> : <ZoomIn className="w-3.5 h-3.5 text-blue-600" />}
              <span>Scale: {maxMinutes}m</span>
            </button>
          </div>
        </div>
      </div>

      {/* Activity Legend with Rich Complementary Colors */}
      <div className="flex flex-wrap items-center gap-3 py-3 border-b border-slate-100 text-xs">
        <span className="text-slate-400 font-semibold text-[11px] uppercase tracking-wider">Activities:</span>
        {Object.entries(TASK_STYLES).map(([key, style]) => (
          <div key={key} className="flex items-center space-x-1.5">
            <span className={`w-3 h-3 rounded-sm ${style.bg} border ${style.border} shadow-2xs`}></span>
            <span className="text-slate-700 text-[11px] font-semibold">{style.label}</span>
          </div>
        ))}
        <div className="ml-auto flex items-center space-x-3 text-[11px]">
          <span className="flex items-center gap-1.5 text-red-600 font-bold">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            Critical Path (★)
          </span>
          <span className="text-slate-400">• Click any task to inject disruption delay</span>
        </div>
      </div>

      {/* Gantt Timeline Container */}
      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[1000px]">
          {/* Time scale ruler */}
          <div className="grid grid-cols-[220px_1fr] items-center pb-2 border-b border-slate-200 text-xs font-mono text-slate-500">
            <div className="font-semibold text-slate-700 pl-1 uppercase tracking-wider text-[11px]">
              Aircraft &amp; Route
            </div>
            <div className="relative h-6 flex items-center">
              {timeMarks.map((minute) => {
                const leftPct = (minute / maxMinutes) * 100;
                return (
                  <div
                    key={minute}
                    style={{ left: `${leftPct}%` }}
                    className="absolute -translate-x-1/2 flex flex-col items-center pointer-events-none"
                  >
                    <span className="text-[10px] font-bold text-slate-600">+{minute}m</span>
                    <span className="h-2 w-px bg-slate-300"></span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Flights List */}
          <div className="divide-y divide-slate-100">
            {filteredFlights.map((flight) => {
              const baselineDur = flight.baseline_duration_minutes;
              const optDur = flight.optimized_duration_minutes || baselineDur;
              const saved = Math.max(0, baselineDur - optDur);
              const airlineBadge = AIRLINE_BADGES[flight.airline] || 'bg-slate-50 text-slate-700 border-slate-200';

              // Compute non-overlapping lanes for parallel tasks
              const isBaseMode = viewMode === 'BASELINE';
              
              // Lane computation
              const optLanes = computeNonOverlappingLanes(flight.tasks, false);
              const baseLanes = computeNonOverlappingLanes(flight.tasks, true);

              const activeLanes = isBaseMode ? baseLanes : optLanes;
              const laneHeight = 36;
              const laneGap = 6;
              const trackHeight = Math.max(1, activeLanes.laneCount) * (laneHeight + laneGap) + 12;

              return (
                <div key={flight.id} className="py-4 hover:bg-slate-50/60 transition-colors rounded-xl px-2">
                  {/* Flight Header Row */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2.5 flex-wrap">
                      <span className="text-base font-extrabold text-slate-900 font-mono">
                        {flight.flight_number}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-bold border ${airlineBadge}`}>
                        {flight.airline}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium border border-slate-200">
                        {flight.aircraft_model}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-bold border border-blue-200">
                        {flight.gate}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs">
                      <span className="text-slate-500 font-medium">
                        Target: <strong className="text-slate-800">{flight.target_turnaround_minutes}m</strong>
                      </span>
                      <span className="text-slate-400">|</span>
                      <span className="text-slate-500 font-medium">
                        Baseline: <span className="text-slate-500 line-through">{baselineDur}m</span>
                      </span>
                      <span className="text-slate-400">|</span>
                      <span className="text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Optimized: {optDur}m
                      </span>
                      {saved > 0 && (
                        <span className="px-2 py-0.5 rounded font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          -{saved}m ({(saved / baselineDur * 100).toFixed(0)}%)
                        </span>
                      )}

                      {/* Download Individual Flight Report */}
                      <button
                        onClick={() => downloadFlightReport(flight.id, flight.flight_number)}
                        className="flex items-center space-x-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition-colors ml-2"
                        title={`Download individual turnaround report for ${flight.flight_number}`}
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-600" />
                        <span>PDF Report</span>
                      </button>
                    </div>
                  </div>

                  {/* Immediate Turnaround Sequence Strip (Read without clicking!) */}
                  <div className="flex items-center gap-1.5 flex-wrap text-xs py-1.5 mb-2 pl-1 bg-slate-50/80 rounded-lg border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1.5 mr-1">
                      Task Chain:
                    </span>
                    {flight.tasks.map((t) => {
                      const style = TASK_STYLES[t.task_type] || {
                        bg: 'bg-slate-600',
                        text: 'text-white',
                        short: t.name
                      };
                      return (
                        <span
                          key={t.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold shadow-2xs ${style.bg} ${style.text}`}
                        >
                          <span>{style.short}</span>
                          <span className="font-mono opacity-85 text-[9px] font-normal">({t.duration_minutes}m)</span>
                          {t.is_critical_path && <span className="text-yellow-300 font-black text-[11px]">★</span>}
                        </span>
                      );
                    })}
                  </div>

                  {/* Tasks Timeline Track */}
                  <div className="grid grid-cols-[220px_1fr] items-center gap-3">
                    {/* Left Meta Column */}
                    <div className="text-xs text-slate-500 flex flex-col justify-center pr-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 py-0.5">
                        <span>Arrival:</span>
                        <strong className="text-slate-700 font-mono">{flight.actual_arrival}</strong>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 py-0.5">
                        <span>Departure:</span>
                        <strong className="text-slate-700 font-mono">{flight.scheduled_departure}</strong>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 py-0.5">
                        <span>Tasks:</span>
                        <strong className="text-slate-700 font-mono">{flight.tasks.length} Operations</strong>
                      </div>
                      <div className="text-[10px] text-blue-600 font-semibold mt-1">
                        {activeLanes.laneCount} Concurrent Lane{activeLanes.laneCount > 1 ? 's' : ''}
                      </div>
                    </div>

                    {/* Timeline Canvas with Lanes */}
                    <div
                      style={{ height: `${trackHeight}px` }}
                      className="relative bg-slate-50/70 rounded-xl border border-slate-200 p-2 overflow-hidden shadow-inner transition-all duration-300"
                    >
                      {/* Vertical grid lines */}
                      {timeMarks.map((minute) => {
                        const leftPct = (minute / maxMinutes) * 100;
                        return (
                          <div
                            key={minute}
                            style={{ left: `${leftPct}%` }}
                            className="absolute top-0 bottom-0 w-px bg-slate-200/80 pointer-events-none"
                          ></div>
                        );
                      })}

                      {/* Render Non-Overlapping Tasks with Rich Complementary Colors & Crisp Readable Text */}
                      {flight.tasks.map((task) => {
                        const style = TASK_STYLES[task.task_type] || {
                          bg: 'bg-slate-700',
                          border: 'border-slate-800',
                          text: 'text-white',
                          badge: 'bg-slate-900/40 text-slate-100',
                          short: task.name,
                          label: task.name
                        };

                        const isOriginal = viewMode === 'BASELINE';
                        const startMins = isOriginal ? task.original_start : (task.optimized_start ?? task.original_start);
                        const leftPct = (startMins / maxMinutes) * 100;
                        const widthPct = (task.duration_minutes / maxMinutes) * 100;
                        const laneIdx = activeLanes.taskLaneMap[task.id] || 0;
                        const topPx = 6 + laneIdx * (laneHeight + laneGap);

                        const isCritical = task.is_critical_path;

                        return (
                          <div
                            key={task.id}
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.max(4.5, widthPct)}%`,
                              minWidth: '78px',
                              top: `${topPx}px`,
                              height: `${laneHeight}px`,
                            }}
                            onMouseEnter={() => setHoveredTask({ task, flight, isOriginal })}
                            onMouseLeave={() => setHoveredTask(null)}
                            onClick={() => onSelectTaskForDelay && onSelectTaskForDelay(flight.id, task.id)}
                            className={`absolute cursor-pointer rounded-lg border transition-all shadow-xs flex items-center px-2 z-10 hover:z-30 hover:shadow-md hover:scale-[1.01] select-none ${style.bg} ${style.border} ${style.text} ${
                              isCritical ? 'ring-2 ring-red-500 border-l-4 border-l-red-600' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between w-full overflow-hidden pointer-events-none">
                              {/* Distinct, Simple-to-read Short Name */}
                              <span className="font-extrabold text-xs truncate leading-tight tracking-tight">
                                {style.short}
                              </span>

                              {/* Duration Pill */}
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-black ml-1.5 shrink-0 ${style.badge}`}>
                                {task.duration_minutes}m
                              </span>

                              {/* Critical Path Star */}
                              {isCritical && (
                                <span className="text-yellow-300 font-black text-xs ml-1 shrink-0 drop-shadow-xs" title="Critical Path Task">
                                  ★
                                </span>
                              )}
                            </div>
                          </div>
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

      {/* Task Hover Inspector Card */}
      <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 min-h-[76px] flex items-center justify-between text-xs">
        {hoveredTask ? (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-4">
              <div className="p-2 rounded-lg bg-blue-600 text-white font-bold font-mono text-sm shadow-xs">
                {hoveredTask.task.id}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-slate-900 text-sm">{hoveredTask.task.name}</h4>
                  <span className="text-slate-400">•</span>
                  <span className="font-semibold text-blue-700">{hoveredTask.flight.flight_number} ({hoveredTask.flight.airline})</span>
                  {hoveredTask.task.is_critical_path && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 flex items-center gap-1">
                      <span>★ Critical Path Activity</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-4 text-slate-600 mt-1 text-[11px]">
                  <span>Timeline: <strong>{(hoveredTask.task.optimized_start ?? hoveredTask.task.original_start)} - {(hoveredTask.task.optimized_start ?? hoveredTask.task.original_start) + hoveredTask.task.duration_minutes}m</strong> (Duration: {hoveredTask.task.duration_minutes}m)</span>
                  <span>•</span>
                  <span>Precedence: {hoveredTask.task.dependencies.length > 0 ? hoveredTask.task.dependencies.join(', ') : 'Gate Arrival (Immediate)'}</span>
                  <span>•</span>
                  <span>Required Skill: {hoveredTask.task.required_skill.replace('_', ' ')}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onSelectTaskForDelay && onSelectTaskForDelay(hoveredTask.flight.id, hoveredTask.task.id)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition-colors shadow-sm flex items-center space-x-1.5"
            >
              <span>Inject Disruption</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="text-slate-500 flex items-center space-x-2 w-full justify-center">
            <Clock className="w-4 h-4 text-blue-500" />
            <span>Hover over any turnaround activity bar to inspect assigned personnel, equipment, precedence, and duration details</span>
          </div>
        )}
      </div>
    </div>
  );
}
