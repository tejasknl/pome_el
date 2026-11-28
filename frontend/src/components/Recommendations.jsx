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
    if (type === 'PARALLEL_EXECUTION') return <Shuffle className="w-4 h-4 text-blue-600" />;
    if (type === 'STAFF_REASSIGNMENT') return <Users className="w-4 h-4 text-purple-600" />;
    if (type === 'EQUIPMENT_REALLOCATION') return <Wrench className="w-4 h-4 text-amber-600" />;
    return <Zap className="w-4 h-4 text-emerald-600" />;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <span>Operational Recommendations</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
              CP-SAT Grounded
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Actionable strategies directly derived from constraint solver proof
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
            <Zap className="w-10 h-10 text-blue-600 mx-auto mb-2 opacity-80" />
            <h3 className="text-sm font-bold text-slate-800">Generate Operational Recommendations</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Click Run CP-SAT Optimizer to calculate optimal parallel paths, dynamic staff assignments, and equipment sequencing.
            </p>
            <button
              onClick={onOptimize}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all"
            >
              Run CP-SAT Optimizer Now
            </button>
          </div>
        ) : (
          filtered.map(rec => {
            const isParallel = rec.recommendation_type === 'PARALLEL_EXECUTION';
            const isStaff = rec.recommendation_type === 'STAFF_REASSIGNMENT';
            const isEquip = rec.recommendation_type === 'EQUIPMENT_REALLOCATION';

            const badgeColor = isParallel
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : isStaff
              ? 'bg-purple-50 text-purple-700 border-purple-200'
              : isEquip
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            return (
              <div
                key={rec.id}
                className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200">
                        {iconFor(rec.recommendation_type)}
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${badgeColor}`}>
                        {rec.recommendation_type.replace('_', ' ')}
                      </span>
                    </div>

                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      -{rec.time_saved_minutes}m Saved
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 mb-1">
                    {rec.title}
                  </h4>
                  <div className="text-[11px] font-mono text-blue-600 font-semibold mb-2">
                    Target: {rec.flight_number}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {rec.explanation}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="text-slate-500 font-medium">
                    <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Suggested Directive:</span>
                    <span className="text-slate-800 font-semibold text-[11px]">{rec.suggested_action}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
