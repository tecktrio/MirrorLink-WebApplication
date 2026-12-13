import ConsoleIcon from '../../components/ConsoleIcon'
import Skeleton, { SkeletonRows } from '../../components/Skeleton'
import React, { useCallback, useContext, useEffect, useState } from "react";
import {
  GET_AVAILABLE_MIRRORS_ON_SITE,
  DELETE_MIRROR,
} from "../../serverRequests/ServerRequests";
import { useNavigate, Link } from "react-router-dom";
import {
  Navigate_To_Contentlist,
} from "../../constants";
import { CookieContext } from "../../Contexts/CookieContext";
import MirrorListingModal from "../../components/Modal/MirrorListingModal";
import SelectMirror from "../SelectMirror/SelectMirror";
import ScreenSetupDialog from "./ScreenSetupDialog";
import AddMirrorModal from "../../components/AddMirrorModal/AddMirrorModal";

export default function MirrorListing({ site_id, site_name = "Selected Site", onCountChange, description, onBack, onEdit, onDelete }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [sort, setSort] = useState(0);
  const [siteLimit, setSiteLimit] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [screenDialog, setScreenDialog] = useState(null);
  const [mirrorlist, setMirrorlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [maxMirrors, setMaxMirrors] = useState(1);
  const [totalMirrors, setTotalMirrors] = useState(0);
  const [isLimitReached, setIsLimitReached] = useState(false);
  const { getCookie, setCookie } = useContext(CookieContext);
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddMirrorModalOpen, setIsAddMirrorModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const fetchMirrors = useCallback(() => {
    let login_key = getCookie("login_key") || "adminpassword";
    if (site_id != null) {
      setLoading(true);
      setLoadError(false);
      GET_AVAILABLE_MIRRORS_ON_SITE(login_key, site_id)
        .then((res) => {
          const list = res.data || [];
          const max = res.max_mirrors ?? res.limits?.max_mirrors ?? null;
          setSiteLimit(res.max_mirrors_per_site ?? res.limits?.mirrors_per_site ?? null);
          const total = res?.total_mirrors_count != null ? res.total_mirrors_count : list.length;
          setMirrorlist(list);
          setMaxMirrors(max);
          setTotalMirrors(total);
          setIsLimitReached(Boolean(res?.limit_reached ?? (max != null && total >= max)));
          setLoading(false);
        })
        .catch((error) => {
          console.error("Error loading mirrors for site:", error);
          setLoadError(true);
          setLoading(false);
        });
    }
  }, [site_id, getCookie]);

  useEffect(() => {
    fetchMirrors();
  }, [fetchMirrors]);

  const handleConfigureMirror = (id) => {
    setCookie("mirror_id", id, 1);
    navigate(Navigate_To_Contentlist);
  };

  const handleDeleteMirror = (id, mirrorName) => {
    if (!window.confirm(`Are you sure you want to delete mirror display "${mirrorName || 'this screen'}"? This action cannot be undone.`)) {
      return;
    }
    let login_key = getCookie("login_key") || "adminpassword";
    DELETE_MIRROR(login_key, id)
      .then(() => {
        fetchMirrors();
        setStatusMsg(`Mirror "${mirrorName || 'screen'}" deleted.`);
        if (onCountChange) onCountChange();
        setTimeout(() => setStatusMsg(""), 3500);
      })
      .catch((err) => {
        console.error("Delete mirror error:", err);
        alert("Failed to delete mirror: " + (err.message || 'Server error'));
      });
  };

  const withPlaylist = mirrorlist.filter(item => item.contents?.length).length;
  const visible = mirrorlist.filter(item => {
    const matches = [item.mirror_name, item.mirror_description, item._id].join(" ").toLowerCase().includes(query.trim().toLowerCase());
    return matches && (filter === "All" || Boolean(item.contents?.length) === (filter === "With Playlist"));
  });
  if (sort) visible.sort((a, b) => sort * String(a.mirror_name).localeCompare(String(b.mirror_name), undefined, { numeric: true }));
  const siteFull = siteLimit != null && mirrorlist.length >= siteLimit;
  const limit = siteFull ? siteLimit : maxMirrors;
  const count = loading ? <Skeleton width={28} /> : loadError ? "—" : mirrorlist.length;
  const refresh = <button aria-label="Refresh screens" disabled={loading} onClick={fetchMirrors}><ConsoleIcon name="Refresh" /></button>;
  const edit = <button onClick={onEdit}><ConsoleIcon name="Edit" />Edit Location</button>;
  const remove = <button className="sp-delete" onClick={onDelete}>Delete Site</button>;
  return (
    <>
    <div className="sp-location">
      <div className="sp-tools">
        <button onClick={onBack} aria-label="All Sites">‹ <span>All Sites</span></button>
        <span className="sp-wide">/</span>
        <div className="sp-title"><small>All Sites</small><b>{site_name}</b></div>
        <div className="sp-wide">{edit}{remove}</div>
        <div className="sp-small">{refresh}<details><summary aria-label="Location actions">⋮</summary>
          <div onClick={e => { e.currentTarget.parentElement.open = false; }}>{edit}{remove}</div></details></div>
      </div>
      <section className="sp-summary">
        <div className="sp-identity">
          <i><ConsoleIcon name="Sites" /></i>
          <div><div className="sp-name"><h2>{site_name}</h2><em>Active location</em></div>
          <p>{description || "Displays and playlist streams configured at this location"}</p></div>
        </div>
        <div className="sp-metrics">
          <div>Assigned<code>{count} screens</code></div>
          <div>Plan Allowance<code>{loading ? <Skeleton width={78} /> : loadError ? "—" :
            siteFull ? mirrorlist.length + " / " + siteLimit + " at site" :
            maxMirrors == null ? (siteLimit == null ? "Unlimited" : mirrorlist.length + " / " + siteLimit + " at site") :
            totalMirrors + " / " + maxMirrors + " used"}</code></div>
          <div className="sp-wide">{refresh}</div>
        </div>
      </section>
      {/* Toast Notification */}
      {statusMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-xl flex items-center gap-2 animate-fadeIn">
          <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="sp-heading">
        <div><h3>Assigned Mirrors <small>{count}</small></h3>
          <p>Displays and screens configured to broadcast here</p></div>
        <div className="sp-controls">
          <button className="sp-primary" onClick={() => setIsAddMirrorModalOpen(true)} disabled={loading || loadError || isLimitReached}>
            ＋ Add Mirror {isLimitReached && <small>Limit reached</small>}
          </button>
          <button onClick={openModal}>Assign Existing</button>
        </div>
      </div>
      {isLimitReached && !loading && !loadError && <div className="sp-warning">
        <ConsoleIcon name="Alert" /><span><b>Plan limit reached:</b> Your plan allows {limit == null ? "no more screens" : "up to " + limit + " screen" + (limit === 1 ? "" : "s")}{siteFull && " at this site"}. Upgrade to connect more displays.</span>
        <Link className="sp-primary" to="/pricing">Upgrade Plan →</Link>
      </div>}
      <div className="sp-filters">
        <div>{[["All", mirrorlist.length], ["With Playlist", withPlaylist], ["Empty", mirrorlist.length - withPlaylist]].map(([name, value]) =>
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name} ({loading ? <Skeleton width={10}/> : loadError ? "—" : value})</button>)}</div>
        <label><ConsoleIcon name="Search" /><input type="search" aria-label="Filter screens" placeholder="Filter screens…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      </div>
      {loading ? <SkeletonRows /> : loadError ? <p role="alert">Could not load screens. <button onClick={fetchMirrors}>Retry</button></p> :
        !visible.length ? <div className="sp-empty">{mirrorlist.length ? "No matching screens" : "No assigned mirrors yet"}</div> :
        <div className="sp-list">
          <div className="sp-columns">
            <button onClick={() => setSort(sort === 1 ? -1 : 1)}>Display Screen {sort === 1 ? "↑" : "↓"}</button>
            <span>Owner</span><span>Resolution / Items</span><span>Stream Link &amp; Actions</span>
          </div>
          {visible.map(mirror => {
            const status = mirror.is_active === false || String(mirror.status).toLowerCase() === "inactive" ? "Inactive" : mirror.playback_state === "paused" ? "Paused" : "Active";
            const open = () => handleConfigureMirror(mirror._id);
            const copy = async () => {
              const base = (process.env.REACT_APP_VIEWER_URL || "https://screen.bigburry.com").replace(/\/+$/, "");
              try {
                await navigator.clipboard.writeText(base + "?mirror_id=" + encodeURIComponent(mirror._id));
                setStatusMsg("Stream URL copied for " + mirror.mirror_name);
              } catch { setStatusMsg("Clipboard unavailable. Please allow clipboard access."); }
              setTimeout(() => setStatusMsg(""), 2500);
            };
            return <article className="sp-row" key={mirror._id}>
              <button className="sp-identity" onClick={open}>
                <i><ConsoleIcon name="Screen" /></i>
                <span><span className="sp-name"><b>{mirror.mirror_name}</b><em data-status={status}>{status}</em></span>
                <span className="sp-description">{mirror.mirror_description || "Mirror Display Screen"}</span></span>
              </button>
              <div className="sp-owner"><b>m</b><span className="sp-small">Owner: </span>me</div>
              <div className="sp-spec"><code>{mirror.mirror_width || 1920} × {mirror.mirror_height || 1080}</code>
                <span>{mirror.contents?.length || 0} playlist items</span></div>
              <div className="sp-actions">
                <button onClick={() => setScreenDialog({ mode: "pair", screen: mirror })}>Pair TV</button>
                <button onClick={copy}><ConsoleIcon name="Copy" />Copy URL</button>
                <button className="sp-primary" onClick={open}>Playlist →</button>
              </div>
              <details onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}>
                <summary aria-label={"Actions for " + mirror.mirror_name}>•••</summary>
                <div onClick={e => { e.currentTarget.parentElement.open = false; }}>
                  <button onClick={() => setScreenDialog({ mode: "rename", screen: mirror })}>Rename</button>
                  <button className="sp-delete" onClick={() => handleDeleteMirror(mirror._id, mirror.mirror_name)}>Delete screen</button>
                </div>
              </details>
            </article>
          })}
        </div>}
    </div>
      {screenDialog && (
        <ScreenSetupDialog
          mode={screenDialog.mode}
          screen={screenDialog.screen}
          loginKey={getCookie("login_key")}
          onClose={() => setScreenDialog(null)}
          onRenamed={({ mirror_id, mirror_name }) => {
            setMirrorlist(previous => previous.map(screen => (
              screen._id === mirror_id ? { ...screen, mirror_name } : screen
            )));
            setScreenDialog(null);
          }}
        />
      )}
      {/* Modal to register a new mirror screen directly */}
      <AddMirrorModal
        isOpen={isAddMirrorModalOpen}
        onClose={() => setIsAddMirrorModalOpen(false)}
        siteId={site_id}
        siteName={site_name}
        disabled={loading || isLimitReached}
        disabledMessage={`Your plan allows up to ${limit} mirror screen${limit > 1 ? 's' : ''}. Upgrade your plan to add more mirrors.`}
        onMirrorAdded={(mirrorName) => {
          fetchMirrors();
          if (onCountChange) onCountChange();
          setStatusMsg(`Registered and linked mirror "${mirrorName}" to this site.`);
          setTimeout(() => setStatusMsg(""), 3500);
        }}
      />

      {/* Modal to assign mirrors to site */}
      <MirrorListingModal isOpen={isModalOpen} onClose={closeModal}>
        <div className="p-2">
          <h3 className="text-lg font-bold text-slate-800">Assign Mirrors to Site</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Select unassigned mirrors to add to this site.
          </p>
          <div className="no-scrollbar">
            <SelectMirror site_id={site_id} handleclose={closeModal} onMirrorAdded={() => { fetchMirrors(); onCountChange?.(); }} />
          </div>
        </div>
      </MirrorListingModal>
    </>
  );
}
