import React, { useState, useEffect } from 'react';
import { Plane, Cpu, RefreshCw, AlertTriangle, Download, FileText, ChevronDown } from 'lucide-react';
import { downloadFlightReport } from '../api';

export default function Navbar({
  flights = [],
  onOptimize,
  onReset,
  onOpenSimModal,
  isOptimizing,
  isOptimized
}) {
  const [time, setTime] = useState(new Date().toUTCString().slice(17, 25) + ' UTC');
  const [selectedFlightId, setSelectedFlightId] = useState('');
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toUTCString().slice(17, 25) + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const flightList = flights && flights.length > 0 ? flights : [
    { id: 'FL-01', flight_number: 'AI-202', airline: 'Air India' },
    { id: 'FL-02', flight_number: '6E-504', airline: 'IndiGo' },
    { id: 'FL-03', flight_number: 'UK-814', airline: 'Vistara' },
    { id: 'FL-04', flight_number: 'QP-1302', airline: 'Akasa Air' },
    { id: 'FL-05', flight_number: 'SG-819', airline: 'SpiceJet' },
  ];

  const handleDownload = (fId, fNum) => {
    downloadFlightReport(fId, fNum);
    setIsReportOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 px-6 py-3.5 shadow-sm">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Brand & Status */}
        <div className="flex items-center space-x-3.5">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 shadow-sm text-white">
            <Plane className="w-5 h-5 transform -rotate-45" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                AirOps
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-mono tracking-wider font-bold rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                AOCC Control
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <span>Aircraft Turnaround &amp; Ramp Operations Platform</span>
              <span className="text-slate-300">•</span>
              <span className="text-emerald-700 font-medium text-[11px] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span> CP-SAT Solver Ready
              </span>
            </p>
          </div>
        </div>

        {/* Live Clock & Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Telemetry pill */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-600">
            <span className="text-slate-400 font-medium">CLOCK:</span>
            <span className="font-bold text-slate-800">{time}</span>
          </div>

          {/* Action: Download Flight PDF Report Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsReportOpen(!isReportOpen)}
              className="flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition-all shadow-sm"
              title="Select an individual flight to download its audit report"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download Flight Report (PDF)</span>
              <ChevronDown className="w-3.5 h-3.5 text-emerald-600 ml-0.5" />
            </button>

            {isReportOpen && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-50 animate-in fade-in">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  Select Individual Flight
                </div>
                {flightList.map(f => (
                  <button
                    key={f.id}
                    onClick={() => handleDownload(f.id, f.flight_number)}
                    className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between transition-colors text-slate-700 hover:text-blue-600"
                  >
                    <div>
                      <span className="font-bold font-mono mr-1.5">{f.flight_number}</span>
                      <span className="text-slate-500">({f.airline})</span>
                    </div>
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action: Simulate Disruptions */}
          <button
            onClick={onOpenSimModal}
            className="flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 transition-all shadow-sm"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Simulate Outage</span>
          </button>

          {/* Action: Reset */}
          <button
            onClick={onReset}
            className="flex items-center space-x-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-white hover:bg-slate-50 text-slate-600 border border-slate-300 transition-all shadow-sm"
            title="Reset flight schedules and resources to initial baseline"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset</span>
          </button>

          {/* Primary Action: Run CP-SAT Optimization */}
          <button
            onClick={onOptimize}
            disabled={isOptimizing}
            className={`flex items-center space-x-2 px-4 py-2 text-xs font-bold rounded-lg shadow-sm transition-all ${
              isOptimizing
                ? 'bg-blue-100 text-blue-700 border border-blue-300 cursor-wait'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 hover:shadow-md'
            }`}
          >
            <Cpu className={`w-4 h-4 ${isOptimizing ? 'animate-spin' : ''}`} />
            <span>{isOptimizing ? 'Solving CP-SAT Model...' : 'Run CP-SAT Optimizer'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

