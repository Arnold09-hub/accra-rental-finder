import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { AREAS, AMENITIES, cedi } from "../constants";

const empty = { title: "", area: AREAS[0], price: "", beds: 1, baths: 1, furnished: false,
  terms: "1 year advance", availableFrom: "", rules: "", amenities: [] };

export default function Landlord() {
  const { user, profile } = useAuth();
  const [mine, setMine] = useState([]);
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    const q = query(collection(db, "listings"), where("ownerId", "==", user.uid));
    return onSnapshot(q, (snap) => setMine(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error(e));
  }, [user.uid]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await addDoc(collection(db, "listings"), {
        ...f, price: Number(f.price), ownerId: user.uid, ownerName: profile.name,
        status: "pending", createdAt: serverTimestamp(),
      });
      setF(empty);
    } catch (err) { alert(err.message); }
    setBusy(false);
  }

  const toggle = (a) => set("amenities", f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a]);

  return (
    <div>
      <h2>Add a listing</h2>
      <form onSubmit={submit} style={{ display: "grid", gap: 8, maxWidth: 420 }}>
        <input placeholder="Title (e.g. 2-Bedroom Apartment)" value={f.title} onChange={(e) => set("title", e.target.value)} required />
        <select value={f.area} onChange={(e) => set("area", e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
        <input type="number" placeholder="Price per month (GH₵)" value={f.price} onChange={(e) => set("price", e.target.value)} required min="1" />
        <input placeholder="Rent terms" value={f.terms} onChange={(e) => set("terms", e.target.value)} />
        <input placeholder="Available from (e.g. Nov 1)" value={f.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} />
        <label>Bedrooms <select value={f.beds} onChange={(e) => set("beds", +e.target.value)}>{[1,2,3,4,5].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Bathrooms <select value={f.baths} onChange={(e) => set("baths", +e.target.value)}>{[1,2,3].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label><input type="checkbox" checked={f.furnished} onChange={(e) => set("furnished", e.target.checked)} /> Furnished</label>
        <div>{AMENITIES.map((a) => (
          <label key={a} style={{ marginRight: 10, display: "inline-block" }}>
            <input type="checkbox" checked={f.amenities.includes(a)} onChange={() => toggle(a)} /> {a}
          </label>))}</div>
        <textarea placeholder="House rules" value={f.rules} onChange={(e) => set("rules", e.target.value)} />
        <button disabled={busy}>{busy ? "Saving..." : "Submit for approval"}</button>
      </form>

      <h2>My listings ({mine.length})</h2>
      {mine.length === 0 && <p>No listings yet.</p>}
      {mine.map((l) => (
        <div key={l.id} style={{ border: "1px solid #888", padding: 10, margin: "8px 0", maxWidth: 420 }}>
          <b>{l.title}</b> · {l.area} · {cedi(l.price)}/mo<br />
          Status: <b>{l.status}</b>{" "}
          <button onClick={() => window.confirm("Delete this listing?") && deleteDoc(doc(db, "listings", l.id))}>Delete</button>
        </div>
      ))}
    </div>
  );
}