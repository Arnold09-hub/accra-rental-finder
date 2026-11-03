import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Tenant from "./pages/Tenant";
import Landlord from "./pages/Landlord";
import Admin from "./pages/Admin";

export default function App() {
  const { user, profile, loading, logout } = useAuth();

  if (loading) return <p style={{ padding: 16 }}>Loading...</p>;
  if (!user) return <Login />;
  if (!profile) return <p style={{ padding: 16 }}>Loading your profile...</p>;

  const Page = { tenant: Tenant, landlord: Landlord, admin: Admin }[profile.role];

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <b>Accra Rental Finder · {profile.name} ({profile.role})</b>
        <button onClick={logout}>Log out</button>
      </div>
      <Page />
    </div>
  );
}