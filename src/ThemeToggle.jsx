import { useState } from "react";

const next = { system: "light", light: "dark", dark: "system" };
const icon = { system: "🌓", light: "☀️", dark: "🌙" };

export default function ThemeToggle() {
  const [t, setT] = useState(() => localStorage.getItem("theme") || "system");

  function click() {
    const n = next[t];
    setT(n);
    localStorage.setItem("theme", n);
    const r = document.documentElement;
    if (n === "system") r.removeAttribute("data-theme");
    else r.setAttribute("data-theme", n);
  }

  return (
    <button onClick={click} aria-label={`Theme: ${t}`} title={`Theme: ${t}`}>
      {icon[t]}
    </button>
  );
}