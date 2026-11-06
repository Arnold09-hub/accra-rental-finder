import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function WhatsAppBtn({ ownerId, title, area }) {
  const [num, setNum] = useState(null);

  useEffect(() => {
    getDoc(doc(db, "contacts", ownerId))
      .then((s) => setNum(s.exists() ? s.data().whatsapp : ""))
      .catch(() => setNum(""));
  }, [ownerId]);

  if (!num) return null;
  const text = `Hello, I’m interested in “${title}” in ${area}. I found it on Accra Rental Finder.`;
  return (
    <a className="btnlink" href={`https://wa.me/${num}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">
      💬 Chat on WhatsApp
    </a>
  );
}