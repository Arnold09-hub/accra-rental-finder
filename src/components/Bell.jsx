import { useEffect, useRef, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, query, where, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useToast } from "./Toast";
import Icon from "./Icon";

const secs = (n) => n.createdAt?.seconds ?? Date.now() / 1000;
function ago(s) {
  const d = Math.max(0, Date.now() / 1000 - s);
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (d < 86400) return `${Math.floor(d / 3600)} h ago`;
  return `${Math.floor(d / 86400)} d ago`;
}

export default function Bell() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    first.current = true;
    return onSnapshot(query(collection(db, "notifications"), where("userId", "==", user.uid)), (s) => {
      if (!first.current) {
        s.docChanges().forEach((c) => {
          if (c.type === "added" && !c.doc.metadata.hasPendingWrites) toast(c.doc.data().title);
        });
      }
      first.current = false;
      setItems(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => secs(b) - secs(a)));
    }, console.error);
  }, [user.uid, toast]);

  const unread = items.filter((n) => !n.read);

  useEffect(() => {
    document.title = unread.length ? `(${unread.length}) Accra Rental Finder` : "Accra Rental Finder";
  }, [unread.length]);

  async function markAll() {
    const b = writeBatch(db);
    unread.forEach((n) => b.update(doc(db, "notifications", n.id), { read: true }));
    await b.commit().catch(console.error);
  }

  const markOne = (n) => {
    if (!n.read) {
      const b = writeBatch(db);
      b.update(doc(db, "notifications", n.id), { read: true });
      b.commit().catch(console.error);
    }
  };

  const clearAll = () => Promise.all(items.map((n) => deleteDoc(doc(db, "notifications", n.id)))).catch(console.error);

  return (
    <>
      <button className="iconbtn" aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ""}`}
        title="Notifications" onClick={() => setOpen(!open)}>
        <Icon name="notifications" fill={unread.length > 0} />
        {unread.length > 0 && <span className="dot">{unread.length > 9 ? "9+" : unread.length}</span>}
      </button>

      {open && (
        <>
          <div className="notif-back" onClick={() => setOpen(false)} />
          <div className="notif-panel" role="dialog" aria-label="Notifications">
            <div className="notif-head">
              <b>Notifications</b>
              <span className="row2">
                {unread.length > 0 && <button className="link" onClick={markAll}>Mark all read</button>}
                {items.length > 0 && <button className="link" onClick={clearAll}>Clear</button>}
              </span>
            </div>
            {items.length === 0 && <p className="muted" style={{ padding: 14 }}>You’re all caught up.</p>}
            {items.map((n) => (
              <div key={n.id} className={"notif" + (n.read ? "" : " unread")} onClick={() => markOne(n)}>
                <b>{n.title}</b>
                {n.body && <span className="muted">{n.body}</span>}
                <small>{ago(secs(n))}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}