import React, { useState, useEffect } from 'react';
import MetricsOverview from './components/MetricsOverview';
import GanttChart from './components/GanttChart';
import FlightList from './components/FlightList';
import BottleneckPanel from './components/BottleneckPanel';
import Recommendations from './components/Recommendations';
import ResourceUtil from './components/ResourceUtil';
import SimulationModal from './components/SimulationModal';
import ScheduleComparison from './components/ScheduleComparison';
import { fetchState, runOptimization, injectDelay, toggleEquipmentOutage, resetToBaseline, downloadDecisionReport } from './api';
import {
  Layers, Plane, AlertOctagon, Sparkles, Activity, FileText,
  Cpu, RefreshCw, AlertTriangle, ChevronDown, Download, X, CheckCircle2, AlertCircle
} from 'lucide-react';
import { downloadFlightReport } from './api';

const NAV_ITEMS = [
  { key: 'GANTT', icon: Layers, label: 'Gantt Schedule' },
  { key: 'COMPARISON', icon: FileText, label: 'Schedule Ledger' },
  { key: 'FLIGHTS', icon: Plane, label: 'Active Aircraft' },
  { key: 'BOTTLENECKS', icon: AlertOctagon, label: 'Bottlenecks' },
  { key: 'RECOMMENDATIONS', icon: Sparkles, label: 'Recommendations' },
  { key: 'RESOURCES', icon: Activity, label: 'Fleet & Crew' },
];

export default function App() {
  const [flights, setFlights] = useState([]);
  const [staff, setStaff] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [bottlenecks, setBottlenecks] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isOptimized, setIsOptimized] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeTab, setActiveTab] = useState('GANTT');
  const [notification, setNotification] = useState(null);
  const [isSimModalOpen, setIsSimModalOpen] = useState(false);
  const [simTargetFlightId, setSimTargetFlightId] = useState(null);
  const [simTargetTaskId, setSimTargetTaskId] = useState(null);
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => { loadInitialState(); }, []);

  const loadInitialState = async () => {
    try {
      const data = await fetchState();
      setFlights(data.flights || []);
      setStaff(data.staff || []);
      setEquipment(data.equipment || []);
      setBottlenecks(data.bottlenecks || []);
      setMetrics(data.metrics || null);
      if (data.latest_optimization) {
        setRecommendations(data.latest_optimization.recommendations || []);
        setIsOptimized(true);
      }
    } catch (err) { console.error('Error fetching state:', err); }
  };

  const handleRunOptimization = async () => {
    setIsOptimizing(true);
    setNotification(null);
    try {
      const res = await runOptimization(4.0);
      setFlights(res.flights); setStaff(res.staff); setEquipment(res.equipment);
      setBottlenecks(res.bottlenecks); setRecommendations(res.recommendations);
      setMetrics(res.metrics); setIsOptimized(true);
      setNotification({
        type: 'success',
        message: `CP-SAT Solver resolved schedule in ${res.solver_time_seconds}s — ${res.total_time_saved_minutes} minutes recovered (−${res.metrics?.compression_percentage}%)`
      });
    } catch (err) {
      setNotification({ type: 'error', message: `Optimization failed: ${err.message}` });
    } finally { setIsOptimizing(false); }
  };

  const handleReset = async () => {
    try {
      await resetToBaseline(); await loadInitialState();
      setIsOptimized(false); setRecommendations([]);
      setNotification({ type: 'info', message: 'All turnarounds and resource assignments reset to baseline.' });
    } catch (err) { console.error('Reset error:', err); }
  };

  const handleInjectDelay = async (flightId, taskId, delayMinutes) => {
    try {
      setIsOptimizing(true);
      await injectDelay(flightId, taskId, delayMinutes);
      const res = await runOptimization(4.0);
      setFlights(res.flights); setStaff(res.staff); setEquipment(res.equipment);
      setBottlenecks(res.bottlenecks); setRecommendations(res.recommendations);
      setMetrics(res.metrics); setIsOptimized(true);
      setNotification({ type: 'warning', message: `+${delayMinutes}m delay injected. Schedule dynamically re-solved!` });
    } catch (err) { console.error(err); }
    finally { setIsOptimizing(false); }
  };

  const handleToggleEquipment = async (equipmentId, newStatus) => {
    try {
      setIsOptimizing(true);
      await toggleEquipmentOutage(equipmentId, newStatus);
      const res = await runOptimization(4.0);
      setFlights(res.flights); setStaff(res.staff); setEquipment(res.equipment);
      setBottlenecks(res.bottlenecks); setRecommendations(res.recommendations);
      setMetrics(res.metrics); setIsOptimized(true);
      setNotification({
        type: newStatus === 'MAINTENANCE' ? 'error' : 'success',
        message: newStatus === 'MAINTENANCE'
          ? `GSE unit ${equipmentId} OUTAGE simulated. Schedule dynamically re-solved.`
          : `GSE unit ${equipmentId} restored to service. Schedule re-optimized!`
      });
    } catch (err) { console.error(err); }
    finally { setIsOptimizing(false); }
  };

  const handleOpenSimModalForTask = (flightId, taskId) => {
    setSimTargetFlightId(flightId); setSimTargetTaskId(taskId); setIsSimModalOpen(true);
  };

  const flightList = flights && flights.length > 0 ? flights : [];

  const handleDownload = (fId, fNum) => {
    downloadFlightReport(fId, fNum);
    setIsReportOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 flex font-sans">
      {/* ── Deep Aviation Navy Sidebar with Full Titles ── */}
      <aside className="fixed top-0 left-0 h-screen w-60 bg-[#0e1726] border-r border-slate-800/80 flex flex-col py-5 z-50 shadow-2xl">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 mb-7">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25 text-white">
            <Plane className="w-5 h-5 -rotate-45" />
          </div>
          <div>
            <div className="text-base font-extrabold text-white tracking-tight leading-none">AirOps AI</div>
            <div className="text-[10px] font-mono font-semibold text-blue-400 uppercase tracking-widest mt-1">AOCC Operations</div>
          </div>
        </div>

        {/* Navigation Items with Icons & Full Titles */}
        <nav className="flex-1 flex flex-col gap-1.5 px-3">
          {NAV_ITEMS.map(({ key, icon: Icon, label }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="flex flex-col gap-1.5 px-3 mt-auto pt-4 border-t border-slate-800/80">
          <button
            onClick={() => { setSimTargetFlightId(null); setSimTargetTaskId(null); setIsSimModalOpen(true); }}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-400 hover:text-amber-300 hover:bg-amber-950/30 transition-all text-left border border-amber-500/20"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>Simulate Outage</span>
          </button>
          <button
            onClick={handleReset}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-all text-left"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="ml-60 flex-1 flex flex-col min-h-screen min-w-0 max-w-[calc(100vw-15rem)]">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-8 py-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              {NAV_ITEMS.find(n => n.key === activeTab)?.label}
            </h1>
            <span className="h-4 w-px bg-slate-200" />
            <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              Google OR-Tools CP-SAT Ready
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Download Report Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsReportOpen(!isReportOpen)}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-all shadow-xs"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                <span>Download Report</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
              {isReportOpen && (
                <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-50 animate-in fade-in">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Select Flight Audit Report
                  </div>
                  {flightList.map(f => (
                    <button
                      key={f.id}
                      onClick={() => handleDownload(f.id, f.flight_number)}
                      className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center justify-between text-slate-700 hover:text-blue-600 transition-colors"
                    >
                      <div>
                        <span className="font-mono font-bold mr-1.5">{f.flight_number}</span>
                        <span className="text-slate-500">({f.airline})</span>
                      </div>
                      <Download className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Primary Action Button: Optimize */}
            <button
              onClick={handleRunOptimization}
              disabled={isOptimizing}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg shadow-sm transition-all ${
                isOptimizing
                  ? 'bg-blue-100 text-blue-700 border border-blue-300 cursor-wait'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 hover:shadow-md'
              }`}
            >
              <Cpu className={`w-4 h-4 ${isOptimizing ? 'animate-spin' : ''}`} />
              <span>{isOptimizing ? 'Solving CP-SAT Model...' : 'Run CP-SAT Optimizer'}</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1450px] w-full mx-auto min-w-0">
          {/* Notification Banner */}
          {notification && (
            <div className={`mb-5 px-4 py-3 rounded-xl border flex items-center justify-between text-xs shadow-xs ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : notification.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : notification.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}>
              <div className="flex items-center gap-2.5">
                {notification.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {notification.type === 'warning' && <AlertCircle className="w-4 h-4 text-amber-600" />}
                {notification.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600" />}
                {notification.type === 'info' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                <span className="font-semibold">{notification.message}</span>
              </div>
              <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-700 ml-3">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Key Metrics Row */}
          <MetricsOverview
            metrics={metrics}
            bottlenecksCount={bottlenecks?.length || 0}
            recommendationsCount={recommendations?.length || 0}
            isOptimized={isOptimized}
            onOptimize={handleRunOptimization}
          />

          {/* Active Tab Screen */}
          <div className="mt-6 min-w-0 w-full">
            {activeTab === 'GANTT' && (
              <GanttChart flights={flights} staff={staff} equipment={equipment} isOptimized={isOptimized} onSelectTaskForDelay={handleOpenSimModalForTask} />
            )}
            {activeTab === 'COMPARISON' && (
              <ScheduleComparison flights={flights} metrics={metrics} isOptimized={isOptimized} onOptimize={handleRunOptimization} />
            )}
            {activeTab === 'FLIGHTS' && (
              <FlightList flights={flights} onSelectTaskForDelay={handleOpenSimModalForTask} />
            )}
            {activeTab === 'BOTTLENECKS' && (
              <BottleneckPanel bottlenecks={bottlenecks} onOptimize={handleRunOptimization} />
            )}
            {activeTab === 'RECOMMENDATIONS' && (
              <Recommendations recommendations={recommendations} isOptimized={isOptimized} onOptimize={handleRunOptimization} />
            )}
            {activeTab === 'RESOURCES' && (
              <ResourceUtil staff={staff} equipment={equipment} metrics={metrics} onToggleEquipment={handleToggleEquipment} />
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white py-4 px-8 text-center text-xs text-slate-500 font-mono">
          AirOps AI • Powered by Google OR-Tools CP-SAT Solver &amp; FastAPI • Airport Operations Control Center (AOCC)
        </footer>
      </div>

      {/* Simulation Modal */}
      <SimulationModal
        isOpen={isSimModalOpen}
        onClose={() => setIsSimModalOpen(false)}
        flights={flights}
        equipment={equipment}
        onInjectDelay={handleInjectDelay}
        onToggleEquipment={handleToggleEquipment}
        onOptimize={handleRunOptimization}
        preselectedFlightId={simTargetFlightId}
        preselectedTaskId={simTargetTaskId}
      />
    </div>
  );
}
