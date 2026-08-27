/* ============================================================
   Smart City Dashboard — app.js
   Requires: config.js (DashboardConfig), script.js (MockData)
   ============================================================ */

(function () {
  'use strict';

  // ── Clock ─────────────────────────────────────────────────
  function updateClock() {
    const el = document.getElementById('clock-display');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
  }
  updateClock();
  setInterval(updateClock, 1000);

  // ── Navigation ────────────────────────────────────────────
  const navBtns = document.querySelectorAll('.nav-btn');
  const views   = document.querySelectorAll('.view');
  const pageTitle = document.getElementById('page-title');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const section = btn.dataset.section;
      pageTitle.textContent = btn.textContent.trim();

      views.forEach(v => {
        v.classList.remove('active');
        v.classList.add('hidden');
      });

      const target = document.getElementById('view-' + section);
      if (target) {
        target.classList.remove('hidden');
        target.classList.add('active');
      }

      // Lazy-init full map when Map View opens
      if (section === 'mapview' && !window._fullMapInited) {
        initFullMap();
        window._fullMapInited = true;
      }
    });
  });

  // ── Shared palette for Chart.js ──────────────────────────
  const CHART_DEFAULTS = {
    color: '#8892a4',
    borderColor: 'transparent',
  };
  Chart.defaults.color = CHART_DEFAULTS.color;

  function accentGradient(ctx, color = '#4f8ef7') {
    try {
      const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
      g.addColorStop(0, color + '44');
      g.addColorStop(1, color + '00');
      return g;
    } catch { return color + '22'; }
  }

  // ── Traffic chart (dashboard) ─────────────────────────────
  let trafficChart = null;

  function buildTrafficChart(hours = 24) {
    const ctx = document.getElementById('traffic-chart');
    if (!ctx) return;
    const { labels, data } = MockData.generateTrafficSeries(hours);

    if (trafficChart) trafficChart.destroy();
    trafficChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Avg speed (km/h)',
          data,
          borderColor: '#4f8ef7',
          backgroundColor: accentGradient(ctx.getContext('2d')),
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
          fill: true,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: '#2a2e42' }, ticks: { maxTicksLimit: 8, font: { size: 11 } } },
          y: { grid: { color: '#2a2e42' }, ticks: { font: { size: 11 } } }
        }
      }
    });

    // Update top metric
    const avg = Math.round(data.reduce((a, b) => a + b, 0) / data.length);
    const el = document.getElementById('metric-traffic');
    if (el) el.textContent = avg + ' km/h';
  }

  document.getElementById('time-range')?.addEventListener('change', e => {
    buildTrafficChart(+e.target.value);
  });

  buildTrafficChart(24);

  // ── Crime / Incident chart ────────────────────────────────
  function buildCrimeChart(canvasId = 'crime-chart', topId = 'crime-top-type', clusterId = 'crime-clusters') {
    const incidents = MockData.generateIncidents(120);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    const types = {};
    incidents.forEach(i => { types[i.type] = (types[i.type] || 0) + 1; });
    const labels = Object.keys(types);
    const counts = Object.values(types);
    const topType = labels[counts.indexOf(Math.max(...counts))];

    new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Incidents',
          data: counts,
          backgroundColor: ['#4f8ef7', '#22d3a4', '#fbbf24', '#f97373', '#a78bfa'],
          borderRadius: 5,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          y: { grid: { color: '#2a2e42' }, ticks: { font: { size: 11 } } }
        }
      }
    });

    const topEl = document.getElementById(topId);
    const clusterEl = document.getElementById(clusterId);
    if (topEl) topEl.textContent = topType;
    if (clusterEl) clusterEl.textContent = labels.length + ' types';
    const metricEl = document.getElementById('metric-crime');
    if (metricEl) metricEl.textContent = incidents.length;
  }

  buildCrimeChart('crime-chart', 'crime-top-type', 'crime-clusters');

  // ── Population chart ──────────────────────────────────────
  function buildPopulationChart() {
    const ctx = document.getElementById('population-chart');
    if (!ctx) return;

    const years = [];
    const pops  = [];
    const base  = 1_350_000;
    for (let y = 2015; y <= 2025; y++) {
      years.push(String(y));
      pops.push(Math.round(base + (y - 2015) * 18000 + (Math.random() * 5000 - 2500)));
    }

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: years,
        datasets: [{
          label: 'Population',
          data: pops,
          borderColor: '#22d3a4',
          backgroundColor: accentGradient(ctx.getContext('2d'), '#22d3a4'),
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.4,
          fill: true,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: '#2a2e42' }, ticks: { font: { size: 11 } } },
          y: { grid: { color: '#2a2e42' }, ticks: { callback: v => (v / 1e6).toFixed(2) + 'M', font: { size: 11 } } }
        }
      }
    });

    const last = pops[pops.length - 1];
    const prev = pops[pops.length - 2];
    const growth = (((last - prev) / prev) * 100).toFixed(2);

    const totalEl   = document.getElementById('population-total');
    const growthEl  = document.getElementById('population-growth');
    const metricEl  = document.getElementById('metric-pop');
    if (totalEl) totalEl.textContent = last.toLocaleString();
    if (growthEl) growthEl.textContent = '+' + growth + '%';
    if (metricEl) metricEl.textContent = (last / 1e6).toFixed(2) + 'M';
  }

  buildPopulationChart();

  // ── Weather ───────────────────────────────────────────────
  async function loadWeather() {
    const lat = 14.6760, lon = 121.0437; // Manila area
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relativehumidity_2m,apparent_temperature,windspeed_10m`;
      const res  = await fetch(url);
      const json = await res.json();
      const cw   = json.current_weather;

      const temp    = Math.round(cw.temperature);
      const wind    = cw.windspeed;
      const hIdx    = json.hourly.time.findIndex(t => t.startsWith(new Date().toISOString().slice(0, 13)));
      const humidity = json.hourly.relativehumidity_2m?.[hIdx] ?? '--';
      const feels   = Math.round(json.hourly.apparent_temperature?.[hIdx] ?? temp);

      const weatherCodes = { 0:'Clear sky', 1:'Mainly clear', 2:'Partly cloudy', 3:'Overcast', 45:'Foggy', 48:'Icy fog', 51:'Light drizzle', 61:'Slight rain', 71:'Slight snow', 80:'Showers', 95:'Thunderstorm' };
      const cond = weatherCodes[cw.weathercode] || 'Unknown';

      const fields = {
        'metric-weather': temp + '°C',
        'weather-temp':   temp + '°C',
        'weather-cond':   cond,
        'weather-feels':  feels + '°C',
        'weather-humidity': humidity + '%',
        'weather-wind':   wind + ' km/h',
        'weather-note':   'Just now',
      };
      for (const [id, val] of Object.entries(fields)) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      }
    } catch (err) {
      console.warn('Weather fetch failed:', err);
      const el = document.getElementById('metric-weather');
      if (el) el.textContent = 'N/A';
    }
  }

  loadWeather();

  // ── Global Weather ────────────────────────────────────────
  async function loadGlobalWeather() {
    const cities = [
      { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
      { name: 'London', lat: 51.5074, lon: -0.1278 },
      { name: 'New York', lat: 40.7128, lon: -74.0060 },
      { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
      { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
    ];

    const container = document.getElementById('global-weather-list');
    if (!container) return;

    try {
      const results = await Promise.all(cities.map(async c => {
        const res  = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current_weather=true`);
        const json = await res.json();
        return { name: c.name, temp: Math.round(json.current_weather.temperature) };
      }));

      container.innerHTML = results.map(r =>
        `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #2a2e42;">
           <span style="color:#8892a4">${r.name}</span>
           <strong style="color:#4f8ef7">${r.temp}°C</strong>
         </div>`
      ).join('');
    } catch {
      container.textContent = 'Could not load global weather.';
    }
  }

  loadGlobalWeather();

  // ── Flood sensors ─────────────────────────────────────────
  function renderFloodSensors() {
    const sensors = MockData.generateFloodSensors();
    const container = document.getElementById('flood-summary');
    if (!container) return;

    container.innerHTML = sensors.map(s => {
      const pct   = Math.min(100, (s.level / 3) * 100);
      const color = pct > 66 ? '#f97373' : pct > 33 ? '#fbbf24' : '#22d3a4';
      return `
        <div style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
            <span>${s.loc}</span>
            <strong style="color:${color}">${s.level.toFixed(2)} m</strong>
          </div>
          <div style="background:#2a2e42;border-radius:4px;height:6px;">
            <div style="background:${color};width:${pct.toFixed(1)}%;height:100%;border-radius:4px;transition:width .4s;"></div>
          </div>
        </div>`;
    }).join('');
  }

  renderFloodSensors();

  // ── Alerts ────────────────────────────────────────────────
  function renderAlerts() {
    const list = document.getElementById('alerts-list');
    if (!list) return;

    const sensors = MockData.generateFloodSensors();
    const alerts = [];

    sensors.forEach(s => {
      if (s.level > 2) alerts.push({ type: 'danger', msg: `⚠ High water level at ${s.loc}: ${s.level.toFixed(2)}m` });
      else if (s.level > 1.5) alerts.push({ type: 'warn', msg: `⚡ Elevated sensor at ${s.loc}: ${s.level.toFixed(2)}m` });
    });

    const incidents = MockData.generateIncidents(120);
    const highSev   = incidents.filter(i => i.severity === 3).length;
    if (highSev > 10) alerts.push({ type: 'danger', msg: `🚨 ${highSev} high-severity incidents reported today` });
    alerts.push({ type: 'safe', msg: '✓ Weather systems nominal' });
    alerts.push({ type: 'safe', msg: '✓ Traffic flow within normal range' });

    list.innerHTML = alerts.map(a =>
      `<li class="alert-item ${a.type}">${a.msg}</li>`
    ).join('');
  }

  renderAlerts();

  // ── Leaflet Map (dashboard) ───────────────────────────────
  let map = null;
  let heatLayer = null, markerLayer = null, popHeatLayer = null;

  function initMap() {
    const el = document.getElementById('map');
    if (!el || map) return;

    const { bbox } = MockData;
    const center = [(bbox.north + bbox.south) / 2, (bbox.west + bbox.east) / 2];

    map = L.map('map', { zoomControl: true, scrollWheelZoom: false }).setView(center, 13);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CartoDB',
      subdomains: 'abcd', maxZoom: 19
    }).addTo(map);

    refreshMapLayers();
  }

  function refreshMapLayers() {
    if (!map) return;

    const showPop       = document.getElementById('toggle-pop')?.checked;
    const showIncidents = document.getElementById('toggle-incidents')?.checked;
    const showRisk      = document.getElementById('toggle-risk')?.checked;

    // Population heat
    if (popHeatLayer) map.removeLayer(popHeatLayer);
    if (showPop) {
      const pts = MockData.generatePopulationPoints(200);
      popHeatLayer = L.heatLayer(pts, { radius: 18, blur: 20, maxZoom: 17, gradient: { 0.4: '#4f8ef7', 0.65: '#22d3a4', 1: '#fbbf24' } }).addTo(map);
    }

    // Risk heat
    if (heatLayer) map.removeLayer(heatLayer);
    if (showRisk) {
      const sensors  = MockData.generateFloodSensors().map((s, i) => ({ ...s, lat: s.lat || 14.67 + i * 0.01, lng: s.lng || 121.04 + i * 0.01 }));
      const rainfall = MockData.generateRainfallSeries(24);
      const popPts   = MockData.generatePopulationPoints(200);
      const risk     = MockData.estimateRisk(sensors, rainfall, MockData.generateIncidents(120), popPts);
      heatLayer = L.heatLayer(risk, { radius: 30, blur: 25, maxZoom: 17, gradient: { 0.2: '#22d3a4', 0.5: '#fbbf24', 1: '#f97373' } }).addTo(map);
    }

    // Incidents markers
    if (markerLayer) map.removeLayer(markerLayer);
    if (showIncidents) {
      markerLayer = L.markerClusterGroup({ maxClusterRadius: 40 });
      MockData.generateIncidents(120).forEach(inc => {
        const colors = { Theft: '#4f8ef7', Assault: '#f97373', Vandalism: '#fbbf24', Burglary: '#a78bfa', Accident: '#22d3a4' };
        const color  = colors[inc.type] || '#8892a4';
        const icon   = L.divIcon({
          html: `<div style="background:${color};width:10px;height:10px;border-radius:50%;border:2px solid rgba(255,255,255,.6);"></div>`,
          className: '', iconSize: [10, 10]
        });
        L.marker([inc.lat, inc.lng], { icon })
          .bindPopup(`<strong>${inc.type}</strong><br>Severity: ${inc.severity}<br>${new Date(inc.timestamp).toLocaleString()}`)
          .addTo(markerLayer);
      });
      map.addLayer(markerLayer);
    }
  }

  ['toggle-pop', 'toggle-incidents', 'toggle-risk', 'toggle-traffic'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', refreshMapLayers);
  });

  initMap();

  // ── Full Map View ─────────────────────────────────────────
  function initFullMap() {
    const el = document.getElementById('map-full');
    if (!el) return;

    const { bbox } = MockData;
    const center = [(bbox.north + bbox.south) / 2, (bbox.west + bbox.east) / 2];
    const fullMap = L.map('map-full', { scrollWheelZoom: true }).setView(center, 13);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CartoDB',
      subdomains: 'abcd', maxZoom: 19
    }).addTo(fullMap);

    const pts  = MockData.generatePopulationPoints(300);
    L.heatLayer(pts, { radius: 20, blur: 22, gradient: { 0.4: '#4f8ef7', 0.65: '#22d3a4', 1: '#fbbf24' } }).addTo(fullMap);

    const clusters = L.markerClusterGroup({ maxClusterRadius: 40 });
    MockData.generateIncidents(150).forEach(inc => {
      const icon = L.divIcon({
        html: `<div style="background:#f97373;width:8px;height:8px;border-radius:50%;border:2px solid rgba(255,255,255,.7);"></div>`,
        className: '', iconSize: [8, 8]
      });
      L.marker([inc.lat, inc.lng], { icon }).bindPopup(`<strong>${inc.type}</strong>`).addTo(clusters);
    });
    fullMap.addLayer(clusters);
  }

  // ── Resize fix: invalidate map on nav change ──────────────
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      setTimeout(() => { if (map) map.invalidateSize(); }, 100);
    });
  });

})();