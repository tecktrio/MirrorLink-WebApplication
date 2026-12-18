import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Cookies from "js-cookie";
import { SkeletonRows } from "../../components/Skeleton";
import { DELETE_TOKEN_SCREEN, GET_TOKEN_SCREEN, UPDATE_TOKEN_SCREEN } from "../../serverRequests/ServerRequests";
import TokenPreview, { tokenFonts, tokenViewerBase } from "./TokenPreview";

const input = "block w-full min-w-0 rounded-lg border border-neutral-300 bg-white p-2 text-sm";
const button = "inline-flex min-h-10 items-center rounded-lg border border-neutral-300 bg-white px-3 text-sm disabled:opacity-50";
const panel = "space-y-3 rounded-xl border border-neutral-200 bg-white p-4";

function settingsFor(screen) {
  const { background, foreground, size, weight, font = "sans", caption = "", background_fit = "cover" } = screen.display.template;
  return {
    name: screen.name,
    description: screen.description,
    appearance: { background, foreground, size, weight, font, caption, background_fit },
  };
}

export default function TokenScreenPage() {
  const { screenId } = useParams();
  const loginKey = Cookies.get("login_key");
  const siteId = Cookies.get("site_id");
  const navigate = useNavigate();
  const [screen, setScreen] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [background, setBackground] = useState(null);
  const [localImage, setLocalImage] = useState(null);
  const [removeBackground, setRemoveBackground] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setNotice("");
    setBackground(null);
    setRemoveBackground(false);
    GET_TOKEN_SCREEN(loginKey, siteId, screenId).then(result => {
      if (!active) return;
      setScreen(result.screen);
      setSettings(settingsFor(result.screen));
    }).catch(error => {
      if (!active) return;
      setScreen(null);
      setSettings(null);
      setError(error.message);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loginKey, siteId, screenId]);

  useEffect(() => {
    if (!background) {
      setLocalImage(null);
      return;
    }
    const url = URL.createObjectURL(background);
    setLocalImage(url);
    return () => URL.revokeObjectURL(url);
  }, [background]);

  const changeAppearance = (key, value) => setSettings(current => ({
    ...current, appearance: { ...current.appearance, [key]: value },
  }));

  const run = async action => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (error) {
      setError(error.message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const save = event => {
    event.preventDefault();
    run(async () => {
      const result = await UPDATE_TOKEN_SCREEN(loginKey, siteId, screenId, settings, background, removeBackground);
      setScreen(result.screen);
      setSettings(settingsFor(result.screen));
      setBackground(null);
      setRemoveBackground(false);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Token screen settings saved.");
    });
  };

  const remove = () => {
    if (busyRef.current || !window.confirm(`Delete “${screen.name}”? Its viewer link will stop working.`)) return;
    run(async () => {
      await DELETE_TOKEN_SCREEN(loginKey, siteId, screenId);
      navigate("/tokens", { replace: true });
    });
  };

  const storedImage = screen?.display.template.background_image_url;
  const previewImage = localImage || (!removeBackground ? storedImage : undefined);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link className="text-sm underline" to="/tokens">Back to token screens</Link>
          <h1 className="break-words text-xl">{screen && !loading ? screen.name : "Token screen settings"}</h1>
        </div>
        {screen && !loading && (
          <a className={button} target="_blank" rel="noreferrer"
            href={`${tokenViewerBase}?mirror_id=${encodeURIComponent(screenId)}`}>Open viewer</a>
        )}
      </header>
      {loading && <SkeletonRows label="Loading token screen" />}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
      {!loading && settings && (
        <form className="grid items-start gap-4 lg:grid-cols-2" onSubmit={save}>
          <section className={panel} aria-label="Token screen preview">
            <h2 className="text-base">Preview</h2>
            <TokenPreview template={{ ...settings.appearance, background_image_url: previewImage }} number={screen.display.number} />
          </section>
          <fieldset className={panel} disabled={busy}>
            <h2 className="text-base">Screen settings</h2>
            <label className="block text-sm">Screen name
              <input className={input} maxLength={120} required value={settings.name}
                onChange={event => setSettings(current => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="block text-sm">Description
              <textarea className={input} maxLength={250} value={settings.description}
                onChange={event => setSettings(current => ({ ...current, description: event.target.value }))} />
            </label>
            <label className="block text-sm">Caption
              <input className={input} maxLength={80} value={settings.appearance.caption}
                onChange={event => changeAppearance("caption", event.target.value)} placeholder="Optional text above the number" />
            </label>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm">Background color
                <input type="color" value={settings.appearance.background} onChange={event => changeAppearance("background", event.target.value)} />
              </label>
              <label className="flex items-center gap-2 text-sm">Text color
                <input type="color" value={settings.appearance.foreground} onChange={event => changeAppearance("foreground", event.target.value)} />
              </label>
            </div>
            <label className="block text-sm">Background image
              <input ref={fileInput} className={input} type="file" accept="image/png,image/jpeg,image/webp"
                onChange={event => {
                  const image = event.target.files?.[0];
                  if (!image) return;
                  setNotice("");
                  if (image.size > 5 * 1024 * 1024) {
                    setError("Choose a background image up to 5 MB.");
                    event.target.value = "";
                    return;
                  }
                  setError("");
                  setBackground(image);
                  setRemoveBackground(false);
                }} />
            </label>
            {previewImage && (
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex-1 text-sm">Image fit
                  <select className={input} value={settings.appearance.background_fit}
                    onChange={event => changeAppearance("background_fit", event.target.value)}>
                    <option value="cover">Fill screen</option>
                    <option value="contain">Show whole image</option>
                  </select>
                </label>
                <button className={button} type="button" onClick={() => {
                  setBackground(null);
                  setRemoveBackground(true);
                  if (fileInput.current) fileInput.current.value = "";
                }}>Remove image</button>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">Font
                <select className={input} value={settings.appearance.font} onChange={event => changeAppearance("font", event.target.value)}>
                  {Object.entries(tokenFonts).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              <label className="block text-sm">Number weight
                <select className={input} value={settings.appearance.weight}
                  onChange={event => changeAppearance("weight", Number(event.target.value))}>
                  <option value={400}>Regular</option><option value={700}>Bold</option><option value={900}>Heavy</option>
                </select>
              </label>
            </div>
            <label className="block text-sm">Number size
              <input className="block w-full" type="range" min="35" max="90" value={settings.appearance.size}
                onChange={event => changeAppearance("size", Number(event.target.value))} />
            </label>
            <div className="flex flex-wrap justify-between gap-2">
              <button className="min-h-10 rounded-lg bg-black px-3 text-sm text-white disabled:opacity-50"
                type="submit" disabled={!settings.name.trim()}>{busy ? "Working…" : "Save changes"}</button>
              <button className={`${button} text-red-600`} type="button" onClick={remove}>Delete screen</button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
