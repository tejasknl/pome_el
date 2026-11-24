import React, { useState } from 'react';
import { AlertOctagon, AlertTriangle, ShieldAlert, Cpu, CheckCircle2, Clock, Wrench, Users, ArrowUpRight } from 'lucide-react';

export default function BottleneckPanel({ bottlenecks, onOptimize }) {
  const [filterType, setFilterType] = useState('ALL');

  const filteredBottlenecks = filterType === 'ALL'
    ? (bottlenecks || [])
    : (bottlenecks || []).filter(b => b.bottleneck_type === filterType);

  const highSeverityCount = (bottlenecks || []).filter(b => b.severity === 'HIGH').length;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-amber-400" />
              <span>Turnaround Bottleneck Identification</span>
            </h2>
            {highSeverityCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-rose-950 text-rose-300 border border-rose-800 animate-pulse">
                {highSeverityCount} High Priority
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time critical path dependencies, resource contention peaks, and equipment shortages
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center space-x-1.5 bg-slate-950/70 border border-slate-800 rounded-lg p-1 text-xs">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'ALL' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            All ({bottlenecks?.length || 0})
          </button>
          <button
            onClick={() => setFilterType('CRITICAL_PATH')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'CRITICAL_PATH' ? 'bg-rose-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Critical Path
          </button>
          <button
            onClick={() => setFilterType('RESOURCE_CONTENTION')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'RESOURCE_CONTENTION' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Equipment Contention
          </button>
          <button
            onClick={() => setFilterType('STAFF_SHORTAGE')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'STAFF_SHORTAGE' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Staff Shortage
          </button>
        </div>
      </div>

      {/* Bottlenecks List */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredBottlenecks.length === 0 ? (
          <div className="col-span-2 py-12 text-center bg-slate-950/40 rounded-xl border border-slate-800">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-80" />
            <h3 className="text-sm font-bold text-white">No Active Bottlenecks</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
              All ground tasks and resources are balanced within operational thresholds.
            </p>
          </div>
        ) : (
          filteredBottlenecks.map((item) => {
            const isHigh = item.severity === 'HIGH';

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all ${
                  isHigh
                    ? 'bg-rose-950/20 border-rose-500/40 hover:border-rose-400/80 shadow-rose-950/20'
                    : 'bg-slate-950/50 border-amber-500/30 hover:border-amber-400/70'
                } shadow-md flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider ${
                        isHigh
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {item.severity} SEVERITY
                      </span>
                      <span className="text-xs font-mono font-bold text-cyan-400">
                        {item.flight_number}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      {item.bottleneck_type.replace('_', ' ')}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white font-sans flex items-center gap-1.5">
                    {item.task_name}
                  </h3>

                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center space-x-1.5 text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Impact: <strong className="text-amber-300">+{item.impact_minutes}m Delay</strong></span>
                  </div>

                  {item.contending_resources?.length > 0 && (
                    <div className="flex items-center space-x-1 text-slate-400 text-[11px]">
                      <span>Resource:</span>
                      <span className="text-cyan-300 font-semibold truncate max-w-[120px]">
                        {item.contending_resources.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

