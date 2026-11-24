import copy
import os
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from .models import (
    Flight, StaffMember, EquipmentItem, TurnaroundTask,
    OptimizationResult, BottleneckItem, RecommendationItem,
    DelayInjectionRequest, StaffReassignRequest
)
from .sample_data import get_initial_flights, get_initial_staff, get_initial_equipment
from .scheduler_engine import TurnaroundOptimizer
from .bottleneck_analyzer import BottleneckAnalyzer
from .recommendation_engine import RecommendationEngine

app = FastAPI(
    title="AirOps AI API",
    description="Intelligent Aircraft Turnaround Optimization & Resource Allocation Engine",
    version="1.0.0"
)

# Enable CORS for frontend development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory working state
state_flights: List[Flight] = get_initial_flights()
state_staff: List[StaffMember] = get_initial_staff()
state_equipment: List[EquipmentItem] = get_initial_equipment()
latest_optimization: Optional[OptimizationResult] = None

def compute_utilization_metrics(flights: List[Flight], staff: List[StaffMember], equipment: List[EquipmentItem]) -> Dict[str, Any]:
    all_tasks = [t for f in flights for t in f.tasks]
    
    # Calculate makespan
    earliest_start = min((t.optimized_start if t.optimized_start is not None else t.original_start) for t in all_tasks) if all_tasks else 0
    latest_end = max((t.optimized_end if t.optimized_end is not None else t.original_end) for t in all_tasks) if all_tasks else 1
    total_time_window = max(1, latest_end - earliest_start)

    # Staff utilization
    staff_util = []
    for s in staff:
        # Sum duration of tasks assigned to this staff member
        assigned_tasks = [t for t in all_tasks if s.id in t.assigned_staff_ids]
        busy_minutes = sum(t.duration_minutes for t in assigned_tasks)
        pct = min(100.0, round((busy_minutes / total_time_window) * 100, 1))
        staff_util.append({
            "staff_id": s.id,
            "name": s.name,
            "role": s.role,
            "skills": s.skills,
            "busy_minutes": busy_minutes,
            "utilization_pct": pct,
            "assigned_task_count": len(assigned_tasks),
            "status": "BUSY" if len(assigned_tasks) > 0 else "IDLE"
        })

    # Equipment utilization
    eq_util = []
    for eq in equipment:
        assigned_tasks = [t for t in all_tasks if eq.id in t.assigned_equipment_ids]
        busy_minutes = sum(t.duration_minutes for t in assigned_tasks)
        pct = min(100.0, round((busy_minutes / total_time_window) * 100, 1))
        eq_util.append({
            "equipment_id": eq.id,
            "name": eq.name,
            "type": eq.type,
            "busy_minutes": busy_minutes,
            "utilization_pct": pct,
            "assigned_task_count": len(assigned_tasks),
            "status": "IN_USE" if len(assigned_tasks) > 0 else "STANDBY"
        })

    # Baseline vs Optimized summary
    baseline_makespan = max((t.original_end for t in all_tasks), default=0)
    optimized_makespan = max((t.optimized_end for t in all_tasks if t.optimized_end is not None), default=baseline_makespan)
    
    total_baseline_minutes = sum(f.baseline_duration_minutes for f in flights)
    total_optimized_minutes = sum(f.optimized_duration_minutes or f.baseline_duration_minutes for f in flights)
    saved_minutes = max(0, total_baseline_minutes - total_optimized_minutes)

    return {
        "baseline_makespan": baseline_makespan,
        "optimized_makespan": optimized_makespan,
        "total_baseline_turnaround": total_baseline_minutes,
        "total_optimized_turnaround": total_optimized_minutes,
        "total_time_saved_minutes": saved_minutes,
        "compression_percentage": round((saved_minutes / total_baseline_minutes * 100), 1) if total_baseline_minutes else 0.0,
        "staff_utilization": staff_util,
        "equipment_utilization": eq_util,
        "total_flights": len(flights),
        "total_tasks": len(all_tasks)
    }

@app.get("/api/health")
def health():
    return {"status": "ok", "app": "AirOps AI", "engine": "Google OR-Tools CP-SAT"}

@app.get("/api/state")
def get_current_state():
    global state_flights, state_staff, state_equipment, latest_optimization
    
    # Compute bottlenecks for current state
    b_analyzer = BottleneckAnalyzer(state_flights, state_staff, state_equipment)
    bottlenecks = b_analyzer.analyze()
    
    # Metrics
    metrics = compute_utilization_metrics(state_flights, state_staff, state_equipment)
    
    return {
        "flights": state_flights,
        "staff": state_staff,
        "equipment": state_equipment,
        "bottlenecks": bottlenecks,
        "metrics": metrics,
        "latest_optimization": latest_optimization
    }

@app.post("/api/optimize", response_model=OptimizationResult)
def run_optimization(time_limit: float = 4.0):
    global state_flights, state_staff, state_equipment, latest_optimization
    
    optimizer = TurnaroundOptimizer(state_flights, state_staff, state_equipment)
    status_name, elapsed, opt_flights, opt_staff, opt_eq, diag = optimizer.solve(time_limit_seconds=time_limit)
    
    # Update state
    state_flights = opt_flights
    state_staff = opt_staff
    state_equipment = opt_eq
    
    # Run bottleneck analysis
    b_analyzer = BottleneckAnalyzer(state_flights, state_staff, state_equipment)
    bottlenecks = b_analyzer.analyze()
    
    # Run grounded recommendations engine
    r_engine = RecommendationEngine(state_flights, state_staff, state_equipment)
    recommendations = r_engine.generate_recommendations()
    
    # Metrics
    metrics = compute_utilization_metrics(state_flights, state_staff, state_equipment)
    metrics["solver_diagnostics"] = diag
    
    result = OptimizationResult(
        status=status_name,
        solver_time_seconds=elapsed,
        baseline_makespan_minutes=metrics["baseline_makespan"],
        optimized_makespan_minutes=metrics["optimized_makespan"],
        total_time_saved_minutes=metrics["total_time_saved_minutes"],
        flights=state_flights,
        bottlenecks=bottlenecks,
        recommendations=recommendations,
        staff=state_staff,
        equipment=state_equipment,
        metrics=metrics
    )
    
    latest_optimization = result
    return result

class EquipmentOutageRequest(BaseModel):
    equipment_id: str
    status: str = "MAINTENANCE" # or AVAILABLE

@app.post("/api/simulate/equipment-outage")
def toggle_equipment_outage(req: EquipmentOutageRequest):
    global state_equipment
    for eq in state_equipment:
        if eq.id == req.equipment_id:
            eq.status = req.status
            return {"message": f"Equipment {eq.id} status updated to {req.status}", "equipment": eq}
    raise HTTPException(status_code=404, detail="Equipment not found")

@app.post("/api/simulate/delay")
def inject_task_delay(req: DelayInjectionRequest):
    global state_flights
    for f in state_flights:
        if f.id == req.flight_id:
            for t in f.tasks:
                if t.id == req.task_id:
                    t.duration_minutes += req.added_delay_minutes
                    t.original_end += req.added_delay_minutes
                    t.status = "DELAYED"
                    return {
                        "message": f"Added {req.added_delay_minutes}m delay to {t.name}",
                        "task": t,
                        "flight": f
                    }
    raise HTTPException(status_code=404, detail="Task or flight not found")

@app.post("/api/reset")
def reset_to_baseline():
    global state_flights, state_staff, state_equipment, latest_optimization
    state_flights = get_initial_flights()
    state_staff = get_initial_staff()
    state_equipment = get_initial_equipment()
    latest_optimization = None
    return {"message": "Reset all flight turnarounds, staff schedules, and equipment to baseline."}

# Mount static frontend production build if available
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="Not Found")
        target_file = os.path.join(frontend_dist, full_path)
        if os.path.exists(target_file) and os.path.isfile(target_file):
            return FileResponse(target_file)
        return FileResponse(os.path.join(frontend_dist, "index.html"))

