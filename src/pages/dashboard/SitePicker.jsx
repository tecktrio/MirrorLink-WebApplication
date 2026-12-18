import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { GET_AVAILABLE_SITES } from "../../serverRequests/ServerRequests";
import { SkeletonRows } from "../../components/Skeleton";

export default function SitePicker({ loginKey, selectedId, onSelect, onAdd, onClose }) {
  const dialog = useRef(null);
  const [sites, setSites] = useState([]);
  const [limitReached, setLimitReached] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    GET_AVAILABLE_SITES(loginKey).then(result => {
      if (!current) return;
      setSites(result.data || []);
      setLimitReached(Boolean(result.limit_reached));
    }).catch(err => {
      if (current) setError(err.message);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [attempt, loginKey]);

  return (
    <dialog ref={dialog} className="ml-drawer-panel" aria-labelledby="site-picker-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="min-h-full space-y-4 p-5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="site-picker-title" className="text-lg font-bold">Select a site</h2>
          <button type="button" className="min-h-10 rounded-md border border-neutral-200 px-3 text-sm" onClick={onClose}>
            Close
          </button>
        </header>
        {loading && <SkeletonRows label="Loading sites" />}
        {error && (
          <div className="space-y-2 text-sm">
            <p role="alert">{error}</p>
            <button type="button" className="underline" onClick={() => setAttempt(value => value + 1)}>Retry</button>
          </div>
        )}
        {!loading && !error && (
          sites.length ? (
            <ul className="space-y-2">
              {sites.map(site => {
                const current = String(site._id) === selectedId;
                return (
                  <li key={site._id}>
                    <button type="button" onClick={() => onSelect(site)} aria-current={current ? "true" : undefined}
                      className="ml-site-picker-option">
                      <span className="break-words text-left">
                        <strong className="block">{site.site_name}</strong>
                        {site.site_description && <small className="block">{site.site_description}</small>}
                      </span>
                      {current && <span className="shrink-0 text-xs font-semibold">Selected</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-sm">No sites yet.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onAdd} disabled={loading || limitReached || Boolean(error)}
            className="min-h-10 rounded-md bg-black px-3 text-sm font-semibold text-white disabled:opacity-50">
            Add Site
          </button>
          {selectedId && <Link to="/manage_sites" className="text-sm underline" onClick={onClose}>Manage sites</Link>}
        </div>
        {limitReached && <p className="text-xs text-neutral-600">Your plan’s site limit has been reached.</p>}
      </div>
    </dialog>
  );
}
