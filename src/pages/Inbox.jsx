import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

function Item({ i }) {
  const [r, setR] = useState("");
  return (
    <div style={{ border: "1px solid #888", padding: 10, margin: "8px 0", maxWidth: 420 }}>
      <b>{i.tenantName}</b> · {i.status === "new" ? "New" : "Replied"}<br />
      About: {i.listingTitle}<br />
      “{i.message}”
      {i.status === "replied" ? <p>Your reply: {i.reply}</p> : (
        <div>
          <input style={{ width: "70%" }} placeholder="Write a reply" value={r} onChange={(e) => setR(e.target.value)} />{" "}
          <button disabled={!r.trim()} onClick={() => updateDoc(doc(db, "inquiries", i.id), { reply: r, status: "replied" })}>Send</button>
        </div>
      )}
    </div>
  );
}

export default function Inbox() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  useEffect(() => {
    const q = query(collection(db, "inquiries"), where("ownerId", "==", user.uid));
    return onSnapshot(q, (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))), console.error);
  }, [user.uid]);

  return (
    <div>
      <h2>Inquiries ({items.filter((i) => i.status === "new").length} new)</h2>
      {items.length === 0 && <p>No inquiries yet.</p>}
      {items.map((i) => <Item key={i.id} i={i} />)}
    </div>
  );
}