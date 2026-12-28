import React, { useId } from "react";

export default function ScreenPilotLogo({ className = "" }) {
  const filterId = useId();
  return (
    <svg
      className={className}
      viewBox="100 160 610 480"
      role="img"
      aria-label="ScreenPilot"
    >
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -.2126 -.7152 -.0722 0 1"
          />
        </filter>
      </defs>
      <image href="/logo.png" width="768" height="768" filter={`url(#${filterId})`} />
    </svg>
  );
}
