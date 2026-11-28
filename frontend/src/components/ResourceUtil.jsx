import React, { useState, useMemo } from 'react';
import { Users, Wrench, Award } from 'lucide-react';

export default function ResourceUtil({ staff = [], equipment = [], metrics, onToggleEquipment }) {
  const [activeTab, setActiveTab] = useState('STAFF');
  const [skillFilter, setSkillFilter] = useState('ALL');

  const staffUtilMap = useMemo(() => {
    const map = {};
    (metrics?.staff_utilization || []).forEach(u => { map[u.staff_id] = u; });
    return map;
  }, [metrics]);

  const equipUtilMap = useMemo(() => {
    const map = {};
    (metrics?.equipment_utilization || []).forEach(u => { map[u.equipment_id] = u; });
    return map;
  }, [metrics]);

  const allSkills = Array.from(new Set(staff.flatMap(s => s.skills)));
  const filteredStaff = skillFilter === 'ALL' ? staff : staff.filter(s => s.skills.includes(skillFilter));

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-zinc-100">
        <div>
          <h2 className="text-base font-bold text-zinc-900">Resources</h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">{staff.length} crew · {equipment.length} equipment units</p>
        </div>

        <div className="flex items-center gap-0.5 bg-zinc-100 rounded-lg p-0.5 text-xs">
          <button
            onClick={() => setActiveTab('STAFF')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-all ${
              activeTab === 'STAFF' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
            }`}
          ><Users className="w-3.5 h-3.5" /><span>Crew ({staff.length})</span></button>
          <button
            onClick={() => setActiveTab('EQUIPMENT')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-all ${
              activeTab === 'EQUIPMENT' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
            }`}
          ><Wrench className="w-3.5 h-3.5" /><span>GSE ({equipment.length})</span></button>
        </div>
      </div>

      {activeTab === 'STAFF' && (
        <div className="mt-3">
          <div className="flex items-center flex-wrap gap-1 pb-2.5 border-b border-zinc-100 text-xs">
            <span className="text-zinc-400 text-[11px] mr-1">Filter:</span>
            <button onClick={() => setSkillFilter('ALL')} className={`px-2 py-0.5 rounded text-[11px] font-medium ${skillFilter === 'ALL' ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600'}`}>All</button>
            {allSkills.map(skill => (
              <button key={skill} onClick={() => setSkillFilter(skill)} className={`px-2 py-0.5 rounded text-[11px] font-medium ${skillFilter === skill ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600'}`}>
                {skill.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-3">
            {filteredStaff.map(person => {
              const util = staffUtilMap[person.id] || { utilization_pct: 0, busy_minutes: 0, assigned_task_count: 0 };
              return (
                <div key={person.id} className="p-3 rounded-lg border border-zinc-200 bg-zinc-50/50">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <h4 className="text-sm font-medium text-zinc-900 flex items-center gap-1">
                        {person.name}
                        {person.experience_years >= 8 && <Award className="w-3 h-3 text-zinc-400" />}
                      </h4>
                      <span className="text-[11px] text-zinc-400">{person.role}</span>
                    </div>
                    <span className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded ${
                      util.assigned_task_count > 0 ? 'bg-zinc-900 text-white' : 'bg-zinc-200 text-zinc-600'
                    }`}>{util.assigned_task_count > 0 ? 'ON' : 'IDLE'}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {person.skills.map(s => (
                      <span key={s} className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-100 text-zinc-600">{s.replace('_', ' ')}</span>
                    ))}
                  </div>
                  <div className="mt-2 pt-2 border-t border-zinc-200">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mb-0.5">
                      <span>Utilization</span>
                      <span className="text-zinc-700">{util.utilization_pct}% ({util.busy_minutes}m)</span>
                    </div>
                    <div className="w-full bg-zinc-200 rounded-full h-1">
                      <div className="bg-zinc-700 h-1 rounded-full transition-all" style={{ width: `${Math.min(100, util.utilization_pct)}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'EQUIPMENT' && (
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {equipment.map(eq => {
            const util = equipUtilMap[eq.id] || { utilization_pct: 0, busy_minutes: 0, assigned_task_count: 0 };
            const isMaint = eq.status === 'MAINTENANCE';
            return (
              <div key={eq.id} className={`p-3 rounded-lg border ${isMaint ? 'border-zinc-400 bg-zinc-100' : 'border-zinc-200 bg-zinc-50/50'}`}>
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <h4 className="text-sm font-medium text-zinc-900">{eq.name}</h4>
                    <span className="text-[11px] font-mono text-zinc-500">{eq.type.replace('_', ' ')}</span>
                  </div>
                  <span className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded ${
                    isMaint ? 'bg-zinc-900 text-white' : util.assigned_task_count > 0 ? 'bg-zinc-700 text-white' : 'bg-zinc-200 text-zinc-600'
                  }`}>{isMaint ? 'OUT' : util.assigned_task_count > 0 ? 'IN USE' : 'READY'}</span>
                </div>
                <div className="mt-2 pt-2 border-t border-zinc-200 flex items-center justify-between">
                  <div className="text-[11px] font-mono">
                    <span className="text-zinc-400">Use: </span>
                    <span className="text-zinc-700">{util.utilization_pct}%</span>
                  </div>
                  <button
                    onClick={() => onToggleEquipment?.(eq.id, isMaint ? 'AVAILABLE' : 'MAINTENANCE')}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-all ${
                      isMaint ? 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50' : 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800'
                    }`}
                  >{isMaint ? 'Restore' : 'Outage'}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
