import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import MetricsOverview from './components/MetricsOverview';
import GanttChart from './components/GanttChart';
import FlightList from './components/FlightList';
import BottleneckPanel from './components/BottleneckPanel';
import Recommendations from './components/Recommendations';
import ResourceUtil from './components/ResourceUtil';
import SimulationModal from './components/SimulationModal';
import ScheduleComparison from './components/ScheduleComparison';
import { fetchState, runOptimization, injectDelay, toggleEquipmentOutage, resetToBaseline, downloadDecisionReport } from './api';
import { Layers, Plane, AlertOctagon, Sparkles, Activity, CheckCircle2, AlertCircle, FileText } from 'lucide-react';

export default function App() {
  const [flights, setFlights] = useState([]);
  const [staff, setStaff] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [bottlenecks, setBottlenecks] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isOptimized, setIsOptimized] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeTab, setActiveTab] = useState('GANTT'); // 'GANTT', 'COMPARISON', 'FLIGHTS', 'BOTTLENECKS', 'RECOMMENDATIONS', 'RESOURCES'
  const [notification, setNotification] = useState(null);

  // Simulation modal
  const [isSimModalOpen, setIsSimModalOpen] = useState(false);
  const [simTargetFlightId, setSimTargetFlightId] = useState(null);
  const [simTargetTaskId, setSimTargetTaskId] = useState(null);

  // Load state on mount
  useEffect(() => {
    loadInitialState();
  }, []);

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
    } catch (err) {
      console.error('Error fetching state:', err);
    }
  };

  const handleRunOptimization = async () => {
    setIsOptimizing(true);
    setNotification(null);
    try {
      const res = await runOptimization(4.0);
      setFlights(res.flights);
      setStaff(res.staff);
      setEquipment(res.equipment);
      setBottlenecks(res.bottlenecks);
      setRecommendations(res.recommendations);
      setMetrics(res.metrics);
      setIsOptimized(true);

      setNotification({
        type: 'success',
        message: `CP-SAT Solver resolved schedule in ${res.solver_time_seconds}s. Total turnaround compressed by ${res.total_time_saved_minutes} minutes (-${res.metrics?.compression_percentage}%).`
      });
    } catch (err) {
      console.error('Optimization error:', err);
      setNotification({
        type: 'error',
        message: `Optimization failed: ${err.message}`
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetToBaseline();
      await loadInitialState();
      setIsOptimized(false);
      setRecommendations([]);
      setNotification({
        type: 'info',
        message: 'All aircraft turnarounds, crew rosters, and equipment assignments reset to baseline.'
      });
    } catch (err) {
      console.error('Reset error:', err);
    }
  };

  const handleInjectDelay = async (flightId, taskId, delayMinutes) => {
    try {
      setIsOptimizing(true);
      await injectDelay(flightId, taskId, delayMinutes);
      const res = await runOptimization(4.0);
      setFlights(res.flights);
      setStaff(res.staff);
      setEquipment(res.equipment);
      setBottlenecks(res.bottlenecks);
      setRecommendations(res.recommendations);
      setMetrics(res.metrics);
      setIsOptimized(true);
      setNotification({
        type: 'warning',
        message: `Injected +${delayMinutes}m delay to task. CP-SAT dynamically re-solved turnaround schedule!`
      });
    } catch (err) {
      console.error('Re-solve error:', err);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleToggleEquipment = async (equipmentId, newStatus) => {
    try {
      setIsOptimizing(true);
      await toggleEquipmentOutage(equipmentId, newStatus);
      const res = await runOptimization(4.0);
      setFlights(res.flights);
      setStaff(res.staff);
      setEquipment(res.equipment);
      setBottlenecks(res.bottlenecks);
      setRecommendations(res.recommendations);
      setMetrics(res.metrics);
      setIsOptimized(true);
      setNotification({
        type: newStatus === 'MAINTENANCE' ? 'error' : 'success',
        message: newStatus === 'MAINTENANCE'
          ? `GSE unit ${equipmentId} OUTAGE simulated! Schedule dynamically re-solved with remaining fleet.`
          : `GSE unit ${equipmentId} restored to service. Schedule re-optimized!`
      });
    } catch (err) {
      console.error('Equipment toggle error:', err);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleOpenSimModalForTask = (flightId, taskId) => {
    setSimTargetFlightId(flightId);
    setSimTargetTaskId(taskId);
    setIsSimModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Top Navigation */}
      <Navbar
        flights={flights}
        onOptimize={handleRunOptimization}
        onReset={handleReset}
        onDownloadReport={downloadDecisionReport}
        onOpenSimModal={() => {
          setSimTargetFlightId(null);
          setSimTargetTaskId(null);
          setIsSimModalOpen(true);
        }}
        isOptimizing={isOptimizing}
        isOptimized={isOptimized}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-6">
        {/* Banner Alert if any */}
        {notification && (
          <div className={`mb-5 p-3.5 rounded-xl border flex items-center justify-between text-xs animate-in fade-in shadow-xs ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : notification.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : notification.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-800'
              : 'bg-blue-50 border-blue-300 text-blue-800'
          }`}>
            <div className="flex items-center space-x-2.5">
              {notification.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              {notification.type === 'warning' && <AlertCircle className="w-4 h-4 text-amber-600" />}
              {notification.type === 'error' && <AlertCircle className="w-4 h-4 text-red-600" />}
              {notification.type === 'info' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
              <span className="font-semibold font-sans">{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-slate-700 text-xs font-mono px-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* Global KPIs Row */}
        <MetricsOverview
          metrics={metrics}
          bottlenecksCount={bottlenecks?.length || 0}
          recommendationsCount={recommendations?.length || 0}
          isOptimized={isOptimized}
          onOptimize={handleRunOptimization}
        />

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-200 pb-3 mb-6 overflow-x-auto text-xs font-medium">
          <button
            onClick={() => setActiveTab('GANTT')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'GANTT'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Interactive Gantt Schedule</span>
          </button>

          <button
            onClick={() => setActiveTab('COMPARISON')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'COMPARISON'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Baseline vs. Optimized Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('FLIGHTS')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'FLIGHTS'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
            }`}
          >
            <Plane className="w-4 h-4" />
            <span>Active Aircraft ({flights?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('BOTTLENECKS')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'BOTTLENECKS'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Bottlenecks ({bottlenecks?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('RECOMMENDATIONS')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'RECOMMENDATIONS'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Operational Recommendations ({recommendations?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('RESOURCES')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'RESOURCES'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Crew &amp; GSE Fleet Telemetry</span>
          </button>
        </div>

        {/* Tab Content Display */}
        <div className="space-y-6">
          {activeTab === 'GANTT' && (
            <GanttChart
              flights={flights}
              staff={staff}
              equipment={equipment}
              isOptimized={isOptimized}
              onSelectTaskForDelay={handleOpenSimModalForTask}
            />
          )}

          {activeTab === 'COMPARISON' && (
            <ScheduleComparison
              flights={flights}
              metrics={metrics}
              isOptimized={isOptimized}
              onOptimize={handleRunOptimization}
            />
          )}

          {activeTab === 'FLIGHTS' && (
            <FlightList
              flights={flights}
              onSelectTaskForDelay={handleOpenSimModalForTask}
            />
          )}

          {activeTab === 'BOTTLENECKS' && (
            <BottleneckPanel
              bottlenecks={bottlenecks}
              onOptimize={handleRunOptimization}
            />
          )}

          {activeTab === 'RECOMMENDATIONS' && (
            <Recommendations
              recommendations={recommendations}
              isOptimized={isOptimized}
              onOptimize={handleRunOptimization}
            />
          )}

          {activeTab === 'RESOURCES' && (
            <ResourceUtil
              staff={staff}
              equipment={equipment}
              metrics={metrics}
              onToggleEquipment={handleToggleEquipment}
            />
          )}
        </div>
      </main>

      {/* Disruption / Delay Simulation Modal */}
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

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500 font-mono">
        AirOps • Powered by Google OR-Tools CP-SAT Solver &amp; FastAPI • Airport Operations Control Center (AOCC)
      </footer>
    </div>
  );
}