import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import ThemeToggle from "../ThemeToggle";

const friendly = {
  "auth/invalid-credential": "Wrong email or password.",
  "auth/email-already-in-use": "That email already has an account. Try logging in.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/invalid-email": "That email address doesn’t look right.",
  "auth/too-many-requests": "Too many attempts. Please wait a bit and try again.",
};

export default function Login({ startMode = "login", why = "", onBack }) {
  const { login, signup, resetPassword } = useAuth();
  const [mode, setMode] = useState(startMode);
  const [f, setF] = useState({ name: "", email: "", password: "", role: "tenant" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const go = (m) => { setMode(m); setError(""); setInfo(""); };

  async function submit(e) {
    e.preventDefault();
    setError(""); setInfo(""); setBusy(true);
    try {
      if (mode === "login") await login(f.email, f.password);
      else if (mode === "signup") await signup(f.email, f.password, f.name, f.role);
      else {
        await resetPassword(f.email);
        setInfo("If that email has an account, a reset link is on its way. Check your spam folder too.");
      }
    } catch (err) {
      setError(friendly[err.code] || err.code || err.message);
    }
    setBusy(false);
  }

  const title = { login: "Welcome back", signup: "Create your account", reset: "Reset your password" }[mode];

  return (
    <>
      <div className="hero">
        <div style={{ position: "absolute", top: 12, right: 12 }}><ThemeToggle /></div>
        <h1>Accra Rental Finder</h1>
        <p>Find a home in Accra without the WhatsApp chase. Search, compare and contact owners directly.</p>
        {onBack && (
          <button type="button" className="link" style={{ color: "#fff", marginTop: 10 }} onClick={onBack}>
            <Icon name="arrow_back" size={16} /> Back to listings
          </button>
        )}
      </div>

      <form className="auth stack" onSubmit={submit}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        {why && <p className="note">{why}</p>}

        {mode === "signup" && (
          <>
            <label>Full name<input value={f.name} onChange={(e) => set("name", e.target.value)} required /></label>
            <div>
              <b style={{ fontSize: 14 }}>I want to join as a…</b>
              <div className="roles" style={{ marginTop: 8 }}>
                {[
                  ["tenant", "search", "Tenant", "I’m looking for a place to rent."],
                  ["landlord", "home", "Landlord", "I’m listing a property (owner, manager or agent)."],
                ].map(([v, ic, t, desc]) => (
                  <button type="button" key={v} className={"role" + (f.role === v ? " on" : "")}
                    aria-pressed={f.role === v} onClick={() => set("role", v)}>
                    <Icon name={ic} size={30} />
                    <b>{t}</b>
                    <small>{desc}</small>
                    {f.role === v && <span className="chip">Selected</span>}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <label>Email<input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} required /></label>
        {mode !== "reset" && (
          <label>Password<input type="password" value={f.password} onChange={(e) => set("password", e.target.value)} required minLength={6} /></label>
        )}

        {error && <p className="err">{error}</p>}
        {info && <p className="ok">{info}</p>}

        <button className="primary full" disabled={busy}>
          {busy ? "Please wait..." : mode === "login" ? "Log in" : mode === "signup" ? "Create account" : "Send reset link"}
        </button>

        {mode === "signup" && (
          <ul className="trust">
            <li><Icon name="handshake" size={18} /> Connect directly with property owners.</li>
            <li><Icon name="verified_user" size={18} /> Listings are reviewed before they go live.</li>
            <li><Icon name="lock" size={18} /> We never show your email publicly.</li>
          </ul>
        )}

        <p className="muted" style={{ textAlign: "center", margin: 0 }}>
          {mode === "login" && (<>
            <button type="button" className="link" onClick={() => go("reset")}>
              {mode === "signup" && (
  <small className="muted" style={{ textAlign: "center" }}>
    By creating an account you agree to our <a href="#terms" target="_blank" rel="noopener">Terms</a> and <a href="#privacy" target="_blank" rel="noopener">Privacy Policy</a>. You must be 18 or older.
  </small>
)}
              Forgot password?</button>
            {" · "}
            <button type="button" className="link" onClick={() => go("signup")}>Sign up</button>
          </>)}
          {mode !== "login" && <button type="button" className="link" onClick={() => go("login")}>Back to log in</button>}
        </p>
      </form>
    </>
  );
}