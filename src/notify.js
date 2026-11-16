import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

// Fire and forget: a failed notification should never block the action itself
export const notify = (userId, title, body = "") =>
  addDoc(collection(db, "notifications"), {
    userId, title, body, read: false, fromId: auth.currentUser.uid, createdAt: serverTimestamp(),
  }).catch(console.error);