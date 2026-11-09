import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { AREAS, AMENITIES, AGENT_FEES, LISTED_BY, STATUS, cedi, fuzz, listedByLabel } from "../constants";
import { uploadImage, uploadVideo } from "../upload";
import LocationPicker from "../components/LocationPicker";
import VerifyCard from "../components/VerifyCard";
import ContactCard from "../components/ContactCard";
import { useToast } from "../components/Toast";
import Inbox from "./Inbox";

const empty = { title: "", area: AREAS[0], price: "", beds: 1, baths: 1, furnished: false,
  terms: "1 year advance", advanceMonths: 12, availableFrom: "", rules: "",
  amenities: [], locationMode: "exact",
  listedBy: "owner", agentFeeMonths: 0, ownerPermission: false };

export default function Landlord() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("listings");
  const [showForm, setShowForm] = useState(false);
  const [mine, setMine] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [f, setF] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [files, setFiles] = useState([]);
  const [video, setVideo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db, "listings"), where("ownerId", "==", user.uid)),
      (s) => setMine(s.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error);
    const u2 = onSnapshot(query(collection(db, "inquiries"), where("ownerId", "==", user.uid)),
      (s) => setInbox(s.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error);
    return () => { u1(); u2(); };
  }, [user.uid]);

  const live = mine.filter((l) => l.status === "approved").length;
  const inReview = mine.filter((l) => l.status === "pending").length;
  const newInq = inbox.filter((i) => i.status === "new").length;

  function reset() {
    setEditing(null); setF(empty); setPinned(null); setFiles([]); setVideo(null);
    setFormKey((k) => k + 1);
  }
  function openNew() { reset(); setShowForm(true); }
  function closeForm() { reset(); setShowForm(false); }
  function startEdit(l) {
    reset();
    setEditing(l);
    setF(Object.fromEntries(Object.keys(empty).map((k) => [k, l[k] ?? empty[k]])));
    setTab("listings");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeListedBy(v) {
    setF((o) => ({ ...o, listedBy: v,
      agentFeeMonths: v === "owner" ? 0 : o.agentFeeMonths,
      ownerPermission: v === "agent" ? o.ownerPermission : false }));
  }

  async function submit(e) {
    e.preventDefault();
    if (f.listedBy === "agent" && !f.ownerPermission)
      return alert("Please confirm you have the owner’s permission to list this property.");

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
      const wasEditing = !!editing;
      if (editing) await updateDoc(doc(db, "listings", editing.id), data);
      else await addDoc(collection(db, "listings"), { ...data, ownerId: user.uid, ownerName: profile.name, createdAt: serverTimestamp() });
      closeForm();
      toast(wasEditing ? "Updated. Sent for review." : "Listing submitted for review.");
    } catch (err) { alert(err.message); }
    setBusy(false);
  }

  const setStatus = async (l, status) => {
    try {
      await updateDoc(doc(db, "listings", l.id), { status, updatedAt: serverTimestamp() });
      toast(status === "rented" ? "Marked as rented" : "Marked as available");
    } catch (e) { alert(e.message); }
  };

  const remove = async (l) => {
    if (!window.confirm("Delete this listing?")) return;
    try { await deleteDoc(doc(db, "listings", l.id)); toast("Listing deleted"); }
    catch (e) { alert(e.message); }
  };

  const toggle = (a) => set("amenities", f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a]);

  return (
    <div>
      <div className="tiles" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="tile"><small>Live</small><div className="num">{live}</div></div>
        <div className="tile"><small>In review</small><div className="num">{inReview}</div></div>
        <div className={"tile" + (newInq ? " warn" : "")}><small>New inquiries</small><div className="num">{newInq}</div></div>
      </div>

      <div className="tabs">
        <button className={tab === "listings" ? "on" : ""} onClick={() => setTab("listings")}>My listings</button>
        <button className={tab === "inq" ? "on" : ""} onClick={() => setTab("inq")}>
          Inquiries{newInq > 0 && <span className="count">{newInq}</span>}
        </button>
        <button className={tab === "account" ? "on" : ""} onClick={() => setTab("account")}>Account</button>
      </div>

      {tab === "listings" && (
        showForm ? (
          <>
            <div className="row2" style={{ justifyContent: "space-between" }}>
              <h2 style={{ margin: 0 }}>{editing ? "Edit listing" : "Add a listing"}</h2>
              <button type="button" onClick={closeForm}>Cancel</button>
            </div>
            {editing && (
              <div className="note">Saving changes sends this listing back for review. It stays hidden from tenants until it’s approved again.</div>
            )}
            <form key={formKey} onSubmit={submit} className="stack panel" style={{ marginTop: 10 }}>
              <h3 className="sect">Basics</h3>
              <input placeholder="Title (e.g. 2-Bedroom Apartment)" value={f.title} onChange={(e) => set("title", e.target.value)} required />
              <div className="two">
                <label>Area<select value={f.area} onChange={(e) => set("area", e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
                <label>Price per month (GH₵)<input type="number" value={f.price} onChange={(e) => set("price", e.target.value)} required min="1" /></label>
              </div>
              <div className="two">
                <label>Bedrooms<select value={f.beds} onChange={(e) => set("beds", +e.target.value)}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
                <label>Bathrooms<select value={f.baths} onChange={(e) => set("baths", +e.target.value)}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
              </div>

              <h3 className="sect">Who is listing?</h3>
              <label>Listed by
                <select value={f.listedBy} onChange={(e) => changeListedBy(e.target.value)}>
                  {LISTED_BY.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
              </label>
              {f.listedBy !== "owner" && (
                <label>Agent fee charged to tenant
                  <select value={f.agentFeeMonths} onChange={(e) => set("agentFeeMonths", +e.target.value)}>
                    {AGENT_FEES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                </label>
              )}
              {f.listedBy === "agent" && (
                <label>
                  <input type="checkbox" checked={f.ownerPermission} onChange={(e) => set("ownerPermission", e.target.checked)} />
                  I have the owner’s permission to list this property
                </label>
              )}
              {f.listedBy !== "owner" && <small>Fees are shown to tenants up front, so there are no surprises at the door.</small>}

              <h3 className="sect">Terms</h3>
              <div className="two">
                <label>Advance rent<select value={f.advanceMonths} onChange={(e) => set("advanceMonths", +e.target.value)}>
                  {[1, 3, 6, 12, 24].map((m) => <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}</option>)}</select></label>
                <label>Available from<input placeholder="e.g. Nov 1" value={f.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} /></label>
              </div>
              <label>Rent terms<input value={f.terms} onChange={(e) => set("terms", e.target.value)} /></label>

              <h3 className="sect">Features</h3>
              <label><input type="checkbox" checked={f.furnished} onChange={(e) => set("furnished", e.target.checked)} /> Furnished</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px" }}>
                {AMENITIES.map((a) => (
                  <label key={a}><input type="checkbox" checked={f.amenities.includes(a)} onChange={() => toggle(a)} /> {a}</label>
                ))}
              </div>
              <textarea placeholder="House rules (optional)" value={f.rules} onChange={(e) => set("rules", e.target.value)} />

              <h3 className="sect">Location</h3>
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
                : "We move the pin 300 to 600 m before saving. Your exact spot is never stored."}</small>

              <h3 className="sect">Photos and video</h3>
              <label>Photos (up to 6){editing?.photos?.length ? ` · ${editing.photos.length} saved; choosing new ones replaces them` : ""}
                <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files].slice(0, 6))} />
              </label>
              <label>Video tour (optional, under 30 MB){editing?.video ? " · one saved; choosing a new one replaces it" : ""}
                <input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files[0] || null)} />
              </label>

              <button className="primary" disabled={busy}>
                {busy ? "Uploading... this can take a minute" : editing ? "Save and resubmit for review" : "Submit for approval"}
              </button>
            </form>
          </>
        ) : (
          <>
            <button className="primary full" onClick={openNew}>+ Add listing</button>

            {mine.length === 0 && (
              <div className="panel stack" style={{ marginTop: 12 }}>
                <b>Welcome! Here’s how it works</b>
                <p className="muted" style={{ margin: 0 }}>1. Add your property with photos and a map pin.<br />
                  2. We review it, usually quickly.<br />
                  3. Tenants find it and message you here.</p>
                <small>Tip: open the Account tab to get verified and add your WhatsApp number.</small>
              </div>
            )}

            <div className="grid">
              {mine.map((l) => {
                const st = STATUS[l.status] || [l.status, ""];
                return (
                  <div key={l.id} className="card">
                    {l.photos?.[0] && <img src={l.photos[0]} alt={l.title} />}
                    <b>{l.title}</b> <span className={`status ${st[1]}`}>{st[0]}</span><br />
                    <small>{l.area} · {cedi(l.price)}/mo{l.listedBy && ` · ${listedByLabel(l.listedBy)}`}</small>
                    {l.reviewNote && ["rejected", "changes_requested"].includes(l.status) && (
                      <div className="note"><b>Admin note:</b> {l.reviewNote}</div>
                    )}
                    <div className="row2" style={{ marginTop: 8, flexWrap: "wrap" }}>
                      <button onClick={() => startEdit(l)}>Edit</button>
                      {l.status === "approved" && <button onClick={() => setStatus(l, "rented")}>Mark rented</button>}
                      {l.status === "rented" && <button onClick={() => setStatus(l, "approved")}>Mark available</button>}
                      <button onClick={() => remove(l)}>Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )
      )}

      {tab === "inq" && <Inbox />}

      {tab === "account" && (
        <div className="stack">
          <VerifyCard />
          <ContactCard />
        </div>
      )}
    </div>
  );
}