from typing import List, Dict, Set
from .models import Flight, StaffMember, EquipmentItem, TurnaroundTask, BottleneckItem

class BottleneckAnalyzer:
    def __init__(self, flights: List[Flight], staff: List[StaffMember], equipment: List[EquipmentItem]):
        self.flights = flights
        self.staff = staff
        self.equipment = equipment

    def analyze(self) -> List[BottleneckItem]:
        bottlenecks: List[BottleneckItem] = []
        b_counter = 1

        # 1. Critical Path & Slack Analysis for each flight
        for flight in self.flights:
            task_dict = {t.id: t for t in flight.tasks}
            
            # Compute topological depth / longest path to identify critical path
            critical_tasks = self._find_critical_path(flight.tasks)
            for t in flight.tasks:
                if t.id in critical_tasks:
                    t.is_critical_path = True
                    t.slack_minutes = 0
                else:
                    t.is_critical_path = False
                    # Slack is difference between latest allowed finish and earliest finish
                    t.slack_minutes = max(5, (flight.baseline_duration_minutes - (t.original_end - t.original_start)) // 4)

            # Flag critical path bottlenecks where task duration directly restricts turnaround
            for task in flight.tasks:
                if task.is_critical_path and task.duration_minutes >= 20:
                    bottlenecks.append(BottleneckItem(
                        id=f"BTN-{b_counter:03d}",
                        flight_id=flight.id,
                        flight_number=flight.flight_number,
                        task_id=task.id,
                        task_name=task.name,
                        bottleneck_type="CRITICAL_PATH",
                        severity="HIGH" if task.duration_minutes >= 25 else "MEDIUM",
                        description=(
                            f"Task '{task.name}' ({task.duration_minutes}m) lies on the critical path for {flight.flight_number}. "
                            f"Any delay directly pushes departure past target ({flight.target_turnaround_minutes}m)."
                        ),
                        impact_minutes=task.duration_minutes,
                        contending_resources=[task.required_skill] + ([task.required_equipment_type] if task.required_equipment_type else [])
                    ))
                    b_counter += 1

        # 2. Resource Contention Analysis (Equipment & Staff peak overlaps)
        # Check time slices for concurrent demand exceeding supply
        time_slices = range(0, 180, 5) # 5-min intervals
        
        # Equipment contention (excluding units currently in MAINTENANCE)
        eq_counts = {}
        for eq in self.equipment:
            if eq.status != "MAINTENANCE":
                eq_counts[eq.type] = eq_counts.get(eq.type, 0) + 1
            else:
                # Flag active maintenance outage as an urgent bottleneck alert
                bottlenecks.append(BottleneckItem(
                    id=f"BTN-{b_counter:03d}",
                    flight_id="ALL",
                    flight_number="Fleet Alert",
                    task_id=eq.id,
                    task_name=f"Equipment Outage: {eq.name}",
                    bottleneck_type="EQUIPMENT_OUTAGE",
                    severity="HIGH",
                    description=(
                        f"GSE Unit '{eq.name}' ({eq.id}) is offline under MAINTENANCE. "
                        f"Operational {eq.type} capacity reduced, forcing turnaround tasks to queue."
                    ),
                    impact_minutes=25,
                    contending_resources=[eq.id, eq.type]
                ))
                b_counter += 1
            
        all_tasks = [t for f in self.flights for t in f.tasks]
        
        for eq_type, total_available in eq_counts.items():
            if eq_type == "JETBRIDGE":
                continue # Jetbridges are gate-dedicated
                
            peak_time = None
            peak_demand = 0
            contending_flights = set()
            contending_tasks = []
            
            for minute in time_slices:
                demand_tasks = [
                    t for t in all_tasks 
                    if t.required_equipment_type == eq_type and t.original_start <= minute < t.original_end
                ]
                if len(demand_tasks) > total_available:
                    if len(demand_tasks) > peak_demand:
                        peak_demand = len(demand_tasks)
                        peak_time = minute
                        contending_tasks = demand_tasks
                        contending_flights = {t.flight_id for t in demand_tasks}

            if peak_demand > total_available and peak_time is not None:
                flight_names = [f.flight_number for f in self.flights if f.id in contending_flights]
                bottlenecks.append(BottleneckItem(
                    id=f"BTN-{b_counter:03d}",
                    flight_id=list(contending_flights)[0],
                    flight_number=", ".join(flight_names),
                    task_id=contending_tasks[0].id,
                    task_name=f"Concurrent {eq_type.replace('_', ' ').title()} Demand",
                    bottleneck_type="RESOURCE_CONTENTION",
                    severity="HIGH" if peak_demand - total_available >= 2 else "MEDIUM",
                    description=(
                        f"Resource contention at T+{peak_time}m: {peak_demand} flights demand '{eq_type}', "
                        f"but only {total_available} units are deployed. Flights affected: {', '.join(flight_names)}."
                    ),
                    impact_minutes=(peak_demand - total_available) * 15,
                    contending_resources=[eq_type]
                ))
                b_counter += 1

        # 3. Staff Skill Bottlenecks (e.g. REFUELING_CERTIFIED or CABIN_SERVICES)
        skill_counts = {}
        for s in self.staff:
            for skill in s.skills:
                skill_counts[skill] = skill_counts.get(skill, 0) + 1
                
        for skill, total_staff in skill_counts.items():
            peak_time = None
            peak_demand = 0
            contending_tasks = []
            
            for minute in time_slices:
                needed = [
                    t for t in all_tasks
                    if t.required_skill == skill and t.original_start <= minute < t.original_end
                ]
                total_needed_staff = sum(t.required_staff_count for t in needed)
                if total_needed_staff > total_staff:
                    if total_needed_staff > peak_demand:
                        peak_demand = total_needed_staff
                        peak_time = minute
                        contending_tasks = needed
                        
            if peak_demand > total_staff and peak_time is not None:
                f_nums = list({f.flight_number for f in self.flights for t in contending_tasks if t.flight_id == f.id})
                bottlenecks.append(BottleneckItem(
                    id=f"BTN-{b_counter:03d}",
                    flight_id=contending_tasks[0].flight_id,
                    flight_number=", ".join(f_nums),
                    task_id=contending_tasks[0].id,
                    task_name=f"Staff Shortage: {skill.replace('_', ' ').title()}",
                    bottleneck_type="STAFF_SHORTAGE",
                    severity="HIGH",
                    description=(
                        f"Peak staffing crunch at T+{peak_time}m: {peak_demand} certified staff needed for {skill}, "
                        f"while only {total_staff} are on duty across gates."
                    ),
                    impact_minutes=20,
                    contending_resources=[skill]
                ))
                b_counter += 1

        return bottlenecks

    def _find_critical_path(self, tasks: List[TurnaroundTask]) -> Set[str]:
        """Calculates critical path using forward/backward pass on task dependency graph"""
        task_map = {t.id: t for t in tasks}
        earliest_finish = {}
        
        # Forward pass
        for t in tasks:
            if not t.dependencies:
                earliest_finish[t.id] = t.duration_minutes
            else:
                max_dep = max((earliest_finish.get(d, 0) for d in t.dependencies), default=0)
                earliest_finish[t.id] = max_dep + t.duration_minutes
                
        max_duration = max(earliest_finish.values()) if earliest_finish else 0
        
        # Backward pass from max finish
        critical = set()
        candidates = [t_id for t_id, dur in earliest_finish.items() if dur == max_duration]
        
        def trace_back(t_id):
            critical.add(t_id)
            task = task_map.get(t_id)
            if not task or not task.dependencies:
                return
            best_dep = None
            best_dur = -1
            for dep_id in task.dependencies:
                if earliest_finish.get(dep_id, 0) > best_dur:
                    best_dur = earliest_finish.get(dep_id, 0)
                    best_dep = dep_id
            if best_dep:
                trace_back(best_dep)
                
        for c in candidates:
            trace_back(c)
            
        return critical
