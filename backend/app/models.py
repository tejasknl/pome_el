from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class StaffMember(BaseModel):
    id: str
    name: str
    role: str
    skills: List[str]
    experience_years: int
    shift_start: int = 0      # minutes from baseline 0
    shift_end: int = 360      # 6 hour window
    current_status: str = "AVAILABLE"  # AVAILABLE, ASSIGNED, ON_BREAK
    assigned_flight_id: Optional[str] = None
    assigned_task_id: Optional[str] = None

class EquipmentItem(BaseModel):
    id: str
    name: str
    type: str                 # BELT_LOADER, FUEL_TRUCK, CATERING_TRUCK, JETBRIDGE, PUSHBACK_TUG, CLEANING_CART
    capacity: int = 1
    status: str = "AVAILABLE" # AVAILABLE, IN_USE, MAINTENANCE
    assigned_flight_id: Optional[str] = None
    assigned_task_id: Optional[str] = None

class TurnaroundTask(BaseModel):
    id: str
    flight_id: str
    name: str
    task_type: str            # DEBARKATION, BAGGAGE_UNLOAD, CABIN_CLEANING, REFUELING, CATERING, MAINTENANCE_INSPECTION, BAGGAGE_LOAD, BOARDING, PUSHBACK_PREP
    duration_minutes: int
    required_skill: str
    required_staff_count: int = 1
    required_equipment_type: Optional[str] = None
    dependencies: List[str] = []       # Task IDs that must finish before this starts
    can_parallelize_with: List[str] = [] # Task types that can run concurrently
    original_start: int = 0
    original_end: int = 0
    optimized_start: Optional[int] = None
    optimized_end: Optional[int] = None
    assigned_staff_ids: List[str] = []
    assigned_equipment_ids: List[str] = []
    status: str = "PENDING"   # PENDING, IN_PROGRESS, COMPLETED, DELAYED
    is_critical_path: bool = False
    slack_minutes: int = 0
    # Stochastic & Robust Optimization fields (Idea 5)
    variance_level: str = "LOW"       # LOW, MEDIUM, HIGH
    duration_variance_minutes: int = 0 # Stochastic standard deviation / shock window
    robust_buffer_minutes: int = 0    # Strategic buffer allocated to absorb shocks

class Flight(BaseModel):
    id: str
    flight_number: str
    airline: str
    aircraft_model: str       # e.g., Boeing 787-9 Dreamliner
    aircraft_type: str        # Widebody or Narrowbody
    gate: str
    scheduled_arrival: str    # e.g. "14:00"
    actual_arrival: str
    scheduled_departure: str  # e.g. "15:00"
    target_turnaround_minutes: int
    current_status: str       # ON_TIME, AT_RISK, DELAYED, BOARDING, DEPARTED
    baseline_duration_minutes: int = 0
    optimized_duration_minutes: Optional[int] = None
    tasks: List[TurnaroundTask] = []
    # Financial Cost-of-Delay fields (Idea 4)
    delay_cost_per_minute: int = 150  # USD per minute of departure delay
    connecting_passengers: int = 25   # Connecting passenger volume
    baseline_delay_cost: int = 0      # Total USD baseline delay penalty
    optimized_delay_cost: Optional[int] = None # Total USD optimized delay penalty
    delay_cost_saved: int = 0         # Dollars saved by optimization
    resilience_score: int = 0         # 0-100% schedule robustness against delay shocks

class BottleneckItem(BaseModel):
    id: str
    flight_id: str
    flight_number: str
    task_id: str
    task_name: str
    bottleneck_type: str      # CRITICAL_PATH, RESOURCE_CONTENTION, STAFF_SHORTAGE, EXTENDED_DURATION
    severity: str             # HIGH, MEDIUM, LOW
    description: str
    impact_minutes: int
    contending_resources: List[str] = []

class RecommendationItem(BaseModel):
    id: str
    flight_id: str
    flight_number: str
    recommendation_type: str  # STAFF_REASSIGNMENT, PARALLEL_EXECUTION, EQUIPMENT_REALLOCATION, CRITICAL_PATH_COMPRESSION
    title: str
    explanation: str
    impact_description: str
    time_saved_minutes: int
    suggested_action: str
    affected_staff_ids: List[str] = []
    affected_equipment_ids: List[str] = []
    affected_task_ids: List[str] = []

class OptimizationResult(BaseModel):
    status: str               # OPTIMAL, FEASIBLE, INFEASIBLE
    solver_time_seconds: float
    baseline_makespan_minutes: int
    optimized_makespan_minutes: int
    total_time_saved_minutes: int
    flights: List[Flight]
    bottlenecks: List[BottleneckItem]
    recommendations: List[RecommendationItem]
    staff: List[StaffMember]
    equipment: List[EquipmentItem]
    metrics: Dict[str, Any] = {}

class DelayInjectionRequest(BaseModel):
    flight_id: str
    task_id: str
    added_delay_minutes: int

class StaffReassignRequest(BaseModel):
    task_id: str
    staff_id: str

