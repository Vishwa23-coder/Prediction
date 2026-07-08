const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS so the browser can make requests to our API if hosted differently
app.use(cors());

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// In-memory data store for sensor logs
let sensorHistory = [];
const MAX_HISTORY_LENGTH = 50;

// Set default initial data (will remain 0 until physical hardware uploads details)
let latestReading = {
  temp: 0.0,
  hum: 0.0,
  moist: 0,
  water: 0,
  risk: "SAFE",
  timestamp: "Offline"
};

// Start with an empty history array (only populated when data is received)
// Seed history is removed so dashboard remains blank/0 until hardware connection is active


/**
 * API Endpoint: Receive data from SIM800L
 * Format: GET /api/update?temp=25.5&hum=65&moist=75&water=40&risk=HIGH
 */
app.get('/api/update', (req, res) => {
  const { temp, hum, moist, water, risk } = req.query;

  // Validate parameters (GPRS sometimes sends garbled data, so we check or fallback)
  const currentTemp = temp ? parseFloat(temp) : latestReading.temp;
  const currentHum = hum ? parseFloat(hum) : latestReading.hum;
  const currentMoist = moist ? parseInt(moist) : latestReading.moist;
  const currentWater = water ? parseInt(water) : latestReading.water;
  const currentRisk = risk ? risk.toUpperCase() : "SAFE";
  
  const timestamp = new Date().toLocaleTimeString();

  latestReading = {
    temp: currentTemp,
    hum: currentHum,
    moist: currentMoist,
    water: currentWater,
    risk: currentRisk,
    timestamp: timestamp
  };

  // Add to history
  sensorHistory.push(latestReading);
  
  // Maintain max size limit
  if (sensorHistory.length > MAX_HISTORY_LENGTH) {
    sensorHistory.shift();
  }

  console.log(`[Sensor Upload Received] Temp: ${currentTemp}°C, Hum: ${currentHum}%, Moist: ${currentMoist}%, Water Lvl: ${currentWater}%, Risk: ${currentRisk}`);

  // Return success response to SIM800L
  res.status(200).send("OK");
});

/**
 * API Endpoint: Fetch latest readings and history for the dashboard
 */
app.get('/api/data', (req, res) => {
  res.json({
    latest: latestReading,
    history: sensorHistory
  });
});

/**
 * API Endpoint: Simulate manual data injection (for testing from the dashboard UI)
 */
app.get('/api/simulate', (req, res) => {
  const { temp, hum, moist, water, risk } = req.query;
  
  const timestamp = new Date().toLocaleTimeString();
  latestReading = {
    temp: parseFloat(temp || (20 + Math.random() * 15).toFixed(1)),
    hum: parseFloat(hum || (40 + Math.random() * 50).toFixed(1)),
    moist: parseInt(moist || Math.floor(Math.random() * 100)),
    water: parseInt(water || Math.floor(Math.random() * 100)),
    risk: risk || "SAFE",
    timestamp: timestamp
  };

  sensorHistory.push(latestReading);
  if (sensorHistory.length > MAX_HISTORY_LENGTH) {
    sensorHistory.shift();
  }

  res.json({ status: "Simulation updated", data: latestReading });
});

/**
 * API Endpoint: Reset history data
 */
app.get('/api/reset', (req, res) => {
  sensorHistory = [];
  res.json({ status: "History cleared" });
});

// Start listening for HTTP connections
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`Landslide System Server is running on port ${PORT}`);
  console.log(`Access the Dashboard locally at: http://localhost:${PORT}`);
  console.log(`APIs available:`);
  console.log(` - GET http://localhost:${PORT}/api/data (Dashboard data)`);
  console.log(` - GET http://localhost:${PORT}/api/update?... (GPRS upload)`);
  console.log(`====================================================`);
});
