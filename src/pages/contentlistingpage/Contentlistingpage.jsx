import Skeleton from '../../components/Skeleton'
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  GET_AVAILABLE_CONTENTS_ON_SITE,
  GET_EDITOR_VIDEO_PREVIEW,
  GET_TIMELINE_THUMBNAILS,
  REMOVE_CONTENT_FROM_MIRROR,
  UPDATE_MIRROR_PLAYLIST_ORDER,
  GET_MIRROR_LIVE_STATUS,
  UPDATE_PHOTO_SPEED,
  SET_MIRROR_ACTIVE_STATUS,
  DELETE_MIRROR,
  SAVE_TIMESLOT,
  DELETE_TIMESLOT,
  UPDATE_TIMESLOT_ORDER,
  UPDATE_MIRROR_TIMEZONE,
  UPDATE_MIRROR_TRANSITIONS
} from '../../serverRequests/ServerRequests'
import LiveVirtualScreen, { FullscreenTimelinePreview } from '../../components/VirtualScreen/LiveVirtualScreen'
import ScreenUpdate from '../../components/VirtualScreen/ScreenUpdate'
import { useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'
import AddContentModal from '../../components/AddContentModal/AddContentModal'
import Time24Input from '../../components/Time24Input/Time24Input'
import TimelineEditor from '../../components/TimelineEditor/TimelineEditor'

const setupTabs = [
  { id: 'editor', label: 'Editor' },
  { id: 'details', label: 'Basic Details' },
  { id: 'schedule', label: 'Schedule & Settings' }
]

function ScreenFormat({ width, height }) {
  const w = Number(width)
  const h = Number(height)
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null
  const orientation = w === h ? 'Square' : w > h ? 'Landscape' : 'Portrait'
  const scale = Math.min(92 / w, 58 / h)
  const frameWidth = w * scale
  const frameHeight = h * scale
  const x = (118 - frameWidth) / 2
  const y = (72 - frameHeight) / 2
  const right = x + frameWidth
  const bottom = y + frameHeight
  const horizontalArrow = orientation === 'Portrait' ? 3 : 4
  const verticalArrow = 3

  return (
    <div className="flex w-fit max-w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
      <svg viewBox="0 0 132 90" aria-hidden="true" className="h-20 w-28 shrink-0 text-neutral-600"
        fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x={x} y={y} width={frameWidth} height={frameHeight} rx="4" className="fill-white" />
        <path d={`M${x} ${bottom + 8}H${right}
          m-${horizontalArrow} -3 ${horizontalArrow} 3 -${horizontalArrow} 3
          M${x + horizontalArrow} ${bottom + 5} ${x} ${bottom + 8} ${x + horizontalArrow} ${bottom + 11}`} />
        <path d={`M${right + 8} ${y}V${bottom}
          m-${verticalArrow} -4 ${verticalArrow} 4 ${verticalArrow} -4
          M${right + 5} ${y + 4} ${right + 8} ${y} ${right + 11} ${y + 4}`} />
      </svg>
      <div>
        <p className="text-xs font-semibold text-neutral-600">Screen format</p>
        <p className="text-sm font-bold text-neutral-900">{orientation}</p>
        <p className="text-xs text-neutral-700">{w} × {h} px</p>
      </div>
    </div>
  )
}

function getTimeslotItems(contents, timelineMedia, slot) {
  if (!slot) return contents
  const itemsById = new Map([...timelineMedia, ...contents].map(item => [String(item._id), item]))
  return (slot.contents || []).map(id => itemsById.get(String(id))).filter(Boolean)
}

export default function Contentlistingpage() {
  const { state } = useLocation()
  const { pageActions, pageTabs } = useOutletContext() || {}
  const returnToTimeline = state?.timeline
  const [setupTab, setSetupTab] = useState('editor')
  const tabTouch = useRef(null)
  const suppressTabClickUntil = useRef(0)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [contentlist, setContentList] = useState([])
  const [filteredList, setFilteredList] = useState([])
  const [timeslots, setTimeslots] = useState([])
  const [selectedTimeslotId, setSelectedTimeslotId] = useState(returnToTimeline?.timeslotId || 'default')
  const [mirrorTimezone, setMirrorTimezone] = useState('Asia/Kolkata')
  const [transitions, setTransitions] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingMirrorStatus, setUpdatingMirrorStatus] = useState(false)
  const [photoSpeed, setPhotoSpeed] = useState(5)
  const [targetInsertIndex, setTargetInsertIndex] = useState(returnToTimeline?.insertIndex ?? null)
  const [timelineMedia, setTimelineMedia] = useState([])
  const [editorIndex, setEditorIndex] = useState(0)
  const [statusState, setStatusState] = useState("loading")
  const [liveStatus, setLiveStatus] = useState({
    active_content_id: null,
    active_content_index: 0,
    playback_state: 'playing',
    is_active: true,
    is_online: false,
    mirror_width: 1920,
    mirror_height: 1080
  })
  const [message, setMessage] = useState('')
  const [copiedUrl, setCopiedUrl] = useState(false)
  const { getCookie, removeCookie } = useContext(CookieContext)
  const previewLoginKey = getCookie('login_key')
  const getVideoPreview = useCallback(
    contentId => GET_EDITOR_VIDEO_PREVIEW(previewLoginKey, contentId),
    [previewLoginKey]
  )
  const navigate = useNavigate()
  const [isModalOpen, setIsModalOpen] = useState(Boolean(returnToTimeline))
  const [params] = useSearchParams()

  // Manage timeslot modal
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false)
  const [editingSlot, setEditingSlot] = useState(null)
  const [slotName, setSlotName] = useState('')
  const [slotStart, setSlotStart] = useState('04:00')
  const [slotEnd, setSlotEnd] = useState('09:00')
  const [slotDays, setSlotDays] = useState(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
  const [savingSlot, setSavingSlot] = useState(false)
  const [slotModalError, setSlotModalError] = useState('')

  const dayOptions = [
    { key: 'sun', label: 'Sun' },
    { key: 'mon', label: 'Mon' },
    { key: 'tue', label: 'Tue' },
    { key: 'wed', label: 'Wed' },
    { key: 'thu', label: 'Thu' },
    { key: 'fri', label: 'Fri' },
    { key: 'sat', label: 'Sat' },
  ]

  const mirror_id = params.get('screen') || getCookie('mirror_id')
  const viewerBase = (process.env.REACT_APP_VIEWER_URL || "https://screen.bigburry.com").replace(/\/+$/, "")
  const mirrorViewerUrl = `${viewerBase}?mirror_id=${encodeURIComponent(mirror_id)}`

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(mirrorViewerUrl)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2500)
    } catch {
      setMessage('Could not copy the link. Use Launch to open it and copy it from the browser address bar.')
      setTimeout(() => setMessage(''), 4500)
    }
  }

  const openModal = (insertAt = null) => {
    setTargetInsertIndex(typeof insertAt === 'number' ? insertAt : null)
    setIsModalOpen(true)
  }
  const closeModal = () => {
    setIsModalOpen(false)
    setTargetInsertIndex(null)
  }

  const fetchContents = (addedIds = [], targetSlotId = selectedTimeslotId) => {
    let login_key = getCookie('login_key') || 'adminpassword'
    if (mirror_id) {
      setLoading(true)
      GET_AVAILABLE_CONTENTS_ON_SITE(login_key, mirror_id)
        .then((res) => {
          const data = res?.data || []
          if (res?.photo_duration) {
            setPhotoSpeed(res.photo_duration)
          }
          if (res?.timezone) {
            setMirrorTimezone(res.timezone)
          }
          if (res?.transitions && Array.isArray(res.transitions)) {
            setTransitions(res.transitions)
          }
          setContentList(data)
          // Older responses use screen_library for media referenced only by a scheduled timeslot.
          const media = res?.screen_library || data
          setTimelineMedia(media)
          let loadedSlots = (res?.timeslots && Array.isArray(res.timeslots)) ? [...res.timeslots] : []
          // Ensure Default Timeslot is always present and first
          const hasDefault = loadedSlots.some(s => s.is_default || s.id === 'default')
          if (!hasDefault) {
            loadedSlots.unshift({
              id: 'default',
              name: 'Default Timeslot',
              is_default: true,
              days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
              contents: data.map(d => String(d._id))
            })
          }
          setTimeslots(loadedSlots)
          setSelectedTimeslotId(current => loadedSlots.some(slot => String(slot.id) === String(current)) ? current : 'default')
          if (addedIds.length) {
            const targetSlot = loadedSlots.find(slot => String(slot.id) === String(targetSlotId))
            const added = new Set(addedIds.map(String))
            const index = getTimeslotItems(data, media, targetSlot).findIndex(
              item => item.is_active !== false && added.has(String(item._id))
            )
            if (targetSlot && index >= 0) {
              setSelectedTimeslotId(targetSlot.id)
              setEditorIndex(index)
            }
          }
          setLoading(false)
        })
        .catch((error) => {
          console.error('Error fetching contents for mirror:', error)
          setContentList([])
          setTimelineMedia([])
          setTimeslots([])
          setLoading(false)
        })
    } else {
      setLoading(false)
    }
  }

  // Derive contents belonging to currently selected timeslot
  const currentSlotContents = useMemo(() => {
    const activeSlot = timeslots.find(s => String(s.id) === String(selectedTimeslotId))
    return getTimeslotItems(contentlist, timelineMedia, activeSlot)
  }, [contentlist, timelineMedia, timeslots, selectedTimeslotId])

  // Sync filtered list with currentSlotContents
  useEffect(() => {
    setFilteredList(currentSlotContents)
  }, [currentSlotContents])

  // Legacy media thumbnails are generated asynchronously on the server. Refresh
  // only their metadata, not the playlist, so editing/playback state stays intact.
  const missingThumbnailKey = useMemo(() => currentSlotContents.filter(item =>
    !item.thumbnail_url && item.content_url && !item.is_menu &&
    /^[a-f0-9]{24}$/i.test(String(item._id)) &&
    !['svg', 'menu'].includes(String(item.content_format || '').toLowerCase().replace(/^\./, ''))
  ).map(item => String(item._id)).sort().slice(0, 50).join(','), [currentSlotContents])

  useEffect(() => {
    if (loading || setupTab !== 'editor' || !mirror_id || !previewLoginKey || !missingThumbnailKey) return
    let active = true
    let timer
    let attempt = 0
    const ids = missingThumbnailKey.split(',')
    const delays = [3000, 5000, 8000, 12000, 15000]
    const schedule = () => {
      if (active && attempt < delays.length) timer = setTimeout(refresh, delays[attempt++])
    }
    const refresh = async () => {
      try {
        const response = await GET_TIMELINE_THUMBNAILS(previewLoginKey, ids)
        if (!active) return
        const ready = new Map((response?.data || []).filter(item => item.thumbnail_url)
          .map(item => [String(item._id), item]))
        if (ready.size) {
          const mergeThumbnails = previous => {
            let changed = false
            const next = previous.map(item => {
              const thumbnail = ready.get(String(item._id))
              if (!thumbnail || item.content_url !== thumbnail.content_url || item.thumbnail_url) return item
              changed = true
              return { ...item, thumbnail_url: thumbnail.thumbnail_url, thumbnail_fallback_url: thumbnail.thumbnail_fallback_url }
            })
            return changed ? next : previous
          }
          setContentList(mergeThumbnails)
          setTimelineMedia(mergeThumbnails)
          setFilteredList(mergeThumbnails)
        }
      } catch {
        // Keep the existing editor responsive if the metadata request fails.
      }
      schedule()
    }
    schedule()
    return () => { active = false; clearTimeout(timer) }
  }, [loading, setupTab, mirror_id, previewLoginKey, missingThumbnailKey])

  // Detect which slot is currently broadcasting right now
  const activeNowSlotId = useMemo(() => {
    let now = new Date()
    let curDay = ''
    let curMins = 0

    try {
      // Format current time in the mirror's target timezone
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: mirrorTimezone || 'Asia/Kolkata',
        weekday: 'short',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false
      })
      const parts = formatter.formatToParts(now)
      const partObj = {}
      for (const p of parts) {
        partObj[p.type] = p.value
      }
      curDay = (partObj.weekday || '').toLowerCase().slice(0, 3)
      const h = Number(partObj.hour) || 0
      const m = Number(partObj.minute) || 0
      curMins = h * 60 + m
    } catch (e) {
      const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
      curDay = dayMap[now.getDay()]
      curMins = now.getHours() * 60 + now.getMinutes()
    }

    const matching = []
    for (const slot of timeslots) {
      if (slot.is_default || slot.id === 'default') continue
      const days = (slot.days || []).map(d => d.toLowerCase())
      if (days.length && !days.includes(curDay)) continue
      if (!slot.start_time || !slot.end_time) continue
      try {
        const [sh, sm] = slot.start_time.split(':').map(Number)
        const [eh, em] = slot.end_time.split(':').map(Number)
        const sMins = sh * 60 + sm
        const eMins = eh * 60 + em
        let span = (eMins - sMins) % 1440
        if (span === 0) span = 1440
        const inSlot = sMins < eMins
          ? (curMins >= sMins && curMins < eMins)
          : (curMins >= sMins || curMins < eMins)
        if (inSlot) {
          matching.push({ span, id: slot.id })
        }
      } catch (e) { }
    }
    if (matching.length) {
      matching.sort((a, b) => a.span - b.span)
      return matching[0].id
    }
    return 'default'
  }, [timeslots, mirrorTimezone])

  useEffect(() => {
    const loginKey = getCookie('login_key') || 'adminpassword'
    if (!mirror_id) return
    let disposed = false
    setStatusState("loading")
    GET_MIRROR_LIVE_STATUS(loginKey, mirror_id)
      .then(res => {
        if (disposed) return
        if (!res?.data) return setStatusState("error")
        setStatusState("ready")
        setLiveStatus(res.data)
        if (res.data.photo_duration) setPhotoSpeed(res.data.photo_duration)
      })
      .catch(err => {
        if (!disposed) setStatusState("error")
      })
    return () => { disposed = true }
  }, [mirror_id, getCookie])

  const handleToggleMirrorStatus = async () => {
    if (!mirror_id || updatingMirrorStatus) return
    const wasActive = liveStatus.is_active !== false
    setUpdatingMirrorStatus(true)
    setLiveStatus(prev => ({ ...prev, is_active: !wasActive }))
    try {
      const result = await SET_MIRROR_ACTIVE_STATUS(getCookie('login_key'), mirror_id, !wasActive)
      setLiveStatus(prev => ({ ...prev, is_active: result.is_active }))
      setMessage(result.is_active
        ? 'Mirror reactivated. It will resume receiving MQTT playback updates.'
        : 'Mirror deactivated. Playback stopped and new content MQTT updates are blocked.')
      setTimeout(() => setMessage(''), 4500)
    } catch (error) {
      setLiveStatus(prev => ({ ...prev, is_active: wasActive }))
      alert(error.message || 'Could not update mirror status.')
    } finally {
      setUpdatingMirrorStatus(false)
    }
  }

  const handleDeleteMirror = async () => {
    const mirrorName = liveStatus.mirror_name || 'this mirror'
    if (!window.confirm(`Delete mirror "${mirrorName}"? Its display will stop receiving content and this action cannot be undone.`)) return
    try {
      await DELETE_MIRROR(getCookie('login_key'), mirror_id)
      removeCookie('mirror_id')
      navigate('/manage_mirrors')
    } catch (error) {
      alert(error.message || 'Could not delete this mirror.')
    }
  }

  const handleUpdateItemDuration = (contentId, duration, contentTitle) => {
    let login_key = getCookie('login_key') || 'adminpassword'
    if (!mirror_id) return

    setContentList((prev) =>
      prev.map((c) => (c._id === contentId ? { ...c, duration } : c))
    )
    setFilteredList((prev) =>
      prev.map((c) => (c._id === contentId ? { ...c, duration } : c))
    )

    UPDATE_PHOTO_SPEED(login_key, mirror_id, null, contentId, duration)
      .then(() => {
        setMessage(`Time to stay for "${contentTitle || 'Photo'}" set to ${duration}s.`)
        setTimeout(() => setMessage(''), 3000)
      })
      .catch((err) => {
        console.error("Error updating photo duration:", err)
      })
  }

  const handleUpdateTransition = (leftContentId, rightContentId, transitionId) => {
    let login_key = getCookie('login_key') || 'adminpassword'
    if (!mirror_id || !leftContentId || !rightContentId) return

    let nextTransitions = [...transitions]
    const idx = nextTransitions.findIndex(
      t => String(t.left_content_id) === String(leftContentId) && String(t.right_content_id) === String(rightContentId)
    )

    if (!transitionId || transitionId === 'none') {
      if (idx !== -1) {
        nextTransitions.splice(idx, 1)
      }
    } else {
      const entry = {
        transition_id: transitionId,
        left_content_id: String(leftContentId),
        right_content_id: String(rightContentId)
      }
      if (idx !== -1) {
        nextTransitions[idx] = entry
      } else {
        nextTransitions.push(entry)
      }
    }

    setTransitions(nextTransitions)
    UPDATE_MIRROR_TRANSITIONS(login_key, mirror_id, nextTransitions)
      .then(() => {
        const TRANSITION_NAMES = {
          fade: 'Crossfade',
          slide: 'Slide Push',
          zoom: 'Zoom Dissolve',
          wipe: 'Curtain Wipe',
          flip: '3D Flip',
          neon: 'Neon Glow (Colorful)',
          rainbow: 'Rainbow Prism (Colorful)',
          amber: 'Amber Flare (Colorful)'
        }
        const effectName = TRANSITION_NAMES[transitionId] || (transitionId && transitionId !== 'none' ? transitionId : 'None')
        setMessage(transitionId && transitionId !== 'none'
          ? `Transition effect set to "${effectName}".`
          : 'Transition effect removed.')
        setTimeout(() => setMessage(''), 3000)
      })
      .catch((err) => {
        console.error("Failed to update transition:", err)
      })
  }

  const handleRemoveFromMirror = (content_id, content_title) => {
    if (!window.confirm(`Remove "${content_title || 'this media'}" from this timeslot? It will remain in the global library.`)) return

    const login_key = getCookie('login_key') || 'adminpassword'
    REMOVE_CONTENT_FROM_MIRROR(login_key, content_id, mirror_id, selectedTimeslotId || 'default')
      .then(() => {
        fetchContents()
        setMessage(`"${content_title || 'Content'}" removed from the timeline.`)
        setTimeout(() => setMessage(''), 3500)
      })
      .catch((err) => {
        console.error("Error removing content:", err)
        alert("Failed to remove content. Please try again.")
      })
  }

  const persistReorderedPlaylist = (newItems) => {
    setFilteredList(newItems)
    const orderedIds = newItems.map((item) => String(item._id))
    let login_key = getCookie('login_key') || 'adminpassword'

    if (selectedTimeslotId === 'default') {
      setTimeslots(prev => prev.map(slot => slot.id === 'default' ? { ...slot, contents: orderedIds } : slot))
      UPDATE_MIRROR_PLAYLIST_ORDER(login_key, mirror_id, orderedIds)
        .then((res) => {
          if (res?.timeslots) setTimeslots(res.timeslots)
          setMessage('Playlist sequence updated.')
          setTimeout(() => setMessage(''), 3500)
        })
        .catch((err) => {
          console.error("Error updating playlist order:", err)
          alert("Failed to save playlist order.")
        })
    } else {
      UPDATE_TIMESLOT_ORDER(login_key, mirror_id, selectedTimeslotId, orderedIds)
        .then((res) => {
          if (res?.timeslots) setTimeslots(res.timeslots)
          setMessage('Timeslot sequence updated.')
          setTimeout(() => setMessage(''), 3500)
        })
        .catch((err) => {
          console.error("Error updating timeslot order:", err)
          alert("Failed to save timeslot order.")
        })
    }
  }

  // Open modal to create or edit timeslot
  const openCreateSlotModal = () => {
    setEditingSlot(null)
    setSlotName('')
    setSlotStart('04:00')
    setSlotEnd('09:00')
    setSlotDays(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
    setSlotModalError('')
    setIsSlotModalOpen(true)
  }

  const openEditSlotModal = (slot) => {
    setEditingSlot(slot)
    setSlotName(slot.name || '')
    setSlotStart(slot.start_time || '04:00')
    setSlotEnd(slot.end_time || '09:00')
    setSlotDays(slot.days || ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
    setSlotModalError('')
    setIsSlotModalOpen(true)
  }

  const handleSaveTimeslot = async () => {
    if (!slotName.trim()) {
      setSlotModalError('Please enter a timeslot name')
      return
    }
    if (!slotStart || !slotEnd) {
      setSlotModalError('Please provide start and end times')
      return
    }
    if (!slotDays.length) {
      setSlotModalError('Please select at least one day')
      return
    }
    setSavingSlot(true)
    setSlotModalError('')
    try {
      const login_key = getCookie('login_key') || 'adminpassword'
      const payload = {
        id: editingSlot ? editingSlot.id : 'new',
        name: slotName.trim(),
        start_time: slotStart,
        end_time: slotEnd,
        days: slotDays,
        contents: editingSlot ? editingSlot.contents || [] : []
      }
      const res = await SAVE_TIMESLOT(login_key, mirror_id, payload)
      if (res?.timeslots) {
        let loadedSlots = [...res.timeslots]
        if (!loadedSlots.some(s => s.is_default || s.id === 'default')) {
          loadedSlots.unshift({
            id: 'default',
            name: 'Default Timeslot',
            is_default: true,
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
            contents: contentlist.map(d => String(d._id))
          })
        }
        setTimeslots(loadedSlots)
        if (res.timeslot?.id) setSelectedTimeslotId(res.timeslot.id)
      }
      setIsSlotModalOpen(false)
      setMessage(`Timeslot "${slotName}" saved successfully.`)
      setTimeout(() => setMessage(''), 3500)
    } catch (err) {
      setSlotModalError(err.message || 'Failed to save timeslot')
    } finally {
      setSavingSlot(false)
    }
  }

  const handleDeleteTimeslot = async (slotId, sName) => {
    if (slotId === 'default') {
      alert('Default timeslot cannot be deleted.')
      return
    }
    if (!window.confirm(`Delete timeslot "${sName || 'Timeslot'}"? Contents assigned to it will remain in library.`)) return
    try {
      const login_key = getCookie('login_key') || 'adminpassword'
      const res = await DELETE_TIMESLOT(login_key, mirror_id, slotId)
      if (res?.timeslots) {
        let loadedSlots = [...res.timeslots]
        if (!loadedSlots.some(s => s.is_default || s.id === 'default')) {
          loadedSlots.unshift({
            id: 'default',
            name: 'Default Timeslot',
            is_default: true,
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
            contents: contentlist.map(d => String(d._id))
          })
        }
        setTimeslots(loadedSlots)
      }
      if (selectedTimeslotId === slotId) setSelectedTimeslotId('default')
      setMessage(`Timeslot "${sName}" deleted.`)
      setTimeout(() => setMessage(''), 3500)
    } catch (err) {
      alert(err.message || 'Failed to delete timeslot')
    }
  }

  useEffect(() => {
    fetchContents()
  }, [mirror_id])

  const resolvedIndex = editorIndex >= 0 && editorIndex < filteredList.length ? editorIndex : 0

  const selectTimeslot = (slotId) => {
    setSelectedTimeslotId(slotId)
    setEditorIndex(0)
  }

  function handleTabKey(event, index) {
    const last = setupTabs.length - 1
    const nextIndex = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last
    }[event.key]
    if (nextIndex === undefined) return
    event.preventDefault()
    event.currentTarget.parentElement.children[nextIndex].focus()
    setSetupTab(setupTabs[nextIndex].id)
  }

  // Rightward swipe moves to the next tab, leftward to the previous tab.
  // Do not steal gestures from form controls, modal dialogs, previews or
  // the horizontal timeline editor.
  function startTabSwipe(event) {
    tabTouch.current = null
    suppressTabClickUntil.current = 0
    if (!window.matchMedia('(max-width: 900px)').matches ||
        event.touches.length !== 1 || isModalOpen || isSlotModalOpen || previewOpen) return
    const target = event.target
    if (!(target instanceof Element)) return
    const onTabStrip = Boolean(target.closest('.screen-setup-tabs'))
    if (!onTabStrip && target.closest('button, a, input, select, textarea, video, audio, canvas, iframe, [contenteditable], [draggable="true"], [role="slider"], [role="dialog"], [data-no-tab-swipe], .overflow-x-auto, .overflow-x-scroll')) return
    const touch = event.touches[0]
    // Keep iOS's own edge/back gesture available.
    if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) return
    tabTouch.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY }
  }

  function finishTabSwipe(event) {
    const start = tabTouch.current
    tabTouch.current = null
    if (!start || event.touches.length !== 0) return
    const touch = Array.from(event.changedTouches).find(item => item.identifier === start.id)
    if (!touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.4) return
    const index = setupTabs.findIndex(tab => tab.id === setupTab)
    const next = index + (dx > 0 ? 1 : -1)
    suppressTabClickUntil.current = Date.now() + 400
    if (next >= 0 && next < setupTabs.length) setSetupTab(setupTabs[next].id)
  }

  const tabs = (
    <div role="tablist" aria-label="Screen setup" className="screen-setup-tabs flex border-b border-neutral-200">
      {setupTabs.map(({ id, label }, index) => (
        <button key={id} type="button" role="tab" id={`screen-tab-${id}`}
          aria-controls={`screen-panel-${id}`} aria-selected={setupTab === id}
          tabIndex={setupTab === id ? 0 : -1} onClick={event => {
            if (event.detail === 0 || Date.now() > suppressTabClickUntil.current) setSetupTab(id)
          }}
          onKeyDown={event => handleTabKey(event, index)}
          className={`min-h-11 min-w-0 border-b-2 px-3 py-2 text-xs font-bold ${setupTab === id
            ? 'border-black text-black' : 'border-transparent text-neutral-600 hover:text-black'}`}>
          {label}
        </button>
      ))}
    </div>
  )

  return (
    <div className="space-y-3 font-['Uber_Move_Text']"
      onTouchStart={startTabSwipe} onTouchEnd={finishTabSwipe}
      onTouchMove={event => { if (event.touches.length !== 1) tabTouch.current = null }}
      onTouchCancel={() => { tabTouch.current = null }}>
      {/* Toast Notification */}
      {message && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg animate-fade-in font-['Uber_Move_Text']">
          {message}
        </div>
      )}

      {mirror_id && pageActions && createPortal(
        <ScreenUpdate key={mirror_id} mirrorId={mirror_id} loginKey={getCookie('login_key')} disabled={loading}>
          <FullscreenTimelinePreview items={filteredList} index={resolvedIndex} defaultDuration={photoSpeed}
            loading={loading} open={previewOpen} onOpenChange={setPreviewOpen} getVideoPreview={getVideoPreview} />
        </ScreenUpdate>,
        pageActions
      )}
      {pageTabs ? createPortal(tabs, pageTabs) : tabs}

      <section role="tabpanel" id="screen-panel-details" aria-labelledby="screen-tab-details" hidden={setupTab !== 'details'}>
        <div className="screen-setup-section space-y-3 p-3 sm:p-3.5">
          <h2 className="text-sm font-bold">Screen Details</h2>
          {statusState === 'ready' && (
            <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
              <div><dt className="font-bold">Name</dt><dd>{liveStatus.mirror_name}</dd></div>
              {liveStatus.mirror_description && (
                <div><dt className="font-bold">Description</dt><dd>{liveStatus.mirror_description}</dd></div>
              )}
            </dl>
          )}
          {statusState === 'ready' && <ScreenFormat width={liveStatus.mirror_width} height={liveStatus.mirror_height} />}
          {mirror_id && (
            <>
              <div className="space-y-1">
                <label htmlFor="screen-viewer-url" className="block text-xs font-bold">Viewer link</label>
                <input id="screen-viewer-url" type="url" readOnly value={mirrorViewerUrl}
                  className="w-full max-w-xl rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-xs" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="py-1 px-2.5 bg-white hover:bg-neutral-100 text-black border border-neutral-200 rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 shrink-0 shadow-2xs"
                  title="Copy Stream URL"
                >
                  {copiedUrl ? (
                    <>
                      <svg className="w-3 h-3 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-black font-black">Copied!</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3 h-3 fill-none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>Copy URL</span>
                    </>
                  )}
                </button>

                <a
                  href={mirrorViewerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1 px-2.5 bg-black hover:bg-neutral-800 text-white rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 text-center shrink-0 shadow-xs"
                  title="Launch viewer in new browser tab"
                >
                  <span>Launch</span>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>
            </>
          )}
        </div>
      </section>

      <section role="tabpanel" id="screen-panel-editor" aria-labelledby="screen-tab-editor" hidden={setupTab !== 'editor'}>
        {setupTab === 'editor' && (
          <div className="space-y-3">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="mx-auto w-full min-w-0 max-w-4xl" data-no-tab-swipe>
                {mirror_id && <LiveVirtualScreen key={mirror_id} mirror={liveStatus} suspended={previewOpen}
                  items={filteredList} index={resolvedIndex} onSelect={setEditorIndex}
                  defaultDuration={photoSpeed} timeslotId={selectedTimeslotId} loading={loading} getVideoPreview={getVideoPreview} />}
              </div>

              <div className="w-full min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={loading || !mirror_id} onClick={() => openModal()}
                    className="min-h-10 rounded-lg bg-black px-3 text-xs font-bold text-white disabled:opacity-50">
                    Add content from library
                  </button>
                  <button type="button" disabled={loading || !mirror_id}
                    onClick={() => navigate(`/addcontent?screen=${encodeURIComponent(mirror_id)}`, { state: { timeline: { timeslotId: selectedTimeslotId } } })}
                    className="min-h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-bold disabled:opacity-50">
                    Upload
                  </button>
                  <select aria-label="Editing timeslot" value={selectedTimeslotId} disabled={loading || !timeslots.length}
                    onChange={event => selectTimeslot(event.target.value)}
                    className="screen-timeslot-picker max-w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2">
                    {!timeslots.length && <option value={selectedTimeslotId}>Default Timeslot</option>}
                    {timeslots.map(slot => <option key={slot.id} value={slot.id}>{slot.name || 'Timeslot'}</option>)}
                  </select>
                </div>
                {loading ? <Skeleton height={116} label="Loading timeline" /> : (
                  <div data-no-tab-swipe><TimelineEditor
                    items={filteredList}
                    defaultDuration={photoSpeed}
                    resolvedIndex={resolvedIndex}
                    transitions={transitions}
                    onUpdateTransition={handleUpdateTransition}
                    onSelectSlide={setEditorIndex}
                    onInsertAt={(index) => openModal(index)}
                    onUpdateDuration={handleUpdateItemDuration}
                    onRemoveItem={handleRemoveFromMirror}
                    onReorder={persistReorderedPlaylist}
                  /></div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <section role="tabpanel" id="screen-panel-schedule" aria-labelledby="screen-tab-schedule"
        hidden={setupTab !== 'schedule'}>
        <div className="screen-setup-section space-y-3 p-3 sm:p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Timeslot Schedule</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-neutral-50 px-2 py-0.5 rounded-lg border border-neutral-200 text-xs">
                <span className="text-[10px] font-bold text-neutral-500 uppercase">Timezone:</span>
                {loading ? <Skeleton width={130} /> : <select
                  aria-label="Screen timezone"
                  value={mirrorTimezone}
                  onChange={async (e) => {
                    const newTz = e.target.value
                    setMirrorTimezone(newTz)
                    try {
                      const login_key = getCookie('login_key') || 'adminpassword'
                      await UPDATE_MIRROR_TIMEZONE(login_key, mirror_id, newTz)
                      setMessage(`Screen timezone updated to ${newTz}`)
                      setTimeout(() => setMessage(''), 3000)
                    } catch (err) {
                      console.error('Failed to update timezone:', err)
                    }
                  }}
                  className="bg-transparent font-semibold text-black outline-none cursor-pointer text-xs pr-1"
                >
                  <option value="Asia/Kolkata">India (IST, UTC+5:30)</option>
                  <option value="Asia/Dubai">Dubai / UAE (GST, UTC+4)</option>
                  <option value="Asia/Riyadh">Saudi Arabia (AST, UTC+3)</option>
                  <option value="Asia/Singapore">Singapore / Malaysia (SGT, UTC+8)</option>
                  <option value="Asia/Bangkok">Thailand / Vietnam (ICT, UTC+7)</option>
                  <option value="Asia/Tokyo">Japan (JST, UTC+9)</option>
                  <option value="Europe/London">UK / London (GMT/BST)</option>
                  <option value="Europe/Helsinki">Finland / Helsinki (EET/EEST)</option>
                  <option value="Europe/Paris">Central Europe (CET/CEST)</option>
                  <option value="America/New_York">US Eastern (EST/EDT)</option>
                  <option value="America/Chicago">US Central (CST/CDT)</option>
                  <option value="America/Denver">US Mountain (MST/MDT)</option>
                  <option value="America/Los_Angeles">US Pacific (PST/PDT)</option>
                  <option value="Australia/Sydney">Sydney (AEST/AEDT)</option>
                  <option value="UTC">Universal Coordinated Time (UTC)</option>
                </select>}
              </div>
              <button
                disabled={loading} onClick={openCreateSlotModal}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-black text-xs font-bold rounded-lg transition-colors cursor-pointer font-['Uber_Move_Text']"
              >
                <svg className='w-3 h-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2.5' d='M12 4v16m8-8H4' />
                </svg>
                <span>New Timeslot</span>
              </button>
            </div>
          </div>

          {/* Timeslot selection and actions */}
          <div className='flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-0.5 scrollbar-none'>
            {loading && <Skeleton width={155} height={32} />}
            {!loading && timeslots.map((slot) => {
              const isSelected = String(slot.id) === String(selectedTimeslotId)
              const isDef = slot.is_default || slot.id === 'default'
              const isCurrentlyBroadcasting = String(slot.id) === String(activeNowSlotId)
              return (
                <div
                  key={slot.id}
                  onClick={() => selectTimeslot(slot.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-black text-white border-black'
                      : 'bg-white hover:bg-neutral-50 text-neutral-700 border-neutral-200'
                  }`}
                >
                  <span className="font-['Uber_Move']">{slot.name || (isDef ? 'Default Slot' : 'Slot')}</span>
                  {isCurrentlyBroadcasting && (
                    <span className={`text-[9px] font-black uppercase px-1 py-0.2 rounded ${
                      isSelected ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      Live Now
                    </span>
                  )}
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-500'
                  }`}>
                    {(slot.contents || []).length}
                  </span>
                  {!isDef && (
                    <div className="flex items-center gap-1 ml-0.5" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => openEditSlotModal(slot)}
                        className={`p-0.5 hover:opacity-75 ${isSelected ? 'text-neutral-200 hover:text-white' : 'text-neutral-600 hover:text-black'}`}
                        title="Edit Timeslot"
                      >
                        ✎
                      </button>
                      <button
                        onClick={() => handleDeleteTimeslot(slot.id, slot.name)}
                        className={`p-0.5 hover:opacity-75 ${isSelected ? 'text-red-300 hover:text-red-100' : 'text-neutral-600 hover:text-red-600'}`}
                        title="Delete Timeslot"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        <div className="screen-setup-section mt-3 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-3.5">
          <h2 className="text-sm font-bold">Screen Settings</h2>
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Active / Inactive Mirror Status Switch */}
            {statusState === "loading" ? <Skeleton width={80} height={22} /> :
              statusState === "error" ? <span className="text-xs">Status unavailable</span> : <button
              type='button'
              role='switch'
              aria-checked={liveStatus.is_active !== false}
              aria-label={liveStatus.is_active === false ? 'Reactivate this mirror' : 'Deactivate this mirror'}
              onClick={handleToggleMirrorStatus}
              disabled={updatingMirrorStatus}
              className='inline-flex items-center gap-1.5 px-2 py-0.5 bg-neutral-100 hover:bg-neutral-200 rounded-full text-[11px] font-bold text-black whitespace-nowrap disabled:opacity-60 cursor-pointer'
              title='When inactive, this mirror stops playback and receives no new content updates.'
            >
              <span>{liveStatus.is_active === false ? 'Inactive' : 'Active'}</span>
              <span className={`relative inline-flex h-3.5 w-6 rounded-full transition-colors ${liveStatus.is_active === false ? 'bg-neutral-300' : 'bg-black'}`}>
                <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow transition-transform ${liveStatus.is_active === false ? 'translate-x-0.5' : 'translate-x-[11px]'}`} />
              </span>
            </button>}

            {/* Delete Mirror Button */}
            <button
              type='button'
              onClick={handleDeleteMirror}
              className='p-1 text-neutral-600 hover:text-red-600 rounded-full cursor-pointer transition-colors'
              title='Delete this mirror display'
            >
              <svg className='w-3.5 h-3.5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6' />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Add Content to Mirror Modal (with Timeslot selection step & timeline insert position) */}
      <AddContentModal
        isOpen={isModalOpen && !loading}
        onClose={closeModal}
        mirrorId={mirror_id}
        mirrorName={liveStatus?.mirror_name || 'Mirror Display'}
        timeslots={timeslots}
        activeTimeslotId={selectedTimeslotId}
        insertIndex={targetInsertIndex}
        onTimeslotsUpdated={(updatedSlots) => setTimeslots(updatedSlots)}
        onContentAdded={(newTitle, addedIds, insertedPos, targetSlotIds) => {
          const targetSlot = targetSlotIds?.includes(selectedTimeslotId) ? selectedTimeslotId : targetSlotIds?.[0]
          fetchContents(addedIds, targetSlot)
          setMessage(typeof insertedPos === 'number'
            ? `Inserted "${newTitle || 'Content'}" into timeline at position #${insertedPos + 1}.`
            : `Added "${newTitle || 'Content'}" to the timeline.`)
          setTimeout(() => setMessage(''), 3500)
          setTargetInsertIndex(null)
        }}
      />

      {/* Create / Edit Timeslot Modal */}
      {isSlotModalOpen && (
        <div className="ml-drawer-overlay" onClick={() => setIsSlotModalOpen(false)}>
          <section className="ml-drawer-panel flex flex-col" onClick={e => e.stopPropagation()}>
            <header className="p-5 border-b border-neutral-200 flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-black font-['Uber_Move']">
                  {editingSlot ? 'Edit Timeslot Schedule' : 'Create Timeslot Schedule'}
                </h3>
                <p className="text-xs text-neutral-500 font-['Uber_Move_Text']">
                  Set the broadcast timeframe and active days for this screen.
                </p>
              </div>
              <button className="text-neutral-500 hover:text-black font-bold p-1 cursor-pointer" onClick={() => setIsSlotModalOpen(false)}>✕</button>
            </header>

            {slotModalError && (
              <p className="mx-5 mt-3 text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">{slotModalError}</p>
            )}

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Timeslot Name</label>
                <input
                  type="text"
                  placeholder="e.g. 4am to 9pm, Lunch Special, Weekend Loop"
                  value={slotName}
                  onChange={e => setSlotName(e.target.value)}
                  className="w-full border border-neutral-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-black font-['Uber_Move_Text']"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Time24Input
                  label="Start Time (24h)"
                  value={slotStart}
                  onChange={setSlotStart}
                />
                <Time24Input
                  label="End Time (24h)"
                  value={slotEnd}
                  onChange={setSlotEnd}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Active Days (Like Setting an Alarm)
                </label>
                <div className="flex gap-2 flex-wrap">
                  {dayOptions.map(day => {
                    const isChecked = slotDays.includes(day.key)
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => {
                          if (isChecked) {
                            if (slotDays.length > 1) {
                              setSlotDays(slotDays.filter(d => d !== day.key))
                            }
                          } else {
                            setSlotDays([...slotDays, day.key])
                          }
                        }}
                        className={`w-10 h-9 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${isChecked
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-neutral-600 border-neutral-300 hover:border-neutral-400'
                          }`}
                      >
                        {day.label}
                      </button>
                    )
                  })}
                </div>
                <p className="text-[11px] text-neutral-500 mt-1.5">
                  On unselected days or outside this time window, contents from Default Timeslot will broadcast.
                </p>
              </div>

              <div className="bg-neutral-50 rounded-xl p-3 border border-neutral-200 text-[11px] text-neutral-600">
                <strong>Priority rule:</strong> If multiple slots match the current time, highest priority is automatically given to the <strong>shortest time duration</strong> slot.
              </div>
            </div>

            <footer className="p-4 border-t border-neutral-200 flex justify-end gap-2">
              <button
                onClick={() => setIsSlotModalOpen(false)}
                className="px-4 py-2 border border-neutral-300 rounded-xl text-xs font-semibold hover:bg-neutral-50 cursor-pointer font-['Uber_Move_Text']"
              >
                Cancel
              </button>
              <button
                disabled={savingSlot}
                onClick={handleSaveTimeslot}
                className="px-5 py-2 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer transition-colors font-['Uber_Move_Text']"
              >
                {savingSlot ? 'Saving…' : 'Save Timeslot'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
