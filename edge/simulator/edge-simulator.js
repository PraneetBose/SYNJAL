/**
 * JalSetu 5-Layer IoT Edge Simulator Service
 * Simulates ESP32 field acquisition, local rules engine, safety interlocks,
 * and Layer 4 local operator monitoring without internet.
 */

const http = require('http');

const PORT = process.env.EDGE_PORT || 8080;

let edgeState = {
  nodeId: 'ESP32-HRK-GW-01',
  schemeId: 'scheme_hirakud_01',
  uptimeSeconds: 0,
  emergencyStopTripped: false,
  offlineBufferCount: 142,
  pumps: {
    pmp_hrk_01: {
      id: 'pmp_hrk_01',
      name: 'Pump 1 (VT-50HP)',
      status: 'running',
      currentAmps: 58.2,
      voltageVolts: 415.2,
      powerKw: 36.8,
      flowRateLps: 139.4,
      deliveryPressureBar: 2.15,
      motorTempC: 64.2,
      vibrationMmSec: 2.3,
    },
    pmp_hrk_02: {
      id: 'pmp_hrk_02',
      name: 'Pump 2 (VT-50HP)',
      status: 'idle',
      currentAmps: 0.0,
      voltageVolts: 414.8,
      powerKw: 0.0,
      flowRateLps: 0.0,
      deliveryPressureBar: 0.0,
      motorTempC: 31.5,
      vibrationMmSec: 0.1,
    },
    pmp_hrk_03: {
      id: 'pmp_hrk_03',
      name: 'Pump 3 (VT-75HP)',
      status: 'fault',
      currentAmps: 0.0,
      voltageVolts: 388.5,
      powerKw: 0.0,
      flowRateLps: 0.0,
      deliveryPressureBar: 0.0,
      motorTempC: 78.4,
      vibrationMmSec: 5.6,
      faultReason: 'Thermal and vibration anomaly detected (Impeller wear suspected)',
    },
  },
};

// Periodic physics simulation loop (sinusoidal noise on running pump)
setInterval(() => {
  edgeState.uptimeSeconds += 2;
  const p1 = edgeState.pumps.pmp_hrk_01;

  if (p1.status === 'running' && !edgeState.emergencyStopTripped) {
    const t = edgeState.uptimeSeconds;
    p1.currentAmps = Number((58.0 + 1.2 * Math.sin(t * 0.1)).toFixed(2));
    p1.voltageVolts = Number((415.0 + 2.0 * Math.cos(t * 0.05)).toFixed(1));
    p1.flowRateLps = Number((139.0 + 2.5 * Math.sin(t * 0.08)).toFixed(2));
    p1.motorTempC = Number((64.0 + 0.8 * Math.sin(t * 0.02)).toFixed(1));
    p1.vibrationMmSec = Number((2.2 + 0.2 * Math.cos(t * 0.15)).toFixed(2));
    p1.powerKw = Number(((p1.voltageVolts * p1.currentAmps * 1.732 * 0.88) / 1000).toFixed(1));
  }
}, 2000);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 1. Layer 4 Local Operator Monitoring HTML Dashboard
  if (req.url === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    const p1 = edgeState.pumps.pmp_hrk_01;
    const p3 = edgeState.pumps.pmp_hrk_03;

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>JalSetu — Layer 4 Local Operator Console</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F6F8F4; color: #17251D; margin: 0; padding: 20px; }
    .container { max-width: 800px; margin: 0 auto; }
    .header { background: #123D2C; color: white; padding: 20px; border-radius: 16px; margin-bottom: 20px; }
    .card { background: white; border: 1px solid #E3EAE5; border-radius: 14px; padding: 20px; margin-bottom: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.03); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-top: 14px; }
    .metric { background: #FDFEFE; border: 1px solid #E3EAE5; padding: 12px; border-radius: 10px; }
    .label { font-size: 11px; color: #718078; font-weight: 600; text-transform: uppercase; }
    .value { font-size: 20px; font-weight: bold; margin-top: 4px; font-family: monospace; }
    .badge { background: #DCEFE3; color: #123D2C; padding: 4px 8px; border-radius: 6px; font-size: 11px; font-weight: bold; }
    .badge-fault { background: #FDF2F2; color: #D9534F; }
    .btn { background: #123D2C; color: white; border: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; }
    .btn-danger { background: #D9534F; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin:0;">JalSetu Local Operator Console</h2>
      <p style="margin:4px 0 0 0;font-size:12px;color:#DCEFE3;">
        Layer 4 Local Wi-Fi Gateway • Node: ${edgeState.nodeId} (Offline-Capable)
      </p>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;">${p1.name}</h3>
        <span class="badge">${p1.status.toUpperCase()}</span>
      </div>
      <div class="grid">
        <div class="metric"><div class="label">Current</div><div class="value">${p1.currentAmps} A</div></div>
        <div class="metric"><div class="label">Voltage</div><div class="value">${p1.voltageVolts} V</div></div>
        <div class="metric"><div class="label">Flow Rate</div><div class="value" style="color:#23865A;">${p1.flowRateLps} L/s</div></div>
        <div class="metric"><div class="label">Motor Temp</div><div class="value">${p1.motorTempC}&deg;C</div></div>
        <div class="metric"><div class="label">Delivery Press.</div><div class="value">${p1.deliveryPressureBar} Bar</div></div>
        <div class="metric"><div class="label">Vibration</div><div class="value">${p1.vibrationMmSec} mm/s</div></div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;">${p3.name}</h3>
        <span class="badge badge-fault">${p3.status.toUpperCase()}</span>
      </div>
      <p style="color:#D9534F;font-size:12px;margin-top:8px;">⚠️ ${p3.faultReason}</p>
      <div class="grid">
        <div class="metric"><div class="label">Motor Temp</div><div class="value" style="color:#D9534F;">${p3.motorTempC}&deg;C</div></div>
        <div class="metric"><div class="label">Vibration</div><div class="value" style="color:#D9534F;">${p3.vibrationMmSec} mm/s</div></div>
      </div>
    </div>

    <div class="card">
      <h4 style="margin:0 0 10px 0;">Safety & Emergency Override</h4>
      <button class="btn btn-danger" onclick="fetch('/api/emergency-stop',{method:'POST'}).then(()=>location.reload())">
        TRIGGER EMERGENCY STOP
      </button>
    </div>
  </div>
</body>
</html>`;
    res.end(html);
    return;
  }

  // 2. JSON Telemetry API
  if (req.url === '/api/telemetry' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(edgeState));
    return;
  }

  // 3. Emergency Stop API
  if (req.url === '/api/emergency-stop' && req.method === 'POST') {
    edgeState.emergencyStopTripped = true;
    edgeState.pumps.pmp_hrk_01.status = 'idle';
    edgeState.pumps.pmp_hrk_01.currentAmps = 0;
    edgeState.pumps.pmp_hrk_01.flowRateLps = 0;
    console.log('[ALERT] Emergency stop triggered on local edge gateway!');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'emergency_stop_tripped' }));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`[JalSetu Edge Simulator] Layer 4 local monitoring server active at http://localhost:${PORT}`);
});
