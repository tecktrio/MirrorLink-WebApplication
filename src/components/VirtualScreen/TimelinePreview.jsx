import { useCallback, useEffect, useRef, useState } from "react";
import { isVideoMedia } from "../../utils/mediaThumbnail";
import Skeleton from "../Skeleton";

function mediaSource(item) {
  return item?.preview_url || item?.content_url || (!isVideoMedia(item) && item?.thumbnail_url);
}

function PreviewClip({ item, playing, duration, onAdvance, getVideoPreview }) {
  const video = useRef(null);
  const elapsed = useRef(0);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(playing);
  const [useOriginal, setUseOriginal] = useState(false);
  const [videoPreview, setVideoPreview] = useState(null);
  const isVideo = isVideoMedia(item);
  const original = mediaSource(item);
  const waiting = isVideo && getVideoPreview && item._id && !videoPreview;
  const source = useOriginal ? original : isVideo
    ? (videoPreview?.url || (waiting ? null : original))
    : (item.thumbnail_url || original);
  const videoSrc = isVideo && started ? source : null;
  const handleMediaError = () => {
    if (source !== original && original) setUseOriginal(true);
    else setFailed(true);
  };

  useEffect(() => {
    if (!isVideo || !getVideoPreview || !item._id) return;
    let active = true;
    let timer;
    const poll = async () => {
      try {
        const result = await getVideoPreview(item._id);
        if (!active) return;
        if (result.state === "preparing" || result.state === "waiting") {
          timer = setTimeout(poll, 2000);
        } else {
          setVideoPreview(result);
        }
      } catch {
        if (active) setVideoPreview({ state: "unavailable" });
      }
    };
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isVideo, getVideoPreview, item._id]);

  useEffect(() => {
    if (playing) setStarted(true);
  }, [playing]);

  useEffect(() => {
    if (!playing || (isVideo && !failed)) return;
    const startedAt = performance.now();
    const timer = setTimeout(onAdvance, Math.max(0, duration * 1000 - elapsed.current));
    return () => {
      clearTimeout(timer);
      elapsed.current += performance.now() - startedAt;
    };
  }, [duration, failed, isVideo, onAdvance, playing]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (playing) element.play()?.catch(error => {
      if (error.name !== "AbortError") setFailed(true);
    });
    else element.pause();
  }, [playing, videoSrc]);

  if (failed) {
    return <p role="status" className="absolute inset-0 grid place-items-center p-3 text-center text-sm text-neutral-300">
      This clip could not be previewed.
    </p>;
  }

  const mediaClass = "absolute inset-0 h-full w-full object-contain";
  if (isVideo && !videoSrc) {
    return (
      <div className="absolute inset-0" aria-busy={Boolean(playing && waiting)}>
        {item.thumbnail_url && <img src={item.thumbnail_url} alt={item.content_title || "Video thumbnail"} className={mediaClass} />}
        {playing && waiting && <div className="absolute inset-x-3 bottom-3"><Skeleton width={125} height={12} label="Preparing lightweight video preview" /></div>}
      </div>
    );
  }
  return isVideo ? (
    <video ref={video} src={videoSrc} poster={item.thumbnail_url} preload="metadata" muted playsInline className={mediaClass}
      aria-label={item.content_title || "Timeline video"} onEnded={onAdvance}
      onTimeUpdate={event => {
        if (playing && event.currentTarget.currentTime >= duration) onAdvance();
      }}
      onError={handleMediaError} />
  ) : (
    <img src={source} alt={item.content_title || "Timeline image"} className={mediaClass}
      onError={handleMediaError} />
  );
}

function playable(item) {
  return item?.is_active !== false && Boolean(mediaSource(item));
}

function nextPlayableIndex(items, index, startOffset) {
  for (let offset = startOffset; offset <= items.length; offset += 1) {
    const candidate = (index + offset) % items.length;
    if (playable(items[candidate])) return candidate;
  }
  return -1;
}

export default function TimelinePreview({ items, index, onSelect, defaultDuration, loading, previewStyle, autoPlay = false, suspended = false, getVideoPreview }) {
  const [playing, setPlaying] = useState(autoPlay);
  const [repeat, setRepeat] = useState(0);
  const item = items[index];
  const canPlay = !loading && items.some(playable);
  const duration = Number(item?.duration) > 0 ? Number(item.duration) : Number(defaultDuration) || 5;

  useEffect(() => {
    if (playing && canPlay && !playable(item)) onSelect(nextPlayableIndex(items, index, 0));
  }, [canPlay, index, item, items, onSelect, playing]);

  const advance = useCallback(() => {
    const next = nextPlayableIndex(items, index, 1);
    if (next < 0) setPlaying(false);
    else if (next === index) setRepeat(value => value + 1);
    else onSelect(next);
  }, [index, items, onSelect]);

  const togglePlayback = () => {
    if (!playing || !playable(item)) {
      onSelect(nextPlayableIndex(items, index, 0));
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  };

  const previewable = !loading && playable(item);
  return (
    <>
      <div style={previewStyle} className="relative min-h-0 flex-1 overflow-hidden rounded-lg bg-black">
        {loading ? (
          <div className="absolute inset-0"><Skeleton height="100%" label="Loading timeline preview" /></div>
        ) : previewable ? (
          <PreviewClip key={`${index}:${item._id}:${mediaSource(item)}:${repeat}`}
            item={item} playing={playing && !suspended} duration={duration} onAdvance={advance} getVideoPreview={getVideoPreview} />
        ) : (
          <p className="absolute inset-0 grid place-items-center p-3 text-center text-sm text-neutral-300">
            {canPlay ? "Select a playable clip or press Play." : "This timeline has no playable clips."}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>Draft timeline preview</span>
        <button type="button" disabled={!canPlay} onClick={togglePlayback}
          className="min-h-9 rounded border border-neutral-300 px-3 font-semibold disabled:opacity-50">
          {playing && previewable ? "Pause" : "Play"}
        </button>
      </div>
    </>
  );
}
