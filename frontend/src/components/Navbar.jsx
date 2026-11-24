import React, { useState, useEffect } from 'react';
import { Plane, Cpu, Play, RefreshCw, AlertTriangle, ShieldCheck, Zap } from 'lucide-react';

export default function Navbar({ onOptimize, onReset, onOpenSimModal, isOptimizing, lastOptimizedTime, isOptimized }) {
  const [time, setTime] = useState(new Date().toUTCString().slice(17, 25) + ' UTC');

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toUTCString().slice(17, 25) + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-[#0d1527]/90 backdrop-blur-md border-b border-slate-800/80 px-6 py-3.5 shadow-2xl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Brand & Status */}
        <div className="flex items-center space-x-3.5">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400/30">
            <Plane className="w-6 h-6 text-white transform -rotate-45" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center">
                AirOps <span className="text-cyan-400 ml-1">AI</span>
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-mono tracking-wider font-semibold rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/50">
                AOCC v2.4
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <span>Aircraft Turnaround & Intelligent Resource Optimization</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 font-mono text-[11px] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span> CP-SAT Engine Active
              </span>
            </p>
          </div>
        </div>

        {/* Live Clock & Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Telemetry pill */}
          <div className="hidden lg:flex items-center space-x-3 px-3 py-1.5 bg-slate-900/80 border border-slate-800 rounded-lg text-xs font-mono text-slate-300">
            <span className="text-cyan-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>CLOCK:</span> {time}
            </span>
            <span className="text-slate-700">|</span>
            <span className="text-slate-400">
              OR-Tools: <span className="text-emerald-400 font-semibold">Ready</span>
            </span>
          </div>

          {/* Action: Simulate Disruptions */}
          <button
            onClick={onOpenSimModal}
            className="flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-amber-300 border border-amber-500/30 transition-all hover:border-amber-400/60 shadow-sm"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Simulate Disruption</span>
          </button>

          {/* Action: Reset */}
          <button
            onClick={onReset}
            className="flex items-center space-x-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-800/60 hover:bg-slate-700/60 text-slate-300 border border-slate-700/60 transition-all"
            title="Reset flight schedules and resources to initial baseline"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset Baseline</span>
          </button>

          {/* Primary Action: Run CP-SAT Optimization */}
          <button
            onClick={onOptimize}
            disabled={isOptimizing}
            className={`flex items-center space-x-2 px-4 py-2 text-xs font-bold rounded-lg shadow-lg transition-all ${
              isOptimizing
                ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-500/40 cursor-wait'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-500/25 border border-cyan-300/30 hover:scale-[1.02]'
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

