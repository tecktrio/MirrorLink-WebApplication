import Skeleton from '../../components/Skeleton'
import { useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ContentLibraryPicker from '../../components/ContentLibraryPicker/ContentLibraryPicker'
import { CookieContext } from '../../Contexts/CookieContext'
import { ADD_TO_SCREEN_LIBRARY, GET_AVAILABLE_CONTENTS_ON_SITE } from '../../serverRequests/ServerRequests'

export default function ScreenLibraryImport() {
  const { screenId } = useParams()
  const { getCookie } = useContext(CookieContext)
  const loginKey = getCookie('login_key')
  const navigate = useNavigate()
  const screenPath = `/contentlist?screen=${encodeURIComponent(screenId)}`
  const [screen, setScreen] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    GET_AVAILABLE_CONTENTS_ON_SITE(loginKey, screenId)
      .then(result => { if (active) setScreen({ id: screenId, name: result.mirror_name, items: result.screen_library || result.data || [] }) })
      .catch(err => { if (active) setError(err.message || 'Could not load the screen library.') })
    return () => { active = false }
  }, [loginKey, screenId])

  const addItems = async items => {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await ADD_TO_SCREEN_LIBRARY(loginKey, screenId, items.map(item => item.id))
      navigate(screenPath, { replace: true })
    } catch (err) {
      setError(err.message || 'Could not add the selected items.')
      setSaving(false)
    }
  }

  const ready = screen?.id === screenId
  return <div className="qr-workspace">
    {error && <p className="qr-error" role="alert">{error}</p>}
    {!ready && error ? <Link className="qr-button" to={screenPath}>Back to screen</Link> :
      <ContentLibraryPicker waitingForScreen={!ready} key={screenId} title="Add from Global Library"
      destination={ready ? screen.name : <Skeleton width={140} />} cancelPath={screenPath} loginKey={loginKey} busy={saving} onAdd={addItems}
      existingItems={ready ? screen.items.map(item => ({ id: item._id, kind: item.is_menu ? 'menu' : 'media' })) : []} />}
  </div>
}
