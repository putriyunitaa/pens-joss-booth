import { useEffect, useRef, useState } from 'react'

export default function CrossfadeImage({ src, alt, className = '' }) {
  const activeSourceRef = useRef(src)
  const [activeSource, setActiveSource] = useState(src)
  const [outgoingSource, setOutgoingSource] = useState(null)

  useEffect(() => {
    if (src === activeSourceRef.current) return undefined

    setOutgoingSource(activeSourceRef.current)
    activeSourceRef.current = src
    setActiveSource(src)
    const timer = window.setTimeout(() => setOutgoingSource(null), 220)
    return () => window.clearTimeout(timer)
  }, [src])

  return (
    <span className="crossfade-image-stack">
      {outgoingSource && <img className={`${className} crossfade-image-outgoing`} src={outgoingSource} alt="" aria-hidden="true" />}
      <img className={`${className} crossfade-image-incoming`} src={activeSource} alt={alt} key={activeSource} />
    </span>
  )
}
