import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../ThemeToggle";

const friendly = {
  "auth/invalid-credential": "Wrong email or password.",
  "auth/email-already-in-use": "That email already has an account. Try logging in.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/invalid-email": "That email address doesn’t look right.",
  "auth/too-many-requests": "Too many attempts. Please wait a bit and try again.",
};

export default function Login() {
  const { login, signup, resetPassword } = useAuth();
  const [mode, setMode] = useState("login");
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
      </div>
      <form className="auth stack panel" onSubmit={submit}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        {mode === "signup" && (
          <>
            <label>Full name<input value={f.name} onChange={(e) => set("name", e.target.value)} required /></label>
            <label>I am a
              <select value={f.role} onChange={(e) => set("role", e.target.value)}>
                <option value="tenant">Tenant (looking for a place)</option>
                <option value="landlord">Landlord / agent (listing a property)</option>
              </select>
            </label>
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
        <p className="muted" style={{ textAlign: "center", margin: 0 }}>
          {mode === "login" && (<>
            <button type="button" className="link" onClick={() => go("reset")}>Forgot password?</button>
            {" · "}
            <button type="button" className="link" onClick={() => go("signup")}>Sign up</button>
          </>)}
          {mode !== "login" && <button type="button" className="link" onClick={() => go("login")}>Back to log in</button>}
        </p>
      </form>
    </>
  );
}