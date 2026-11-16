import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { AREAS, AMENITIES, cedi, mapsUrl, directionsUrl, score, listedByLabel, feeLabel } from "../constants";
import { videoSrc, videoThumb } from "../upload";
import WhatsAppBtn from "../components/WhatsAppBtn";
import Icon from "../components/Icon";
import { notify } from "../notify";

const REPORT_REASONS = ["Misleading information", "Scam or fraud", "Inappropriate content", "Other"];

export default function Tenant({ guest = false, onNeedAuth = () => {} }) {
  const { user, profile } = useAuth();
  const uid = user?.uid;
  const [tab, setTab] = useState("browse");
  const [listings, setListings] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [verified, setVerified] = useState([]);
  const [p, setP] = useState({ budget: 3000, area: "", beds: 1, furnished: "any", must: [] });
  const [noFee, setNoFee] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [byMatch, setByMatch] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [msg, setMsg] = useState("Hello, is this still available?");
  const [reporting, setReporting] = useState(null);
  const [rep, setRep] = useState({ reason: REPORT_REASONS[0], details: "" });
  const set = (k, v) => setP((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db, "listings"), where("status", "==", "approved")),
      (s) => setListings(s.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error);
    const u4 = onSnapshot(collection(db, "verified"),
      (s) => setVerified(s.docs.map((d) => d.id)), console.error);
    let u2 = () => {};
    let u3 = () => {};
    if (uid) {
      u2 = onSnapshot(collection(db, "users", uid, "saved"),
        (s) => setSavedIds(s.docs.map((d) => d.id)), console.error);
      u3 = onSnapshot(query(collection(db, "inquiries"), where("tenantId", "==", uid)),
        (s) => setInquiries(s.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error);
    }
    return () => { u1(); u2(); u3(); u4(); };
  }, [uid]);

  async function sendReport(l) {
    if (!uid) return onNeedAuth("Create a free account to report a listing.");
    try {
      await addDoc(collection(db, "reports"), {
        listingId: l.id, listingTitle: l.title, ownerId: l.ownerId,
        reporterId: uid, reporterName: profile.name,
        reason: rep.reason, details: rep.details.trim(),
        status: "open", createdAt: serverTimestamp(),
      });
      setReporting(null);
      setRep({ reason: REPORT_REASONS[0], details: "" });
      alert("Thanks. Our team will review this listing.");
    } catch (e) { alert(e.message); }
  }

  const rows = useMemo(() => {
    const base = noFee ? listings.filter((l) => !(l.agentFeeMonths > 0)) : listings;
    const r = base.map((l) => ({ l, m: score(l, p) }));
    return byMatch ? r.sort((a, b) => b.m.s - a.m.s) : r;
  }, [listings, p, byMatch, noFee]);

  const toggleSave = (id) => {
    if (!uid) return onNeedAuth("Create a free account to save listings.");
    const ref = doc(db, "users", uid, "saved", id);
    return savedIds.includes(id) ? deleteDoc(ref) : setDoc(ref, { savedAt: serverTimestamp() });
  };

  async function sendInquiry(l) {
    if (!uid) return onNeedAuth("Create a free account to contact landlords.");
    try {
      await addDoc(collection(db, "inquiries"), {
        listingId: l.id, listingTitle: l.title, ownerId: l.ownerId,
        tenantId: uid, tenantName: profile.name, message: msg,
        reply: "", status: "new", createdAt: serverTimestamp(),
      });
      notify(l.ownerId, "New inquiry", `${profile.name} asked about “${l.title}”`);
      
      setTab("inq");
    } catch (e) { alert(e.message); }
  }

  const card = (l, m) => {
    const sent = inquiries.some((i) => i.listingId === l.id);
    const open = openId === l.id;
    const isVerified = verified.includes(l.ownerId);
    const saved = savedIds.includes(l.id);
    const hasFeeInfo = typeof l.agentFeeMonths === "number";
    return (
      <article className="listing" key={l.id}>
        <div className="photo">
          {l.photos?.[0]
            ? <img src={l.photos[0]} alt={l.title} loading="lazy" />
            : <Icon name="home" size={48} color="var(--muted)" />}
          {m && <span className="badge">{m.s}% match</span>}
          {l.video && <span className="badge" style={{ top: "auto", bottom: 10 }}><Icon name="videocam" size={16} /> Video</span>}
          <button className="heart" aria-label="Save listing" onClick={() => toggleSave(l.id)}>
            <Icon name="favorite" fill={saved} color={saved ? "#e0245e" : undefined} />
          </button>
        </div>
        <div className="body">
          <div className="price">{cedi(l.price)}<small>/month</small></div>
          {l.advanceMonths > 0 && (
            <small><Icon name="payments" size={16} /> Pay upfront: <b>{cedi(l.price * l.advanceMonths)}</b> ({l.advanceMonths} month{l.advanceMonths > 1 ? "s" : ""} advance)</small>
          )}
          {hasFeeInfo && (
            <small>{l.agentFeeMonths > 0
              ? <>Agent fee: <b>{cedi(Math.round(l.price * l.agentFeeMonths))}</b> ({feeLabel(l.agentFeeMonths).toLowerCase()})</>
              : <b>No agent fee</b>}</small>
          )}
          <h3>{l.title}</h3>
          <p className="muted" style={{ margin: 0 }}><Icon name="location_on" size={18} /> {l.area} · {l.beds} bed · {l.baths} bath</p>
          <div className="chips">
            {l.listedBy && <span className="chip">{listedByLabel(l.listedBy)}</span>}
            {isVerified && <span className="chip"><Icon name="verified" size={14} /> Verified landlord</span>}
            {l.amenities.slice(0, 4).map((a) => <span key={a} className="chip">{a}</span>)}
          </div>
          {m && m.why.length > 0 && <small>Note: {m.why.join("; ")}</small>}
          <button className="primary full" onClick={() => setOpenId(open ? null : l.id)}>{open ? "Hide details" : "View details"}</button>

          {open && (
            <div className="stack panel">
              {l.video && (
                <video controls preload="none" poster={videoThumb(l.video)} src={videoSrc(l.video)}
                  style={{ width: "100%", borderRadius: 8 }} />
              )}
              {l.photos?.slice(1).map((u) => <img key={u} src={u} alt="" loading="lazy" style={{ width: "100%", borderRadius: 8 }} />)}
              <div className="panel stack">
                <b><Icon name="location_on" size={18} /> {l.area}, Accra</b>
                <small>{l.lat == null ? "Area only" : l.locationMode === "approximate"
                  ? "Approximate area. Ask the landlord for the exact address."
                  : "Exact property location"}</small>
                <a className="btnlink" href={l.lat != null ? directionsUrl(l.lat, l.lng) : mapsUrl(l.area)} target="_blank" rel="noopener">
                  <Icon name="near_me" size={18} /> Get directions
                </a>
              </div>
              <p>{l.furnished ? "Furnished" : "Unfurnished"} · {l.amenities.join(", ") || "No amenities listed"}</p>
              <p>Terms: {l.terms}{l.availableFrom && `, available ${l.availableFrom}`}</p>
              {l.rules && <p>Rules: {l.rules}</p>}
              <p className="muted">Listed by {l.ownerName}{l.listedBy && ` (${listedByLabel(l.listedBy).toLowerCase()})`}{isVerified && ", verified"}</p>

              <a href={`https://wa.me/?text=${encodeURIComponent(`${l.title} in ${l.area}, ${cedi(l.price)}/month. ${window.location.origin}`)}`}
                target="_blank" rel="noopener"><Icon name="ios_share" size={16} /> Share on WhatsApp</a>

              {guest ? (
                <button className="primary" onClick={() => onNeedAuth("Create a free account to contact this landlord.")}>
                  Sign up to contact landlord
                </button>
              ) : sent ? (
                <>
                  <b>Inquiry sent. Check “My inquiries”.</b>
                  <WhatsAppBtn ownerId={l.ownerId} title={l.title} area={l.area} />
                </>
              ) : (
                <>
                  <textarea rows="2" value={msg} onChange={(e) => setMsg(e.target.value)} />
                  <button className="primary" onClick={() => sendInquiry(l)}>Contact landlord</button>
                </>
              )}
            </div>
          )}

          {reporting === l.id ? (
            <div className="stack note">
              <select value={rep.reason} onChange={(e) => setRep({ ...rep, reason: e.target.value })}>
                {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <textarea rows="2" placeholder="What’s wrong? (optional)" value={rep.details}
                onChange={(e) => setRep({ ...rep, details: e.target.value })} />
              <div className="row2">
                <button className="primary" onClick={() => sendReport(l)}>Send report</button>
                <button onClick={() => setReporting(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button className="link" onClick={() => (guest ? onNeedAuth("Create a free account to report a listing.") : setReporting(l.id))}>
              <Icon name="flag" size={16} /> Report this listing
            </button>
          )}
        </div>
      </article>
    );
  };

  const current = guest ? "browse" : tab;

  return (
    <>
      {!guest && (
        <div className="tabs">
          <button className={tab === "browse" ? "on" : ""} onClick={() => setTab("browse")}>Browse</button>
          <button className={tab === "saved" ? "on" : ""} onClick={() => setTab("saved")}>Saved ({savedIds.length})</button>
          <button className={tab === "inq" ? "on" : ""} onClick={() => setTab("inq")}>My inquiries ({inquiries.length})</button>
        </div>
      )}

      {current === "browse" && (
        <>
          <div className="row2" style={{ marginBottom: 10 }}>
            <button style={{ flex: 1 }} onClick={() => setShowFilters(!showFilters)}>
              <Icon name="tune" size={18} /> Filters
            </button>
            <button style={{ flex: 1 }} onClick={() => setByMatch(!byMatch)}>
              {byMatch ? "Sorted by match" : "Find my match"}
            </button>
          </div>

          {showFilters && (
            <div className="stack panel">
              <label>Max budget (GH₵)<input type="number" value={p.budget} onChange={(e) => set("budget", +e.target.value || 0)} /></label>
              <label>Area<select value={p.area} onChange={(e) => set("area", e.target.value)}><option value="">Any</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
              <label>Min bedrooms<select value={p.beds} onChange={(e) => set("beds", +e.target.value)}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
              <label>Furnishing<select value={p.furnished} onChange={(e) => set("furnished", e.target.value)}><option value="any">Any</option><option value="yes">Furnished</option><option value="no">Unfurnished</option></select></label>
              <label><input type="checkbox" checked={noFee} onChange={(e) => setNoFee(e.target.checked)} /> No agent fee only</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px" }}>
                {AMENITIES.map((a) => (
                  <label key={a}>
                    <input type="checkbox" checked={p.must.includes(a)}
                      onChange={() => set("must", p.must.includes(a) ? p.must.filter((x) => x !== a) : [...p.must, a])} /> {a}
                  </label>
                ))}
              </div>
            </div>
          )}

          <p>{rows.length} listings</p>
          {rows.length === 0 && <p>No listings match.</p>}
          <div className="grid">{rows.map(({ l, m }) => card(l, byMatch ? m : null))}</div>
        </>
      )}

      {current === "saved" && (
        savedIds.length === 0 ? <p>Nothing saved yet. Tap the heart on a listing.</p>
          : <div className="grid">{listings.filter((l) => savedIds.includes(l.id)).map((l) => card(l, null))}</div>
      )}

      {current === "inq" && (
        inquiries.length === 0 ? <p>No inquiries yet.</p>
          : inquiries.map((i) => (
            <div key={i.id} className="card">
              <b>{i.listingTitle}</b> · {i.status === "replied" ? "Replied" : "Waiting"}<br />
              You: {i.message}<br />
              {i.reply && <span><b>Landlord:</b> {i.reply}</span>}
            </div>
          ))
      )}
    </>
  );
}