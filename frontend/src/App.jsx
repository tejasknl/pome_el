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
  Cpu, RefreshCw, AlertTriangle, ChevronDown, Download, X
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
        message: `Solved in ${res.solver_time_seconds}s — ${res.total_time_saved_minutes} minutes recovered (−${res.metrics?.compression_percentage}%)`
      });
    } catch (err) {
      setNotification({ type: 'error', message: `Failed: ${err.message}` });
    } finally { setIsOptimizing(false); }
  };

  const handleReset = async () => {
    try {
      await resetToBaseline(); await loadInitialState();
      setIsOptimized(false); setRecommendations([]);
      setNotification({ type: 'info', message: 'Reset to baseline complete.' });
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
      setNotification({ type: 'warning', message: `+${delayMinutes}m delay injected. Schedule re-solved.` });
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
          ? `${equipmentId} outage simulated. Re-solved.`
          : `${equipmentId} restored. Re-optimized.`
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
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex font-sans">
      {/* ── Vertical Sidebar with Full Titles ── */}
      <aside className="fixed top-0 left-0 h-screen w-56 bg-zinc-900 flex flex-col py-5 z-50 shadow-xl">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-4 mb-6">
          <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm">
            <Plane className="w-5 h-5 text-zinc-900 -rotate-45" />
          </div>
          <div>
            <div className="text-sm font-bold text-white tracking-tight leading-none">AirOps AI</div>
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider mt-1">AOCC Center</div>
          </div>
        </div>

        {/* Nav Items with Icons and Full Titles */}
        <nav className="flex-1 flex flex-col gap-1 px-3">
          {NAV_ITEMS.map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all text-left ${
                activeTab === key
                  ? 'bg-white text-zinc-900 font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        {/* Bottom Actions with Full Titles */}
        <div className="flex flex-col gap-1 px-3 mt-auto pt-4 border-t border-zinc-800">
          <button
            onClick={() => { setSimTargetFlightId(null); setSimTargetTaskId(null); setIsSimModalOpen(true); }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all text-left"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Simulate Outage</span>
          </button>
          <button
            onClick={handleReset}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all text-left"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="ml-56 flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-sm border-b border-zinc-200 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold tracking-tight text-zinc-900">
              {NAV_ITEMS.find(n => n.key === activeTab)?.label}
            </h1>
            <span className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase">Live View</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Download Report Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsReportOpen(!isReportOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Reports</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {isReportOpen && (
                <div className="absolute right-0 mt-1 w-56 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 z-50">
                  <div className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400 border-b border-zinc-100">
                    Flight Reports
                  </div>
                  {flightList.map(f => (
                    <button
                      key={f.id}
                      onClick={() => handleDownload(f.id, f.flight_number)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-zinc-50 flex items-center justify-between text-zinc-700"
                    >
                      <span className="font-mono font-medium">{f.flight_number}</span>
                      <Download className="w-3 h-3 text-zinc-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Optimize Button */}
            <button
              onClick={handleRunOptimization}
              disabled={isOptimizing}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                isOptimizing
                  ? 'bg-zinc-100 text-zinc-500 cursor-wait'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 ${isOptimizing ? 'animate-spin' : ''}`} />
              <span>{isOptimizing ? 'Solving...' : 'Optimize'}</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 px-6 py-5 max-w-[1400px] w-full mx-auto">
          {/* Notification */}
          {notification && (
            <div className={`mb-4 px-4 py-2.5 rounded-lg border flex items-center justify-between text-xs ${
              notification.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-zinc-50 border-zinc-200 text-zinc-700'
            }`}>
              <span className="font-medium">{notification.message}</span>
              <button onClick={() => setNotification(null)} className="text-zinc-400 hover:text-zinc-700 ml-3">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* KPIs */}
          <MetricsOverview
            metrics={metrics}
            bottlenecksCount={bottlenecks?.length || 0}
            recommendationsCount={recommendations?.length || 0}
            isOptimized={isOptimized}
            onOptimize={handleRunOptimization}
          />

          {/* Active Tab Content */}
          <div className="mt-5">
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
        <footer className="border-t border-zinc-200 bg-white py-3 px-6 text-center text-[11px] text-zinc-400 font-mono">
          AirOps · Google OR-Tools CP-SAT · FastAPI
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
