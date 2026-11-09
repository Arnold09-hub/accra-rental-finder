import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { waNumber, prettyPhone } from "../constants";
import { useToast } from "./Toast";
import Icon from "./Icon";

export default function ContactCard() {
  const { user } = useAuth();
  const toast = useToast();
  const [saved, setSaved] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [num, setNum] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => onSnapshot(doc(db, "contacts", user.uid),
    (s) => setSaved(s.exists() ? s.data().whatsapp : ""), console.error), [user.uid]);

  function open() { setNum(""); setEditing(true); }

  async function save(e) {
    e.preventDefault();
    const n = waNumber(num);
    if (n.length !== 12) return alert("Please enter a valid Ghana number, e.g. 024 123 4567.");
    setBusy(true);
    try {
      await setDoc(doc(db, "contacts", user.uid), { whatsapp: n });
      toast(saved ? "WhatsApp number updated" : "WhatsApp number saved");
      setEditing(false);
    } catch (err) { alert(err.message); }
    setBusy(false);
  }

  if (saved === undefined) return null;

  return (
    <div className="stack panel">
      <b>WhatsApp number</b>
      <small>Tenants see a “Chat on WhatsApp” button only after they send you an inquiry.</small>

      {!editing ? (
        <div className="row2" style={{ justifyContent: "space-between" }}>
          <span><Icon name="call" size={18} /> {saved ? prettyPhone(saved) : "No number added yet"}</span>
          <button type="button" onClick={open}>
            <Icon name="edit" size={16} /> {saved ? "Change number" : "Add number"}
          </button>
        </div>
      ) : (
        <form onSubmit={save} className="stack">
          <label>New number
            <input type="tel" autoFocus placeholder="024 123 4567" value={num} onChange={(e) => setNum(e.target.value)} required />
          </label>
          <div className="row2">
            <button className="primary" disabled={busy}>{busy ? "Saving..." : "Update"}</button>
            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}