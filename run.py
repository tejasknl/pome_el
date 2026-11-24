"""
AirOps AI - Application Launcher
Runs the FastAPI Backend & Integrated Frontend
"""
import sys
import os
import uvicorn

if __name__ == "__main__":
    print("=" * 70)
    print("  🚀 Starting AirOps AI - Aircraft Turnaround Operations Platform")
    print("  Engine: Google OR-Tools CP-SAT Solver")
    print("  Web Interface: http://127.0.0.1:8000")
    print("  API Docs: http://127.0.0.1:8000/docs")
    print("=" * 70)
    
    # Run uvicorn server
    uvicorn.run("backend.app.main:app", host="127.0.0.1", port=8000, reload=True)

