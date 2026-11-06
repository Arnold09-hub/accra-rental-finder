import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Tenant from "./pages/Tenant";
import Landlord from "./pages/Landlord";
import Admin from "./pages/Admin";
import ThemeToggle from "./ThemeToggle";

export default function App() {
  const { user, profile, loading, logout } = useAuth();

  if (loading) return <p className="page">Loading...</p>;
  if (!user) return <Login />;
  if (!profile) return <p className="page">Loading your profile...</p>;

  const Page = { tenant: Tenant, landlord: Landlord, admin: Admin }[profile.role];

  return (
    <>
    <header className="topbar">
  <div>
    <b className="brand">Accra Rental Finder</b>
    <div className="muted">{profile.name} · {profile.role}</div>
  </div>
  <div style={{ display: "flex", gap: 8 }}>
    <ThemeToggle />
    <button onClick={logout}>Log out</button>
  </div>
</header>
      <main className="page"><Page /></main>
    </>
  );
}