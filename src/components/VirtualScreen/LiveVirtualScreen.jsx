import { useEffect, useRef, useState } from "react";
import TimelinePreview from "./TimelinePreview";

export default function LiveVirtualScreen({ mirror, items, index, onSelect, defaultDuration, timeslotId, loading, suspended, getVideoPreview }) {
  const width = Number(mirror?.mirror_width);
  const height = Number(mirror?.mirror_height);
  const aspect = Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0
    ? width / height : 16 / 9;
  const previewStyle = {
    aspectRatio: aspect,
    width: `min(100%, ${60 * aspect}svh)`,
    alignSelf: "center",
    flex: "none",
  };

  return (
    <section aria-label="Timeline editor preview" className="rounded-xl border border-neutral-200 bg-white p-2 text-black sm:p-3">
      <div className="flex min-w-0 flex-col gap-2">
        <TimelinePreview key={timeslotId} items={items} index={index} onSelect={onSelect}
          defaultDuration={defaultDuration} loading={loading} previewStyle={previewStyle} suspended={suspended} getVideoPreview={getVideoPreview} />
      </div>
    </section>
  );
}

export function FullscreenTimelinePreview({ items, index, defaultDuration, loading, open, onOpenChange, getVideoPreview }) {
  const dialog = useRef(null);
  const [previewIndex, setPreviewIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && element.open) element.close();
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [open]);

  const openPreview = () => {
    const element = dialog.current;
    setPreviewIndex(index);
    element.showModal();
    onOpenChange(true);
    element.requestFullscreen?.()?.catch(() => {});
  };

  const closePreview = () => {
    if (document.fullscreenElement === dialog.current) document.exitFullscreen?.()?.catch(() => {});
    onOpenChange(false);
  };

  return (
    <>
      <button type="button" onClick={openPreview} disabled={loading} aria-haspopup="dialog"
        className="inline-flex min-h-11 shrink-0 items-center rounded-md border border-neutral-200 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-100 disabled:opacity-50">
        Preview
      </button>
      <dialog ref={dialog} aria-label="Fullscreen timeline preview" onClose={closePreview}
        className="screen-timeline-fullscreen">
        {open && (
          <div className="screen-timeline-fullscreen-body">
            <button type="button" autoFocus onClick={() => dialog.current.close()}
              className="self-end rounded border border-neutral-600 px-3 py-2 text-sm text-white">
              Close preview
            </button>
            <TimelinePreview items={items} index={previewIndex} onSelect={setPreviewIndex}
              defaultDuration={defaultDuration} loading={loading} autoPlay getVideoPreview={getVideoPreview} />
          </div>
        )}
      </dialog>
    </>
  );
}
