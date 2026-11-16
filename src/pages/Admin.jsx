import { useCallback, useEffect, useState } from "react";
import {
  collection, deleteDoc, doc, getCountFromServer, limit, onSnapshot, orderBy,
  query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { STATUS, cedi, directionsUrl, mapsUrl } from "../constants";
import { logActivity } from "../activity";
import { notify } from "../notify";

const byNewest = (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
const when = (t) => (t?.toDate ? t.toDate().toLocaleString() : "just now");

/* ---------- Overview ---------- */
function Stats() {
  const [n, setN] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const c = async (col, ...w) => (await getCountFromServer(query(collection(db, col), ...w))).data().count;
      const L = (s) => c("listings", where("status", "==", s));
      const [pending, approved, changes, rejected, rented, landlords, tenants, reports, verifs, inquiries] =
        await Promise.all([
          L("pending"), L("approved"), L("changes_requested"), L("rejected"), L("rented"),
          c("users", where("role", "==", "landlord")), c("users", where("role", "==", "tenant")),
          c("reports", where("status", "==", "open")), c("verifications", where("status", "==", "pending")),
          c("inquiries"),
        ]);
      setN({ pending, approved, changes, rejected, rented, landlords, tenants, reports, verifs, inquiries });
    } catch (e) { setErr(e.message); }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const T = (label, v, warn) => (
    <div key={label} className={"tile" + (warn && v > 0 ? " warn" : "")}>
      <small>{label}</small>
      <div className="num">{v}</div>
    </div>
  );

  return (
    <>
      <div className="row2" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Platform overview</h2>
        <button onClick={load}>Refresh</button>
      </div>
      {err && <p className="err">{err}</p>}
      {!n ? <p>Loading...</p> : (
        <div className="tiles">
          {T("Pending review", n.pending, true)}
          {T("Open reports", n.reports, true)}
          {T("Verification requests", n.verifs, true)}
          {T("Changes requested", n.changes)}
          {T("Live listings", n.approved)}
          {T("Rented", n.rented)}
          {T("Rejected", n.rejected)}
          {T("Landlords", n.landlords)}
          {T("Tenants", n.tenants)}
          {T("Inquiries sent", n.inquiries)}
        </div>
      )}
    </>
  );
}

/* ---------- Listings ---------- */
const NOTE_TITLES = { approved: "Listing approved", changes_requested: "Changes requested", rejected: "Listing not approved" };

function ListingItem({ l, me }) {
  const [note, setNote] = useState("");
  const st = STATUS[l.status] || [l.status, ""];

  async function decide(status) {
    if (status !== "approved" && !note.trim()) return alert("Please write a reason for the landlord first.");
    try {
      await updateDoc(doc(db, "listings", l.id), {
        status, reviewNote: status === "approved" ? "" : note.trim(), updatedAt: serverTimestamp(),
      });
      await logActivity(me, `listing_${status}`, { type: "listing", id: l.id, title: l.title }, note.trim());
      setNote("");
      notify(l.ownerId, `${NOTE_TITLES[status]}: ${l.title}`, note.trim());
    } catch (e) { alert(e.message); }
  }

  async function remove() {
    if (!window.confirm("Permanently delete this listing?")) return;
    try {
      await deleteDoc(doc(db, "listings", l.id));
      await logActivity(me, "listing_deleted", { type: "listing", id: l.id, title: l.title });
    } catch (e) { alert(e.message); }
  }

  return (
    <div className="card">
      {l.photos?.[0] && <img src={l.photos[0]} alt={l.title} />}
      <b>{l.title}</b> <span className={`status ${st[1]}`}>{st[0]}</span><br />
      <small>{l.area} · {cedi(l.price)}/mo · {l.ownerName} · {l.locationMode || "no"} pin</small>
      <br /><small>Listed by: {l.listedBy || "owner"}{l.listedBy === "agent" && (l.ownerPermission ? " · says they have owner permission" : "")}{typeof l.agentFeeMonths === "number" && l.agentFeeMonths > 0 && ` · agent fee ${l.agentFeeMonths} month(s)`}</small>
      <p><a href={l.lat != null ? directionsUrl(l.lat, l.lng) : mapsUrl(l.area)} target="_blank" rel="noopener">Check location</a></p>
      {l.reviewNote && <div className="note"><b>Last note:</b> {l.reviewNote}</div>}
      <textarea rows="2" placeholder="Reason (required to reject, request changes or take down)"
        value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row2" style={{ marginTop: 8, flexWrap: "wrap" }}>
        {l.status !== "approved" && <button className="primary" onClick={() => decide("approved")}>Approve</button>}
        <button onClick={() => decide("changes_requested")}>Request changes</button>
        <button onClick={() => decide("rejected")}>{l.status === "approved" ? "Take down" : "Reject"}</button>
        <button onClick={remove}>Delete</button>
      </div>
    </div>
  );
}

function Listings({ me }) {
  const [all, setAll] = useState([]);
  const [filter, setFilter] = useState("pending");

  useEffect(() => onSnapshot(collection(db, "listings"),
    (s) => setAll(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest)), console.error), []);

  const rows = all.filter((l) => filter === "all" || l.status === filter);

  return (
    <>
      <div className="row2" style={{ margin: "12px 0" }}>
        <h2 style={{ margin: 0 }}>Listings ({rows.length})</h2>
        <select style={{ maxWidth: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="pending">Pending review</option>
          <option value="changes_requested">Changes requested</option>
          <option value="approved">Live</option>
          <option value="rented">Rented</option>
          <option value="rejected">Rejected</option>
          <option value="all">All</option>
        </select>
      </div>
      {rows.length === 0 && <p>Nothing here.</p>}
      <div className="grid">{rows.map((l) => <ListingItem key={l.id} l={l} me={me} />)}</div>
    </>
  );
}

/* ---------- Reports ---------- */
function ReportItem({ r, me }) {
  const [note, setNote] = useState("");

  async function close(status, takeDown) {
    if (!note.trim()) return alert("Write a short resolution note first.");
    try {
      if (takeDown) {
        await updateDoc(doc(db, "listings", r.listingId), {
          status: "rejected", reviewNote: `Taken down after a report: ${note.trim()}`, updatedAt: serverTimestamp(),
        });
      }
      await updateDoc(doc(db, "reports", r.id), { status, resolution: note.trim(), resolvedAt: serverTimestamp() });
      await logActivity(me, takeDown ? "report_takedown" : `report_${status}`,
        { type: "report", id: r.id, title: r.listingTitle }, note.trim());
        notify(r.ownerId, "Listing taken down", `“${r.listingTitle}” was removed after a report. ${note.trim()}`);
    } catch (e) { alert(e.message); }
  }

  return (
    <div className="card">
      <b>{r.listingTitle}</b> <span className="status s-warn">{r.reason}</span><br />
      <small>Reported by {r.reporterName} · {when(r.createdAt)}</small>
      {r.details && <p>“{r.details}”</p>}
      {r.status === "open" ? (
        <>
          <textarea rows="2" placeholder="Resolution note (required)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="row2" style={{ marginTop: 8, flexWrap: "wrap" }}>
            <button className="primary" onClick={() => close("resolved", true)}>Take down listing</button>
            <button onClick={() => close("resolved", false)}>Mark resolved</button>
            <button onClick={() => close("dismissed", false)}>Dismiss</button>
          </div>
        </>
      ) : <div className="note"><b>{r.status}:</b> {r.resolution}</div>}
    </div>
  );
}

function Reports({ me }) {
  const [rows, setRows] = useState([]);
  const [show, setShow] = useState("open");

  useEffect(() => onSnapshot(collection(db, "reports"),
    (s) => setRows(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest)), console.error), []);

  const list = rows.filter((r) => (show === "open" ? r.status === "open" : r.status !== "open"));

  return (
    <>
      <div className="row2" style={{ margin: "12px 0" }}>
        <h2 style={{ margin: 0 }}>Reports ({list.length})</h2>
        <select style={{ maxWidth: 160 }} value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      {list.length === 0 && <p>No reports here.</p>}
      <div className="grid">{list.map((r) => <ReportItem key={r.id} r={r} me={me} />)}</div>
    </>
  );
}

/* ---------- Landlord verification ---------- */
function VerifyItem({ v, me }) {
  const [note, setNote] = useState("");
  const [ck, setCk] = useState([false, false, false]);
  const checks = ["Called the phone number", "Name matches the person", "Property or business is real"];
  const ready = ck.every(Boolean);

  async function approve() {
    try {
      await updateDoc(doc(db, "verifications", v.id), { status: "approved", note: "", reviewedAt: serverTimestamp() });
      await setDoc(doc(db, "verified", v.id), { name: v.name, at: serverTimestamp() });
      await logActivity(me, "landlord_verified", { type: "landlord", id: v.id, title: v.name });
      notify(v.id, "You’re verified", "Tenants now see a verified badge on your listings.");
    } catch (e) { alert(e.message); }
  }

  async function reject() {
    if (!note.trim()) return alert("Write a reason for the landlord first.");
    try {
      await updateDoc(doc(db, "verifications", v.id), { status: "rejected", note: note.trim(), reviewedAt: serverTimestamp() });
      await deleteDoc(doc(db, "verified", v.id));
      await logActivity(me, "landlord_rejected", { type: "landlord", id: v.id, title: v.name }, note.trim());
      notify(v.id, "Verification rejected", note.trim());
    } catch (e) { alert(e.message); }
  }

  return (
    <div className="card">
      <b>{v.name}</b> {v.status === "approved" && <span className="status s-ok">✔ Verified</span>}<br />
      <small>{v.kind}{v.business && ` · ${v.business}`}</small>
      <p>📞 <a href={`tel:${v.phone}`}>{v.phone}</a></p>
      {v.note && <p>“{v.note}”</p>}
      {v.status === "pending" && (
        <div className="stack">
          {checks.map((c, i) => (
            <label key={c}>
              <input type="checkbox" checked={ck[i]} onChange={() => setCk(ck.map((x, j) => (j === i ? !x : x)))} /> {c}
            </label>
          ))}
          <textarea rows="2" placeholder="Reason (required to reject)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="row2">
            <button className="primary" disabled={!ready} onClick={approve}>Approve</button>
            <button onClick={reject}>Reject</button>
          </div>
        </div>
      )}
      {v.status === "approved" && <button onClick={() => { setNote("Verification revoked by admin"); }}>Revoke options below</button>}
      {v.status === "rejected" && <div className="note"><b>Rejected:</b> {v.note}</div>}
      {v.status === "approved" && note && (
        <div className="stack">
          <textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} />
          <button onClick={reject}>Confirm revoke</button>
        </div>
      )}
    </div>
  );
}

function Landlords({ me }) {
  const [rows, setRows] = useState([]);
  const [show, setShow] = useState("pending");

  useEffect(() => onSnapshot(collection(db, "verifications"),
    (s) => setRows(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest)), console.error), []);

  const list = rows.filter((v) => v.status === show);

  return (
    <>
      <div className="row2" style={{ margin: "12px 0" }}>
        <h2 style={{ margin: 0 }}>Landlord verification ({list.length})</h2>
        <select style={{ maxWidth: 160 }} value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="pending">Pending</option>
          <option value="approved">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      {list.length === 0 && <p>Nothing here.</p>}
      <div className="grid">{list.map((v) => <VerifyItem key={v.id} v={v} me={me} />)}</div>
    </>
  );
}

/* ---------- Activity log ---------- */
function Activity() {
  const [rows, setRows] = useState([]);
  useEffect(() => onSnapshot(query(collection(db, "activity"), orderBy("createdAt", "desc"), limit(50)),
    (s) => setRows(s.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error), []);

  return (
    <>
      <h2>Activity log (last 50)</h2>
      {rows.length === 0 && <p>No activity yet.</p>}
      <div className="panel">
        {rows.map((a) => (
          <div key={a.id} className="logrow">
            <small style={{ minWidth: 150 }}>{when(a.createdAt)}</small>
            <span><b>{a.adminName}</b> · {a.action.replaceAll("_", " ")} · {a.targetTitle}
              {a.note && <small> · “{a.note}”</small>}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- Shell ---------- */
export default function Admin() {
  const { user, profile } = useAuth();
  const me = { uid: user.uid, name: profile.name };
  const [tab, setTab] = useState("overview");
  const tabs = [["overview", "Overview"], ["listings", "Listings"], ["reports", "Reports"],
    ["landlords", "Landlords"], ["activity", "Activity log"]];

  return (
    <div>
      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === "overview" && <Stats />}
      {tab === "listings" && <Listings me={me} />}
      {tab === "reports" && <Reports me={me} />}
      {tab === "landlords" && <Landlords me={me} />}
      {tab === "activity" && <Activity />}
    </div>
  );
}