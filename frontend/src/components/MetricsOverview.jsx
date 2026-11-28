import React from 'react';
import { TrendingDown, AlertOctagon, CheckCircle2 } from 'lucide-react';

export default function MetricsOverview({ metrics, bottlenecksCount, recommendationsCount, isOptimized }) {
  const m = metrics || {};
  const totalSaved = m.total_time_saved_minutes || 0;
  const compressionPct = m.compression_percentage || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Time Saved */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-2">
          <span>Time Saved</span>
          <TrendingDown className="w-4 h-4 text-zinc-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-zinc-900">
            {isOptimized ? `−${totalSaved}m` : '0m'}
          </span>
          {isOptimized && (
            <span className="text-xs font-medium text-zinc-500">−{compressionPct}%</span>
          )}
        </div>
        <div className="h-1 w-full bg-zinc-100 rounded-full mt-3">
          <div className="h-full bg-zinc-900 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, compressionPct)}%` }} />
        </div>
      </div>

      {/* Bottlenecks */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-2">
          <span>Bottlenecks</span>
          <AlertOctagon className="w-4 h-4 text-zinc-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-zinc-900">{bottlenecksCount}</span>
          <span className="text-xs font-medium text-zinc-500">active</span>
        </div>
        <div className="h-1 w-full bg-zinc-100 rounded-full mt-3">
          <div className="h-full bg-zinc-400 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, bottlenecksCount * 20)}%` }} />
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-2">
          <span>Recommendations</span>
          <CheckCircle2 className="w-4 h-4 text-zinc-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-zinc-900">{recommendationsCount}</span>
          <span className="text-xs font-medium text-zinc-500">strategies</span>
        </div>
        <div className="h-1 w-full bg-zinc-100 rounded-full mt-3">
          <div className="h-full bg-zinc-600 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, recommendationsCount * 25)}%` }} />
        </div>
      </div>
    </div>
  );
}
