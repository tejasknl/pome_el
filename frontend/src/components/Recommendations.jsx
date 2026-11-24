import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Shuffle, Users, Wrench, ArrowRight, ShieldCheck, Clock, Zap } from 'lucide-react';

export default function Recommendations({ recommendations, isOptimized, onOptimize }) {
  const [filterType, setFilterType] = useState('ALL');

  const filteredRecs = filterType === 'ALL'
    ? (recommendations || [])
    : (recommendations || []).filter(r => r.recommendation_type === filterType);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <span>Grounded AI Operational Recommendations</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
              OR-Tools CP-SAT Verified
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Actionable strategies directly derived from constraint solver proof: staff reassignment, task parallelization & equipment sequencing
          </p>
        </div>

        {/* Filter categories */}
        <div className="flex items-center space-x-1.5 bg-slate-950/70 border border-slate-800 rounded-lg p-1 text-xs">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'ALL' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            All ({recommendations?.length || 0})
          </button>
          <button
            onClick={() => setFilterType('PARALLEL_EXECUTION')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'PARALLEL_EXECUTION' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Parallel Execution
          </button>
          <button
            onClick={() => setFilterType('STAFF_REASSIGNMENT')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'STAFF_REASSIGNMENT' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Staff Reassignment
          </button>
          <button
            onClick={() => setFilterType('EQUIPMENT_REALLOCATION')}
            className={`px-2.5 py-1 rounded font-medium transition-all ${
              filterType === 'EQUIPMENT_REALLOCATION' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Equipment Reallocation
          </button>
        </div>
      </div>

      {/* Recommendations Cards Grid */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRecs.length === 0 ? (
          <div className="col-span-2 py-12 text-center bg-slate-950/40 rounded-xl border border-slate-800">
            <Zap className="w-10 h-10 text-cyan-400 mx-auto mb-2 opacity-80" />
            <h3 className="text-sm font-bold text-white">Generate Turnaround Recommendations</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              Click Run CP-SAT Optimizer to calculate optimal parallel paths, dynamic staff assignments, and equipment flow.
            </p>
            <button
              onClick={onOptimize}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/25 transition-all"
            >
              Run CP-SAT Optimizer Now
            </button>
          </div>
        ) : (
          filteredRecs.map((rec) => {
            const isParallel = rec.recommendation_type === 'PARALLEL_EXECUTION';
            const isStaff = rec.recommendation_type === 'STAFF_REASSIGNMENT';
            const isEquip = rec.recommendation_type === 'EQUIPMENT_REALLOCATION';

            const badgeColor = isParallel
              ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
              : isStaff
              ? 'bg-purple-950 text-purple-300 border-purple-800'
              : isEquip
              ? 'bg-blue-950 text-blue-300 border-blue-800'
              : 'bg-emerald-950 text-emerald-300 border-emerald-800';

            const icon = isParallel ? (
              <Shuffle className="w-4 h-4 text-cyan-400" />
            ) : isStaff ? (
              <Users className="w-4 h-4 text-purple-400" />
            ) : isEquip ? (
              <Wrench className="w-4 h-4 text-blue-400" />
            ) : (
              <Sparkles className="w-4 h-4 text-emerald-400" />
            );

            return (
              <div
                key={rec.id}
                className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-cyan-500/50 transition-all shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                        {icon}
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider border ${badgeColor}`}>
                        {rec.recommendation_type.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5 text-xs font-mono">
                      <span className="text-cyan-400 font-bold">{rec.flight_number}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[11px] font-semibold">
                        -{rec.time_saved_minutes}m
                      </span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-white font-sans">
                    {rec.title}
                  </h3>

                  <div className="mt-2.5 text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80 leading-relaxed font-sans">
                    <strong className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider mb-1">
                      Solver Grounding & Rationale:
                    </strong>
                    {rec.explanation}
                  </div>

                  <div className="mt-2 text-xs text-slate-400 leading-relaxed">
                    <strong className="text-slate-300">Action Plan: </strong>
                    {rec.suggested_action}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-400">
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {rec.impact_description}
                  </span>
                  <span className="text-[10px] text-slate-500">{rec.id}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

