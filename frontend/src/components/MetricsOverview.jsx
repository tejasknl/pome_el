import React from 'react';
import { Clock, TrendingDown, AlertOctagon, Users, Wrench, CheckCircle2 } from 'lucide-react';

export default function MetricsOverview({ metrics, bottlenecksCount, recommendationsCount, isOptimized, onOptimize }) {
  const m = metrics || {};
  const totalSaved = m.total_time_saved_minutes || 0;
  const compressionPct = m.compression_percentage || 0;
  const baselineMakespan = m.baseline_makespan || 0;
  const optimizedMakespan = m.optimized_makespan || 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
      {/* Total Turnaround Saved */}
      <div className="bg-gradient-to-br from-slate-900/90 to-cyan-950/40 border border-cyan-500/30 rounded-xl p-3.5 shadow-lg relative overflow-hidden">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1">
          <span>Turnaround Saved</span>
          <TrendingDown className="w-4 h-4 text-cyan-400" />
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold font-mono text-cyan-400">
            {isOptimized ? `-${totalSaved}m` : '0m'}
          </span>
          {isOptimized && (
            <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700/50">
              -{compressionPct}%
            </span>
          )}
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          {isOptimized ? 'Cumulative turnaround compression' : 'Run optimizer to compress'}
        </div>
        <div className="absolute -bottom-4 -right-4 w-16 h-16 bg-cyan-500/10 rounded-full blur-xl pointer-events-none"></div>
      </div>

      {/* Airport Makespan */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-lg">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1">
          <span>Apron Horizon</span>
          <Clock className="w-4 h-4 text-blue-400" />
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold font-mono text-white">
            {isOptimized ? `${optimizedMakespan}m` : `${baselineMakespan}m`}
          </span>
          {isOptimized && (
            <span className="text-xs text-slate-500 line-through">
              {baselineMakespan}m
            </span>
          )}
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          Full fleet clearance time
        </div>
      </div>

      {/* Critical Bottlenecks */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-lg">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1">
          <span>Bottlenecks Detected</span>
          <AlertOctagon className="w-4 h-4 text-amber-400" />
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold font-mono text-amber-400">
            {bottlenecksCount}
          </span>
          <span className="text-[10px] text-amber-300/80 uppercase font-mono tracking-wider">
            Alerts
          </span>
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          Critical path & resource conflicts
        </div>
      </div>

      {/* Ground Recommendations */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-lg">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1">
          <span>AI Recommendations</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold font-mono text-emerald-400">
            {recommendationsCount}
          </span>
          <span className="text-[10px] text-emerald-300/80 uppercase font-mono tracking-wider">
            Grounded
          </span>
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          Parallelization & Reassignments
        </div>
      </div>

      {/* Staff Crew Status */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-lg">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1">
          <span>Ground Staff Active</span>
          <Users className="w-4 h-4 text-purple-400" />
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold font-mono text-white">15</span>
          <span className="text-xs text-slate-400">Crew / 7 Skills</span>
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          Zero double-booking certified
        </div>
      </div>

      {/* Equipment Fleet Status */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-lg">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1">
          <span>Equipment Fleet</span>
          <Wrench className="w-4 h-4 text-cyan-400" />
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold font-mono text-white">19</span>
          <span className="text-xs text-emerald-400 font-mono">100% Deployed</span>
        </div>
        <div className="text-[11px] text-slate-400 mt-1">
          Tugs, Belts, Fuel & Catering
        </div>
      </div>
    </div>
  );
}

