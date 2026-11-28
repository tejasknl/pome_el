import React, { useState } from 'react';
import { AlertOctagon, CheckCircle2 } from 'lucide-react';

export default function BottleneckPanel({ bottlenecks = [], onOptimize }) {
  const [filterType, setFilterType] = useState('ALL');

  const filtered = filterType === 'ALL'
    ? bottlenecks
    : bottlenecks.filter(b => b.bottleneck_type === filterType);

  const filters = [
    { key: 'ALL', label: `All (${bottlenecks.length})` },
    { key: 'CRITICAL_PATH', label: 'Critical Path' },
    { key: 'RESOURCE_CONTENTION', label: 'GSE Contention' },
    { key: 'STAFF_SHORTAGE', label: 'Staff Shortage' },
  ];

  const highSeverityCount = bottlenecks.filter(b => b.severity === 'HIGH').length;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-amber-600" />
              <span>Turnaround Bottleneck Identification</span>
            </h2>
            {highSeverityCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-rose-50 text-rose-700 border border-rose-200">
                {highSeverityCount} Critical Priority
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time critical path dependencies, resource contention peaks, and equipment availability bottlenecks
          </p>
        </div>

        <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs">
          {filters.map(f => (
            <button
              key={f.key}
              onClick={() => setFilterType(f.key)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                filterType === f.key ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >{f.label}</button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-2 py-12 text-center bg-slate-50 rounded-xl border border-slate-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-80" />
            <h3 className="text-sm font-bold text-slate-800">No Active Bottlenecks</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              All turnaround operations and apron ground resources are balanced within operational thresholds.
            </p>
          </div>
        ) : (
          filtered.map(item => {
            const isHigh = item.severity === 'HIGH';
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all ${
                  isHigh
                    ? 'bg-rose-50/40 border-rose-200 hover:border-rose-300'
                    : 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                } shadow-xs flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider ${
                        isHigh
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}>
                        {item.severity} SEVERITY
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {item.flight_number}
                      </span>
                    </div>

                    <span className="font-mono text-xs font-bold text-rose-600">
                      +{item.impact_minutes}m Impact
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 mb-1">
                    {item.task_name}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {item.description}
                  </p>
                </div>

                {item.contending_resources && item.contending_resources.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500 text-[11px]">Contending Units:</span>
                    <span className="text-slate-800 font-bold text-[11px]">
                      {item.contending_resources.join(', ')}
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
