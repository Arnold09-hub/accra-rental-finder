import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./firebase";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ToastProvider } from "./components/Toast.jsx";

const saved = localStorage.getItem("theme");
if (saved && saved !== "system") document.documentElement.setAttribute("data-theme", saved);
createRoot(document.getElementById("root")).render(
  <StrictMode>
   <AuthProvider>
  <ToastProvider>
    <App />
  </ToastProvider>
</AuthProvider>

  </StrictMode>
);
