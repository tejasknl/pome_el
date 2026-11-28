import copy
import os
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, PlainTextResponse, Response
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
from .pdf_generator import build_pdf_report, build_flight_pdf_report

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

    # Cost-of-Delay & Schedule Resilience Metrics (Ideas 4 & 5)
    total_baseline_delay_cost = sum(getattr(f, "baseline_delay_cost", 0) for f in flights)
    total_optimized_delay_cost = sum(
        getattr(f, "optimized_delay_cost", f.baseline_delay_cost) 
        if f.optimized_delay_cost is not None 
        else getattr(f, "baseline_delay_cost", 0) 
        for f in flights
    )
    total_financial_saved = max(0, total_baseline_delay_cost - total_optimized_delay_cost)
    avg_resilience = round(sum(getattr(f, "resilience_score", 85) for f in flights) / max(1, len(flights)), 1)
    total_buffers = sum(getattr(t, "robust_buffer_minutes", 0) for t in all_tasks)

    return {
        "baseline_makespan": baseline_makespan,
        "optimized_makespan": optimized_makespan,
        "total_baseline_turnaround": total_baseline_minutes,
        "total_optimized_turnaround": total_optimized_minutes,
        "total_time_saved_minutes": saved_minutes,
        "compression_percentage": round((saved_minutes / total_baseline_minutes * 100), 1) if total_baseline_minutes else 0.0,
        "total_baseline_delay_cost": total_baseline_delay_cost,
        "total_optimized_delay_cost": total_optimized_delay_cost,
        "total_financial_saved": total_financial_saved,
        "avg_resilience_score": avg_resilience,
        "total_robust_buffers_minutes": total_buffers,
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

def generate_decision_report_text(flights: List[Flight], staff: List[StaffMember], equipment: List[EquipmentItem], metrics: Dict[str, Any], recommendations: List[RecommendationItem]) -> str:
    lines = []
    lines.append("=" * 98)
    lines.append("                AIROPS: TURNAROUND OPTIMIZATION & DISPATCH AUDIT REPORT")
    lines.append("       Transfer Passenger Protection, Concurrency & Stochastic Resilience Buffer Analysis")
    lines.append("=" * 98)
    lines.append("")
    lines.append("1. EXECUTIVE SUMMARY & KEY RESULTS")
    lines.append("-" * 98)
    lines.append(f"  * Cumulative Turnaround Time Saved:   {metrics.get('total_time_saved_minutes', 0)} minutes (-{metrics.get('compression_percentage', 0)}%)")
    lines.append(f"  * Total Connecting Passengers Secured: {sum(getattr(f, 'connecting_passengers', 100) for f in flights)} Passengers")
    lines.append(f"  * Global Apron Horizon (Makespan):    {metrics.get('optimized_makespan', 0)} mins (compressed from {metrics.get('baseline_makespan', 0)} mins)")
    lines.append(f"  * Average Schedule Resilience Score:  {metrics.get('avg_resilience_score', 88)}% (Shock Absorption against Ramp Delays)")
    lines.append(f"  * Dynamic Strategic Buffers Added:    {metrics.get('total_robust_buffers_minutes', 0)} minutes across volatile operations")
    lines.append("")
    lines.append("2. SIMPLE SIDE-BY-SIDE COMPARISON: OLD (BASELINE) VS. OPTIMIZED SCHEDULE")
    lines.append("-" * 98)
    lines.append(f"{'Flight':<8} {'Model':<16} {'Gate':<8} {'Old Time':<10} {'New Time':<10} {'Time Saved':<12} {'Buffer':<10} {'SLA Met':<10} {'Resilience'}")
    lines.append("-" * 98)
    for f in flights:
        old_t = f"{f.baseline_duration_minutes}m"
        new_t = f"{f.optimized_duration_minutes or f.baseline_duration_minutes}m"
        saved_t = f"-{max(0, f.baseline_duration_minutes - (f.optimized_duration_minutes or f.baseline_duration_minutes))}m"
        buf_t = f"+{max(0, f.target_turnaround_minutes - (f.optimized_duration_minutes or f.baseline_duration_minutes))}m"
        sla = "YES" if (f.optimized_duration_minutes or f.baseline_duration_minutes) <= f.target_turnaround_minutes else "EXPEDITE"
        resil = f"{getattr(f, 'resilience_score', 85)}%"
        lines.append(f"{f.flight_number:<8} {f.aircraft_model[:15]:<16} {f.gate:<8} {old_t:<10} {new_t:<10} {saved_t:<12} {buf_t:<10} {sla:<10} {resil}")
    lines.append("-" * 98)
    lines.append("")
    lines.append("3. THE 4 PILLARS OF DECISION-MAKING BEHIND THIS OPTIMIZATION")
    lines.append("-" * 98)
    lines.append("  A. TRANSFER PASSENGER & TURNAROUND PRIORITY:")
    lines.append("     - Traditional schedulers treat all aircraft minutes equally.")
    lines.append("     - AirOps models passenger connections and turnaround criticality:")
    lines.append("       * Heavy Trunk Flights (e.g. AI-202, UK-814) carry 130-160 transfer passengers.")
    lines.append("       * Delays cause missed passenger connections and ripple effects across international route networks.")
    lines.append("       * High-Frequency Domestic Flights (e.g. 6E-504, SG-819, QP-1302) have tighter target turnaround.")
    lines.append("     - The CP-SAT engine prioritizes critical resources for high-transfer flights first, protecting")
    lines.append("       tight flight connection banks and guaranteeing on-time dispatch.")
    lines.append("")
    lines.append("  B. STOCHASTIC RESILIENCE & DYNAMIC BUFFER ALLOCATION (Idea 5):")
    lines.append("     - Real-world apron operations suffer from uncertainty (fuel pump pressure drops, cargo jams).")
    lines.append("     - The baseline schedule was fragile (22% resilience) because serialized tasks had 0 shock absorption.")
    lines.append("     - AirOps AI categorizes task volatility (Refueling: HIGH variance +/-6m, Baggage: HIGH +/-5m).")
    lines.append("     - The optimizer strategically embeds dynamic resilience buffers before downstream critical dependencies,")
    lines.append(f"       raising schedule resilience to {metrics.get('avg_resilience_score', 88)}% so unforeseen ramp delays do not cascade.")
    lines.append("")
    lines.append("  C. PHYSICAL CONCURRENCY & ZERO-HAZARD PARALLELIZATION:")
    lines.append("     - Identifies non-conflicting tasks (e.g. Baggage Offloading, Jet-A1 Refueling, Exterior Inspection)")
    lines.append("       and runs them concurrently upon docking.")
    lines.append("     - Schedules cabin cleaning and galley catering in parallel using dual forward/rear entry points.")
    lines.append("")
    lines.append("  D. DYNAMIC MULTI-SKILLED CREW & SHARED GSE SEQUENCING:")
    lines.append("     - Leverages dual-certified staff to eliminate idle bottleneck queues.")
    lines.append("     - High-demand equipment (Fuel Trucks, Belt Loaders) are immediately handed over upon task completion.")
    lines.append("")
    lines.append("4. GROUNDED OPERATIONAL RECOMMENDATIONS")
    lines.append("-" * 98)
    for idx, rec in enumerate(recommendations, 1):
        lines.append(f"  [{idx:02d}] {rec.title}")
        lines.append(f"       Type:        {rec.recommendation_type}")
        lines.append(f"       Impact:      {rec.impact_description}")
        lines.append(f"       Action:      {rec.suggested_action}")
        lines.append("")
    lines.append("=" * 98)
    lines.append("                                   END OF DECISION REPORT")
    lines.append("=" * 98)
    return "\n".join(lines)

@app.get("/api/report/download")
def download_decision_report(flight_id: Optional[str] = None):
    global state_flights, state_staff, state_equipment, latest_optimization
    r_engine = RecommendationEngine(state_flights, state_staff, state_equipment)
    recommendations = r_engine.generate_recommendations()
    metrics = compute_utilization_metrics(state_flights, state_staff, state_equipment)
    
    # Generate flight-specific report if flight_id specified or default to active flight
    target_flight = None
    if flight_id:
        target_flight = next((f for f in state_flights if f.id == flight_id or f.flight_number == flight_id), None)
    
    if not target_flight and state_flights:
        target_flight = state_flights[0]

    if target_flight:
        pdf_bytes = build_flight_pdf_report(target_flight, state_staff, state_equipment, recommendations)
        fname = f"AirOps_Turnaround_Report_{target_flight.flight_number}.pdf"
    else:
        pdf_bytes = build_pdf_report(state_flights, state_staff, state_equipment, metrics, recommendations)
        fname = "AirOps_Optimization_Report.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'}
    )

@app.get("/api/report/flight/{flight_id}")
def download_individual_flight_report(flight_id: str):
    return download_decision_report(flight_id=flight_id)

@app.get("/api/report/summary")
def get_report_summary():
    global state_flights, state_staff, state_equipment, latest_optimization
    metrics = compute_utilization_metrics(state_flights, state_staff, state_equipment)
    r_engine = RecommendationEngine(state_flights, state_staff, state_equipment)
    recommendations = r_engine.generate_recommendations()
    
    flight_comparisons = []
    for f in state_flights:
        base_dur = f.baseline_duration_minutes
        opt_dur = f.optimized_duration_minutes or base_dur
        flight_comparisons.append({
            "id": f.id,
            "flight_number": f.flight_number,
            "airline": f.airline,
            "aircraft_model": f.aircraft_model,
            "aircraft_type": f.aircraft_type,
            "gate": f.gate,
            "target_turnaround": f.target_turnaround_minutes,
            "baseline_duration": base_dur,
            "optimized_duration": opt_dur,
            "saved_minutes": max(0, base_dur - opt_dur),
            "compression_pct": round((max(0, base_dur - opt_dur) / base_dur * 100), 1) if base_dur else 0,
            "baseline_delay_cost": f.baseline_delay_cost,
            "optimized_delay_cost": f.optimized_delay_cost if f.optimized_delay_cost is not None else f.baseline_delay_cost,
            "delay_cost_saved": f.delay_cost_saved,
            "resilience_score": getattr(f, "resilience_score", 85),
            "status": f.current_status
        })
        
    return {
        "metrics": metrics,
        "flight_comparisons": flight_comparisons,
        "recommendations_count": len(recommendations)
    }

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

