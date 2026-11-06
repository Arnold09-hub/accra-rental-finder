import { useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const KINDS = ["Individual owner", "Property manager", "Student housing owner", "Real estate agent"];

export default function VerifyCard() {
  const { user, profile } = useAuth();
  const [v, setV] = useState(undefined);
  const [f, setF] = useState({ phone: "", kind: KINDS[0], business: "", note: "" });
  const [busy, setBusy] = useState(false);
  const set = (k, x) => setF((o) => ({ ...o, [k]: x }));

  useEffect(() => onSnapshot(doc(db, "verifications", user.uid),
    (s) => setV(s.exists() ? s.data() : null), console.error), [user.uid]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await setDoc(doc(db, "verifications", user.uid), {
        ...f, userId: user.uid, name: profile.name, status: "pending", note: f.note.trim(),
        createdAt: serverTimestamp(),
      });
    } catch (err) { alert(err.message); }
    setBusy(false);
  }

  if (v === undefined) return null;

  if (v?.status === "approved") return <div className="note">✔ <b>Verified landlord.</b> Tenants see a badge on your listings.</div>;
  if (v?.status === "pending") return <div className="note"><b>Verification under review.</b> Our team will call the number you gave us.</div>;

  return (
    <form onSubmit={submit} className="stack panel">
      <b>Get verified</b>
      <small>Verified landlords get a badge, and tenants trust them more. We’ll phone you to confirm.</small>
      {v?.status === "rejected" && <div className="note"><b>Last request was declined:</b> {v.note}. You can send a new one.</div>}
      <label>Phone number<input type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} required placeholder="024 000 0000" /></label>
      <label>I am a
        <select value={f.kind} onChange={(e) => set("kind", e.target.value)}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
      </label>
      <label>Business or property name (optional)<input value={f.business} onChange={(e) => set("business", e.target.value)} /></label>
      <label>Anything we should know? (optional)<textarea rows="2" value={f.note} onChange={(e) => set("note", e.target.value)} /></label>
      <button disabled={busy}>{busy ? "Sending..." : "Request verification"}</button>
    </form>
  );
}