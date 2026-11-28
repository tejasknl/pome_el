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

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-zinc-100">
        <div>
          <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-zinc-400" />
            Bottleneck Identification
          </h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">Critical path dependencies and resource contention</p>
        </div>

        <div className="flex items-center gap-0.5 bg-zinc-100 rounded-lg p-0.5 text-xs">
          {filters.map(f => (
            <button
              key={f.key}
              onClick={() => setFilterType(f.key)}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterType === f.key ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >{f.label}</button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.length === 0 ? (
          <div className="col-span-2 py-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            <h3 className="text-sm font-medium text-zinc-700">No Active Bottlenecks</h3>
            <p className="text-[11px] text-zinc-400 mt-1">All operations within thresholds.</p>
          </div>
        ) : (
          filtered.map(item => (
            <div key={item.id} className="p-3.5 rounded-lg border border-zinc-200 bg-zinc-50/50">
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium uppercase tracking-wider ${
                    item.severity === 'HIGH' ? 'bg-zinc-900 text-white' : 'bg-zinc-200 text-zinc-700'
                  }`}>{item.severity}</span>
                  <span className="font-mono text-xs font-medium text-zinc-700">{item.flight_number}</span>
                </div>
                <span className="font-mono text-xs font-medium text-zinc-500">+{item.impact_minutes}m</span>
              </div>
              <h4 className="text-sm font-medium text-zinc-900 mb-1">{item.task_name}</h4>
              <p className="text-[11px] text-zinc-500 leading-relaxed">{item.description}</p>
              {item.contending_resources?.length > 0 && (
                <div className="mt-2 pt-2 border-t border-zinc-200 text-[11px] font-mono text-zinc-500">
                  Contending: <span className="text-zinc-700">{item.contending_resources.join(', ')}</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
