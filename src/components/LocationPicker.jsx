import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const ACCRA = [5.6037, -0.187];
const pin = L.divIcon({ html: "📍", className: "pin", iconSize: [30, 30], iconAnchor: [15, 28] });

export default function LocationPicker({ initial, startQuery = "", confirmed, onConfirm }) {
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const cb = useRef(onConfirm);
  useEffect(() => {
    cb.current = onConfirm;
  }, [onConfirm]);
  const [q, setQ] = useState(startQuery);
  const [draft, setDraft] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function drop(lat, lng, notify = true) {
    if (!marker.current) {
      marker.current = L.marker([lat, lng], { draggable: true, icon: pin }).addTo(map.current);
      marker.current.on("dragend", () => {
        const p = marker.current.getLatLng();
        setDraft({ lat: p.lat, lng: p.lng });
        cb.current(null);
      });
    } else marker.current.setLatLng([lat, lng]);
    if (notify) { setDraft({ lat, lng }); cb.current(null); }
  }

  useEffect(() => {
    const m = L.map(el.current).setView(initial ? [initial.lat, initial.lng] : ACCRA, initial ? 16 : 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    map.current = m;
    m.on("click", (e) => drop(e.latlng.lat, e.latlng.lng));
    if (initial) {
      marker.current = L.marker([initial.lat, initial.lng], { draggable: true, icon: pin }).addTo(m);
      marker.current.on("dragend", () => {
        const p = marker.current.getLatLng();
        setDraft({ lat: p.lat, lng: p.lng });
        cb.current(null);
      });
    }
    return () => { m.remove(); map.current = null; marker.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function search() {
    if (!q.trim()) return;
    setBusy(true); setMsg("");
    try {
      const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gh&q="
        + encodeURIComponent(q + ", Accra");
      const j = await (await fetch(url)).json();
      if (!j.length) setMsg("Place not found. Try a nearby landmark, or zoom the map and tap the spot.");
      else map.current.setView([+j[0].lat, +j[0].lon], 16);
    } catch { setMsg("Search failed. You can still zoom in and tap the map."); }
    setBusy(false);
  }

  function here() {
    if (!navigator.geolocation) return setMsg("Location isn’t available on this device.");
    navigator.geolocation.getCurrentPosition(
      (p) => { map.current.setView([p.coords.latitude, p.coords.longitude], 18); drop(p.coords.latitude, p.coords.longitude); },
      () => setMsg("Couldn’t get your location. Allow location access, or search instead."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="stack">
      <b>Property location</b>
      <div className="row2">
        <input placeholder="Search e.g. Madina Estate" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }} />
        <button type="button" onClick={search} disabled={busy}>Search</button>
      </div>
      <div ref={el} className="map" />
      <small>Search the area, zoom in, tap the property’s spot (drag the pin to adjust), then confirm.</small>
      {msg && <small className="err">{msg}</small>}
      {initial && !draft && !confirmed && <small>Saved location is shown. Move the pin and confirm only if you want to change it.</small>}
      <div className="row2">
        <button type="button" onClick={here}>Use my location</button>
        <button type="button" className="primary" disabled={!draft || confirmed} onClick={() => onConfirm(draft)}>
          {confirmed ? "✓ Location confirmed" : "Confirm location"}
        </button>
      </div>
    </div>
  );
}