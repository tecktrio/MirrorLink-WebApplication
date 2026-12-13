import { useState } from 'react'
import './Skeleton.css'

export default function Skeleton({ width = '100%', height = '1em', label = 'Loading' }) {
  return <span className="ml-skeleton" role="status" aria-label={label} style={{ width, height }} />
}

export function SkeletonRows({ count = 3, label = 'Loading items' }) {
  return <div className="ml-skeleton-rows" role="status" aria-label={label}>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} aria-hidden="true">
        <Skeleton width={44} height={44} />
        <div><Skeleton width="55%" height={13} /><Skeleton width="80%" height={10} /></div>
      </div>
    ))}
  </div>
}

// Keep the original element's layout and resolve each thumbnail or embed independently.
export function LoadingMedia({ as: Tag = 'img', src, className = '', onLoad, onError, ...props }) {
  const [settled, setSettled] = useState(null)
  return <Tag {...props} src={src}
    className={src && settled !== src ? className + ' ml-media-pending' : className}
    onLoad={event => { setSettled(src); onLoad?.(event) }}
    onError={event => { setSettled(src); onError?.(event) }} />
}
