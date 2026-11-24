import React, { useState } from 'react';
import { Users, Wrench, Shield, CheckCircle2, Clock, AlertTriangle, Activity, Award } from 'lucide-react';

export default function ResourceUtil({ staff, equipment, metrics, onToggleEquipment }) {
  const [activeTab, setActiveTab] = useState('STAFF'); // 'STAFF' or 'EQUIPMENT'
  const [skillFilter, setSkillFilter] = useState('ALL');

  const staffList = staff || [];
  const equipList = equipment || [];

  const staffUtilMap = React.useMemo(() => {
    const map = {};
    (metrics?.staff_utilization || []).forEach(u => {
      map[u.staff_id] = u;
    });
    return map;
  }, [metrics]);

  const equipUtilMap = React.useMemo(() => {
    const map = {};
    (metrics?.equipment_utilization || []).forEach(u => {
      map[u.equipment_id] = u;
    });
    return map;
  }, [metrics]);

  const allSkills = Array.from(new Set(staffList.flatMap(s => s.skills)));

  const filteredStaff = skillFilter === 'ALL'
    ? staffList
    : staffList.filter(s => s.skills.includes(skillFilter));

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            <span>Ground Staff & Equipment Fleet Telemetry</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            15 specialized personnel with multi-skill certifications and 19 ground support equipment units
          </p>
        </div>

        {/* Tab Toggle: Staff vs Equipment */}
        <div className="flex items-center space-x-1 bg-slate-950/70 border border-slate-800 rounded-lg p-1 text-xs">
          <button
            onClick={() => setActiveTab('STAFF')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded font-medium transition-all ${
              activeTab === 'STAFF' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Ground Crew ({staffList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('EQUIPMENT')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded font-medium transition-all ${
              activeTab === 'EQUIPMENT' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>GSE Fleet ({equipList.length})</span>
          </button>
        </div>
      </div>

      {/* Staff View */}
      {activeTab === 'STAFF' && (
        <div className="mt-4">
          {/* Skill Filter Pills */}
          <div className="flex items-center flex-wrap gap-1.5 pb-3 border-b border-slate-800/60 text-xs">
            <span className="text-slate-400 font-medium text-[11px] mr-1">Filter by Skill:</span>
            <button
              onClick={() => setSkillFilter('ALL')}
              className={`px-2 py-0.5 rounded text-[11px] transition-all ${
                skillFilter === 'ALL' ? 'bg-slate-700 text-white font-semibold' : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              All Skills ({staffList.length})
            </button>
            {allSkills.map(skill => (
              <button
                key={skill}
                onClick={() => setSkillFilter(skill)}
                className={`px-2 py-0.5 rounded text-[11px] transition-all ${
                  skillFilter === skill
                    ? 'bg-purple-600 text-white font-semibold'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {skill.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Staff Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {filteredStaff.map((person) => {
              const util = staffUtilMap[person.id] || { utilization_pct: 0, busy_minutes: 0, assigned_task_count: 0 };
              const isAssigned = util.assigned_task_count > 0;

              return (
                <div
                  key={person.id}
                  className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                          <span>{person.name}</span>
                          {person.experience_years >= 8 && (
                            <Award className="w-3.5 h-3.5 text-amber-400" title={`${person.experience_years}y Veteran`} />
                          )}
                        </h4>
                        <span className="text-[11px] text-slate-400 font-medium block">{person.role}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isAssigned
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {isAssigned ? 'ASSIGNED' : 'STANDBY'}
                      </span>
                    </div>

                    {/* Skill Badges */}
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {person.skills.map(s => (
                        <span
                          key={s}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-950/70 text-purple-300 border border-purple-800/50"
                        >
                          {s.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Utilization Bar */}
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-xs font-mono mb-1 text-slate-400">
                      <span>Shift Utilization</span>
                      <span className="text-white font-bold">{util.utilization_pct}% ({util.busy_minutes}m)</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-purple-500 to-cyan-400 h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, util.utilization_pct)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Equipment View */}
      {activeTab === 'EQUIPMENT' && (
        <div className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {equipList.map((eq) => {
              const util = equipUtilMap[eq.id] || { utilization_pct: 0, busy_minutes: 0, assigned_task_count: 0 };
              const isMaintenance = eq.status === 'MAINTENANCE';
              const isInUse = util.assigned_task_count > 0 && !isMaintenance;

              return (
                <div
                  key={eq.id}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                    isMaintenance
                      ? 'bg-rose-950/20 border-rose-500/40'
                      : isInUse
                      ? 'bg-slate-950/70 border-cyan-500/30'
                      : 'bg-slate-950/40 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <h4 className="text-sm font-bold text-white">{eq.name}</h4>
                        <span className="text-[11px] text-cyan-400 font-mono">{eq.type.replace('_', ' ')}</span>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isMaintenance
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : isInUse
                          ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {isMaintenance ? 'OUTAGE' : isInUse ? 'IN USE' : 'READY'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 font-mono mt-2">
                      <span>ID: {eq.id}</span>
                      <span className="mx-2">•</span>
                      <span>Capacity: {eq.capacity} unit</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
                    <div className="text-xs font-mono">
                      <span className="text-slate-400 block text-[10px]">UTILIZATION</span>
                      <span className="text-white font-bold">{util.utilization_pct}% ({util.busy_minutes}m)</span>
                    </div>

                    {/* Maintenance Toggle */}
                    <button
                      onClick={() => onToggleEquipment && onToggleEquipment(eq.id, isMaintenance ? 'AVAILABLE' : 'MAINTENANCE')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold transition-all border ${
                        isMaintenance
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800 hover:bg-emerald-900/60'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-rose-950/50 hover:text-rose-300 hover:border-rose-800'
                      }`}
                    >
                      {isMaintenance ? 'Restore Fleet' : 'Simulate Outage'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

