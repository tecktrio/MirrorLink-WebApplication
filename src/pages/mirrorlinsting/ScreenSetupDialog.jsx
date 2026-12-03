import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { PAIR_MIRROR, RENAME_MIRROR } from "../../serverRequests/ServerRequests";

const PAIRING_CODE = /^screenpilot-pair:([A-Za-z0-9_-]{32})$/;
const buttonClass = "rounded-lg px-3 py-2 text-sm font-semibold border border-neutral-200";

export default function ScreenSetupDialog({ mode, screen, loginKey, onClose, onRenamed }) {
  const dialog = useRef(null);
  const video = useRef(null);
  const [name, setName] = useState(screen.mirror_name || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [paired, setPaired] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (mode !== "pair") return;
    const preview = video.current;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    let active = true;
    let stream;
    let nextScan;

    const stopCamera = () => {
      clearTimeout(nextScan);
      stream?.getTracks().forEach(track => track.stop());
      preview.srcObject = null;
    };

    const scan = async () => {
      if (!active) return;
      if (preview.readyState >= 2) {
        const scale = Math.min(1, 720 / Math.max(preview.videoWidth, preview.videoHeight));
        canvas.width = Math.round(preview.videoWidth * scale);
        canvas.height = Math.round(preview.videoHeight * scale);
        context.drawImage(preview, 0, 0, canvas.width, canvas.height);
        const frame = context.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: "dontInvert" });
        const match = qr?.data.match(PAIRING_CODE);
        if (match) {
          setBusy(true);
          stopCamera();
          try {
            await PAIR_MIRROR(loginKey, screen._id, match[1]);
            if (active) setPaired(true);
          } catch (requestError) {
            if (active) setError(requestError.message);
          } finally {
            if (active) setBusy(false);
          }
          return;
        }
      }
      nextScan = setTimeout(scan, 150);
    };

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access requires ScreenPilot to be open over HTTPS.");
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });
        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        preview.srcObject = stream;
        await preview.play();
        scan();
      } catch (cameraError) {
        stopCamera();
        if (active) {
          setError(cameraError.name === "NotAllowedError"
            ? "Camera access was denied. Allow camera access in your browser and try again."
            : cameraError.message || "Could not open the camera.");
        }
      }
    };

    startCamera();
    return () => {
      active = false;
      stopCamera();
    };
  }, [mode, attempt, loginKey, screen._id]);

  const rename = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await RENAME_MIRROR(loginKey, screen._id, name.trim());
      onRenamed(result);
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="screen-setup-dialog-title"
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-5 shadow-xl backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id="screen-setup-dialog-title" className="mb-3 text-lg font-bold">
        {mode === "rename" ? "Rename screen" : "Pair TV"}
      </h2>
      {mode === "rename" ? (
        <form onSubmit={rename}>
          <label htmlFor="screen-rename" className="text-sm font-medium">Screen name</label>
          <input
            id="screen-rename"
            className="mt-1 w-full rounded-lg border border-neutral-300 p-2"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={busy}
            maxLength={120}
            required
          />
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={buttonClass} onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className={buttonClass + " bg-black text-white"} disabled={busy || !name.trim()}>
              {busy ? "Saving…" : "Save name"}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mb-3 text-sm text-neutral-600">
            Point your camera at the QR code on the TV to pair it with {screen.mirror_name}.
          </p>
          <video ref={video} muted playsInline hidden={paired || Boolean(error)} className="w-full rounded-lg bg-black" />
          {busy && <p role="status" className="mt-2 text-sm">Pairing…</p>}
          {paired && <p role="status" className="text-sm text-green-700">TV paired. It will connect automatically.</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            {error && (
              <button type="button" className={buttonClass} onClick={() => {
                setError("");
                setAttempt(value => value + 1);
              }}>Scan again</button>
            )}
            <button type="button" className={buttonClass} onClick={onClose} disabled={busy}>
              {paired ? "Done" : "Close"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
