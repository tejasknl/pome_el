import React from 'react';
import { Download, FileText, CheckCircle2, Plane, Users, ShieldCheck, Sparkles } from 'lucide-react';
import { downloadFlightReport } from '../api';

const AIRLINE_PILLS = {
  'Air India': 'bg-red-50 text-red-700 border-red-200',
  'IndiGo': 'bg-blue-50 text-blue-700 border-blue-200',
  'Vistara': 'bg-purple-50 text-purple-700 border-purple-200',
  'Akasa Air': 'bg-orange-50 text-orange-700 border-orange-200',
  'SpiceJet': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ScheduleComparison({ flights = [], metrics, isOptimized, onOptimize }) {
  const m = metrics || {};
  const totalSaved = m.total_time_saved_minutes || 0;
  const compressionPct = m.compression_percentage || 0;

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-blue-50 text-blue-700 border border-blue-200">
                Decision Audit &amp; Analytics
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                OR-Tools CP-SAT Verified
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-2 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              <span>Baseline vs. Optimized Schedule Comparison</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Comparison of turnaround cycle compression, connecting passenger transfer protection,
              and stochastic buffer placement across all active aircraft.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (flights && flights.length > 0) {
                  downloadFlightReport(flights[0].id, flights[0].flight_number);
                }
              }}
              className="flex items-center space-x-2 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all"
            >
              <Download className="w-4 h-4 text-white" />
              <span>Download Flight Report (PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plane className="w-4 h-4 text-blue-600" />
              <span>Flight-by-Flight Performance Ledger</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side comparison of baseline turnaround durations vs. solver-optimized timelines
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 font-semibold">
            {flights.length} Scheduled Flights
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-sans">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-mono uppercase text-[11px] bg-slate-50">
                <th className="py-3 px-3">Flight &amp; Airline</th>
                <th className="py-3 px-3">Gate</th>
                <th className="py-3 px-3 text-center">Target SLA</th>
                <th className="py-3 px-3 text-center">Baseline</th>
                <th className="py-3 px-3 text-center">Optimized</th>
                <th className="py-3 px-3 text-center">Time Saved</th>
                <th className="py-3 px-3 text-center">Buffer</th>
                <th className="py-3 px-3 text-center">On-Time SLA</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flights.map((flight) => {
                const baseDur = flight.baseline_duration_minutes;
                const optDur = flight.optimized_duration_minutes || baseDur;
                const savedMins = Math.max(0, baseDur - optDur);
                const savedPct = baseDur > 0 ? Math.round((savedMins / baseDur) * 100) : 0;
                const bufferMins = Math.max(0, flight.target_turnaround_minutes - optDur);
                const isSlaMet = optDur <= flight.target_turnaround_minutes;
                const airlinePill = AIRLINE_PILLS[flight.airline] || 'bg-slate-50 text-slate-700 border-slate-200';

                return (
                  <tr key={flight.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-3">
                      <div className="flex items-center space-x-2.5">
                        <span className="font-mono font-extrabold text-slate-900 text-sm">{flight.flight_number}</span>
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${airlinePill}`}>
                            {flight.airline}
                          </span>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">{flight.aircraft_model}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono text-blue-700 font-bold">{flight.gate}</td>
                    <td className="py-3 px-3 text-center font-mono text-slate-700 font-bold">{flight.target_turnaround_minutes}m</td>

                    <td className="py-3 px-3 text-center">
                      <span className="inline-block px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono font-semibold">
                        {baseDur}m
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className="inline-block px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono font-bold">
                        {optDur}m
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      {savedMins > 0 ? (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-600">
                          <span>-{savedMins}m</span>
                          <span className="text-[10px] text-emerald-700 font-medium">({savedPct}%)</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono">-</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center font-mono">
                      {bufferMins > 0 ? (
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">
                          +{bufferMins}m Slack
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Direct Release
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold border ${
                        isSlaMet ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{isSlaMet ? 'SLA Cleared' : 'Expedited'}</span>
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => downloadFlightReport(flight.id, flight.flight_number)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Report</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
