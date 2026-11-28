const API_BASE = '/api';

export async function fetchState() {
  const res = await fetch(`${API_BASE}/state`);
  if (!res.ok) throw new Error(`Failed to fetch state: ${res.statusText}`);
  return res.json();
}

export async function runOptimization(timeLimit = 4.0) {
  const res = await fetch(`${API_BASE}/optimize?time_limit=${timeLimit}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(`Optimization failed: ${res.statusText}`);
  return res.json();
}

export async function injectDelay(flightId, taskId, delayMinutes) {
  const res = await fetch(`${API_BASE}/simulate/delay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      flight_id: flightId,
      task_id: taskId,
      added_delay_minutes: delayMinutes,
    }),
  });
  if (!res.ok) throw new Error(`Delay injection failed: ${res.statusText}`);
  return res.json();
}

export async function toggleEquipmentOutage(equipmentId, status) {
  const res = await fetch(`${API_BASE}/simulate/equipment-outage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      equipment_id: equipmentId,
      status: status,
    }),
  });
  if (!res.ok) throw new Error(`Failed to toggle equipment outage: ${res.statusText}`);
  return res.json();
}

export async function resetToBaseline() {
  const res = await fetch(`${API_BASE}/reset`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(`Reset failed: ${res.statusText}`);
  return res.json();
}

export function downloadDecisionReport(flightId = null) {
  const link = document.createElement('a');
  link.href = flightId ? `${API_BASE}/report/download?flight_id=${encodeURIComponent(flightId)}` : `${API_BASE}/report/download`;
  link.setAttribute('download', flightId ? `AirOps_Turnaround_Report_${flightId}.pdf` : 'AirOps_Turnaround_Report.pdf');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadFlightReport(flightId, flightNumber = 'Flight') {
  const link = document.createElement('a');
  link.href = `${API_BASE}/report/download?flight_id=${encodeURIComponent(flightId)}`;
  link.setAttribute('download', `AirOps_Turnaround_Report_${flightNumber}.pdf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function fetchReportSummary() {
  const res = await fetch(`${API_BASE}/report/summary`);
  if (!res.ok) throw new Error(`Failed to fetch report summary: ${res.statusText}`);
  return res.json();
}

