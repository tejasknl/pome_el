import React, { useState } from 'react';
import { Users, Wrench, Shield, CheckCircle2, Clock, AlertTriangle, Activity, Award } from 'lucide-react';

export default function ResourceUtil({ staff = [], equipment = [], metrics, onToggleEquipment }) {
  const [activeTab, setActiveTab] = useState('STAFF'); // 'STAFF' or 'EQUIPMENT'
  const [skillFilter, setSkillFilter] = useState('ALL');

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

  const allSkills = Array.from(new Set(staff.flatMap(s => s.skills)));

  const filteredStaff = skillFilter === 'ALL'
    ? staff
    : staff.filter(s => s.skills.includes(skillFilter));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            <span>Ground Staff &amp; Equipment Fleet Telemetry</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {staff.length} certified multi-skilled personnel and {equipment.length} ground support equipment units
          </p>
        </div>

        {/* Tab Toggle: Staff vs Equipment */}
        <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
          <button
            onClick={() => setActiveTab('STAFF')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded font-semibold transition-all ${
              activeTab === 'STAFF' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Ground Crew ({staff.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('EQUIPMENT')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded font-semibold transition-all ${
              activeTab === 'EQUIPMENT' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>GSE Fleet ({equipment.length})</span>
          </button>
        </div>
      </div>

      {/* Staff View */}
      {activeTab === 'STAFF' && (
        <div className="mt-4">
          {/* Skill Filter Pills */}
          <div className="flex items-center flex-wrap gap-1.5 pb-3 border-b border-slate-100 text-xs">
            <span className="text-slate-400 font-semibold text-[11px] mr-1">Filter by Skill:</span>
            <button
              onClick={() => setSkillFilter('ALL')}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${
                skillFilter === 'ALL' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Skills ({staff.length})
            </button>
            {allSkills.map(skill => (
              <button
                key={skill}
                onClick={() => setSkillFilter(skill)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${
                  skillFilter === skill
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {skill.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Staff Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
            {filteredStaff.map((person) => {
              const util = staffUtilMap[person.id] || { utilization_pct: 0, busy_minutes: 0, assigned_task_count: 0 };
              const isAssigned = util.assigned_task_count > 0;

              return (
                <div
                  key={person.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{person.name}</span>
                          {person.experience_years >= 8 && (
                            <Award className="w-3.5 h-3.5 text-amber-500" title={`${person.experience_years}y Veteran`} />
                          )}
                        </h4>
                        <span className="text-[11px] text-slate-500 font-medium block">{person.role}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isAssigned
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {isAssigned ? 'ASSIGNED' : 'STANDBY'}
                      </span>
                    </div>

                    {/* Skill Badges */}
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {person.skills.map(s => (
                        <span
                          key={s}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-blue-50 text-blue-700 border border-blue-100"
                        >
                          {s.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Utilization Bar */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs font-mono mb-1 text-slate-500">
                      <span>Shift Utilization</span>
                      <span className="text-slate-900 font-bold">{util.utilization_pct}% ({util.busy_minutes}m)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {equipment.map((eq) => {
              const util = equipUtilMap[eq.id] || { utilization_pct: 0, busy_minutes: 0, assigned_task_count: 0 };
              const isMaintenance = eq.status === 'MAINTENANCE';
              const isInUse = util.assigned_task_count > 0 && !isMaintenance;

              return (
                <div
                  key={eq.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                    isMaintenance
                      ? 'bg-red-50/50 border-red-200'
                      : isInUse
                      ? 'bg-blue-50/40 border-blue-200'
                      : 'bg-white border-slate-200'
                  } shadow-sm hover:shadow-md`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{eq.name}</h4>
                        <span className="text-[11px] text-blue-700 font-mono font-semibold">{eq.type.replace('_', ' ')}</span>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isMaintenance
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : isInUse
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {isMaintenance ? 'OUTAGE' : isInUse ? 'IN USE' : 'READY'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 font-mono mt-2">
                      <span>ID: {eq.id}</span>
                      <span className="mx-2">•</span>
                      <span>Capacity: {eq.capacity} unit</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div className="text-xs font-mono">
                      <span className="text-slate-400 block text-[10px]">UTILIZATION</span>
                      <span className="text-slate-900 font-bold">{util.utilization_pct}% ({util.busy_minutes}m)</span>
                    </div>

                    {/* Maintenance Toggle */}
                    <button
                      onClick={() => onToggleEquipment && onToggleEquipment(eq.id, isMaintenance ? 'AVAILABLE' : 'MAINTENANCE')}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all border ${
                        isMaintenance
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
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