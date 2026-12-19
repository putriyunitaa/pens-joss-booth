import { useCallback, useEffect, useRef, useState } from 'react'
import QRCard from './QRCard.jsx'
import { usePhotoUpload } from '../hooks/usePhotoUpload.js'
import { FRAMES } from '../config/frames.js'
import { composeStrip, exportJpeg } from '../utils/canvasHelper.js'
import AnimatedHeading from './ui/AnimatedHeading.jsx'
import Confetti from './ui/Confetti.jsx'
import PressableButton from './ui/PressableButton.jsx'
import SelectCard from './ui/SelectCard.jsx'

function hasSameShots(first, second) {
  return first.length === second.length && first.every((shot, index) => shot === second[index])
}

export default function ResultView({
  shots,
  frameId,
  onFrameChange,
  layoutId,
  filterId,
  filters,
  onFilterChange,
  mirrorResult,
  onMirrorChange,
  onRetake,
  onHome,
  confirmExit,
  onCancelExit,
  onConfirmExit,
  onDownloaded,
  onResultReady,
  IconComponent: Icon,
  ConfirmExitComponent: ConfirmExit,
}) {
  const [imageUrl, setImageUrl] = useState('')
  const [blob, setBlob] = useState(null)
  const [error, setError] = useState('')
  const [isComposing, setIsComposing] = useState(true)
  const [previewFading, setPreviewFading] = useState(false)
  const [uploadAfter, setUploadAfter] = useState(0)
  const downloadUrlRef = useRef(null)
  const previewUrlRef = useRef('')
  const imageUrlsRef = useRef(new Set())
  const revokeTimersRef = useRef(new Set())
  const compositeCacheRef = useRef(new Map())
  const frame = FRAMES.find((item) => item.id === frameId) || FRAMES[0]
  const upload = usePhotoUpload(confirmExit || isComposing ? null : blob, uploadAfter)

  const beginAppearanceChange = useCallback((update) => {
    if (confirmExit) return
    setUploadAfter(Date.now() + 1500)
    setIsComposing(true)
    setBlob(null)
    setError('')
    update()
  }, [confirmExit])

  useEffect(() => {
    let active = true
    let fadeFrame = 0

    async function createResult() {
      try {
        const cacheKey = `${frameId}|${filterId}|${mirrorResult}`
        const cache = compositeCacheRef.current
        let entry = cache.get(cacheKey)
        let canvas

        if (entry && entry.layoutId === layoutId && hasSameShots(entry.shots, shots)) {
          cache.delete(cacheKey)
          cache.set(cacheKey, entry)
          canvas = entry.canvas
        } else {
          canvas = await composeStrip({ shots, layoutId, frameId, filterId, mirror: mirrorResult })
          if (!active) return
          entry = { canvas, layoutId, shots: [...shots] }
          cache.delete(cacheKey)
          cache.set(cacheKey, entry)
          while (cache.size > 4) cache.delete(cache.keys().next().value)
        }

        const resultBlob = await exportJpeg(canvas)
        if (!active) return

        const nextUrl = URL.createObjectURL(resultBlob)
        imageUrlsRef.current.add(nextUrl)
        const previousUrl = previewUrlRef.current
        previewUrlRef.current = nextUrl
        setImageUrl(nextUrl)
        setBlob(resultBlob)
        setIsComposing(false)
        setPreviewFading(true)
        fadeFrame = window.requestAnimationFrame(() => {
          fadeFrame = 0
          if (active) setPreviewFading(false)
        })

        if (previousUrl) {
          const timer = window.setTimeout(() => {
            URL.revokeObjectURL(previousUrl)
            imageUrlsRef.current.delete(previousUrl)
            revokeTimersRef.current.delete(timer)
          }, 250)
          revokeTimersRef.current.add(timer)
        }
      } catch (resultError) {
        if (active) {
          setBlob(null)
          setIsComposing(false)
          setError(`Hasil foto gagal dibuat: ${resultError.message}`)
        }
      }
    }

    createResult()
    return () => {
      active = false
      if (fadeFrame) window.cancelAnimationFrame(fadeFrame)
    }
  }, [filterId, frameId, layoutId, mirrorResult, shots])

  useEffect(() => {
    if (!blob || isComposing) return
    onResultReady?.({ blob, frameName: frame.name, layoutId, createdAt: Date.now() })
  }, [blob, frame.name, isComposing, layoutId, onResultReady])

  useEffect(() => () => {
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current)
    revokeTimersRef.current.forEach((timer) => window.clearTimeout(timer))
    imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    revokeTimersRef.current.clear()
    imageUrlsRef.current.clear()
    compositeCacheRef.current.clear()
  }, [])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.repeat || event.key.toLowerCase() !== 'm' || confirmExit) return
      if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      beginAppearanceChange(() => onMirrorChange((current) => !current))
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [beginAppearanceChange, confirmExit, onMirrorChange])

  const download = () => {
    if (!blob || isComposing) return
    const now = new Date()
    const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current)
    const url = URL.createObjectURL(blob)
    downloadUrlRef.current = url
    const link = document.createElement('a')
    link.href = url
    link.download = `photobooth-${date}.jpg`
    link.click()
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
      if (downloadUrlRef.current === url) downloadUrlRef.current = null
    }, 1000)
    onDownloaded()
    if (confirmExit) onCancelExit()
  }

  const qrStatus = error ? 'error' : isComposing || !blob ? 'uploading' : upload.status
  const qrUrl = isComposing || !blob ? null : upload.url

  return (
    <main className="result page-enter">
      <Confetti />
      <section className="result-preview" aria-label="Pratinjau hasil foto" style={{ '--frame-bg': frame.bg, '--frame-accent': frame.accent }}>
        <div className="result-orbit-outer" aria-hidden="true" />
        <div className="result-orbit" aria-hidden="true" />
        <span className="result-sparkle result-sparkle-a" aria-hidden="true">✦</span>
        <span className="result-sparkle result-sparkle-b" aria-hidden="true">✦</span>
        <span className="result-badge-float" aria-hidden="true"><Icon name="camera" size={16} /></span>
        <div className="result-photo-stage">
          <div className="result-photo-float">
            <div className={`result-photo-wrap ${isComposing ? 'is-composing' : ''}`}>
              {imageUrl
                ? <img className={`result-photo-image ${previewFading ? 'is-fading' : ''}`} src={imageUrl} alt="Hasil photo strip" />
                : <div className="result-loading">Menyiapkan hasil...</div>}
              {isComposing && imageUrl && <span className="result-preparing" role="status">Menyiapkan…</span>}
            </div>
          </div>
          <div className="result-photo-shadow" aria-hidden="true" />
        </div>
      </section>
      <section className="result-message">
        <div className="result-main-col">
          <span className="result-kicker">SESI SELESAI</span>
          <AnimatedHeading text="Ini dia hasilnya!" />
          <p>Simpan kenangannya. Jangan lupa ajak temanmu!</p>
          <div className="result-actions">
            <PressableButton className="button button-primary button-large" onClick={download} disabled={!blob || isComposing}><Icon name="download" /> {blob && !isComposing ? 'Download' : 'Menyiapkan foto...'}</PressableButton>
            <button className="button button-outline" onClick={onRetake}>Foto Ulang</button><kbd className="result-key">R</kbd>
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
          {blob && !isComposing && <p className="file-hint"><Icon name="check" size={16} /> JPEG siap diunduh · {(blob.size / 1024).toFixed(0)} KB</p>}
          <section className="result-appearance-panel" aria-label="Atur tampilan">
            <h2>Atur tampilan</h2>
            <div className="result-appearance-row result-theme-row">
              <div className="result-appearance-row-heading"><b>Ganti tema</b></div>
              <div className="result-theme-options">
                {FRAMES.map((item) => {
                  const artwork = item.artwork?.[layoutId]
                  return <SelectCard key={item.id} className="theme-option result-theme-option" selected={frameId === item.id} onClick={() => frameId !== item.id && beginAppearanceChange(() => onFrameChange(item.id))}>
                    <span className={`theme-art theme-${item.id}`} style={{ '--theme-bg': item.bg, '--theme-accent': item.accent, backgroundImage: artwork?.preview ? `url("${artwork.preview}")` : undefined }}><i /><i /><i />{frameId === item.id && <b><Icon name="check" size={13} /></b>}</span>
                    <span className="result-theme-name">{item.name}</span>
                  </SelectCard>
                })}
              </div>
            </div>
            <div className="result-appearance-row">
              <div className="result-appearance-row-heading"><b>Filter</b></div>
              <div className="result-filter-options">
                {filters.map((filter) => <SelectCard key={filter.id} className="result-filter-option" selected={filterId === filter.id} onClick={() => filterId !== filter.id && beginAppearanceChange(() => onFilterChange(filter.id))} aria-label={`Pilih filter ${filter.label}`}>
                  <span className={`filter-avatar filter-${filter.id}`} style={{ filter: filter.css }}>P</span><span>{filter.label}</span>{filterId === filter.id && <Icon name="check" size={13} />}
                </SelectCard>)}
              </div>
            </div>
            <div className="result-appearance-row">
              <div className="result-appearance-row-heading"><b>Hasil foto</b><kbd className="appearance-key">M</kbd></div>
              <div className="setup-choice-row mirror-options result-mirror-options">
                <SelectCard className="setup-choice" selected={!mirrorResult} onClick={() => !mirrorResult || beginAppearanceChange(() => onMirrorChange(false))}><span><b>Normal</b><small>Teks terbaca</small></span>{!mirrorResult && <Icon name="check" size={15} />}</SelectCard>
                <SelectCard className="setup-choice" selected={mirrorResult} onClick={() => mirrorResult || beginAppearanceChange(() => onMirrorChange(true))}><span><b>Cermin</b><small>Seperti selfie</small></span>{mirrorResult && <Icon name="check" size={15} />}</SelectCard>
              </div>
            </div>
          </section>
        </div>
        <section className="result-share" aria-label="Simpan foto dengan QR">
          <QRCard status={qrStatus} url={qrUrl} onRetry={upload.retry} />
          <p className="privacy-note"><Icon name="lock" size={15} /> Foto disimpan sementara untuk QR dan akan dihapus setelah acara.</p>
        </section>
      </section>
      <div className="result-reset"><span>◷ &nbsp;Kembali otomatis dalam 60 detik</span><button onClick={onHome}>Selesai</button></div>
      {confirmExit && <ConfirmExit onDownload={download} onCancel={onCancelExit} onConfirm={onConfirmExit} downloadDisabled={!blob || isComposing} />}
    </main>
  )
}
