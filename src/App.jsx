import { useEffect, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const BACKEND_URL = "https://e7dca3c0-b882-4df9-b794-58b81ca9e6f3-00-rsxlobw00zvr.pike.replit.dev";

// Match these lat/lng to the same zones you defined in zones.py
const ZONE_COORDS = {
  "Zone A": [13.0067, 80.2206],
  "Zone B": [12.9716, 80.2431],
  "Zone C": [13.0475, 80.2824],
  "Zone D": [12.9200, 80.1500],
};

function riskColor(label) {
  if (label === "CRITICAL") return "#dc2626";
  if (label === "HIGH") return "#f97316";
  if (label === "MODERATE") return "#eab308";
  return "#22c55e";
}

function App() {
  const [risks, setRisks] = useState([]);
  const [simHazard, setSimHazard] = useState("Flood");
  const [simSeverity, setSimSeverity] = useState(85);
  const [simZone, setSimZone] = useState("A");
  const [simResult, setSimResult] = useState(null);
  const [sosSeverity, setSosSeverity] = useState("Stranded");
  const [sosNote, setSosNote] = useState("");
  const [sosReports, setSosReports] = useState([]);

  const fetchRisks = () => {
    axios.get(`${BACKEND_URL}/api/risk`)
      .then(res => setRisks(res.data))
      .catch(() => console.log("Risk fetch failed — backend may be waking up"));
  };

  const fetchSosReports = () => {
    axios.get(`${BACKEND_URL}/api/sos`)
      .then(res => setSosReports(res.data))
      .catch(() => console.log("SOS fetch failed — backend may be waking up"));
  };

  const triggerScenario = () => {
    axios.post(`${BACKEND_URL}/api/simulate`, {
      hazard: simHazard,
      severity: simSeverity,
      zone_id: simZone,
    })
      .then(res => setSimResult(res.data))
      .catch(() => console.log("Simulate call failed — backend may be waking up"));
  };

  const submitSos = () => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        axios.post(`${BACKEND_URL}/api/sos`, {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          severity: sosSeverity,
          note: sosNote,
        }).then(() => {
          setSosNote("");
          fetchSosReports();
        }).catch(() => console.log("SOS submit failed — backend may be waking up"));
      },
      () => {
        // fallback if location permission denied — still submit without coords
        axios.post(`${BACKEND_URL}/api/sos`, {
          lat: null,
          lng: null,
          severity: sosSeverity,
          note: sosNote,
        }).then(() => {
          setSosNote("");
          fetchSosReports();
        }).catch(() => console.log("SOS submit failed — backend may be waking up"));
      }
    );
  };

  useEffect(() => {
    fetchRisks();
    fetchSosReports();
    const interval = setInterval(fetchRisks, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h1>CityShield AI</h1>
      <p>Live multi-hazard risk dashboard</p>

      <MapContainer center={[13.0067, 80.2206]} zoom={11} style={{ height: "400px", width: "100%", marginBottom: 20 }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />
        {risks.map((zone) => {
          const coords = ZONE_COORDS[zone.zone];
          if (!coords) return null;
          return (
            <CircleMarker
              key={zone.zone}
              center={coords}
              radius={20}
              pathOptions={{ color: riskColor(zone.label), fillColor: riskColor(zone.label), fillOpacity: 0.6 }}
            >
              <Popup>
                <b>{zone.zone}</b><br />
                Overall Risk: {zone.overall_risk} ({zone.label})<br />
                Flood: {zone.flood_risk} | Cyclone: {zone.cyclone_risk} | Earthquake: {zone.earthquake_risk}
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div style={{ border: "2px solid #333", borderRadius: 8, padding: 16, marginBottom: 20, background: "#f9fafb" }}>
        <h3>🚨 Simulate Disaster</h3>
        <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <select value={simHazard} onChange={e => setSimHazard(e.target.value)}>
            <option>Flood</option>
            <option>Cyclone</option>
            <option>Earthquake</option>
          </select>

          <select value={simZone} onChange={e => setSimZone(e.target.value)}>
            <option value="A">Zone A</option>
            <option value="B">Zone B</option>
            <option value="C">Zone C</option>
            <option value="D">Zone D</option>
          </select>

          <input
            type="number"
            value={simSeverity}
            onChange={e => setSimSeverity(e.target.value)}
            min="0"
            max="100"
            style={{ width: 70 }}
          />

          <button onClick={triggerScenario} style={{ background: "#dc2626", color: "white", border: "none", padding: "8px 16px", borderRadius: 6, cursor: "pointer" }}>
            TRIGGER SCENARIO
          </button>
        </div>

        {simResult && (
          <div style={{ background: "white", padding: 12, borderRadius: 6, border: "1px solid #ddd" }}>
            <p><b>{simResult.zone}</b> — {simResult.hazard} risk = {simResult.overall_risk} ({simResult.label})</p>
            <p>🚑 Nearest rescue: {simResult.response.rescue_team.name} ({simResult.response.rescue_team.distance_km} km)</p>
            <p>🏠 Nearest shelter: {simResult.response.shelter.name} ({simResult.response.shelter.distance_km} km)</p>
            <p>🏥 Nearest hospital: {simResult.response.hospital.name} ({simResult.response.hospital.distance_km} km)</p>
          </div>
        )}
      </div>

      <div style={{ border: "2px solid #333", borderRadius: 8, padding: 16, marginBottom: 20, background: "#fff7ed" }}>
        <h3>🆘 Citizen SOS</h3>
        <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <select value={sosSeverity} onChange={e => setSosSeverity(e.target.value)}>
            <option>Stranded</option>
            <option>Injured</option>
            <option>Need Medical Help</option>
          </select>
          <input
            type="text"
            placeholder="Brief note (optional)"
            value={sosNote}
            onChange={e => setSosNote(e.target.value)}
            style={{ flex: 1, minWidth: 150, padding: "6px 10px" }}
          />
          <button onClick={submitSos} style={{ background: "#ea580c", color: "white", border: "none", padding: "8px 16px", borderRadius: 6, cursor: "pointer" }}>
            SEND SOS
          </button>
        </div>

        <div style={{ maxHeight: 150, overflowY: "auto" }}>
          {sosReports.length === 0 && <p style={{ color: "#888" }}>No reports yet.</p>}
          {sosReports.slice().reverse().map((r) => (
            <div key={r.id} style={{ padding: 8, borderBottom: "1px solid #eee", fontSize: 14 }}>
              <b>{r.severity}</b> — {r.note || "No additional details"}
              {r.lat && <span style={{ color: "#888" }}> ({r.lat.toFixed(3)}, {r.lng.toFixed(3)})</span>}
            </div>
          ))}
        </div>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "2px solid #ccc" }}>
            <th>Zone</th>
            <th>Flood</th>
            <th>Cyclone</th>
            <th>Earthquake</th>
            <th>Overall</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {risks.map((zone) => (
            <tr key={zone.zone} style={{ borderBottom: "1px solid #eee" }}>
              <td>{zone.zone}</td>
              <td>{zone.flood_risk}</td>
              <td>{zone.cyclone_risk}</td>
              <td>{zone.earthquake_risk}</td>
              <td>{zone.overall_risk}</td>
              <td style={{ color: riskColor(zone.label), fontWeight: "bold" }}>{zone.label}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;