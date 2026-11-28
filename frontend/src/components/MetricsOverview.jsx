import React from 'react';
import { TrendingDown, AlertOctagon, CheckCircle2, Zap } from 'lucide-react';

export default function MetricsOverview({ metrics, bottlenecksCount, recommendationsCount, isOptimized, onOptimize }) {
  const m = metrics || {};
  const totalSaved = m.total_time_saved_minutes || 0;
  const compressionPct = m.compression_percentage || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
      {/* 1. Turnaround Time Saved */}
      <div className="bg-white border border-slate-200 border-t-4 border-t-blue-600 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          <span>Turnaround Time Saved</span>
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline space-x-2.5">
          <span className="text-3xl font-extrabold font-mono text-blue-600">
            {isOptimized ? `-${totalSaved}m` : '0m'}
          </span>
          {isOptimized && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              -{compressionPct}% Compressed
            </span>
          )}
        </div>
        <div className="text-xs text-slate-500 mt-2">
          {isOptimized ? 'Cumulative turnaround compression across active aircraft' : 'Run optimizer to solve parallel turnaround schedule'}
        </div>
        <div className="h-1.5 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-blue-600 transition-all duration-500 rounded-full" style={{ width: `${Math.min(100, compressionPct)}%` }}></div>
        </div>
      </div>

      {/* 2. Bottlenecks Detected */}
      <div className="bg-white border border-slate-200 border-t-4 border-t-amber-500 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          <span>Active Bottlenecks</span>
          <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
            <AlertOctagon className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline space-x-2.5">
          <span className="text-3xl font-extrabold font-mono text-slate-900">
            {bottlenecksCount}
          </span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            Constraints
          </span>
        </div>
        <div className="text-xs text-slate-500 mt-2">
          Critical path bottlenecks and ground equipment contention points
        </div>
        <div className="h-1.5 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-amber-500 transition-all duration-500 rounded-full" style={{ width: `${Math.min(100, bottlenecksCount * 20)}%` }}></div>
        </div>
      </div>

      {/* 3. Operational Recommendations */}
      <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-600 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          <span>Solver Recommendations</span>
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline space-x-2.5">
          <span className="text-3xl font-extrabold font-mono text-slate-900">
            {recommendationsCount}
          </span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Grounded Directives
          </span>
        </div>
        <div className="text-xs text-slate-500 mt-2">
          Parallelization, crew reassignment &amp; equipment sequencing
        </div>
        <div className="h-1.5 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-emerald-600 transition-all duration-500 rounded-full" style={{ width: `${Math.min(100, recommendationsCount * 25)}%` }}></div>
        </div>
      </div>
    </div>
  );
}
