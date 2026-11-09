import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { AREAS, AMENITIES, STATUS, cedi, fuzz } from "../constants";
import { uploadImage, uploadVideo } from "../upload";
import LocationPicker from "../components/LocationPicker";
import Inbox from "./Inbox";
import VerifyCard from "../components/VerifyCard";
import ContactCard from "../components/ContactCard";


const empty = { title: "", area: AREAS[0], price: "", beds: 1, baths: 1, furnished: false,
      terms: "1 year advance", advanceMonths: 12,
    rules: "", amenities: [], locationMode: "exact" };

export default function Landlord() {
  const { user, profile } = useAuth();
  const [mine, setMine] = useState([]);
  const [f, setF] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [files, setFiles] = useState([]);
  const [video, setVideo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    const q = query(collection(db, "listings"), where("ownerId", "==", user.uid));
    return onSnapshot(q, (snap) => setMine(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error);
  }, [user.uid]);

  function reset() {
    setEditing(null); setF(empty); setPinned(null); setFiles([]); setVideo(null);
    setFormKey((k) => k + 1);
  }

  function startEdit(l) {
    reset();
    setEditing(l);
    setF(Object.fromEntries(Object.keys(empty).map((k) => [k, l[k] ?? empty[k]])));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(e) {
    e.preventDefault();
    let coords;
    if (pinned) coords = f.locationMode === "exact" ? pinned : fuzz(pinned.lat, pinned.lng);
    else if (editing?.lat != null && editing.locationMode === f.locationMode) coords = { lat: editing.lat, lng: editing.lng };
    else if (editing?.lat != null && f.locationMode === "approximate") coords = fuzz(editing.lat, editing.lng);
    else return alert("Please tap the property’s spot on the map and press “Confirm location”.");

    setBusy(true);
    try {
      const photos = files.length ? await Promise.all(files.map(uploadImage)) : editing?.photos || [];
      const videoUrl = video ? await uploadVideo(video) : editing?.video || "";
      const data = { ...f, price: Number(f.price), photos, video: videoUrl, ...coords,
        status: "pending", reviewNote: "", updatedAt: serverTimestamp() };
      if (editing) await updateDoc(doc(db, "listings", editing.id), data);
      else await addDoc(collection(db, "listings"), { ...data, ownerId: user.uid, ownerName: profile.name, createdAt: serverTimestamp() });
      reset();
    } catch (err) { alert(err.message); }
    setBusy(false);
  }

  const setStatus = (l, status) => updateDoc(doc(db, "listings", l.id), { status, updatedAt: serverTimestamp() });
  const toggle = (a) => set("amenities", f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a]);

  return (
    <div>
      <VerifyCard /> <ContactCard />
      <h2>{editing ? "Edit listing" : "Add a listing"}</h2>
      {editing && (
        <div className="note">
          Saving changes sends this listing back for review, and it stays hidden from tenants until it’s approved again.{" "}
          <button type="button" className="link" onClick={reset}>Cancel editing</button>
        </div>
      )}
      <form key={formKey} onSubmit={submit} className="stack panel">
        <input placeholder="Title (e.g. 2-Bedroom Apartment)" value={f.title} onChange={(e) => set("title", e.target.value)} required />
        <select value={f.area} onChange={(e) => set("area", e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
        <input type="number" placeholder="Price per month (GH₵)" value={f.price} onChange={(e) => set("price", e.target.value)} required min="1" />
        <input placeholder="Rent terms" value={f.terms} onChange={(e) => set("terms", e.target.value)} />
        
   <label>Advance rent required
     <select value={f.advanceMonths} onChange={(e) => set("advanceMonths", +e.target.value)}>
       {[1, 3, 6, 12, 24].map((m) => <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}</option>)}
     </select>
   </label>

        <input placeholder="Available from (e.g. Nov 1)" value={f.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} />
        <label>Bedrooms <select value={f.beds} onChange={(e) => set("beds", +e.target.value)}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Bathrooms <select value={f.baths} onChange={(e) => set("baths", +e.target.value)}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label><input type="checkbox" checked={f.furnished} onChange={(e) => set("furnished", e.target.checked)} /> Furnished</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px" }}>{AMENITIES.map((a) => (
          <label key={a}><input type="checkbox" checked={f.amenities.includes(a)} onChange={() => toggle(a)} /> {a}</label>))}</div>
        <textarea placeholder="House rules" value={f.rules} onChange={(e) => set("rules", e.target.value)} />

        <LocationPicker key={formKey} initial={editing?.lat != null ? { lat: editing.lat, lng: editing.lng } : null}
          startQuery={f.area} confirmed={!!pinned} onConfirm={setPinned} />
        <label>Who can see the location?
          <select value={f.locationMode} onChange={(e) => set("locationMode", e.target.value)}>
            <option value="exact">Exact location</option>
            <option value="approximate">Approximate area only</option>
          </select>
        </label>
        <small>{f.locationMode === "exact"
          ? "Tenants see the precise pin and can get directions to the property."
          : "We move the pin 300 to 600 m before saving. Your exact spot is never stored, and tenants get directions to the area only."}</small>

        <label>Photos (up to 6){editing?.photos?.length ? ` · ${editing.photos.length} saved; choosing new ones replaces them` : ""}
          <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files].slice(0, 6))} />
        </label>
        <label>Video tour (optional, under 30 MB){editing?.video ? " · one saved; choosing a new one replaces it" : ""}
          <input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files[0] || null)} />
        </label>
        <button disabled={busy}>{busy ? "Uploading... this can take a minute" : editing ? "Save and resubmit for review" : "Submit for approval"}</button>
      </form>

      <h2>My listings ({mine.length})</h2>
      {mine.length === 0 && <p>No listings yet.</p>}
      <div className="grid">
        {mine.map((l) => {
          const st = STATUS[l.status] || [l.status, ""];
          return (
            <div key={l.id} className="card">
              {l.photos?.[0] && <img src={l.photos[0]} alt={l.title} />}
              <b>{l.title}</b> <span className={`status ${st[1]}`}>{st[0]}</span><br />
              <small>{l.area} · {cedi(l.price)}/mo{l.video && " · 🎬 video"}{l.locationMode && ` · ${l.locationMode} pin`}</small>
              {l.reviewNote && ["rejected", "changes_requested"].includes(l.status) && (
                <div className="note"><b>Admin note:</b> {l.reviewNote}</div>
              )}
              <div className="row2" style={{ marginTop: 8, flexWrap: "wrap" }}>
                <button onClick={() => startEdit(l)}>Edit</button>
                {l.status === "approved" && <button onClick={() => setStatus(l, "rented")}>Mark rented</button>}
                {l.status === "rented" && <button onClick={() => setStatus(l, "approved")}>Mark available</button>}
                <button onClick={() => window.confirm("Delete this listing?") && deleteDoc(doc(db, "listings", l.id))}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
      <Inbox />
    </div>
  );
}