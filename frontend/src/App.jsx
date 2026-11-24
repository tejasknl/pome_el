import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import MetricsOverview from './components/MetricsOverview';
import GanttChart from './components/GanttChart';
import FlightList from './components/FlightList';
import BottleneckPanel from './components/BottleneckPanel';
import Recommendations from './components/Recommendations';
import ResourceUtil from './components/ResourceUtil';
import SimulationModal from './components/SimulationModal';
import { fetchState, runOptimization, injectDelay, toggleEquipmentOutage, resetToBaseline } from './api';
import { Layers, Plane, AlertOctagon, Sparkles, Activity, CheckCircle2, AlertCircle } from 'lucide-react';

export default function App() {
  const [flights, setFlights] = useState([]);
  const [staff, setStaff] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [bottlenecks, setBottlenecks] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isOptimized, setIsOptimized] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeTab, setActiveTab] = useState('GANTT'); // 'GANTT', 'FLIGHTS', 'BOTTLENECKS', 'RECOMMENDATIONS', 'RESOURCES'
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
    await injectDelay(flightId, taskId, delayMinutes);
    const data = await fetchState();
    setFlights(data.flights);
    setBottlenecks(data.bottlenecks);
    setMetrics(data.metrics);
    setNotification({
      type: 'warning',
      message: `Injected +${delayMinutes}m delay. Re-running CP-SAT engine will dynamically reschedule downstream tasks.`
    });
  };

  const handleToggleEquipment = async (equipmentId, newStatus) => {
    try {
      await toggleEquipmentOutage(equipmentId, newStatus);
      const data = await fetchState();
      setEquipment(data.equipment);
      setBottlenecks(data.bottlenecks);
      setMetrics(data.metrics);
      setNotification({
        type: 'warning',
        message: `Equipment ${equipmentId} status changed to ${newStatus}.`
      });
    } catch (err) {
      console.error('Equipment toggle error:', err);
    }
  };

  const handleOpenSimModalForTask = (flightId, taskId) => {
    setSimTargetFlightId(flightId);
    setSimTargetTaskId(taskId);
    setIsSimModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#080d1a] text-slate-100 flex flex-col font-sans">
      {/* Top Navigation */}
      <Navbar
        onOptimize={handleRunOptimization}
        onReset={handleReset}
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
          <div className={`mb-5 p-3.5 rounded-xl border flex items-center justify-between text-xs animate-in fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
              : notification.type === 'warning'
              ? 'bg-amber-950/80 border-amber-500/50 text-amber-200'
              : notification.type === 'error'
              ? 'bg-rose-950/80 border-rose-500/50 text-rose-200'
              : 'bg-cyan-950/80 border-cyan-500/50 text-cyan-200'
          }`}>
            <div className="flex items-center space-x-2.5">
              {notification.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              {notification.type === 'warning' && <AlertCircle className="w-4 h-4 text-amber-400" />}
              {notification.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400" />}
              {notification.type === 'info' && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
              <span className="font-medium font-sans">{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-white text-xs font-mono px-2"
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
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 mb-6 overflow-x-auto text-xs font-medium">
          <button
            onClick={() => setActiveTab('GANTT')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'GANTT'
                ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 border border-cyan-500/40 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Interactive Gantt Schedule</span>
          </button>

          <button
            onClick={() => setActiveTab('FLIGHTS')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'FLIGHTS'
                ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 border border-cyan-500/40 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Plane className="w-4 h-4" />
            <span>Active Flights ({flights?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('BOTTLENECKS')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'BOTTLENECKS'
                ? 'bg-gradient-to-r from-amber-500/20 to-rose-500/20 text-amber-300 border border-amber-500/40 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Bottlenecks ({bottlenecks?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('RECOMMENDATIONS')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'RECOMMENDATIONS'
                ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-300 border border-emerald-500/40 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Recommendations ({recommendations?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('RESOURCES')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'RESOURCES'
                ? 'bg-gradient-to-r from-purple-500/20 to-blue-500/20 text-purple-300 border border-purple-500/40 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Crew & Equipment Fleet</span>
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
      <footer className="mt-auto border-t border-slate-900 bg-[#060a14] py-4 px-6 text-center text-xs text-slate-500 font-mono">
        AirOps AI • Powered by Google OR-Tools CP-SAT Solver & FastAPI • Real-Time Airport Operations Control Center (AOCC)
      </footer>
    </div>
  );
}

