import React, { useState } from 'react';
import { Sparkles, Shuffle, Users, Wrench, Zap } from 'lucide-react';

export default function Recommendations({ recommendations = [], isOptimized, onOptimize }) {
  const [filterType, setFilterType] = useState('ALL');

  const filtered = filterType === 'ALL'
    ? recommendations
    : recommendations.filter(r => r.recommendation_type === filterType);

  const filters = [
    { key: 'ALL', label: `All (${recommendations.length})` },
    { key: 'PARALLEL_EXECUTION', label: 'Parallel' },
    { key: 'STAFF_REASSIGNMENT', label: 'Staff' },
    { key: 'EQUIPMENT_REALLOCATION', label: 'Equipment' },
  ];

  const iconFor = (type) => {
    if (type === 'PARALLEL_EXECUTION') return <Shuffle className="w-3.5 h-3.5 text-zinc-500" />;
    if (type === 'STAFF_REASSIGNMENT') return <Users className="w-3.5 h-3.5 text-zinc-500" />;
    if (type === 'EQUIPMENT_REALLOCATION') return <Wrench className="w-3.5 h-3.5 text-zinc-500" />;
    return <Zap className="w-3.5 h-3.5 text-zinc-500" />;
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-zinc-100">
        <div>
          <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-zinc-400" />
            Recommendations
          </h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">Solver-derived strategies for schedule optimization</p>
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
            <Zap className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            <h3 className="text-sm font-medium text-zinc-700">No Recommendations Yet</h3>
            <p className="text-[11px] text-zinc-400 mt-1 mb-3">Run the optimizer to generate strategies.</p>
            <button onClick={onOptimize} className="px-4 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 transition-all">
              Optimize
            </button>
          </div>
        ) : (
          filtered.map(rec => (
            <div key={rec.id} className="p-3.5 rounded-lg border border-zinc-200 bg-zinc-50/50 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    {iconFor(rec.recommendation_type)}
                    <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-zinc-500">
                      {rec.recommendation_type.replace('_', ' ')}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-medium text-zinc-600">−{rec.time_saved_minutes}m</span>
                </div>
                <h4 className="text-sm font-medium text-zinc-900 mb-0.5">{rec.title}</h4>
                <div className="text-[11px] font-mono text-zinc-500 mb-1.5">{rec.flight_number}</div>
                <p className="text-[11px] text-zinc-500 leading-relaxed">{rec.explanation}</p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-zinc-200 text-[11px] text-zinc-500">
                <span className="text-zinc-800">{rec.suggested_action}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
