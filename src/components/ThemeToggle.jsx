import React, { useContext } from "react";
import { ThemeContext } from "../Contexts/ThemeContext";
import "./ThemeToggle.css";

export default function ThemeToggle({ showLabel = false }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const dark = theme === "dark";
  const label = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      className="ml-theme-toggle"
      type="button"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.9 13.5A9 9 0 0 1 10.5 3.1a9.2 9.2 0 1 0 10.4 10.4Z" />
        )}
      </svg>
      {showLabel && <span>{dark ? "Light theme" : "Dark theme"}</span>}
    </button>
  );
}
