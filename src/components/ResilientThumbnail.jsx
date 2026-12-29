import { useState } from "react";
import { isVideoMedia } from "../utils/mediaThumbnail";

// Prefer compact, CDN-delivered thumbnails, then retry the signed storage URL.
// Never attempt to decode a full video file as an image.
function candidates(item) {
  const urls = [item?.thumbnail_url, item?.thumbnail_fallback_url];
  if (!isVideoMedia(item)) {
    urls.push(item?.preview_url, item?.preview_fallback_url, item?.content_url);
  }
  return [...new Set(urls.filter(Boolean))];
}

function ThumbnailAttempt({ urls, alt, loading, className, showVideoBadge, video, onUnavailable }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = urls[attempt];
  const next = () => {
    if (attempt + 1 < urls.length) {
      setLoaded(false);
      setAttempt(attempt + 1);
    } else {
      setFailed(true);
      onUnavailable?.();
    }
  };

  return <>
    {src && !failed && <img key={src} src={src} alt={alt} loading={loading}
      decoding="async" draggable={false} className={className}
      style={{ opacity: loaded ? 1 : 0 }} onLoad={() => setLoaded(true)} onError={next} />}
    {src && !failed && !loaded && (
      <span className="absolute inset-0 grid place-items-center pointer-events-none" role="status" aria-label="Loading thumbnail">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-r-transparent motion-reduce:animate-none" aria-hidden="true" />
      </span>
    )}
    {(!src || failed) && <span className="absolute inset-0 grid place-items-center px-1 pb-3 text-center text-[10px] text-neutral-300 pointer-events-none" role="status">
      {failed ? "Thumbnail unavailable" : video ? "Preparing thumbnail" : "No thumbnail"}
    </span>}
    {showVideoBadge && video && loaded && !failed && <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-black/25 pointer-events-none">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/90 text-xs text-black">▶</span>
    </span>}
  </>;
}

export default function ResilientThumbnail({ item, alt = "", loading = "lazy", className, showVideoBadge = false, onUnavailable }) {
  const urls = candidates(item);
  // Newly generated thumbnails and refreshed signed URLs restart the image's load.
  return <ThumbnailAttempt key={JSON.stringify(urls)} urls={urls} alt={alt} loading={loading}
    className={className} video={isVideoMedia(item)} showVideoBadge={showVideoBadge} onUnavailable={onUnavailable} />;
}
