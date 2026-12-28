import Skeleton, { SkeletonRows } from '../../components/Skeleton'
import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AddMirrorModal from '../../components/AddMirrorModal/AddMirrorModal'
import MirrorListing from '../mirrorlinsting/MirrorLIsting'
import { DELETE_MIRROR, GET_ALL_MIRRORS } from '../../serverRequests/ServerRequests'
import { CookieContext } from '../../Contexts/CookieContext'

const isBroadcasterOnline = (mirror) =>
  mirror?.is_active !== false && (mirror?.is_online === undefined ? true : Boolean(mirror.is_online))

const orientationLabel = (w, h) => {
  const width = Number(w) || 1920
  const height = Number(h) || 1080
  if (width === height) return 'Square'
  return width > height ? 'Landscape' : 'Portrait'
}

const shortMirrorCode = (id) => {
  const raw = String(id || '').replace(/[^a-zA-Z0-9]/g, '')
  if (!raw) return 'SP-SCREEN'
  return `SP-${raw.slice(-4).toUpperCase()}`
}

export default function ManageMirrors() {
  const { getCookie } = useContext(CookieContext)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const siteId = getCookie('site_id')

  if (siteId && params.get('scope') === 'site') {
    return (
      <MirrorListing
        key={siteId}
        site_id={siteId}
        backLabel="All broadcasters"
        onBack={() => navigate('/broadcasters')}
      />
    )
  }

  return <AllBroadcasters siteId={siteId} />
}

function AllBroadcasters({ siteId }) {
  const [mirrorlist, setMirrorlist] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [maxMirrors, setMaxMirrors] = useState(null)
  const [totalScreens, setTotalScreens] = useState(0)
  const [isLimitReached, setIsLimitReached] = useState(false)
  const { getCookie, setCookie } = useContext(CookieContext)
  const navigate = useNavigate()

  const loadMirrors = () => {
    const login_key = getCookie('login_key') || 'adminpassword'
    setLoading(true)
    GET_ALL_MIRRORS(login_key)
      .then((res) => {
        const data = res?.data || []
        const max = res?.max_mirrors ?? res?.limits?.max_mirrors ?? null
        const total = res?.mirrors_count ?? data.length
        setMirrorlist(data)
        setMaxMirrors(max)
        setTotalScreens(total)
        setIsLimitReached(Boolean(res?.limit_reached ?? (max !== null && total >= max)))
        setLoading(false)
      })
      .catch((err) => {
        console.error('Error loading mirrors:', err)
        setMirrorlist([])
        setLoading(false)
      })
  }

  const handleConfigureMirror = (id) => {
    setCookie('mirror_id', id, 1)
    navigate(`/contentlist?screen=${encodeURIComponent(id)}`)
  }

  const deleteMirror = (id) => {
    if (!window.confirm('Are you sure you want to delete this mirror screen?')) return
    const login_key = getCookie('login_key') || 'adminpassword'
    DELETE_MIRROR(login_key, id)
      .then(loadMirrors)
      .catch((error) => {
        console.error('Error deleting mirror:', error)
      })
  }

  useEffect(() => {
    loadMirrors()
  }, [])

  const onlineMirrors = useMemo(() => mirrorlist.filter(isBroadcasterOnline), [mirrorlist])
  const offlineMirrors = useMemo(() => mirrorlist.filter((m) => !isBroadcasterOnline(m)), [mirrorlist])

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase()
    return mirrorlist.filter((mirror) => {
      const online = isBroadcasterOnline(mirror)
      if (statusFilter === 'online' && !online) return false
      if (statusFilter === 'offline' && online) return false
      if (!q) return true
      return [mirror.mirror_name, mirror.mirror_description, mirror._id, shortMirrorCode(mirror._id)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [mirrorlist, query, statusFilter])

  const slotCap = maxMirrors ?? Math.max(mirrorlist.length, 1)
  const slotsRemaining = maxMirrors !== null ? Math.max(0, maxMirrors - totalScreens) : null
  const capacityPct = Math.min(100, Math.round((totalScreens / Math.max(1, slotCap)) * 100))
  const onlinePct = mirrorlist.length > 0 ? Math.round((onlineMirrors.length / mirrorlist.length) * 100) : 0
  const activeSegments = mirrorlist.length > 0 ? Math.round((onlineMirrors.length / mirrorlist.length) * 12) : 0
  const featuredMirror = onlineMirrors[0] || mirrorlist[0] || null

  return (
    <div className="space-y-6">
      <AddMirrorModal
        isOpen={addOpen}
        siteId={siteId}
        onClose={() => setAddOpen(false)}
        onMirrorAdded={loadMirrors}
        disabled={isLimitReached}
      />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#0f172a] text-balance">Broadcasters</h1>
            {maxMirrors !== null && (
              <span className="inline-flex items-center rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#854d0e] tabular-nums">
                {totalScreens} / {maxMirrors} slots used
              </span>
            )}
          </div>
          <p className="text-sm text-[#64748b] text-pretty">
            Register, configure, and schedule digital signage displays across your sites.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          disabled={loading || isLimitReached}
          title={loading ? 'Checking plan…' : isLimitReached ? `Plan limit reached (${totalScreens}/${maxMirrors} screens).` : 'Add broadcaster'}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f172a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1e293b] disabled:opacity-50 cursor-pointer shrink-0 w-full sm:w-auto transition-colors"
        >
          <svg className="size-4 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add broadcaster</span>
        </button>
      </div>

      {/* 3-Column KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Active displays */}
        <section className="rounded-xl border border-[#e4e4df]/55 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748b]">Active displays</p>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-3xl font-bold text-[#0f172a]">{loading ? '—' : onlineMirrors.length}</span>
                <span className="text-sm text-[#64748b]">
                  of {maxMirrors !== null ? `${maxMirrors} slots` : `${mirrorlist.length} total`}
                </span>
              </div>
            </div>
            <span className="size-9 rounded-lg bg-[#e8effc] text-[#2563eb] flex items-center justify-center shrink-0">
              <svg className="size-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </span>
          </div>
          <div className="space-y-2.5">
            <div className="h-1.5 w-full rounded-full bg-[#efefec] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2563eb] transition-[width] duration-200"
                style={{ width: `${capacityPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="text-[#64748b] tabular-nums">
                {slotsRemaining !== null ? `${slotsRemaining} slot${slotsRemaining === 1 ? '' : 's'} left` : `${mirrorlist.length} registered`}
              </span>
              <Link to="/pricing" className="font-semibold text-[#2563eb] hover:underline shrink-0">
                Upgrade →
              </Link>
            </div>
          </div>
        </section>

        {/* Card 2: Featured / Now playing */}
        <section className="rounded-xl border border-[#e4e4df]/55 bg-white p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#64748b]">Featured display</p>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              featuredMirror && isBroadcasterOnline(featuredMirror)
                ? 'bg-[#dcfce7] text-[#15803d]'
                : 'bg-[#f3f3ef] text-[#64748b]'
            }`}>
              <span className={`size-1.5 rounded-full ${
                featuredMirror && isBroadcasterOnline(featuredMirror) ? 'bg-[#16a34a]' : 'bg-[#94a3b8]'
              }`} />
              {featuredMirror && isBroadcasterOnline(featuredMirror) ? 'Live' : 'Standby'}
            </span>
          </div>
          <div className="text-base font-bold text-[#0f172a] truncate">
            {loading ? <Skeleton width={160} /> : featuredMirror ? featuredMirror.mirror_name : 'No displays yet'}
          </div>
          <div className="rounded-lg bg-[#0f172a] px-3 py-2.5 text-white flex items-center gap-3 min-w-0">
            <span className="size-8 rounded-md bg-white/10 flex items-center justify-center shrink-0">
              <svg className="size-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-white truncate">
                {featuredMirror ? (featuredMirror.mirror_description || 'Broadcast screen') : 'Add a broadcaster to start'}
              </p>
              <p className="text-[11px] font-mono text-slate-300 truncate tabular-nums">
                {featuredMirror
                  ? `${featuredMirror.mirror_width || 1920}×${featuredMirror.mirror_height || 1080} · ${orientationLabel(featuredMirror.mirror_width, featuredMirror.mirror_height)}`
                  : '1920×1080 · Landscape'}
              </p>
            </div>
          </div>
        </section>

        {/* Card 3: Fleet status */}
        <section className="rounded-xl border border-[#e4e4df]/55 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748b]">Fleet availability</p>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-3xl font-bold text-[#0f172a]">{loading ? '—' : `${onlinePct}%`}</span>
                <span className="text-xs font-medium text-[#64748b]">
                  {onlineMirrors.length === mirrorlist.length && mirrorlist.length > 0 ? 'Healthy' : 'Active ratio'}
                </span>
              </div>
            </div>
            <span className="size-9 rounded-lg bg-[#dcfce7] text-[#15803d] flex items-center justify-center shrink-0">
              <svg className="size-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <div className="space-y-2.5">
            <div className="grid grid-cols-12 gap-1" aria-hidden="true">
              {Array.from({ length: 12 }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-4 rounded-[3px] ${
                    idx < activeSegments ? 'bg-[#16a34a]' : 'bg-[#efefec]'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748b] tabular-nums">
              <span>{onlineMirrors.length} online</span>
              <span>{offlineMirrors.length} offline</span>
            </div>
          </div>
        </section>
      </div>

      {isLimitReached && (
        <div className="rounded-xl border border-amber-200 bg-[#fef3c7] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#854d0e]">
          <span>
            <strong>Plan limit reached:</strong> Your current plan allows up to {maxMirrors} broadcaster{maxMirrors > 1 ? 's' : ''}. Upgrade to connect more displays.
          </span>
          <Link to="/pricing" className="font-bold underline shrink-0">Upgrade Plan →</Link>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <label className="relative flex-1 lg:max-w-md block">
          <svg
            className="size-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search broadcasters by name or ID..."
            className="w-full rounded-lg border border-[#e4e4df]/55 bg-white pl-10 pr-3.5 py-2 text-sm text-[#0f172a] placeholder:text-[#64748b] focus:border-[#0f172a] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 justify-between lg:justify-end">
          <div className="inline-flex items-center rounded-lg border border-[#e4e4df]/55 bg-[#f3f3ef] p-1 gap-1">
            {[
              ['all', 'All', mirrorlist.length],
              ['online', 'Online', onlineMirrors.length],
              ['offline', 'Offline', offlineMirrors.length],
            ].map(([id, label, count]) => {
              const active = statusFilter === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    active ? 'bg-white text-[#0f172a] border border-[#e4e4df]/55' : 'text-[#64748b] hover:text-[#0f172a]'
                  }`}
                >
                  <span>{label}</span>
                  <span className="text-[11px] opacity-75">{count}</span>
                </button>
              )
            })}
          </div>
          <span className="text-xs text-[#64748b] tabular-nums">
            {loading ? <Skeleton width={120} /> : `Showing ${filteredList.length} of ${mirrorlist.length} broadcasters`}
          </span>
        </div>
      </div>

      {/* Broadcaster Cards Grid */}
      {loading ? (
        <SkeletonRows />
      ) : filteredList.length === 0 && mirrorlist.length > 0 ? (
        <div className="rounded-xl border border-dashed border-[#d4d4ce]/60 bg-white p-12 text-center flex flex-col items-center justify-center gap-3">
          <h4 className="text-sm font-bold text-[#0f172a] text-balance">No matching broadcasters</h4>
          <p className="text-xs text-[#64748b] max-w-sm text-pretty">
            No broadcaster matches the current search or status filter.
          </p>
          <button
            type="button"
            onClick={() => { setQuery(''); setStatusFilter('all') }}
            className="rounded-lg border border-[#e4e4df]/55 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f3f3ef] cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredList.map((mirror) => {
            const online = isBroadcasterOnline(mirror)
            const width = mirror.mirror_width || 1920
            const height = mirror.mirror_height || 1080
            const orient = orientationLabel(width, height)
            const code = shortMirrorCode(mirror._id)
            return (
              <article
                key={mirror._id}
                onClick={() => handleConfigureMirror(mirror._id)}
                className="rounded-xl border border-[#e4e4df]/55 bg-white p-5 flex flex-col gap-4 cursor-pointer hover:border-[#c8c8c0] transition-colors"
              >
                {/* Card Top */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-10 rounded-lg border border-[#e4e4df]/55 bg-[#f3f3ef] text-[#0f172a] flex items-center justify-center shrink-0">
                      <svg className="size-5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-[#0f172a] truncate">{mirror.mirror_name}</h2>
                        <span className="rounded bg-[#f3f3ef] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#64748b] shrink-0">
                          {code}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748b] truncate mt-0.5">
                        {mirror.mirror_description || 'Broadcast screen'}
                      </p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                    online ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-[#f3f3ef] text-[#64748b]'
                  }`}>
                    <span className={`size-1.5 rounded-full ${online ? 'bg-[#16a34a]' : 'bg-[#94a3b8]'}`} />
                    {online ? 'Online' : 'Offline'}
                  </span>
                </div>

                {/* Inset Spec Strip */}
                <div className="rounded-lg bg-[#f3f3ef] border border-[#e4e4df]/55 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase text-[#64748b]">Playback status</p>
                    <p className="text-sm font-bold text-[#0f172a] mt-1 truncate">
                      {mirror.is_active === false ? 'Paused' : 'Active schedule'}
                    </p>
                    <p className="text-xs text-[#64748b] mt-0.5 truncate">
                      {mirror.playback_state === 'paused' ? 'Playback paused' : 'Ready for timeline'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase text-[#64748b]">Resolution</p>
                    <p className="text-sm font-mono font-semibold text-[#0f172a] mt-1 tabular-nums">
                      {width} × {height}
                    </p>
                    <p className="text-xs text-[#64748b] mt-0.5">{orient}</p>
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  className="pt-3 border-t border-[#e4e4df]/55 flex items-center justify-between gap-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2 text-xs text-[#64748b]">
                    <span className="size-6 rounded-full bg-[#0f172a] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      ME
                    </span>
                    <span>Owned by <strong className="font-semibold text-[#0f172a]">me</strong></span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleConfigureMirror(mirror._id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                    >
                      <svg className="size-3.5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                      <span>Configure</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${mirror.mirror_name}`}
                      title={`Delete ${mirror.mirror_name}`}
                      onClick={() => deleteMirror(mirror._id)}
                      className="size-8 rounded-lg text-[#64748b] hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <svg className="size-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}

          {/* Pair another broadcaster card */}
          {!isLimitReached && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="rounded-xl border border-dashed border-[#d4d4ce]/60 bg-[#f3f3ef] p-6 min-h-[220px] flex flex-col items-center justify-center text-center gap-2 hover:border-[#94a3b8] hover:bg-[#efefeb] transition-colors cursor-pointer"
            >
              <span className="size-10 rounded-full bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center mb-1">
                <svg className="size-5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 4v16m8-8H4" />
                </svg>
              </span>
              <span className="text-sm font-bold text-[#0f172a]">Pair another broadcaster</span>
              <span className="text-xs text-[#64748b] text-pretty">
                {slotsRemaining !== null
                  ? `${slotsRemaining} free slot${slotsRemaining === 1 ? '' : 's'} remaining on your plan`
                  : 'Add a new digital signage display'}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
