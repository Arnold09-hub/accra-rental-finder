import { useState } from "react";
import Icon from "./components/Icon";

const next = { system: "light", light: "dark", dark: "system" };
const icon = { system: "brightness_auto", light: "light_mode", dark: "dark_mode" };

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
      <Icon name={icon[t]} />
    </button>
  );
}