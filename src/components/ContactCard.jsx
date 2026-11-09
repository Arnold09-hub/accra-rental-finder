import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { waNumber } from "../constants";
import { useToast } from "./Toast";

export default function ContactCard() {
  const { user } = useAuth();
  const toast = useToast();
  const [saved, setSaved] = useState(undefined);
  const [num, setNum] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => onSnapshot(doc(db, "contacts", user.uid),
    (s) => { const w = s.exists() ? s.data().whatsapp : ""; setSaved(w); setNum(w); }, console.error), [user.uid]);

  async function save(e) {
    e.preventDefault();
    const n = waNumber(num);
    if (n.length < 11 || n.length > 13) return alert("Please enter a valid Ghana number, e.g. 024 123 4567.");
    setBusy(true);
    try { await setDoc(doc(db, "contacts", user.uid), { whatsapp: n }); }
    catch (err) { alert(err.message); }
    setBusy(false);
    toast("WhatsApp number saved.");
  }

  if (saved === undefined) return null;
  return (
    <form onSubmit={save} className="stack panel" style={{ marginTop: 10 }}>
      <b>WhatsApp number</b>
      <small>Tenants see a “Chat on WhatsApp” button only after they send you an inquiry.</small>
      <div className="row2">
        <input type="tel" placeholder="024 123 4567" value={num} onChange={(e) => setNum(e.target.value)} required />
        <button disabled={busy}>{saved ? "Update" : "Save"}</button>
      </div>
      {saved && <small>✓ Saved: +{saved}</small>}
    </form>
  );
}