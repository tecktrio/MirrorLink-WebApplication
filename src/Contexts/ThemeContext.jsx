import React, { createContext, useEffect, useLayoutEffect, useState } from "react";

export const ThemeContext = createContext();

const preferenceQuery = "(prefers-color-scheme: dark)";

function readTheme() {
  try {
    const saved = localStorage.getItem("screenpilot-theme");
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readTheme);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(preferenceQuery).matches);
  const theme = preference ?? (systemDark ? "dark" : "light");

  useEffect(() => {
    const media = window.matchMedia(preferenceQuery);
    const update = () => setSystemDark(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content", theme === "dark" ? "#090909" : "#ffffff"
    );
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setPreference(nextTheme);
    try {
      localStorage.setItem("screenpilot-theme", nextTheme);
    } catch {
      // The selection still applies for this visit.
    }
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
