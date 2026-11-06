import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export const logActivity = (admin, action, target = {}, note = "") =>
  addDoc(collection(db, "activity"), {
    action, note,
    targetType: target.type || "", targetId: target.id || "", targetTitle: target.title || "",
    adminId: admin.uid, adminName: admin.name, createdAt: serverTimestamp(),
  });