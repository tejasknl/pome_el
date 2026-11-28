import React, { useState, useMemo } from 'react';
import { Clock, ZoomIn, ZoomOut, FileText } from 'lucide-react';
import { downloadFlightReport } from '../api';

// ─── Single distinct color per view mode (no black, no white) ───
// Optimized Operations = Electric Blue (bg-blue-600)
// Baseline Operations  = Warm Amber (bg-amber-600)
const OPT_STYLE  = {
  bg: 'bg-blue-600 hover:bg-blue-700',
  border: 'border-blue-700',
  text: 'text-white',
  badge: 'bg-blue-800 text-blue-100',
};

const BASE_STYLE = {
  bg: 'bg-amber-600 hover:bg-amber-700',
  border: 'border-amber-700',
  text: 'text-white',
  badge: 'bg-amber-800 text-amber-100',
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
  const [zoomScale, setZoomScale] = useState('AUTO');
  const [hoveredTask, setHoveredTask] = useState(null);

  const filteredFlights = selectedFlightId === 'ALL' ? flights : flights.filter(f => f.id === selectedFlightId);

  const maxMinutes = useMemo(() => {
    if (zoomScale === '100m') return 100;
    if (zoomScale === '160m') return 160;
    return viewMode === 'OPTIMIZED' ? 100 : 160;
  }, [zoomScale, viewMode]);

  const timeMarks = useMemo(() => {
    return maxMinutes <= 100
      ? [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
      : [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150];
  }, [maxMinutes]);

  const isBaseMode = viewMode === 'BASELINE';
  // Pick active single color theme based on current mode
  const activeStyle = isBaseMode ? BASE_STYLE : OPT_STYLE;

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-zinc-100">
        <div>
          <h2 className="text-base font-bold text-zinc-900">Gantt Schedule</h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">Turnaround timeline with collision-free parallel lanes</p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Flight Filter */}
          <div className="flex items-center gap-0.5 bg-zinc-100 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setSelectedFlightId('ALL')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                selectedFlightId === 'ALL' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >All ({flights.length})</button>
            {flights.map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedFlightId(f.id)}
                className={`px-2 py-1 rounded-md font-mono font-medium transition-all ${
                  selectedFlightId === f.id ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >{f.flight_number}</button>
            ))}
          </div>

          {/* View Mode Toggle: Blue for Optimized, Amber for Baseline */}
          <div className="flex items-center gap-0.5 bg-zinc-100 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setViewMode('OPTIMIZED')}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'OPTIMIZED' ? 'bg-blue-600 text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Optimized
            </button>
            <button
              onClick={() => setViewMode('BASELINE')}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'BASELINE' ? 'bg-amber-600 text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Baseline
            </button>
          </div>

          {/* Zoom Toggle */}
          <button
            onClick={() => setZoomScale(maxMinutes === 100 ? '160m' : '100m')}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 text-xs text-zinc-600 hover:bg-zinc-200 transition-all"
          >
            {maxMinutes <= 100 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            <span>{maxMinutes}m</span>
          </button>
        </div>
      </div>

      {/* Legend showing distinct colors */}
      <div className="flex flex-wrap items-center gap-5 py-3 border-b border-zinc-100 text-[11px] text-zinc-600">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm bg-blue-600 border border-blue-700" />
          <span className="font-semibold text-zinc-800">Optimized Operations (Blue)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm bg-amber-600 border border-amber-700" />
          <span className="font-semibold text-zinc-800">Baseline Operations (Amber)</span>
        </div>
        <span className="ml-auto flex items-center gap-1.5 text-zinc-500 font-medium">
          <span className="w-2 h-2 rounded-full bg-zinc-900 critical-pulse" />
          Critical Path (★)
        </span>
      </div>

      {/* Timeline */}
      <div className="mt-3 overflow-x-auto">
        <div className="min-w-[1000px]">
          {/* Ruler */}
          <div className="grid grid-cols-[200px_1fr] items-center pb-2 border-b border-zinc-200 text-[10px] font-mono text-zinc-400">
            <div className="font-medium text-zinc-500 uppercase tracking-wider">Aircraft</div>
            <div className="relative h-5 flex items-center">
              {timeMarks.map(m => (
                <div key={m} style={{ left: `${(m / maxMinutes) * 100}%` }} className="absolute -translate-x-1/2 flex flex-col items-center">
                  <span className="font-medium">+{m}m</span>
                  <span className="h-1.5 w-px bg-zinc-300" />
                </div>
              ))}
            </div>
          </div>

          {/* Flights */}
          <div className="divide-y divide-zinc-100">
            {filteredFlights.map(flight => {
              const baseDur = flight.baseline_duration_minutes;
              const optDur = flight.optimized_duration_minutes || baseDur;
              const saved = Math.max(0, baseDur - optDur);
              const activeLanes = computeNonOverlappingLanes(flight.tasks, isBaseMode);
              const laneH = 34, laneGap = 5;
              const trackH = Math.max(1, activeLanes.laneCount) * (laneH + laneGap) + 10;

              return (
                <div key={flight.id} className="py-3">
                  {/* Flight Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-zinc-900">{flight.flight_number}</span>
                      <span className="text-zinc-400">{flight.airline}</span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-zinc-400 font-mono">{flight.gate}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-zinc-400 line-through">{baseDur}m</span>
                      <span className={`font-bold ${isBaseMode ? 'text-amber-700' : 'text-blue-700'}`}>{optDur}m</span>
                      {saved > 0 && <span className="text-emerald-600 font-semibold">−{saved}m</span>}
                      <button
                        onClick={() => downloadFlightReport(flight.id, flight.flight_number)}
                        className="ml-1 p-1 rounded hover:bg-zinc-100 transition-colors text-zinc-400 hover:text-zinc-700"
                        title="Download PDF Report"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Timeline Track */}
                  <div className="grid grid-cols-[200px_1fr] gap-2">
                    <div className="text-[11px] text-zinc-400 font-mono flex flex-col justify-center gap-0.5">
                      <div className="flex justify-between"><span>Arrival</span><span className="text-zinc-600">{flight.actual_arrival}</span></div>
                      <div className="flex justify-between"><span>Depart</span><span className="text-zinc-600">{flight.scheduled_departure}</span></div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{activeLanes.laneCount} lane{activeLanes.laneCount > 1 ? 's' : ''}</div>
                    </div>

                    <div style={{ height: `${trackH}px` }} className="relative bg-zinc-50 rounded-lg border border-zinc-200 overflow-hidden">
                      {/* Grid lines */}
                      {timeMarks.map(m => (
                        <div key={m} style={{ left: `${(m / maxMinutes) * 100}%` }} className="absolute top-0 bottom-0 w-px bg-zinc-200/60" />
                      ))}

                      {/* Tasks — single cohesive color based on viewMode */}
                      {flight.tasks.map(task => {
                        const shortName = TASK_SHORT[task.task_type] || task.name;
                        const startM = isBaseMode ? task.original_start : (task.optimized_start ?? task.original_start);
                        const leftPct = (startM / maxMinutes) * 100;
                        const widthPct = (task.duration_minutes / maxMinutes) * 100;
                        const laneIdx = activeLanes.taskLaneMap[task.id] || 0;
                        const topPx = 5 + laneIdx * (laneH + laneGap);
                        const isCritical = task.is_critical_path;

                        return (
                          <div
                            key={task.id}
                            style={{ left: `${leftPct}%`, width: `${Math.max(4.5, widthPct)}%`, minWidth: '70px', top: `${topPx}px`, height: `${laneH}px` }}
                            onMouseEnter={() => setHoveredTask({ task, flight, isOriginal: isBaseMode })}
                            onMouseLeave={() => setHoveredTask(null)}
                            onClick={() => onSelectTaskForDelay?.(flight.id, task.id)}
                            className={`absolute cursor-pointer rounded-md border transition-all flex items-center px-2 z-10 hover:z-30 hover:shadow-md hover:brightness-105 select-none ${activeStyle.bg} ${activeStyle.border} ${activeStyle.text} ${
                              isCritical ? 'ring-2 ring-zinc-900 ring-offset-1' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between w-full overflow-hidden">
                              <span className="font-bold text-xs truncate">{shortName}</span>
                              <span className={`text-[10px] font-mono px-1 py-0.5 rounded font-bold ml-1.5 shrink-0 ${activeStyle.badge}`}>{task.duration_minutes}m</span>
                              {isCritical && <span className="ml-1 shrink-0 text-xs text-yellow-300 drop-shadow-xs">★</span>}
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

      {/* Hover Inspector */}
      <div className="mt-3 p-3 rounded-lg bg-zinc-50 border border-zinc-200 min-h-[60px] flex items-center text-xs">
        {hoveredTask ? (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <span className={`px-2 py-1 rounded font-mono font-bold text-[11px] text-white ${isBaseMode ? 'bg-amber-600' : 'bg-blue-600'}`}>
                {hoveredTask.task.id}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-zinc-900">{hoveredTask.task.name}</span>
                  <span className="text-zinc-400">·</span>
                  <span className="text-zinc-600 font-mono">{hoveredTask.flight.flight_number}</span>
                  {hoveredTask.task.is_critical_path && (
                    <span className="text-[10px] font-medium text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded">
                      ★ Critical Path
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5 font-mono">
                  T+{hoveredTask.task.optimized_start ?? hoveredTask.task.original_start}m → T+{(hoveredTask.task.optimized_start ?? hoveredTask.task.original_start) + hoveredTask.task.duration_minutes}m
                  &nbsp;· {hoveredTask.task.duration_minutes}m
                  &nbsp;· {hoveredTask.task.required_skill.replace('_', ' ')}
                </div>
              </div>
            </div>
            <button
              onClick={() => onSelectTaskForDelay?.(hoveredTask.flight.id, hoveredTask.task.id)}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 transition-colors"
            >Inject Delay</button>
          </div>
        ) : (
          <div className="text-zinc-400 flex items-center gap-2 w-full justify-center">
            <Clock className="w-3.5 h-3.5" />
            <span>Hover over a task to inspect details</span>
          </div>
        )}
      </div>
    </div>
  );
}
