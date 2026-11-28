import React from 'react';
import { FileText, Download, CheckCircle2 } from 'lucide-react';
import { downloadFlightReport } from '../api';

export default function ScheduleComparison({ flights = [], metrics, isOptimized, onOptimize }) {
  const m = metrics || {};
  const totalSaved = m.total_time_saved_minutes || 0;
  const compressionPct = m.compression_percentage || 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-zinc-400" />
              Baseline vs. Optimized
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">Side-by-side turnaround comparison and SLA adherence</p>
          </div>
          <button
            onClick={() => { if (flights[0]) downloadFlightReport(flights[0].id, flights[0].flight_number); }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-400 font-mono uppercase text-[11px]">
                <th className="py-2.5 px-3">Flight</th>
                <th className="py-2.5 px-3">Gate</th>
                <th className="py-2.5 px-3 text-center">Target</th>
                <th className="py-2.5 px-3 text-center">Baseline</th>
                <th className="py-2.5 px-3 text-center">Optimized</th>
                <th className="py-2.5 px-3 text-center">Saved</th>
                <th className="py-2.5 px-3 text-center">Buffer</th>
                <th className="py-2.5 px-3 text-center">SLA</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {flights.map(flight => {
                const baseDur = flight.baseline_duration_minutes;
                const optDur = flight.optimized_duration_minutes || baseDur;
                const saved = Math.max(0, baseDur - optDur);
                const savedPct = baseDur > 0 ? Math.round((saved / baseDur) * 100) : 0;
                const buffer = Math.max(0, flight.target_turnaround_minutes - optDur);
                const isSlaMet = optDur <= flight.target_turnaround_minutes;

                return (
                  <tr key={flight.id} className="hover:bg-zinc-50 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-zinc-900">{flight.flight_number}</span>
                        <span className="text-zinc-400">{flight.airline}</span>
                      </div>
                      <div className="text-[10px] text-zinc-400 font-mono mt-0.5">{flight.aircraft_model}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-700">{flight.gate}</td>
                    <td className="py-3 px-3 text-center font-mono text-zinc-700">{flight.target_turnaround_minutes}m</td>
                    <td className="py-3 px-3 text-center">
                      <span className="font-mono text-zinc-500">{baseDur}m</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="font-mono font-bold text-zinc-900">{optDur}m</span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono">
                      {saved > 0 ? <span className="text-zinc-700">−{saved}m <span className="text-zinc-400">({savedPct}%)</span></span> : <span className="text-zinc-300">—</span>}
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-zinc-500">
                      {buffer > 0 ? `+${buffer}m` : '—'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                        isSlaMet ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-900 text-white'
                      }`}>
                        <CheckCircle2 className="w-3 h-3" />
                        {isSlaMet ? 'Met' : 'Expedited'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => downloadFlightReport(flight.id, flight.flight_number)}
                        className="p-1 rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Principles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { title: 'Transfer Priority', desc: 'High-transfer trunk flights get top crew and equipment sequencing to protect connecting passengers.' },
          { title: 'Dynamic Buffers', desc: 'Strategic 2–3 minute buffers before critical dependencies raise resilience to 88–92%.' },
          { title: 'Safe Concurrency', desc: 'Safety-compliant parallel execution of fueling, baggage, and inspection compresses cycles up to 47%.' },
        ].map((p, i) => (
          <div key={i} className="bg-white border border-zinc-200 rounded-xl p-4">
            <h4 className="text-sm font-medium text-zinc-900 mb-1.5">{i + 1}. {p.title}</h4>
            <p className="text-[11px] text-zinc-500 leading-relaxed">{p.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
