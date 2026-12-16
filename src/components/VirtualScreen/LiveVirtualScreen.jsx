import { useEffect, useState } from "react";
import TimelinePreview from "./TimelinePreview";

export default function LiveVirtualScreen({ viewerUrl, mirror, items, index, onSelect, defaultDuration, timeslotId, loading }) {
  const [mode, setMode] = useState("live");
  const [expanded, setExpanded] = useState(false);

  const width = Number(mirror?.mirror_width);
  const height = Number(mirror?.mirror_height);
  const aspect = Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0
    ? width / height : 16 / 9;
  const previewStyle = expanded ? undefined : {
    aspectRatio: aspect,
    width: `min(100%, ${60 * aspect}svh)`,
    alignSelf: "center",
    flex: "none",
  };

  useEffect(() => {
    if (!expanded) return;
    const close = event => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [expanded]);

  return (
    <section className={expanded
      ? "fixed inset-0 z-50 flex flex-col justify-center gap-3 bg-black p-4 text-white"
      : "space-y-2 rounded-xl border border-neutral-200 bg-white p-2 text-black sm:p-3"}>
      <header className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <h4 className="min-w-0 break-words font-bold">{mirror?.mirror_name || "Virtual Screen"}</h4>
        <div role="group" aria-label="Virtual screen mode" className="flex gap-1">
          {["live", "edit"].map(option => (
            <button key={option} type="button" aria-pressed={mode === option}
              onClick={() => setMode(option)}
              className={`min-h-9 rounded border border-neutral-300 px-3 font-semibold ${mode === option ? "bg-[var(--sp-accent)] text-white" : ""}`}>
              {option === "live" ? "Live" : "Edit"}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setExpanded(value => !value)}
          className="shrink-0 rounded px-2 py-1 font-semibold hover:underline">
          {expanded ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </header>
      <div className={expanded ? "flex min-h-0 flex-1 flex-col gap-2" : "flex min-w-0 flex-col gap-2"}>
        {mode === "live" ? (
          <div inert="" style={previewStyle} className="relative min-h-0 flex-1 overflow-hidden rounded-lg bg-black">
            <iframe src={viewerUrl} title="Live screen broadcast"
              tabIndex={-1} allow="autoplay; encrypted-media"
              className="pointer-events-none absolute inset-0 h-full w-full border-0" />
          </div>
        ) : (
          <TimelinePreview key={timeslotId} items={items} index={index} onSelect={onSelect}
            defaultDuration={defaultDuration} loading={loading} previewStyle={previewStyle} />
        )}
      </div>
    </section>
  );
}
