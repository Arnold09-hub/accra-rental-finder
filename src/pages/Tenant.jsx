import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { AREAS, AMENITIES, cedi, mapsUrl, score } from "../constants";

export default function Tenant() {
  const [listings, setListings] = useState([]);
  const [p, setP] = useState({ budget: 3000, area: "", beds: 1, furnished: "any", must: [] });
  const [byMatch, setByMatch] = useState(false);
  const [openId, setOpenId] = useState(null);
  const set = (k, v) => setP((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    const q = query(collection(db, "listings"), where("status", "==", "approved"));
    return onSnapshot(q, (snap) => setListings(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error(e));
  }, []);

  const rows = useMemo(() => {
    const r = listings.map((l) => ({ l, m: score(l, p) }));
    return byMatch ? r.sort((a, b) => b.m.s - a.m.s) : r;
  }, [listings, p, byMatch]);

  return (
    <div>
      <h2>Find a place</h2>
      <div style={{ display: "grid", gap: 8, maxWidth: 420 }}>
        <label>Max budget (GH₵) <input type="number" value={p.budget} onChange={(e) => set("budget", +e.target.value || 0)} /></label>
        <label>Area <select value={p.area} onChange={(e) => set("area", e.target.value)}><option value="">Any</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label>Min bedrooms <select value={p.beds} onChange={(e) => set("beds", +e.target.value)}>{[1,2,3,4].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Furnishing <select value={p.furnished} onChange={(e) => set("furnished", e.target.value)}><option value="any">Any</option><option value="yes">Furnished</option><option value="no">Unfurnished</option></select></label>
        <div>{AMENITIES.map((a) => (
          <label key={a} style={{ marginRight: 10, display: "inline-block" }}>
            <input type="checkbox" checked={p.must.includes(a)}
              onChange={() => set("must", p.must.includes(a) ? p.must.filter((x) => x !== a) : [...p.must, a])} /> {a}
          </label>))}</div>
        <button onClick={() => setByMatch(!byMatch)}>{byMatch ? "✓ Sorted by match" : "Find my match"}</button>
      </div>

      <p>{rows.length} listings</p>
      {rows.length === 0 && <p>No approved listings yet.</p>}
      {rows.map(({ l, m }) => (
        <div key={l.id} style={{ border: "1px solid #888", padding: 10, margin: "8px 0", maxWidth: 420 }}>
          <b>{l.title}</b> {byMatch && <b style={{ float: "right" }}>{m.s}%</b>}<br />
          📍 {l.area} · {cedi(l.price)}/mo · {l.beds} bed · {l.baths} bath
          {byMatch && m.why.length > 0 && <div><small>Note: {m.why.join("; ")}</small></div>}
          <div><button onClick={() => setOpenId(openId === l.id ? null : l.id)}>{openId === l.id ? "Hide" : "View"}</button></div>
          {openId === l.id && (
            <div style={{ marginTop: 8 }}>
              <a href={mapsUrl(l.area)} target="_blank" rel="noopener">Open {l.area} in Maps</a>
              <p>{l.furnished ? "Furnished" : "Unfurnished"} · {l.amenities.join(", ") || "No amenities listed"}</p>
              <p>Terms: {l.terms}{l.availableFrom && `, available ${l.availableFrom}`}</p>
              {l.rules && <p>Rules: {l.rules}</p>}
              <p>Landlord: {l.ownerName}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}