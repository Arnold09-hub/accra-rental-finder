import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "", role: "tenant" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(f.email, f.password);
      else await signup(f.email, f.password, f.name, f.role);
    } catch (err) {
      setError(err.code || err.message);
    }
    setBusy(false);
  }

  return (
    <div style={{ maxWidth: 380, margin: "40px auto", padding: 16 }}>
      <h1>Accra Rental Finder</h1>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        {mode === "signup" && (
          <>
            <input placeholder="Full name" value={f.name} onChange={(e) => set("name", e.target.value)} required />
            <select value={f.role} onChange={(e) => set("role", e.target.value)}>
              <option value="tenant">I’m looking for a place (tenant)</option>
              <option value="landlord">I’m listing a property (landlord)</option>
            </select>
          </>
        )}
        <input type="email" placeholder="Email" value={f.email} onChange={(e) => set("email", e.target.value)} required />
        <input type="password" placeholder="Password (6+ characters)" value={f.password} onChange={(e) => set("password", e.target.value)} required minLength={6} />
        {error && <p style={{ color: "crimson", margin: 0 }}>{error}</p>}
        <button disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}</button>
      </form>
      <p>
        {mode === "login" ? "New here? " : "Have an account? "}
        <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Sign up" : "Log in"}
        </button>
      </p>
    </div>
  );
}