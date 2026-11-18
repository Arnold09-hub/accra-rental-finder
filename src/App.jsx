import { useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Tenant from "./pages/Tenant";
import Landlord from "./pages/Landlord";
import Admin from "./pages/Admin";
import Settings from "./pages/Settings";
import Legal from "./pages/Legal";
import Bell from "./components/Bell";
import Icon from "./components/Icon";
import ThemeToggle from "./ThemeToggle";

const Footer = () => (
  <footer className="foot">
    <a href="#terms">Terms</a> · <a href="#privacy">Privacy</a>
    <div>© 2026 Accra Rental Finder</div>
  </footer>
);

export default function App() {
  const { user, profile, loading, logout } = useAuth();
  const [auth, setAuth] = useState(null); // null | { mode, why }
  const [settings, setSettings] = useState(false);
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const f = () => setHash(window.location.hash);
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);

  const legal = hash === "#terms" ? "terms" : hash === "#privacy" ? "privacy" : null;
  const closeLegal = () => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setHash("");
  };

  if (legal) {
    return (
      <>
        <header className="topbar">
          <b className="brand">Accra Rental Finder</b>
          <ThemeToggle />
        </header>
        <main className="page"><Legal page={legal} onClose={closeLegal} /></main>
        <Footer />
      </>
    );
  }

  if (loading) return <p className="page">Loading...</p>;

  if (!user) {
    if (auth) {
      return (
        <>
          <Login startMode={auth.mode} why={auth.why} onBack={() => setAuth(null)} />
          <Footer />
        </>
      );
    }
    return (
      <>
        <header className="topbar">
          <b className="brand">Accra Rental Finder</b>
          <div style={{ display: "flex", gap: 8 }}>
            <ThemeToggle />
            <button onClick={() => setAuth({ mode: "login", why: "" })}>Log in</button>
            <button className="primary" onClick={() => setAuth({ mode: "signup", why: "" })}>Sign up</button>
          </div>
        </header>
        <main className="page">
          <Tenant guest onNeedAuth={(why) => setAuth({ mode: "signup", why })} />
        </main>
        <Footer />
      </>
    );
  }

  if (!profile) return <p className="page">Loading your profile...</p>;

  const Page = { tenant: Tenant, landlord: Landlord, admin: Admin }[profile.role];

  return (
    <>
      <header className="topbar">
        <div>
          <b className="brand">Accra Rental Finder</b>
          <div className="muted">{profile.name} · {profile.role}</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Bell />
          <button className="iconbtn" aria-label="Account settings" title="Account" onClick={() => setSettings((s) => !s)}>
            <Icon name="person" />
          </button>
          <ThemeToggle />
          <button className="iconbtn" aria-label="Log out" title="Log out"
            onClick={() => { setAuth(null); setSettings(false); logout(); }}>
            <Icon name="logout" />
          </button>
        </div>
      </header>
      <main className="page">
        {settings ? <Settings onDone={() => setSettings(false)} /> : <Page />}
      </main>
      <Footer />
    </>
  );
}