import React, { useContext, useEffect, useState } from 'react'
import Inputtextbox from '../../components/inputtextbox/Inputtextbox'
import Uploadbutton from '../../components/uploadbutton/Uploadbutton'
import Submitbutton from '../../components/submitbutton/Submitbutton'
import { uploadMedia } from '../../serverRequests/resumableMediaUpload'
import { LoadingStateContext } from '../../Contexts/LoadingStateContext'
import Loadinpage from '../loadingpage/Loadinpage'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'

export default function Addcontentpage() {
  const { getCookie } = useContext(CookieContext)
  const { isLoading } = useContext(LoadingStateContext)
  const [contentTitle, setcontenttitle] = useState('')
  const [ContentDescription, setcontentdescription] = useState('')
  const [content, setcontent] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [duration, setDuration] = useState(5)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [canResume, setCanResume] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusText, setStatusText] = useState('')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const screenId = params.get('screen')
  const libraryPath = screenId ? `/contentlist?screen=${encodeURIComponent(screenId)}` : '/manage_contents'

  const isVideo = Boolean(content && (content.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(content.name)))

  useEffect(() => {
    if (!content) return
    const url = URL.createObjectURL(content)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [content])

  const HandleFile = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setcontent(file)
    setCanResume(false)
    setErrorMessage('')
    if (!contentTitle) setcontenttitle(file.name.replace(/\.[^/.]+$/, ''))
  }

  const HandleSubmit = (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!contentTitle.trim()) {
      setErrorMessage('Content Title is required.')
      return
    }
    if (!content) {
      setErrorMessage('Please choose or drop an image or video file to upload.')
      return
    }
    setIsSubmitting(true)
    setUploadProgress(0)
    setStatusText(screenId ? 'Uploading to the screen library...' : 'Uploading to your shared content library...')
    setErrorMessage('')

    let login_key = getCookie('login_key') || 'adminpassword'
    uploadMedia({
      loginKey: login_key,
      title: contentTitle.trim(),
      description: ContentDescription.trim(),
      file: content,
      screenId,
      onProgress: (percent) => {
        setUploadProgress(percent)
        if (percent < 99) setStatusText(`Uploading media (${percent}%)…`)
        else if (percent < 100) setStatusText('Processing upload…')
      },
    })
      .then(() => {
        setUploadProgress(100)
        setStatusText("Upload complete! Redirecting to content library...")
        setTimeout(() => {
          navigate(libraryPath)
        }, 600)
      })
      .catch((err) => {
        console.error("Upload error:", err)
        const msg = err?.message || "Upload failed. Supported formats: MP4, JPG, PNG, WEBP."
        setErrorMessage(msg)
        setCanResume(!err?.status || err.status >= 500 || err.status === 409)
        setStatusText('')
        setIsSubmitting(false)
        setUploadProgress(0)
      })
  }

  return (
    <>
      {isLoading ? (
        <Loadinpage />
      ) : (
        <form onSubmit={HandleSubmit} className='p-4 sm:p-6 md:p-8 max-w-2xl w-full mx-auto bg-white rounded-2xl shadow-xs border border-slate-200/80 my-2 sm:my-4 space-y-6'>
          <div>
            <h2 className='text-lg sm:text-xl font-bold text-slate-800 tracking-tight'>{screenId ? 'Upload to Screen Library' : 'Upload / Create Content'}</h2>
            <p className='text-xs text-slate-500 mt-1'>
              {screenId ? 'Uploads are saved to this screen library and the global library. Add the media to the timeline when you’re ready.'
                : 'Add an image or video to your shared content library, then import it into any mirror.'}
              {' '}Files up to 5,000 MB. To resume after a refresh, select the same file and use the same upload details.
            </p>
          </div>

          {errorMessage && (
            <div className='p-4 rounded-xl text-xs font-semibold bg-red-50 text-red-700 border border-red-200'>
              {errorMessage}
            </div>
          )}

          {statusText && (
            <div className='p-4 rounded-xl text-xs font-semibold bg-neutral-100 text-black border border-neutral-300 space-y-2'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='w-4 h-4 border-2 border-neutral-300 border-t-black rounded-full animate-spin'></div>
                  <span>{statusText}</span>
                </div>
                {isSubmitting && uploadProgress > 0 && (
                  <span className='font-mono font-bold text-black'>{uploadProgress}%</span>
                )}
              </div>
              {isSubmitting && (
                <div className='w-full bg-neutral-200 h-2 rounded-full overflow-hidden'>
                  <div
                    className='bg-black h-full rounded-full transition-all duration-200 ease-out'
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          <div className='space-y-4'>
            <Inputtextbox
              label='Content Title'
              description='Descriptive name for this media slide'
              placeholder='e.g., Summer Promotional Banner 2026'
              value={contentTitle}
              updatedata={setcontenttitle}
              required={true}
            />
            <Inputtextbox
              label='Content Description'
              description='Optional notes or scheduling details'
              placeholder='e.g., Featured on entrance display'
              value={ContentDescription}
              updatedata={setcontentdescription}
              required={false}
            />
          </div>

          {/* Duration Selector for Media */}
          <div>
            <label className='block text-xs font-bold text-black mb-1.5'>
              {isVideo ? 'Video Playback Duration' : 'Time to Stay on Screen'}
            </label>
            <div className='flex items-center gap-2'>
              <div className='inline-flex items-center gap-1.5 px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-medium'>
                <svg className='w-3.5 h-3.5 text-neutral-500' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' />
                </svg>
                <span className='text-neutral-500'>Time to stay:</span>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className='bg-transparent font-bold text-black outline-none cursor-pointer pr-1'
                >
                  <option value={2}>2s (Fast)</option>
                  <option value={3}>3s</option>
                  <option value={4}>4s</option>
                  <option value={5}>5s (Default)</option>
                  <option value={7}>7s</option>
                  <option value={8}>8s</option>
                  <option value={10}>10s</option>
                  <option value={15}>15s</option>
                  <option value={20}>20s</option>
                  <option value={30}>30s</option>
                  <option value={45}>45s</option>
                  <option value={60}>60s</option>
                  <option value={90}>90s</option>
                  <option value={120}>120s (2 min)</option>
                  <option value={180}>180s (3 min)</option>
                  <option value={300}>300s (5 min)</option>
                  {duration > 0 && ![2, 3, 4, 5, 7, 8, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300].includes(duration) && (
                    <option value={duration}>{duration}s (Video Length)</option>
                  )}
                </select>
              </div>
              <span className='text-[11px] text-neutral-400'>
                {isVideo
                  ? 'Auto-detected from video duration or customize playback time'
                  : 'Duration this slide stays on screen before advancing'}
              </span>
            </div>
          </div>

          {/* Upload Zone */}
          <div className='space-y-2 pt-2'>
            <label className='text-sm font-semibold text-slate-800'>
              Media File <span className='text-red-500 font-bold'>*</span>
            </label>
            <Uploadbutton label='Upload Media' update={HandleFile} accept='.jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.webm,.m4v,.avi,.mkv,image/*,video/*' />

            {previewUrl && (
              <div className='mt-3 p-3 bg-neutral-50 border border-neutral-200 rounded-xl space-y-3'>
                {isVideo ? (
                  <video
                    key={previewUrl}
                    src={previewUrl}
                    controls
                    playsInline
                    preload='metadata'
                    onLoadedMetadata={(event) => {
                      const { duration: videoDuration } = event.currentTarget
                      if (Number.isFinite(videoDuration) && videoDuration > 0) {
                        setDuration(Math.max(2, Math.round(videoDuration)))
                      }
                    }}
                    className='block w-full max-h-72 object-contain rounded-lg bg-black'
                  />
                ) : (
                  <img src={previewUrl} alt='Media preview' className='block w-full max-h-72 object-contain rounded-lg' />
                )}
                <div className='text-xs break-words'>
                  <p className='font-bold text-neutral-800'>{content.name}</p>
                  <p className='text-neutral-500'>{(content.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className='pt-6 border-t border-slate-100 flex items-center justify-end gap-3'>
            <button
              type='button'
              onClick={() => navigate(-1)}
              className='px-5 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition-colors cursor-pointer'
            >
              Cancel
            </button>
            <div className='w-48'>
              <Submitbutton
                text={isSubmitting ? (uploadProgress > 0 ? `Uploading (${uploadProgress}%)...` : 'Uploading...') : canResume ? 'Resume upload' : 'Save to Library'}
                disabled={!content || isSubmitting}
              />
            </div>
          </div>
        </form>
      )}

    </>
  )
}
