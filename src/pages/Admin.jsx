import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { cedi } from "../constants";

export default function Admin() {
  const [pending, setPending] = useState([]);

  useEffect(() => {
    const q = query(collection(db, "listings"), where("status", "==", "pending"));
    return onSnapshot(q, (snap) => setPending(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error(e));
  }, []);

  const setStatus = (id, status) => updateDoc(doc(db, "listings", id), { status });

  return (
    <div>
      <h2>Listings awaiting approval ({pending.length})</h2>
      {pending.length === 0 && <p>Nothing to review.</p>}
      {pending.map((l) => (
        <div key={l.id} style={{ border: "1px solid #888", padding: 10, margin: "8px 0", maxWidth: 420 }}>
          <b>{l.title}</b> · {l.area} · {cedi(l.price)}/mo<br />
          Landlord: {l.ownerName}<br />
          <button onClick={() => setStatus(l.id, "approved")}>Approve</button>{" "}
          <button onClick={() => setStatus(l.id, "rejected")}>Reject</button>{" "}
          <button onClick={() => deleteDoc(doc(db, "listings", l.id))}>Delete</button>
        </div>
      ))}
    </div>
  );
}