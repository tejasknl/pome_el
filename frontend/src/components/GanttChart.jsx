import React, { useState, useMemo } from 'react';
import { Clock, ZoomIn, ZoomOut, FileText, Layers, ArrowLeftRight } from 'lucide-react';
import { downloadFlightReport } from '../api';

// ─── Single unified color per mode (No royal blue, no amber, no black/white) ───
// Optimized Operations = Deep Oceanic Teal
// Baseline Operations  = Refined Neutral Slate
const OPT_STYLE = {
  bg: 'bg-teal-600 hover:bg-teal-700',
  border: 'border-teal-700',
  text: 'text-white',
  badge: 'bg-teal-800 text-teal-100',
};

const BASE_STYLE = {
  bg: 'bg-slate-600 hover:bg-slate-700',
  border: 'border-slate-700',
  text: 'text-white',
  badge: 'bg-slate-800 text-slate-100',
};

const TASK_SHORT = {
  DEBARKATION: 'Debark',
  BAGGAGE_UNLOAD: 'Bag Offload',
  CABIN_CLEANING: 'Cabin Clean',
  REFUELING: 'Refuel',
  CATERING: 'Catering',
  MAINTENANCE_INSPECTION: 'Inspect',
  BAGGAGE_LOAD: 'Bag Load',
  BOARDING: 'Boarding',
  PUSHBACK_PREP: 'Pushback',
};

const AIRLINE_BADGES = {
  'Air India': 'bg-red-50 text-red-700 border-red-200',
  'IndiGo': 'bg-blue-50 text-blue-700 border-blue-200',
  'Vistara': 'bg-purple-50 text-purple-700 border-purple-200',
  'Akasa Air': 'bg-orange-50 text-orange-700 border-orange-200',
  'SpiceJet': 'bg-rose-50 text-rose-700 border-rose-200',
};

// Fixed full horizon: all baseline and optimized tasks finish by 150m.
// 165m guarantees that every task fits with zero overflow past 100%.
const TIMELINE_TOTAL_MINUTES = 165;
const TIME_MARKS = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165];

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
      if (laneEndTimes[i] <= start) { taskLaneMap[task.id] = i; laneEndTimes[i] = end; placed = true; break; }
    }
    if (!placed) { taskLaneMap[task.id] = laneEndTimes.length; laneEndTimes.push(end); }
  });
  return { taskLaneMap, laneCount: Math.max(1, laneEndTimes.length) };
}

export default function GanttChart({ flights = [], staff = [], equipment = [], isOptimized, onSelectTaskForDelay }) {
  const [selectedFlightId, setSelectedFlightId] = useState('ALL');
  const [viewMode, setViewMode] = useState('OPTIMIZED');
  const [isZoomed, setIsZoomed] = useState(false); // false = Fit (1x), true = Wide (1.8x with sideways scrolling)
  const [hoveredTask, setHoveredTask] = useState(null);

  const filteredFlights = selectedFlightId === 'ALL' ? flights : flights.filter(f => f.id === selectedFlightId);
  const isBaseMode = viewMode === 'BASELINE';
  const activeStyle = isBaseMode ? BASE_STYLE : OPT_STYLE;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs w-full max-w-full min-w-0">
      {/* Header & Controls */}
      <div className="pb-5 border-b border-slate-100 space-y-3.5">
        {/* Row 1: Title and Core Mode/Scale Toggles */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
              Compare serialized baseline vs CP-SAT parallelized operations across all gates
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            {/* View Mode Toggle: Blue for Optimized, Amber for Baseline */}
            <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs">
              <button
                onClick={() => setViewMode('OPTIMIZED')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'OPTIMIZED' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Optimized
              </button>
              <button
                onClick={() => setViewMode('BASELINE')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'BASELINE' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Baseline
              </button>
            </div>

            {/* Scale Toggle: 1.0x (Fit) vs 1.6x (Expanded sideways scrollable) */}
            <button
              onClick={() => setScale(isZoomed ? '1.0x' : '1.6x')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                isZoomed
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
              title={isZoomed ? "Switch to standard scale (1.0x)" : "Expand scale to 1.6x with horizontal scrolling"}
            >
              {isZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5 text-blue-600" />}
              <span>Scale: {scale}</span>
            </button>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>Aircraft Turnaround Gantt Schedule</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Turnaround timeline from arrival to departure with parallel lane allocation
          </p>
        </div>

        {/* Row 2: Flight Filters Bar - with dedicated horizontal scrolling so it NEVER gets cut off */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
            Filter Flight:
          </span>
          <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs shrink-0">
            <button
              onClick={() => setSelectedFlightId('ALL')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                selectedFlightId === 'ALL' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({flights.length})
            </button>
            {flights.map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedFlightId(f.id)}
                className={`px-2.5 py-1 rounded-lg font-mono font-bold transition-all ${
                  selectedFlightId === f.id ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.flight_number}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Clean and unbranded */}
          <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs">
            <button
              onClick={() => setViewMode('OPTIMIZED')}
              className={`px-3.5 py-1.5 rounded-lg font-bold transition-all ${
                viewMode === 'OPTIMIZED' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Optimized
            </button>
            <button
              onClick={() => setViewMode('BASELINE')}
              className={`px-3.5 py-1.5 rounded-lg font-bold transition-all ${
                viewMode === 'BASELINE' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Baseline
            </button>
          </div>

          {/* Zoom / Scale Toggle: Scales canvas width and enables smooth sideways scrolling */}
          <button
            onClick={() => setIsZoomed(!isZoomed)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
              isZoomed
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
            title={isZoomed ? "Switch to Fit Screen View" : "Expand scale with sideways scroll"}
          >
            {isZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            <span>{isZoomed ? 'Scale: Fit (1x)' : 'Scale: Wide (1.8x)'}</span>
          </button>
        </div>
      </div>

      {/* Clean Legend - NO Royal Blue or Amber labels */}
      <div className="flex flex-wrap items-center justify-between py-3 border-b border-slate-100 text-xs text-slate-600">
        <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-medium">
          <span className="w-2 h-2 rounded-full bg-slate-400"></span>
          <span>Timeline Horizon: 0 to 165 minutes</span>
          {isZoomed && (
            <span className="inline-flex items-center gap-1 text-blue-600 font-semibold ml-2 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
              <ArrowLeftRight className="w-3 h-3" />
              <span>Sideways scroll enabled — scroll horizontally to explore</span>
            </span>
          )}
        </div>
        <div className="flex items-center space-x-4 text-[11px]">
          <span className="flex items-center gap-1.5 text-red-600 font-bold">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            Critical Path (★)
          </span>
          <span className="text-slate-400">• Click any task to inject disruption delay</span>
        </div>
      </div>

      {/* Horizontal Scrollable Timeline Container */}
      <div className="mt-4 horizontal-scroll-container overflow-x-auto border border-slate-200/80 rounded-2xl bg-white shadow-2xs">
        <div
          style={{ minWidth: isZoomed ? '1850px' : '1050px' }}
          className="transition-all duration-300 p-5"
        >
          {/* Ruler */}
          <div className="grid grid-cols-[220px_1fr] items-center pb-2.5 border-b border-slate-200 text-xs font-mono text-slate-500">
            <div className="font-semibold text-slate-700 pl-1 uppercase tracking-wider text-[11px]">
              Aircraft &amp; Route
            </div>
            <div className="relative h-6 flex items-center pr-2">
              {TIME_MARKS.map(m => (
                <div
                  key={m}
                  style={{ left: `${(m / TIMELINE_TOTAL_MINUTES) * 100}%` }}
                  className="absolute -translate-x-1/2 flex flex-col items-center pointer-events-none"
                >
                  <span className="text-[10px] font-bold text-slate-600">+{m}m</span>
                  <span className="h-2 w-px bg-slate-300" />
                </div>
              ))}
            </div>
          </div>

          {/* Flights List */}
          <div className="divide-y divide-slate-100">
            {filteredFlights.map(flight => {
              const baseDur = flight.baseline_duration_minutes;
              const optDur = flight.optimized_duration_minutes || baseDur;
              const saved = Math.max(0, baseDur - optDur);
              const activeLanes = computeNonOverlappingLanes(flight.tasks, isBaseMode);
              const laneH = 36, laneGap = 6;
              const trackH = Math.max(1, activeLanes.laneCount) * (laneH + laneGap) + 12;
              const airlineBadge = AIRLINE_BADGES[flight.airline] || 'bg-slate-50 text-slate-700 border-slate-200';

              return (
                <div key={flight.id} className="py-4 hover:bg-slate-50/60 transition-colors rounded-xl px-2">
                  {/* Flight Header */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2.5 flex-wrap">
                      <span className="text-base font-extrabold text-slate-900 font-mono">{flight.flight_number}</span>
                      <span className={`px-2 py-0.5 rounded text-xs font-bold border ${airlineBadge}`}>{flight.airline}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium border border-slate-200">{flight.aircraft_model}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-bold border border-blue-200">{flight.gate}</span>
                    </div>
                    <div className="flex items-center space-x-3 text-xs">
                      <span className="text-slate-500 font-medium">
                        Target: <strong className="text-slate-800">{flight.target_turnaround_minutes}m</strong>
                      </span>
                      <span className="text-slate-400">|</span>
                      <span className="text-slate-500 font-medium">
                        Baseline: <span className="text-slate-400 line-through">{baseDur}m</span>
                      </span>
                      <span className="text-slate-400">|</span>
                      <span className={`font-bold px-2 py-0.5 rounded border ${
                        isBaseMode ? 'text-slate-800 bg-slate-100 border-slate-300' : 'text-teal-800 bg-teal-50 border-teal-200'
                      }`}>
                        {isBaseMode ? `Baseline: ${baseDur}m` : `Optimized: ${optDur}m`}
                      </span>
                      {saved > 0 && !isBaseMode && (
                        <span className="px-2 py-0.5 rounded font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          -{saved}m ({(saved / baseDur * 100).toFixed(0)}%)
                        </span>
                      )}
                      <button
                        onClick={() => downloadFlightReport(flight.id, flight.flight_number)}
                        className="flex items-center space-x-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition-colors ml-1"
                        title="Download individual turnaround report"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-600" />
                        <span>PDF Report</span>
                      </button>
                    </div>
                  </div>

                  {/* Timeline Track */}
                  <div className="grid grid-cols-[220px_1fr] items-center gap-3">
                    <div className="text-xs text-slate-500 flex flex-col justify-center pr-2">
                      <div className="flex items-center justify-between text-[11px] py-0.5"><span>Arrival:</span><strong className="text-slate-700 font-mono">{flight.actual_arrival}</strong></div>
                      <div className="flex items-center justify-between text-[11px] py-0.5"><span>Departure:</span><strong className="text-slate-700 font-mono">{flight.scheduled_departure}</strong></div>
                      <div className="text-[10px] text-blue-600 font-semibold mt-1">{activeLanes.laneCount} Parallel Lane{activeLanes.laneCount > 1 ? 's' : ''}</div>
                    </div>

                    {/* Timeline Canvas - NO overflow-hidden cutting off tasks */}
                    <div
                      style={{ height: `${trackH}px` }}
                      className="relative bg-slate-50/70 rounded-xl border border-slate-200 p-2 shadow-inner transition-all duration-300"
                    >
                      {/* Grid lines */}
                      {TIME_MARKS.map(m => (
                        <div
                          key={m}
                          style={{ left: `${(m / TIMELINE_TOTAL_MINUTES) * 100}%` }}
                          className="absolute top-0 bottom-0 w-px bg-slate-200/80 pointer-events-none"
                        />
                      ))}

                      {/* Render Tasks */}
                      {flight.tasks.map(task => {
                        const shortName = TASK_SHORT[task.task_type] || task.name;
                        const startM = isBaseMode ? task.original_start : (task.optimized_start ?? task.original_start);
                        const leftPct = (startM / TIMELINE_TOTAL_MINUTES) * 100;
                        const widthPct = (task.duration_minutes / TIMELINE_TOTAL_MINUTES) * 100;
                        const laneIdx = activeLanes.taskLaneMap[task.id] || 0;
                        const topPx = 6 + laneIdx * (laneH + laneGap);
                        const isCritical = task.is_critical_path;

                        return (
                          <div
                            key={task.id}
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.max(4.5, widthPct)}%`,
                              minWidth: isZoomed ? '95px' : '75px',
                              top: `${topPx}px`,
                              height: `${laneH}px`,
                            }}
                            onMouseEnter={() => setHoveredTask({ task, flight, isOriginal: isBaseMode })}
                            onMouseLeave={() => setHoveredTask(null)}
                            onClick={() => onSelectTaskForDelay?.(flight.id, task.id)}
                            className={`absolute cursor-pointer rounded-lg border transition-all flex items-center px-2 z-10 hover:z-30 hover:shadow-md hover:scale-[1.01] select-none ${activeStyle.bg} ${activeStyle.border} ${activeStyle.text} ${
                              isCritical ? 'ring-2 ring-red-500 border-l-4 border-l-red-600' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between w-full overflow-hidden pointer-events-none">
                              <span className="font-extrabold text-xs truncate leading-tight tracking-tight">{shortName}</span>
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-black ml-1.5 shrink-0 ${activeStyle.badge}`}>{task.duration_minutes}m</span>
                              {isCritical && <span className="text-yellow-300 font-black text-xs ml-1 shrink-0 drop-shadow-xs" title="Critical Path Task">★</span>}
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

      {/* Hover Inspector Card */}
      <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 min-h-[72px] flex items-center justify-between text-xs">
        {hoveredTask ? (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-4">
              <div className={`p-2 rounded-lg font-bold font-mono text-sm shadow-xs text-white ${isBaseMode ? 'bg-slate-700' : 'bg-teal-600'}`}>
                {hoveredTask.task.id}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-slate-900 text-sm">{hoveredTask.task.name}</h4>
                  <span className="text-slate-400">•</span>
                  <span className="font-semibold text-blue-700">{hoveredTask.flight.flight_number} ({hoveredTask.flight.airline})</span>
                  {hoveredTask.task.is_critical_path && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      ★ Critical Path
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
              onClick={() => onSelectTaskForDelay?.(hoveredTask.flight.id, hoveredTask.task.id)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors shadow-xs"
            >
              Inject Disruption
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
