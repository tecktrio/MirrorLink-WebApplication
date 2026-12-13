import Skeleton from '../Skeleton'
import { useEffect, useRef, useState } from "react";
import Hls from "hls.js/light";
import { SERVER_URL } from "../../serverRequests/apiUrl";

export default function LiveVirtualScreen({ mirrorId, mirror }) {
  const videoRef = useRef(null);
  const [feed, setFeed] = useState(null);
  const [playerState, setPlayerState] = useState("loading");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    const refresh = async () => {
      try {
        const response = await fetch(`${SERVER_URL}Mirror`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ service: "GetLiveStream", mirror_id: mirrorId }),
          signal: controller.signal,
        });
        if (response.ok) {
          const data = await response.json();
          if (!controller.signal.aborted) setFeed(data);
        } else if ([402, 404, 410, 423].includes(response.status)) {
          if (!controller.signal.aborted) setFeed({ stream: { state: "unavailable" } });
        } else {
          throw new Error("Stream status request failed");
        }
      } catch {
        if (!controller.signal.aborted) {
          setFeed(current => current?.stream?.url ? current : { stream: { state: "unavailable" } });
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 5000 + Math.random() * 1000);
      }
    };
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [mirrorId]);

  const streamUrl = feed?.stream?.url;
  const isPaused = feed?.playback_state === "paused";

  useEffect(() => {
    const video = videoRef.current;
    setPlayerState("loading");
    if (!streamUrl || !video) return;
    let player;
    let retryTimer;
    const retry = () => {
      setPlayerState("reconnecting");
      clearTimeout(retryTimer);
      retryTimer = setTimeout(connect, 3000);
    };
    const playing = () => {
      clearTimeout(retryTimer);
      setPlayerState("playing");
    };
    const ready = () => {
      if (video.autoplay) video.play()?.catch(() => {});
    };

    function connect() {
      if (player) player.destroy();
      if (Hls.isSupported()) {
        player = new Hls();
        player.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) retry();
        });
        player.on(Hls.Events.MEDIA_ATTACHED, () => player.loadSource(streamUrl));
        player.attachMedia(video);
      } else if (video.canPlayType("application/vnd.apple.mpegurl") ||
                 video.canPlayType("application/x-mpegURL")) {
        video.src = streamUrl;
      } else {
        setPlayerState("unsupported");
      }
    }

    video.addEventListener("playing", playing);
    video.addEventListener("loadedmetadata", ready);
    video.addEventListener("error", retry);
    connect();
    return () => {
      clearTimeout(retryTimer);
      video.removeEventListener("playing", playing);
      video.removeEventListener("loadedmetadata", ready);
      video.removeEventListener("error", retry);
      if (player) player.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [streamUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;
    if (isPaused) video.pause();
    else video.play()?.catch(() => {});
  }, [isPaused, streamUrl]);

  useEffect(() => {
    if (!expanded) return;
    const close = event => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [expanded]);

  const state = feed?.stream?.state;
  let status = "Connecting to live stream…";
  if (state === "preparing" && !streamUrl) status = "Preparing the live stream…";
  if (state === "empty") status = "No media is scheduled to play.";
  if (state === "waiting") status = "Getting your screen ready…";
  if (state === "unavailable" || state === "disabled" || (state === "error" && !streamUrl)) status = "Live stream unavailable.";
  if (isPaused && streamUrl) status = "Live stream paused";
  else if (playerState === "reconnecting" && streamUrl) status = "Reconnecting to live stream…";
  else if (playerState === "unsupported") status = "This browser cannot play the live stream.";
  else if (playerState === "playing" && streamUrl) {
    if (state === "preparing") status = "Live · preparing timeline update";
    else if (state === "error") status = "Live · timeline update failed";
    else status = "Live";
  }

  return (
    <section className={expanded
      ? "fixed inset-0 z-50 flex flex-col justify-center gap-3 bg-black p-4 text-white"
      : "space-y-2 rounded-xl border border-neutral-200 bg-white p-3 text-black"}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <h4 className="truncate font-bold">{mirror?.mirror_name || "Virtual Screen"}</h4>
        <button type="button" onClick={() => setExpanded(value => !value)}
          className="shrink-0 rounded px-2 py-1 font-semibold hover:underline">
          {expanded ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>
      <div className={expanded ? "relative flex min-h-0 flex-1 items-center justify-center" : "relative aspect-video overflow-hidden rounded-lg bg-black"}>
        <video ref={videoRef} autoPlay={!isPaused} muted playsInline
          aria-label="Live screen broadcast" className="h-full w-full bg-black object-contain" />
        {!feed || (streamUrl && !isPaused && playerState === "loading") ? <div className="absolute inset-0 opacity-25"><Skeleton height="100%" label="Connecting to stream" /></div> : !streamUrl && <div className="absolute inset-0 grid place-items-center p-3 text-center text-sm text-neutral-300">
          {status}
        </div>}
      </div>
      <p role="status" className="text-xs opacity-80">{status}</p>
    </section>
  );
}
