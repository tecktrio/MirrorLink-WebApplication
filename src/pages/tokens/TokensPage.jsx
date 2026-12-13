import { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import {
  ADD_TOKEN_SCREEN, GET_TOKEN_SCREENS, SAVE_TOKEN_TEMPLATE, UPDATE_TOKEN_NUMBER,
} from "../../serverRequests/ServerRequests";

const maxNumber = 999999;
const viewerBase = (process.env.REACT_APP_VIEWER_URL || "https://screen.bigburry.com").replace(/\/+$/, "");
const button = "min-h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold disabled:opacity-50";
const primary = "min-h-10 rounded-lg bg-black px-3 text-xs font-semibold text-white disabled:opacity-50";
const input = "block w-full min-w-0 rounded-lg border border-neutral-300 bg-white p-2 text-sm";
const panel = "rounded-lg border border-neutral-200 bg-white p-4";

function NumberPreview({ template, number }) {
  const text = String(number);
  const size = Math.min(template.size, 94 / Math.max(1, text.length * 0.64));
  return (
    <div aria-label={`Token preview ${number}`} className="grid aspect-video place-items-center overflow-hidden"
      style={{ containerType: "inline-size", background: template.background, color: template.foreground }}>
      <span style={{ fontSize: `${size * 0.5625}cqw`, fontWeight: template.weight, lineHeight: 1 }}>{text}</span>
    </div>
  );
}

function TemplateFields({ onSave, onCancel, busy }) {
  const [template, setTemplate] = useState({
    name: "", background: "#102519", foreground: "#ffffff", size: 72, weight: 700,
  });
  const change = (key, value) => setTemplate(current => ({ ...current, [key]: value }));

  return (
    <form className="space-y-3" onSubmit={event => { event.preventDefault(); onSave(template); }}>
      <h3 className="font-bold">Custom token template</h3>
      <NumberPreview template={template} number={42} />
      <label className="block text-sm">Template name
        <input className={input} value={template.name} onChange={event => change("name", event.target.value)}
          maxLength={80} required />
      </label>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">Background
          <input type="color" value={template.background} onChange={event => change("background", event.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-sm">Number color
          <input type="color" value={template.foreground} onChange={event => change("foreground", event.target.value)} />
        </label>
      </div>
      <label className="block text-sm">Number size
        <input type="range" min="35" max="90" value={template.size} className="block w-full"
          onChange={event => change("size", Number(event.target.value))} />
      </label>
      <label className="block text-sm">Number weight
        <select className={input} value={template.weight} onChange={event => change("weight", Number(event.target.value))}>
          <option value={400}>Regular</option><option value={700}>Bold</option><option value={900}>Heavy</option>
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className={primary} disabled={busy || !template.name.trim()}>Save template</button>
      </div>
    </form>
  );
}

function TokenControls({ screen, onUpdate, busy }) {
  const [draft, setDraft] = useState(null);
  const number = screen.display.number;
  return (
    <article id={`token-${screen.id}`} className={`${panel} space-y-3`}>
      <div className="space-y-1">
        <h2 className="break-words font-bold">{screen.name}</h2>
        {screen.description && <p className="break-words text-xs text-neutral-600">{screen.description}</p>}
        <p className="text-xs text-neutral-600">{screen.display.template.name} · {screen.is_active ? "Active" : "Inactive"}</p>
      </div>
      <NumberPreview template={screen.display.template} number={number} />
      <a className="text-xs font-semibold underline" target="_blank" rel="noreferrer"
        href={`${viewerBase}?mirror_id=${encodeURIComponent(screen.id)}`}>Open viewer</a>
      <div className="flex flex-wrap gap-2" aria-label={`Number controls for ${screen.name}`}>
        <button type="button" className={button} disabled={busy || number === 0}
          onClick={() => onUpdate("decrease")}>Decrease</button>
        <button type="button" className={primary} disabled={busy || number === maxNumber}
          onClick={() => onUpdate("increase")}>Increase</button>
        <button type="button" className={button} disabled={busy} onClick={() => setDraft(String(number))}>Edit number</button>
      </div>
      {draft !== null && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={async event => {
          event.preventDefault();
          if (await onUpdate("set", Number(draft))) setDraft(null);
        }}>
          <label className="min-w-0 flex-1 text-sm">Token number
            <input autoFocus className={input} type="number" min="0" max={maxNumber} step="1" required
              value={draft} onChange={event => setDraft(event.target.value)} />
          </label>
          <button type="button" className={button} disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
          <button type="submit" className={primary} disabled={busy}>Save number</button>
        </form>
      )}
    </article>
  );
}

export default function TokensPage() {
  const loginKey = Cookies.get("login_key");
  const siteId = Cookies.get("site_id");
  const [screens, setScreens] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(null);
  const [templateId, setTemplateId] = useState("");
  const [details, setDetails] = useState({ mirror_name: "", mirror_description: "", number: "0" });
  const drawer = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    let active = true;
    GET_TOKEN_SCREENS(loginKey, siteId).then(data => {
      if (!active) return;
      setScreens(data.screens);
      setTemplates(data.templates);
      setError("");
    }).catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loginKey, siteId]);

  const run = async (action, complete) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      complete(await action());
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const start = () => {
    setError("");
    setTemplateId(templates[0]?.id || "");
    setDetails({ mirror_name: "", mirror_description: "", number: "0" });
    setStep("template");
    drawer.current.showModal();
  };

  const saveTemplate = template => run(() => SAVE_TOKEN_TEMPLATE(loginKey, template), data => {
    setTemplates(current => [...current, data.template]);
    setTemplateId(data.template.id);
    setStep("template");
  });

  const create = event => {
    event.preventDefault();
    run(
      () => ADD_TOKEN_SCREEN(loginKey, { ...details, number: Number(details.number), template_id: templateId, site_id: siteId }),
      data => {
        setScreens(current => [data.screen, ...current]);
        drawer.current.close();
      },
    );
  };

  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (anchor.startsWith("token-")) document.getElementById(anchor)?.scrollIntoView?.({ block: "nearest" });
  }, [screens.length]);

  const changeDetails = (key, value) => setDetails(current => ({ ...current, [key]: value }));

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Token screens</h1>
        <button type="button" className={primary} onClick={start} disabled={busy || loading || !templates.length}>New token screen</button>
      </header>
      {error && !step && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {loading && <p role="status" className="text-sm">Loading token screens…</p>}
      {!loading && !error && !screens.length && <p className="text-sm text-neutral-600">No token screens at this site.</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {screens.map(screen => (
          <TokenControls key={screen.id} screen={screen} busy={busy}
            onUpdate={(action, number) => run(() => UPDATE_TOKEN_NUMBER(loginKey, screen.id, action, number), data => {
              setScreens(current => current.map(item => item.id === screen.id ? data.screen : item));
            })} />
        ))}
      </div>

      <dialog ref={drawer} className="ml-drawer-panel p-5" aria-labelledby="token-wizard-title"
        onClose={() => { setStep(null); setError(""); }}
        onCancel={event => { if (busyRef.current) event.preventDefault(); }}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="token-wizard-title" className="font-bold">New token screen</h2>
          <button type="button" className={button} disabled={busy} onClick={() => drawer.current.close()}>Close</button>
        </div>
        {error && step && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        {step === "custom" && <TemplateFields busy={busy} onSave={saveTemplate} onCancel={() => setStep("template")} />}
        {step === "template" && (
          <div className="space-y-3">
            <h3 className="font-bold">Choose a template</h3>
            <div className="grid grid-cols-2 gap-2">
              {templates.map(template => (
                <button key={template.id} type="button" aria-pressed={templateId === template.id}
                  onClick={() => setTemplateId(template.id)}
                  className={`min-w-0 space-y-1 rounded-lg border-2 p-1 text-left text-sm ${templateId === template.id ? "border-black" : "border-neutral-200"}`}>
                  <NumberPreview template={template} number={42} />
                  <span className="block break-words p-1">{template.name}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} onClick={() => setStep("custom")}>Create custom template</button>
              <button type="button" className={primary} disabled={!templateId} onClick={() => setStep("details")}>Continue</button>
            </div>
          </div>
        )}
        {step === "details" && (
          <form className="space-y-3" onSubmit={create}>
            <h3 className="font-bold">Screen details</h3>
            <label className="block text-sm">Screen name
              <input className={input} value={details.mirror_name} maxLength={120} required
                onChange={event => changeDetails("mirror_name", event.target.value)} />
            </label>
            <label className="block text-sm">Description
              <textarea className={input} value={details.mirror_description} maxLength={250}
                onChange={event => changeDetails("mirror_description", event.target.value)} />
            </label>
            <label className="block text-sm">Starting number
              <input className={input} type="number" min="0" max={maxNumber} step="1" required
                value={details.number} onChange={event => changeDetails("number", event.target.value)} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} disabled={busy} onClick={() => setStep("template")}>Back</button>
              <button type="submit" className={primary} disabled={busy || !details.mirror_name.trim()}>Create screen</button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
