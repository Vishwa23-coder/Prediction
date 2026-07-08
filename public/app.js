// State Variables
let chart = null;
let currentRisk = "SAFE";
let updateInterval = null;
let isSimulationMode = false;

// DOM Elements
const themeToggle = document.getElementById('themeToggle');
const simToggle = document.getElementById('simToggle');
const simMoist = document.getElementById('simMoist');
const simWater = document.getElementById('simWater');
const simMoistVal = document.getElementById('simMoistVal');
const simWaterVal = document.getElementById('simWaterVal');
const systemMode = document.getElementById('systemMode');

const tempVal = document.getElementById('tempVal');
const humVal = document.getElementById('humVal');
const moistVal = document.getElementById('moistVal');
const waterVal = document.getElementById('waterVal');

const tempProgress = document.getElementById('tempProgress');
const humProgress = document.getElementById('humProgress');
const moistProgress = document.getElementById('moistProgress');
const waterProgress = document.getElementById('waterProgress');

const tempStatus = document.getElementById('tempStatus');
const humStatus = document.getElementById('humStatus');
const moistStatus = document.getElementById('moistStatus');
const waterStatus = document.getElementById('waterStatus');

const threatCard = document.getElementById('threatCard');
const threatValue = document.getElementById('threatValue');
const threatDesc = document.getElementById('threatDesc');
const timeBadge = document.getElementById('timeBadge');
const logsConsole = document.getElementById('logsConsole');
const clearLogsBtn = document.getElementById('clearLogs');

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', () => {
  // Setup Chart
  initChart();
  
  // Initial data pull
  fetchData();
  
  // Setup Polling (every 3 seconds)
  updateInterval = setInterval(fetchData, 3000);
  
  // Setup Event Listeners
  setupEventListeners();
  
  addLog("Dashboard initialized successfully.", "info");
});

// Event Listeners Configuration
function setupEventListeners() {
  // Theme Toggle (Light / Dark Mode)
  themeToggle.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
      addLog("Theme switched to Dark mode.", "info");
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
      addLog("Theme switched to Light mode.", "info");
    }
  });

  // Simulator Toggle
  simToggle.addEventListener('change', (e) => {
    isSimulationMode = e.target.checked;
    simMoist.disabled = !isSimulationMode;
    simWater.disabled = !isSimulationMode;
    
    if (isSimulationMode) {
      systemMode.innerHTML = '<i class="fa-solid fa-flask"></i> Simulation Mode';
      systemMode.className = 'meta-value text-green';
      systemMode.style.color = '#ffd600';
      addLog("Hardware Simulation Mode ACTIVATED.", "warning");
      triggerSimulationUpdate();
    } else {
      systemMode.innerHTML = '<i class="fa-solid fa-circle-check"></i> Connected';
      systemMode.className = 'meta-value text-green';
      systemMode.removeAttribute('style');
      addLog("Hardware Transmitter Mode RESTORED. Waiting for GPRS packets...", "info");
    }
  });

  // Simulator Sliders Input
  simMoist.addEventListener('input', (e) => {
    simMoistVal.innerText = `${e.target.value}%`;
    if (isSimulationMode) triggerSimulationUpdate();
  });

  simWater.addEventListener('input', (e) => {
    simWaterVal.innerText = `${e.target.value}%`;
    if (isSimulationMode) triggerSimulationUpdate();
  });

  // Clear Logs
  clearLogsBtn.addEventListener('click', () => {
    logsConsole.innerHTML = '<div class="log-entry log-info">[Console Reset] Monitoring active...</div>';
  });
}

// Chart.js Setup
function initChart() {
  const ctx = document.getElementById('telemetryChart').getContext('2d');
  
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: 'Soil Moisture (%)',
          data: [],
          borderColor: '#00e5ff',
          backgroundColor: 'rgba(0, 229, 255, 0.08)',
          borderWidth: 2.5,
          tension: 0.35,
          fill: true,
          pointBackgroundColor: '#00e5ff',
          pointHoverRadius: 6
        },
        {
          label: 'Water Level / Rain (%)',
          data: [],
          borderColor: '#2979ff',
          backgroundColor: 'rgba(41, 121, 255, 0.08)',
          borderWidth: 2.5,
          tension: 0.35,
          fill: true,
          pointBackgroundColor: '#2979ff',
          pointHoverRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#9ca3af',
            font: { family: 'Inter', size: 11 }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.03)' },
          ticks: { color: '#9ca3af', font: { family: 'Inter', size: 9 } }
        },
        y: {
          min: 0,
          max: 100,
          grid: { color: 'rgba(255, 255, 255, 0.03)' },
          ticks: { color: '#9ca3af', font: { family: 'Inter', size: 10 } }
        }
      }
    }
  });
}

// Main Data Fetch Loop
async function fetchData() {
  if (isSimulationMode) return; // In simulation mode, the update triggers on slider inputs or manually
  
  try {
    const response = await fetch('/api/data');
    const data = await response.json();
    updateDashboardUI(data);
  } catch (error) {
    console.error("Error fetching telemetry:", error);
    systemMode.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Server Offline';
    systemMode.className = 'meta-value';
    systemMode.style.color = '#ff1744';
  }
}

// Send Simulator parameters to Server API
async function triggerSimulationUpdate() {
  if (!isSimulationMode) return;

  const moist = parseInt(simMoist.value);
  const water = parseInt(simWater.value);
  
  // Calculate simulated landslide threat state
  let simulatedRisk = "SAFE";
  if (moist >= 75 && water >= 60) {
    simulatedRisk = "CRITICAL";
  } else if (moist >= 65 && water >= 40) {
    simulatedRisk = "HIGH";
  } else if (moist >= 50 || water >= 30) {
    simulatedRisk = "MODERATE";
  }

  // Generate logical temperature and humidity values centered around normal levels
  const simulatedTemp = (23.0 + Math.sin(Date.now() / 10000) * 2 + (moist * -0.05)).toFixed(1);
  const simulatedHum = Math.min(100, Math.max(10, (55 + Math.cos(Date.now() / 15000) * 10 + (water * 0.4)))).toFixed(1);

  try {
    const response = await fetch(`/api/simulate?temp=${simulatedTemp}&hum=${simulatedHum}&moist=${moist}&water=${water}&risk=${simulatedRisk}`);
    const resData = await response.json();
    
    // Now trigger updates based on standard API values
    const dataResponse = await fetch('/api/data');
    const data = await dataResponse.json();
    updateDashboardUI(data);
  } catch (error) {
    console.error("Simulation request failed:", error);
  }
}

// Update the Graphical User Interface Elements
function updateDashboardUI(data) {
  const latest = data.latest;
  const history = data.history;

  // 1. Text Metrics
  tempVal.innerText = latest.temp.toFixed(1);
  humVal.innerText = latest.hum.toFixed(1);
  moistVal.innerText = latest.moist;
  waterVal.innerText = latest.water;

  // 2. Progress Indicators
  tempProgress.style.width = `${Math.min(100, Math.max(0, (latest.temp / 50) * 100))}%`; // scale to max 50C
  humProgress.style.width = `${latest.hum}%`;
  moistProgress.style.width = `${latest.moist}%`;
  waterProgress.style.width = `${latest.water}%`;

  // 3. Mini Status Labels
  tempStatus.innerText = latest.temp > 35 ? "Elevated" : latest.temp < 15 ? "Cool" : "Optimal";
  humStatus.innerText = latest.hum > 75 ? "Saturated" : latest.hum < 30 ? "Dry Air" : "Normal";
  moistStatus.innerText = latest.moist >= 75 ? "Wet Soil" : latest.moist < 30 ? "Dry Soil" : "Moist Soil";
  waterStatus.innerText = latest.water >= 60 ? "Heavy Runoff" : latest.water < 20 ? "Stable" : "Moderate Runoff";

  // 4. Update Header Time
  timeBadge.innerText = `LAST UPDATE: ${latest.timestamp}`;

  // 5. Threat Indicator Styling
  updateThreatCard(latest.risk, latest.moist, latest.water);

  // 6. Refresh Charts
  updateChart(history);
}

// Handles updating color-coding & texts for landslide risks
function updateThreatCard(risk, moisture, water) {
  if (currentRisk !== risk) {
    const prevRisk = currentRisk;
    currentRisk = risk;
    
    // Log severity state shifts
    if (risk === "SAFE") {
      addLog(`Slope stabilization detected. System returned to SAFE level (Moisture: ${moisture}%, Water Lvl: ${water}%).`, "success");
    } else if (risk === "MODERATE") {
      addLog(`Elevated parameters detected. Threat state elevated to MODERATE (Moisture: ${moisture}%, Water Lvl: ${water}%). Keep monitoring.`, "warning");
    } else if (risk === "HIGH") {
      addLog(`ALERT! High risk conditions detected. Threat state elevated to HIGH (Moisture: ${moisture}%, Water Lvl: ${water}%). Alert dispatch triggers active.`, "danger");
    } else if (risk === "CRITICAL") {
      addLog(`CRITICAL LANDSLIDE EVENT IMMINENT! Landslide threat level CRITICAL (Moisture: ${moisture}%, Water Lvl: ${water}%). Evacuate slope sector immediately!`, "danger");
    }
  }

  // Remove existing threat layouts
  threatCard.className = 'threat-card';

  // Apply new risk layouts & texts
  switch (risk) {
    case 'SAFE':
      threatCard.classList.add('threat-safe');
      threatValue.innerText = "SAFE";
      threatDesc.innerText = "Soil moisture and water absorption levels are stable. Soil structural cohesion is high. No threat of slippage.";
      break;
    case 'MODERATE':
      threatCard.classList.add('threat-moderate');
      threatValue.innerText = "MODERATE RISK";
      threatDesc.innerText = "Elevated soil water absorption levels. Minor slope displacement is possible. Increase monitoring frequency.";
      break;
    case 'HIGH':
      threatCard.classList.add('threat-high');
      threatValue.innerText = "HIGH RISK WARNING";
      threatDesc.innerText = "Warning: High saturation detected. Soil shear strength is reduced. Avoid activities in immediate slope zones.";
      break;
    case 'CRITICAL':
      threatCard.classList.add('threat-critical');
      threatValue.innerText = "CRITICAL ALERT";
      threatDesc.innerText = "EVACUATION ADVISORY: Landslide occurs or is imminent. Critical soil saturation and water pooling detected! System broadcasting emergency alerts.";
      break;
    default:
      threatCard.classList.add('threat-safe');
      threatValue.innerText = "SAFE";
      threatDesc.innerText = "Soil parameters are within normal baseline ranges.";
  }
}

// Chart Redraw Routine
function updateChart(history) {
  if (!chart) return;

  const timestamps = history.map(item => item.timestamp);
  const moistures = history.map(item => item.moist);
  const waters = history.map(item => item.water);

  chart.data.labels = timestamps;
  chart.data.datasets[0].data = moistures;
  chart.data.datasets[1].data = waters;
  
  chart.update('none'); // Update without transition animation for speed/efficiency
}

// Console Logger Utility
function addLog(message, type = "info") {
  const timestamp = new Date().toLocaleTimeString();
  const logDiv = document.createElement('div');
  logDiv.className = `log-entry log-${type}`;
  logDiv.innerText = `[${timestamp}] ${message}`;
  
  logsConsole.appendChild(logDiv);
  logsConsole.scrollTop = logsConsole.scrollHeight; // Auto scroll to bottom
}
