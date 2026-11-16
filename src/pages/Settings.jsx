import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";

export default function Settings({ onDone }) {
  const { user, profile, deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const isAdmin = profile.role === "admin";

  async function remove(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await deleteAccount(pw);
      onDone();
    } catch (x) {
      setErr(["auth/wrong-password", "auth/invalid-credential"].includes(x.code)
        ? "That password isn’t right."
        : x.code === "auth/too-many-requests" ? "Too many attempts. Please wait a bit and try again."
        : x.message);
    }
    setBusy(false);
  }

  return (
    <div className="stack">
      <button className="link" style={{ justifySelf: "start" }} onClick={onDone}>
        <Icon name="arrow_back" size={16} /> Back
      </button>
      <h2 style={{ margin: 0 }}>Account</h2>
      <div className="panel stack">
        <b>{profile.name}</b>
        <small>{user.email} · {profile.role}</small>
      </div>

      <div className="panel stack">
        <b>Delete my account</b>
        {isAdmin ? (
          <small>Admin accounts can’t be deleted from the app.</small>
        ) : !open ? (
          <>
            <small>This permanently deletes your account and data. It can’t be undone.</small>
            <button className="danger" style={{ justifySelf: "start" }} onClick={() => setOpen(true)}>
              <Icon name="delete" size={18} /> Delete account
            </button>
          </>
        ) : (
          <form onSubmit={remove} className="stack">
            <div className="note">
              <b>This will remove:</b> your profile, saved listings, messages and notifications
              {profile.role === "landlord" && <>, <b>and all your listings</b>, your WhatsApp number and your verification</>}.
              Uploaded photos and past reports stay on our systems.
            </div>
            <label>Enter your password to confirm
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required autoComplete="current-password" />
            </label>
            <label>
              <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
              I understand this can’t be undone
            </label>
            {err && <p className="err">{err}</p>}
            <div className="row2">
              <button className="danger" disabled={busy || !sure || !pw}>{busy ? "Deleting..." : "Permanently delete"}</button>
              <button type="button" onClick={() => { setOpen(false); setPw(""); setSure(false); setErr(""); }}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}