import { LoadingMedia } from '../Skeleton'
import React, { useState, useRef, useEffect } from 'react'
import { getMediaThumbnailUrl, isVideoMedia } from '../../utils/mediaThumbnail'

/**
 * TimelineEditor
 * 
 * Video / Presentation sequencer timeline editor for digital signage content playlists.
 * Includes clip duration controls, reordering, and insert drop zones.
 */
export default function TimelineEditor({
  items = [],
  defaultDuration = 5,
  liveIndex = 0,
  resolvedIndex = 0,
  playbackState = 'playing',
  isPlaying = false,
  transitions = [],
  onUpdateTransition,
  onTogglePlayPause,
  onRewind,
  onSelectSlide,
  onInsertAt,
  onUpdateDuration,
  onRemoveItem,
  onReorder
}) {
  const [selectedClipId, setSelectedClipId] = useState(null)
  const [draggedIdx, setDraggedIdx] = useState(null)
  const [dragOverIdx, setDragOverIdx] = useState(null)
  const [activeTransitionPopover, setActiveTransitionPopover] = useState(null)
  const timelineScrollRef = useRef(null)
  const popoverRef = useRef(null)

  const TRANSITION_OPTIONS = [
    { id: 'none', label: 'None (Cut)', icon: '✕', desc: 'Instant cut' },
    { id: 'fade', label: 'Fade', icon: '✨', desc: 'Smooth crossfade' },
    { id: 'slide', label: 'Slide', icon: '⇄', desc: 'Slide push' },
    { id: 'zoom', label: 'Zoom', icon: '⤢', desc: 'Zoom dissolve' },
    { id: 'wipe', label: 'Wipe', icon: '⫸', desc: 'Curtain reveal wipe' },
    { id: 'flip', label: '3D Flip', icon: '↻', desc: 'Perspective card flip' },
    { id: 'neon', label: 'Neon Glow', icon: '⚡', desc: 'Cyber cyan & magenta glow', tag: 'Colorful' },
    { id: 'rainbow', label: 'Rainbow Prism', icon: '🌈', desc: 'Full spectrum color sweep', tag: 'Colorful' },
    { id: 'amber', label: 'Amber Flare', icon: '🔥', desc: 'Warm sunset fire flare', tag: 'Colorful' }
  ]

  // Close transition popover when clicking outside or scrolling
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setActiveTransitionPopover(null)
      }
    }
    const handleScroll = () => {
      setActiveTransitionPopover(null)
    }
    const scrollEl = timelineScrollRef.current
    if (activeTransitionPopover) {
      document.addEventListener('mousedown', handleOutsideClick)
      window.addEventListener('scroll', handleScroll, { passive: true })
      if (scrollEl) scrollEl.addEventListener('scroll', handleScroll, { passive: true })
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('scroll', handleScroll)
      if (scrollEl) scrollEl.removeEventListener('scroll', handleScroll)
    }
  }, [activeTransitionPopover])

  // Resolve currently selected clip (only when explicitly selected by user)
  const selectedClip = selectedClipId ? (items.find((c) => String(c._id) === String(selectedClipId)) || null) : null
  const selectedDuration = Number(selectedClip?.duration) || Number(defaultDuration) || 5

  // Auto-scroll timeline to active slide when it changes
  useEffect(() => {
    const track = timelineScrollRef.current
    if (track && resolvedIndex >= 0) {
      const activeElement = track.querySelector(`[data-clip-index="${resolvedIndex}"]`)
      if (activeElement) {
        const clip = activeElement.getBoundingClientRect()
        const viewport = track.getBoundingClientRect()
        if (clip.left < viewport.left || clip.right > viewport.right) {
          track.scrollBy({ left: clip.left - viewport.left - (viewport.width - clip.width) / 2, behavior: 'smooth' })
        }
      }
    }
  }, [resolvedIndex])

  // Drag and drop handlers
  const handleDragStart = (e, index) => {
    setDraggedIdx(index)
    e.dataTransfer.effectAllowed = 'move'
    try {
      e.dataTransfer.setData('text/plain', String(index))
    } catch (_) {}
  }

  const handleDragOver = (e, index) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    if (dragOverIdx !== index) {
      setDragOverIdx(index)
    }
  }

  const handleDragLeave = () => {
    setDragOverIdx(null)
  }

  const handleDrop = (e, targetIndex) => {
    e.preventDefault()
    e.stopPropagation()

    if (draggedIdx === null || draggedIdx === targetIndex) {
      setDraggedIdx(null)
      setDragOverIdx(null)
      return
    }

    const updated = [...items]
    const [moved] = updated.splice(draggedIdx, 1)
    const finalTarget = typeof targetIndex === 'number' ? targetIndex : updated.length
    updated.splice(finalTarget, 0, moved)

    setDraggedIdx(null)
    setDragOverIdx(null)
    if (onReorder) {
      onReorder(updated)
    }
  }

  const handleDragEnd = () => {
    setDraggedIdx(null)
    setDragOverIdx(null)
  }

  return (
    <div className="w-full min-w-0 font-['Uber_Move_Text']">
      {/* Empty State */}
      {items.length === 0 ? (
        <div className="p-4 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-neutral-100 text-black flex items-center justify-center mb-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <h4 className="text-sm font-bold text-black mb-0.5 font-['Uber_Move']">Empty Timeline</h4>
        </div>
      ) : (
        <div className="space-y-2">
          {selectedClip && (
            <section aria-label="Selected clip controls"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2">
              {isVideoMedia(selectedClip) ? (
                <span className="text-xs text-neutral-600">
                  Duration: {Number(selectedClip.duration) > 0 ? `${selectedClip.duration}s` : 'Auto'}
                </span>
              ) : (
                <div role="group" aria-label="Clip duration" className="inline-flex items-center gap-1 text-xs">
                  <span className="text-neutral-600">Duration</span>
                  <button
                    type="button"
                    aria-label="Decrease duration by one second"
                    disabled={selectedDuration <= 1}
                    onClick={() => onUpdateDuration?.(selectedClip._id, Math.max(1, selectedDuration - 1), selectedClip.content_title)}
                    className="h-9 w-9 rounded border border-neutral-200 bg-white text-black hover:bg-neutral-100 disabled:opacity-50"
                  >
                    −
                  </button>
                  <span className="min-w-8 text-center tabular-nums">{selectedDuration}s</span>
                  <button
                    type="button"
                    aria-label="Increase duration by one second"
                    onClick={() => onUpdateDuration?.(selectedClip._id, selectedDuration + 1, selectedClip.content_title)}
                    className="h-9 w-9 rounded border border-neutral-200 bg-white text-black hover:bg-neutral-100"
                  >
                    +
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  onRemoveItem?.(selectedClip._id, selectedClip.content_title)
                  setSelectedClipId(null)
                }}
                className="inline-grid h-9 w-9 shrink-0 place-items-center rounded border border-neutral-200 text-red-600 hover:bg-red-50"
                aria-label="Delete selected clip"
                title="Delete selected clip"
              >
                <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </section>
          )}

          <div className="flex w-full min-w-0">
            {/* Horizontal Timeline Track Container */}
            <div
              ref={timelineScrollRef}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'copy'
              }}
              onDrop={(e) => {
                // If dropped on track background outside specific clips, append to end
                if (e.target === e.currentTarget || e.target.classList?.contains('min-w-full')) {
                  handleDrop(e, items.length)
                }
              }}
              className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain pb-2 pt-1 scrollbar-thin scrollbar-thumb-neutral-300 scrollbar-track-neutral-100"
            >
              <div className="inline-flex items-center min-w-full py-2">
                {/* Beginning Insertion Button (+ before index 0) */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    e.dataTransfer.dropEffect = 'copy'
                    setDragOverIdx('insert-0')
                  }}
                  onDragLeave={() => setDragOverIdx(null)}
                  onDrop={(e) => {
                    e.stopPropagation()
                    handleDrop(e, 0)
                  }}
                  className="relative group shrink-0 flex items-center justify-center px-1"
                >
                  <button
                    type="button"
                    onClick={() => onInsertAt && onInsertAt(0)}
                    className={`w-9 h-9 sm:w-7 sm:h-7 rounded-full border-2 border-dashed transition-all flex items-center justify-center shadow-2xs cursor-pointer z-10 ${
                      dragOverIdx === 'insert-0'
                        ? 'border-black bg-black text-white scale-125'
                        : 'border-neutral-300 group-hover:border-black bg-white group-hover:bg-black text-neutral-400 group-hover:text-white hover:scale-110'
                    }`}
                    title="Insert content at beginning of timeline"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>

                {/* Sequence of Clips with In-Between '+' Insert Buttons */}
                {items.map((clip, index) => {
                  const isSelected = selectedClip && String(clip._id) === String(selectedClip._id)
                  const isResolved = index === resolvedIndex
                  const isDragOver = dragOverIdx === index
                  const isDragging = draggedIdx === index
                  const isVideo = isVideoMedia(clip)

                  return (
                    <React.Fragment key={clip._id || index}>
                      {/* Timeline Clip Card - Only keep the content */}
                      <button
                        type="button"
                        aria-pressed={Boolean(isSelected)}
                        data-clip-index={index}
                        draggable={true}
                        onDragStart={(e) => handleDragStart(e, index)}
                        onDragOver={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleDragOver(e, index)
                        }}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => {
                          e.stopPropagation()
                          handleDrop(e, index)
                        }}
                        onDragEnd={handleDragEnd}
                        onClick={() => {
                          const nextId = selectedClipId === clip._id ? null : clip._id
                          setSelectedClipId(nextId)
                          if (onSelectSlide) {
                            onSelectSlide(index, clip._id)
                          }
                        }}
                        className={`relative shrink-0 w-28 h-[76px] sm:w-40 sm:h-28 rounded-xl border-2 transition-all duration-200 select-none cursor-pointer overflow-hidden shadow-2xs bg-black ${
                          isSelected
                            ? 'ring-3 ring-black border-black shadow-md scale-102 z-10'
                            : isResolved
                              ? 'ring-2 ring-emerald-500 border-emerald-500'
                              : 'border-neutral-200 hover:border-neutral-400'
                        } ${
                          isDragOver ? 'border-dashed border-black scale-105 ring-4 ring-black/20' : ''
                        } ${isDragging ? 'opacity-40' : ''}`}
                        title={clip.content_title || `Clip #${index + 1}`}
                      >
                        {/* Pure Content Only */}
                        {isVideo && !clip.thumbnail_url ? (
                          <div className="w-full h-full relative flex items-center justify-center bg-black pointer-events-none">
                            <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
                              <div className="w-7 h-7 rounded-full bg-white/90 text-black flex items-center justify-center shadow-xs text-xs">
                                ▶
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full h-full relative flex items-center justify-center bg-black pointer-events-none">
                            <LoadingMedia
                              src={getMediaThumbnailUrl(clip)}
                              alt=""
                              loading="eager"
                              decoding="async"
                              className="w-full h-full object-cover pointer-events-none"
                              draggable={false}
                              onError={(e) => {
                                e.target.style.display = 'none'
                              }}
                            />
                            {isVideo && (
                              <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
                                <div className="w-7 h-7 rounded-full bg-white/90 text-black flex items-center justify-center shadow-xs text-xs">
                                  ▶
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-black/75 px-1.5 py-0.5 text-[10px] text-white pointer-events-none">
                          <span className="min-w-0 flex-1 truncate">{clip.content_title || `Clip ${index + 1}`}</span>
                          <span className="shrink-0 font-mono">{Number(clip.duration) || Number(defaultDuration) || 5}s</span>
                        </div>
                      </button>

                      {/* IN-BETWEEN TRANSITION & INSERT ZONE */}
                      {(() => {
                        const hasNext = index < items.length - 1
                        const nextClip = hasNext ? items[index + 1] : items[0]
                        const matchedTrans = nextClip ? (transitions || []).find(
                          (t) => String(t.left_content_id) === String(clip._id) && String(t.right_content_id) === String(nextClip._id)
                        ) : null
                        const activeTransId = matchedTrans ? matchedTrans.transition_id : 'none'
                        const isPopoverOpen = activeTransitionPopover && activeTransitionPopover.index === index

                        return (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              e.dataTransfer.dropEffect = 'copy'
                              setDragOverIdx(`insert-${index + 1}`)
                            }}
                            onDragLeave={() => setDragOverIdx(null)}
                            onDrop={(e) => {
                              e.stopPropagation()
                              handleDrop(e, index + 1)
                            }}
                            className="relative shrink-0 flex items-center justify-center px-1"
                          >
                            {/* Transition / Insert Button */}
                            {activeTransId !== 'none' ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (isPopoverOpen) {
                                    setActiveTransitionPopover(null)
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect()
                                    setActiveTransitionPopover({
                                      index,
                                      leftId: clip._id,
                                      rightId: nextClip._id,
                                      activeTransId,
                                      x: Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2)),
                                      y: rect.top,
                                      openUpwards: rect.top > 250
                                    })
                                  }
                                }}
                                className={`h-6 px-2.5 rounded-full border transition-all flex items-center gap-1 shadow-2xs cursor-pointer z-10 text-[10px] font-bold ${
                                  isPopoverOpen
                                    ? 'ring-2 ring-black/20 scale-105'
                                    : 'hover:scale-105'
                                } ${
                                  activeTransId === 'neon'
                                    ? 'bg-gradient-to-r from-cyan-600 to-pink-600 text-white border-cyan-300'
                                    : activeTransId === 'rainbow'
                                    ? 'bg-gradient-to-r from-violet-600 via-pink-600 to-amber-500 text-white border-pink-300'
                                    : activeTransId === 'amber'
                                    ? 'bg-gradient-to-r from-amber-600 to-rose-600 text-white border-amber-300'
                                    : 'bg-black text-white border-black hover:bg-neutral-800'
                                }`}
                                title={`Transition: ${activeTransId.toUpperCase()} (${hasNext ? 'Next Slide' : 'Loop to Start'}). Click to change.`}
                              >
                                {(() => {
                                  const opt = TRANSITION_OPTIONS.find((o) => o.id === activeTransId)
                                  return <span>{opt ? `${opt.icon} ${opt.label.split(' ')[0]}` : activeTransId}</span>
                                })()}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (isPopoverOpen) {
                                    setActiveTransitionPopover(null)
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect()
                                    setActiveTransitionPopover({
                                      index,
                                      leftId: clip._id,
                                      rightId: nextClip ? nextClip._id : null,
                                      activeTransId: 'none',
                                      x: Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2)),
                                      y: rect.top,
                                      openUpwards: rect.top > 250
                                    })
                                  }
                                }}
                                className={`w-6 h-6 rounded-full border-2 border-dashed transition-all flex items-center justify-center shadow-2xs cursor-pointer z-10 ${
                                  dragOverIdx === `insert-${index + 1}`
                                    ? 'border-black bg-black text-white scale-125'
                                    : isPopoverOpen
                                      ? 'border-black bg-black text-white'
                                      : 'border-neutral-300 hover:border-black bg-white hover:bg-black text-neutral-400 hover:text-white hover:scale-110'
                                }`}
                                title="Click to choose transition effect"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                                </svg>
                              </button>
                            )}
                          </div>
                        )
                      })()}
                    </React.Fragment>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Transition Selection Popover (Fixed, Never Clipped) */}
      {activeTransitionPopover && (
        <div
          ref={popoverRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${activeTransitionPopover.x}px`,
            top: activeTransitionPopover.openUpwards
              ? `${activeTransitionPopover.y - 8}px`
              : `${activeTransitionPopover.y + 30}px`,
            transform: activeTransitionPopover.openUpwards
              ? 'translate(-50%, -100%)'
              : 'translate(-50%, 0)',
            zIndex: 99999
          }}
          className="w-56 bg-white border border-neutral-300 rounded-2xl shadow-2xl p-2.5 font-['Uber_Move_Text'] animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-100">
            <div>
              <h5 className="text-xs font-bold text-black font-['Uber_Move']">Choose Transition</h5>
              <p className="text-[10px] text-neutral-500">Visual effect between slides</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTransitionPopover(null)}
              className="w-5 h-5 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-black text-xs font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1 max-h-72 overflow-y-auto pr-0.5">
            {TRANSITION_OPTIONS.map((opt) => {
              const isCurrent =
                activeTransitionPopover.activeTransId === opt.id ||
                (opt.id === 'none' &&
                  (!activeTransitionPopover.activeTransId ||
                    activeTransitionPopover.activeTransId === 'none'))
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (
                      onUpdateTransition &&
                      activeTransitionPopover.leftId &&
                      activeTransitionPopover.rightId
                    ) {
                      onUpdateTransition(
                        activeTransitionPopover.leftId,
                        activeTransitionPopover.rightId,
                        opt.id
                      )
                    }
                    setActiveTransitionPopover(null)
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${
                    isCurrent
                      ? 'bg-black text-white font-bold shadow-xs'
                      : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{opt.icon}</span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold leading-none">{opt.label}</p>
                        {opt.tag && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full font-extrabold uppercase tracking-wider bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-2xs">
                            {opt.tag}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[10px] mt-0.5 leading-none ${
                          isCurrent ? 'text-neutral-300' : 'text-neutral-400'
                        }`}
                      >
                        {opt.desc}
                      </p>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-xs text-emerald-400 font-mono font-bold">✓</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
