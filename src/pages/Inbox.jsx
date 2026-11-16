import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { notify } from "../notify";

function Item({ i }) {
  const toast = useToast();
  const [r, setR] = useState("");

  async function send() {
    try {
      await updateDoc(doc(db, "inquiries", i.id), { reply: r.trim(), status: "replied" });
      notify(i.tenantId, "The landlord replied", `About “${i.listingTitle}”`);
      toast("Reply sent");
    } catch (e) { alert(e.message); }
  }

  return (
    <div className="card">
      <b>{i.tenantName}</b> · {i.status === "new" ? "New" : "Replied"}<br />
      About: {i.listingTitle}<br />
      “{i.message}”
      {i.status === "replied" ? <p>Your reply: {i.reply}</p> : (
        <div className="row2" style={{ marginTop: 8 }}>
          <input placeholder="Write a reply" value={r} onChange={(e) => setR(e.target.value)} />
          <button className="primary" disabled={!r.trim()} onClick={send}>Send</button>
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