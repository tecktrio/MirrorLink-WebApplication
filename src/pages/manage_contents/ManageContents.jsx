import { SkeletonRows } from '../../components/Skeleton'
import React, { useCallback, useContext, useEffect, useState } from 'react'
import Addbutton from '../../components/addbutton/Addbutton'
import Listitem from '../../components/listitem/Listitem'
import ManageMenus from '../manage_menus/ManageMenus'
import { DELETE_CONTENT, GET_ALL_CONTENTS } from '../../serverRequests/ServerRequests'
import { CookieContext } from '../../Contexts/CookieContext'

export default function ManageContents() {
  const [contentlist, setContentlist] = useState([])
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [deletingSelected, setDeletingSelected] = useState(false)
  const { getCookie } = useContext(CookieContext)
  const loginKey = getCookie('login_key')

  const loadContents = useCallback(() => {
    setLoading(true)
    setLoadError('')
    GET_ALL_CONTENTS(loginKey)
      .then(({ data }) => setContentlist(data))
      .catch(() => setLoadError('Could not load the content library.'))
      .finally(() => setLoading(false))
  }, [loginKey])

  const deleteContent = (id) => {
    if (!window.confirm("Are you sure you want to delete this media item?")) return;
    let login_key = getCookie("login_key") || 'adminpassword'
    DELETE_CONTENT(login_key, id)
      .then(() => {
        setContentlist((prev) => prev.filter((c) => c._id !== id))
        setSelectedIds((prev) => prev.filter((itemId) => itemId !== id))
      })
      .catch((error) => {
        console.error("Error deleting content:", error)
      })
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    )
  }

  useEffect(() => {
    loadContents()
  }, [loadContents])

  const isVideo = c => ['mp4','mov','webm','m4v','avi','mkv'].includes((c.content_format || '').toLowerCase()) || (c.content_url || '').match(/\.(mp4|mov|webm|m4v)(\?|$)/i)
  const isImage = c => ['jpg','jpeg','png','webp','gif','bmp'].includes((c.content_format || '').toLowerCase()) || (c.content_url || '').match(/\.(jpg|jpeg|png|webp|gif|bmp)(\?|$)/i)
  const media = contentlist.filter(c => !c.is_menu)
  const visibleContents = media.filter(c => tab === 'all' || (tab === 'videos' ? isVideo(c) : isImage(c)))
    .filter(c => (c.content_title || '').toLowerCase().includes(query.trim().toLowerCase()))

  const visibleIds = visibleContents.map((c) => c._id).filter(Boolean)
  const selectedSet = new Set(selectedIds)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id))

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleIdSet = new Set(visibleIds)
      setSelectedIds((prev) => prev.filter((id) => !visibleIdSet.has(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    }
  }

  const deleteSelectedContents = async () => {
    if (selectedIds.length === 0 || deletingSelected) return
    const count = selectedIds.length
    if (!window.confirm(`Are you sure you want to delete ${count} selected media item${count === 1 ? '' : 's'}?`)) return

    setDeletingSelected(true)
    const login_key = getCookie('login_key') || 'adminpassword'
    const results = await Promise.allSettled(
      selectedIds.map((id) => DELETE_CONTENT(login_key, id).then(() => id))
    )
    const deleted = new Set(
      results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
    )
    if (deleted.size > 0) {
      setContentlist((prev) => prev.filter((c) => !deleted.has(c._id)))
      setSelectedIds((prev) => prev.filter((id) => !deleted.has(id)))
    }
    setDeletingSelected(false)
  }

  return (
    <div className='space-y-6'>
      {/* Top Header */}
      <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'>
        <div>
          <h2 className='text-xl font-bold text-black text-balance'>Manage Contents</h2>
          <p className='text-xs text-neutral-500 mt-1 text-pretty'>
            Manage your shared video, image, and menu library.
          </p>
        </div>
      </div>

      <div className='bg-white border rounded-2xl p-2 flex flex-wrap gap-2'>{[['all','All media'],['videos','Videos'],['images','Images'],['menus','Menus']].map(([id,label])=><button type='button' key={id} aria-pressed={tab === id} onClick={()=>{setTab(id);setQuery('')}} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab===id?'bg-black text-white':'hover:bg-neutral-100'}`}>{label}</button>)}</div>
      {tab === 'menus' ? <ManageMenus embedded /> : <>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='text-lg font-bold text-balance'>{tab === 'all' ? 'All media' : tab === 'videos' ? 'Videos' : 'Images'}</h3>
        <div className='flex flex-wrap items-center gap-2'>
          {selectedIds.length > 0 && (
            <>
              <span className='text-xs font-semibold text-neutral-600 px-2 tabular-nums'>
                {selectedIds.length} selected
              </span>
              <button
                type='button'
                onClick={() => setSelectedIds([])}
                disabled={deletingSelected}
                className='px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50'
              >
                Clear
              </button>
              <button
                type='button'
                onClick={deleteSelectedContents}
                disabled={deletingSelected}
                className='px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50'
              >
                {deletingSelected ? 'Deleting...' : `Delete selected (${selectedIds.length})`}
              </button>
            </>
          )}
          <Addbutton label={tab === 'videos' ? 'Upload Video' : 'Upload Content'} goto='/addcontent' className='justify-center' />
        </div>
      </div>
      <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${tab === 'all' ? 'media' : tab}...`} className='w-full bg-white border rounded-xl px-4 py-3'/>

      {/* List */}
      <div>
        {loading ? <SkeletonRows /> : loadError ? (
          <div className='flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4 text-sm' role='alert'>
            <p>{loadError}</p>
            <button type='button' className='rounded-lg border px-3 py-2 font-semibold' onClick={loadContents}>Try again</button>
          </div>
        ) : visibleContents.length === 0 ? (
          <div className='p-12 bg-white rounded-2xl border border-dashed border-neutral-300 text-center flex flex-col items-center justify-center'>
            <div className='size-12 rounded-xl bg-neutral-100 text-black flex items-center justify-center mb-3'>
              <svg className='size-6' aria-hidden='true' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' />
              </svg>
            </div>
            <h4 className='text-sm font-bold text-black mb-1 text-balance'>No Media Contents Found</h4>
            <p className='text-xs text-neutral-500 max-w-sm mb-4 text-pretty'>
              {media.length === 0 ? 'You have not uploaded any media files yet.' : 'No media matches the current view.'}
            </p>
            {media.length === 0 ? (
              <Addbutton label={tab === 'videos' ? 'Upload Video' : 'Upload Content'} goto='/addcontent' />
            ) : query ? (
              <button
                type='button'
                onClick={() => setQuery('')}
                className='rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50'
              >
                Clear search
              </button>
            ) : null}
          </div>
        ) : (
          <div className='bg-white rounded-2xl border border-neutral-200/90 shadow-2xs overflow-hidden'>
            {/* Google Drive Table Header */}
            <div className='flex items-center justify-between py-2.5 px-3 sm:px-4 border-b border-neutral-200/90 bg-neutral-50/70 text-[11px] font-bold text-neutral-500 uppercase select-none'>
              <div className='flex items-center gap-3 flex-1'>
                <input
                  type='checkbox'
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllVisible}
                  aria-label='Select all visible media'
                  className='size-4 rounded border-neutral-300 text-black focus:ring-black cursor-pointer shrink-0'
                />
                <div className='flex items-center gap-1.5'>
                  <span>Media Name</span>
                  <svg className='size-3.5 text-neutral-400' aria-hidden='true' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M19 9l-7 7-7-7' />
                  </svg>
                </div>
              </div>
              <div className='hidden md:block w-28'>
                <span>Owner</span>
              </div>
              <div className='hidden sm:block w-32'>
                <span>Type</span>
              </div>
              <div className='w-20 text-right'>
                <span>Actions</span>
              </div>
            </div>

            {/* Google Drive Table Rows */}
            <div className='divide-y divide-neutral-100'>
              {visibleContents.map((data, key) => {
                return (
                  <Listitem
                    key={data._id || key}
                    title={data.content_title}
                    description={data.content_description || 'Shared library media'}
                    imageUrl={data.thumbnail_url || data.preview_url || data.content_url}
                    contentFormat={data.content_format}
                    owner="me"
                    dateModified={data.content_format?.toUpperCase() || '—'}
                    onDelete={() => deleteContent(data._id)}
                    badge={data.content_format?.toUpperCase() || 'MEDIA'}
                    selectable
                    selected={selectedSet.has(data._id)}
                    onToggleSelect={() => toggleSelect(data._id)}
                  />
                )
              })}
            </div>
          </div>
        )}
      </div>
      </>}
    </div>
  )
}
