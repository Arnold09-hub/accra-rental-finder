import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  signOut,
} from "firebase/auth";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const signingUp = useRef(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u && !signingUp.current) {
        const snap = await getDoc(doc(db, "users", u.uid));
        setProfile(snap.exists() ? snap.data() : null);
      }
      if (!u) setProfile(null);
      setLoading(false);
    });
  }, []);

  async function signup(email, password, name, role) {
    signingUp.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", cred.user.uid), { name, email, role, createdAt: serverTimestamp() });
      setProfile({ name, email, role });
    } finally {
      signingUp.current = false;
    }
  }

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
  const logout = () => signOut(auth);
  const resetPassword = (email) => sendPasswordResetEmail(auth, email);

  // Re-checks the password first, so nothing is deleted if it's wrong.
  async function deleteAccount(password) {
    const u = auth.currentUser;
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
    const uid = u.uid;
    const wipe = async (q) => {
      const s = await getDocs(q);
      await Promise.all(s.docs.map((d) => deleteDoc(d.ref)));
    };
    await wipe(collection(db, "users", uid, "saved"));
    await wipe(query(collection(db, "inquiries"), where("tenantId", "==", uid)));
    await wipe(query(collection(db, "inquiries"), where("ownerId", "==", uid)));
    await wipe(query(collection(db, "notifications"), where("userId", "==", uid)));
    if (profile?.role === "landlord") {
      await wipe(query(collection(db, "listings"), where("ownerId", "==", uid)));
      await deleteDoc(doc(db, "contacts", uid));
      await deleteDoc(doc(db, "verifications", uid));
      await deleteDoc(doc(db, "verified", uid));
    }
    await deleteDoc(doc(db, "users", uid));
    await deleteUser(u);
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signup, login, logout, resetPassword, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}