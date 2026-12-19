import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CameraBooth from './components/CameraBooth.jsx'
import ResultView from './components/ResultView.jsx'
import AnimatedHeading from './components/ui/AnimatedHeading.jsx'
import CrossfadeImage from './components/ui/CrossfadeImage.jsx'
import PressableButton from './components/ui/PressableButton.jsx'
import SelectCard from './components/ui/SelectCard.jsx'
import ScreenTransition from './components/ui/ScreenTransition.jsx'
import transitionScreen from './components/ui/transitionScreen.js'
import useButtonFeedback from './components/ui/useButtonFeedback.js'
import useReducedMotion from './components/ui/useReducedMotion.js'
import { FRAMES } from './config/frames.js'
import { BOOTH } from './config/booth.js'
import { composePhotoStrip } from './utils/canvasHelper.js'
import './App.css'
import './styles/motion.css'

const FILTERS = [
  { id: 'normal', label: 'Normal', css: 'none' },
  { id: 'bright', label: 'Glow', css: 'brightness(1.15) contrast(1.05) saturate(1.1)' },
  { id: 'bw', label: 'Hitam putih', css: 'grayscale(1) contrast(1.1)' },
  { id: 'warm', label: 'Vintage', css: 'sepia(0.35) saturate(1.2) contrast(1.05) brightness(1.05)' },
]

const PREVIEW_PEOPLE = [
  { skin: '#eac09a', shirt: '#df7657' },
  { skin: '#dba77f', shirt: '#4b85a8' },
  { skin: '#f0cba6', shirt: '#d38c48' },
]

function Icon({ name, size = 20 }) {
  const paths = {
    camera: <><path d="M14 4 16 7h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l2-3z" /><circle cx="12" cy="13" r="3.5" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    back: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    volume: <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></>,
    volumeX: <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="m16 9 5 6M21 9l-5 6" /></>,
    alert: <><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function Header({ screen, onHome, onFullscreen, muted, onToggleMuted, operatorOpen, theme, onToggleTheme }) {
  const step = screen === 'setup' ? '01' : screen === 'capture' ? '02' : '03'
  const progress = screen === 'setup' ? .34 : screen === 'capture' ? .67 : 1
  return (
    <header className="topbar">
      <button className="brand" type="button" onClick={onHome} aria-label="Kembali ke beranda">
        <span className="brand-mark"><img src="/pens-logo.png" alt="" /></span>
        {screen === 'landing'
          ? <span className="brand-title">PENS JOSS<small>PHOTOBOOTH</small></span>
          : <span className="brand-title">PENS JOSS!<small>PHOTOBOOTH</small></span>}
      </button>
      {screen !== 'landing' && <nav className="header-steps" style={{ '--step-progress': progress }} aria-label="Langkah photobooth">{operatorOpen ? <b>PANEL INTERNAL &nbsp; / &nbsp; OPERATOR</b> : <><span className={step === '01' ? 'active' : ''}>01 &nbsp;ATUR FOTO</span><i>/</i><span className={step === '02' ? 'active' : ''}>02 &nbsp;POSE</span><i>/</i><span className={step === '03' ? 'active' : ''}>03 &nbsp;SIMPAN</span></>}</nav>}
      <div className="topbar-right">
        <button className="icon-button theme-button" onClick={onToggleTheme} aria-label={`Aktifkan tema ${theme === 'dark' ? 'terang' : 'gelap'}`} title={`Tema ${theme === 'dark' ? 'terang' : 'gelap'}`}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
        <button className="icon-button fullscreen-button" onClick={onFullscreen} aria-label="Aktifkan layar penuh" title="Layar penuh (F)"><Icon name="expand" /></button>
        <button className="shortcut-button" onClick={onFullscreen} aria-label="Layar penuh (F)">F</button>
        <button className="icon-button sound-button" onClick={onToggleMuted} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} title={muted ? 'Suara mati' : 'Suara aktif'}><span className="icon-swap" key={muted ? 'muted' : 'sound'}><Icon name={muted ? 'volumeX' : 'volume'} /></span></button>
      </div>
    </header>
  )
}

function ConfirmExit({ onDownload, onCancel, onConfirm, downloadDisabled }) {
  return createPortal(
    <div className="unsaved-exit-backdrop">
      <section className="unsaved-exit-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="unsaved-exit-kicker"><span><Icon name="alert" size={18} /></span> SESI SELESAI &nbsp;/&nbsp; BELUM DISIMPAN</div>
        <AnimatedHeading as="h2" id="confirm-title" text="Simpan foto sebelum keluar?" />
        <p>Photo strip-mu belum disimpan. Setelah keluar, kamu tidak bisa menyimpan foto dari sesi ini.</p>
        <div className="unsaved-exit-actions">
          <PressableButton className="button button-primary" onClick={onDownload} disabled={downloadDisabled}><Icon name="download" /> Unduh Foto</PressableButton>
          <button className="button button-outline" onClick={onConfirm}>Keluar tanpa menyimpan</button>
        </div>
        <button className="unsaved-exit-back" onClick={onCancel}><Icon name="back" size={17} /> Kembali ke hasil</button>
      </section>
    </div>,
    document.body,
  )
}

function Landing({ onStart }) {
  const [frameIndex, setFrameIndex] = useState(0)
  const [framePreviews, setFramePreviews] = useState({})
  const [previewErrors, setPreviewErrors] = useState({})
  const [attractMode, setAttractMode] = useState(false)
  const [promptIndex, setPromptIndex] = useState(0)
  const reducedMotion = useReducedMotion()
  const currentFrame = FRAMES[frameIndex] || FRAMES[0]
  const currentPreview = framePreviews[currentFrame.id]
  const currentPreviewError = previewErrors[currentFrame.id]

  useEffect(() => {
    let idleTimer
    let attractTimer
    const stopAttract = () => {
      window.clearTimeout(idleTimer)
      window.clearInterval(attractTimer)
      setAttractMode(false)
      setPromptIndex(0)
      idleTimer = window.setTimeout(() => {
        setAttractMode(true)
        setFrameIndex((index) => (index + 1) % FRAMES.length)
        attractTimer = window.setInterval(() => {
          setFrameIndex((index) => (index + 1) % FRAMES.length)
          setPromptIndex((index) => (index + 1) % 3)
        }, 4000)
      }, 30_000)
    }

    const activityEvents = ['pointerdown', 'keydown', 'touchstart']
    activityEvents.forEach((event) => window.addEventListener(event, stopAttract, { passive: true }))
    stopAttract()
    return () => {
      window.clearTimeout(idleTimer)
      window.clearInterval(attractTimer)
      activityEvents.forEach((event) => window.removeEventListener(event, stopAttract))
    }
  }, [])

  useEffect(() => {
    let active = true
    if (currentPreview) return () => { active = false }

    async function createPreview() {
      try {
        const url = await createArtworkPreview(currentFrame, 'strip-4')
        if (active) {
          setFramePreviews((previews) => ({ ...previews, [currentFrame.id]: url }))
          setPreviewErrors((errors) => {
            const next = { ...errors }
            delete next[currentFrame.id]
            return next
          })
        }
      } catch (previewError) {
        if (active) {
          console.error(`Pratinjau ${currentFrame.name} gagal dibuat:`, previewError)
          setPreviewErrors((errors) => ({ ...errors, [currentFrame.id]: previewError.message }))
        }
      }
    }

    createPreview()
    return () => { active = false }
  }, [currentFrame, currentPreview])

  function moveParallax(event) {
    if (reducedMotion || event.pointerType === 'touch') return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = Math.max(-12, Math.min(12, (event.clientX - bounds.left - bounds.width / 2) / bounds.width * 24))
    const y = Math.max(-12, Math.min(12, (event.clientY - bounds.top - bounds.height / 2) / bounds.height * 24))
    event.currentTarget.style.setProperty('--pointer-x', `${x}px`)
    event.currentTarget.style.setProperty('--pointer-y', `${y}px`)
  }

  function resetParallax(event) {
    event.currentTarget.style.setProperty('--pointer-x', '0px')
    event.currentTarget.style.setProperty('--pointer-y', '0px')
  }

  const attractPrompts = ['Yuk foto dulu!', 'Gratis, loh!', 'PENS JOSS!']

  return (
    <main className="landing page-enter">
      <div className="landing-copy">
        <span className="hero-badge">GRATIS <i /> LANGSUNG JADI <i /> 1–2 MENIT</span>
        <AnimatedHeading className="landing-title" lines={['Abadikan', 'Momenmu,', 'PENS JOSS!']} highlightLine={2} />
        <p className="landing-description">Pose bareng teman, pilih frame, dan<br className="desktop-break" /> bawa pulang photo strip-mu.</p>
        <div className="start-row">
          <PressableButton className="button button-primary button-large" onClick={onStart}><Icon name="camera" size={21} /> Mulai Foto</PressableButton>
          <kbd className="space-key">SPACE</kbd>
        </div>
        <p className="start-hint" aria-live="polite">{attractMode ? attractPrompts[promptIndex] : 'Tekan SPASI atau klik tombol untuk mulai.'}</p>
        <div className="process-row">
          <span><Icon name="grid" size={17} /> <b>1</b> Pilih frame</span><i />
          <span><Icon name="camera" size={17} /> <b>2</b> Pose 4×</span><i />
          <span><Icon name="download" size={17} /> <b>3</b> Download foto</span>
        </div>
      </div>
      <div className="landing-art" aria-label="Contoh photo strip PENS JOSS" onPointerMove={moveParallax} onPointerLeave={resetParallax}>
        <div className="orbit orbit-outer" /><div className="orbit orbit-inner" />
        <svg className="hero-trajectory" viewBox="0 0 900 600" preserveAspectRatio="none" aria-hidden="true"><path d="M5 492 C230 485 322 568 487 470 S720 215 897 125" /></svg>
        <div className="orbit-glow" />
        <span className="landing-sparkle landing-sparkle-a" aria-hidden="true">✦</span>
        <span className="landing-sparkle landing-sparkle-b" aria-hidden="true">✦</span>
        <div className="float-icon float-hash">#</div><div className="float-icon float-spark">✧</div>
        <div className="float-icon float-bolt">ϟ</div><div className="float-icon float-camera"><Icon name="camera" size={18} /></div>
        <div className="landing-photo-stage">
          <div className="landing-frame-entry">
            <div className="landing-frame-float">
              <div className="landing-photo-card">
                <CrossfadeImage className="landing-frame-image" src={currentPreview || currentFrame.artwork['strip-4'].preview} alt={`Contoh ${currentFrame.name} dengan foto`} />
              </div>
            </div>
          </div>
          <div className="landing-photo-shadow" aria-hidden="true" />
        </div>
        {currentPreviewError && <p className="landing-preview-error" role="status">Pratinjau {currentFrame.name} gagal dimuat: {currentPreviewError}</p>}
      </div>
    </main>
  )
}

function createSamplePhoto(width, height, index) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = Math.round(canvas.width * height / width)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Browser tidak dapat membuat contoh foto.')

  const colors = [
    { sky: '#8ec7df', horizon: '#f4d4a3', hill: '#587d66' },
    { sky: '#94bdcf', horizon: '#e8b88b', hill: '#536c75' },
    { sky: '#b3d4d7', horizon: '#f2cc98', hill: '#687d53' },
    { sky: '#89b6c8', horizon: '#ecc99f', hill: '#6f8061' },
  ][index % 4]
  const background = ctx.createLinearGradient(0, 0, 0, canvas.height)
  background.addColorStop(0, colors.sky)
  background.addColorStop(0.62, colors.horizon)
  background.addColorStop(1, colors.hill)
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'rgba(255, 232, 174, .8)'
  ctx.beginPath()
  ctx.arc(canvas.width * 0.78, canvas.height * 0.24, canvas.width * 0.075, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = colors.hill
  ctx.beginPath()
  ctx.moveTo(0, canvas.height * 0.72)
  ctx.quadraticCurveTo(canvas.width * 0.27, canvas.height * 0.53, canvas.width * 0.52, canvas.height * 0.72)
  ctx.quadraticCurveTo(canvas.width * 0.76, canvas.height * 0.86, canvas.width, canvas.height * 0.61)
  ctx.lineTo(canvas.width, canvas.height)
  ctx.lineTo(0, canvas.height)
  ctx.fill()

  return canvas
}

async function loadPreviewPhoto(src) {
  const image = new Image()
  image.src = src
  try {
    await image.decode()
  } catch {
    throw new Error(`Foto contoh gagal dimuat: ${src}`)
  }
  return image
}

async function createArtworkPreview(frame, layoutId) {
  const artwork = frame.artwork?.[layoutId]
  if (!artwork) throw new Error(`Desain ${frame.name} tidak tersedia untuk layout ini.`)
  const shots = artwork.previewPhotos
    ? await Promise.all(artwork.previewPhotos.map(loadPreviewPhoto))
    : artwork.slots.map(([, , width, height], index) => createSamplePhoto(width, height, index))
  const canvas = await composePhotoStrip(shots, layoutId, frame.id)
  return canvas.toDataURL('image/jpeg', 0.92)
}

function Setup({ poses, setPoses, layoutId, setLayoutId, frameId, setFrameId, onBack, onContinue }) {
  const selectedFrame = FRAMES.find((frame) => frame.id === frameId) || FRAMES[0]
  const selectedArtwork = selectedFrame.artwork?.[layoutId]
  const [previewResult, setPreviewResult] = useState(null)
  const previewKey = `${frameId}:${layoutId}`
  const hasPreviewContent = selectedArtwork && (selectedArtwork.previewPeople !== false || selectedArtwork.previewPhotos?.length)
  const templatePreview = !hasPreviewContent ? '' : previewResult?.key === previewKey ? previewResult.url : ''
  const templatePreviewError = previewResult?.key === previewKey ? previewResult.error : ''

  useEffect(() => {
    let active = true
    if (!selectedArtwork || (selectedArtwork.previewPeople === false && !selectedArtwork.previewPhotos?.length)) return () => { active = false }

    async function createPreview() {
      try {
        const url = await createArtworkPreview(selectedFrame, layoutId)
        if (active) setPreviewResult({ key: previewKey, url, error: '' })
      } catch (previewError) {
        if (active) setPreviewResult({ key: previewKey, url: '', error: `Pratinjau frame gagal dibuat: ${previewError.message}` })
      }
    }

    createPreview()
    return () => { active = false }
  }, [frameId, layoutId, previewKey, selectedArtwork, selectedFrame])

  return (
    <main className="setup page-enter">
      <div className="section-heading">
        <AnimatedHeading text="Atur gaya fotomu." />
        <p>Pilih gaya favoritmu, lalu siap-siap pose!</p>
      </div>
      <div className="setup-grid">
        <section className="setup-options">
          <div className="setup-row" style={{ '--stagger-index': 0 }}>
            <h2>Berapa pose?</h2>
            <div className="setup-choice-row">{[3, 4].map((number) => <SelectCard key={number} className="setup-choice" selected={poses === number} onClick={() => { setPoses(number); setLayoutId(layoutId === 'grid-4' && number === 4 ? 'grid-4' : `strip-${number}`) }}>{number} Foto {poses === number && <Icon name="check" size={15} />}</SelectCard>)}</div>
          </div>
          <div className="setup-row" style={{ '--stagger-index': 1 }}>
            <h2>Bentuk</h2>
            <div className="setup-choice-row">
              <SelectCard className="setup-choice" selected={layoutId.startsWith('strip')} onClick={() => setLayoutId(`strip-${poses}`)}>Strip Vertikal {layoutId.startsWith('strip') && <Icon name="check" size={15} />}</SelectCard>
              <SelectCard className={`setup-choice ${poses === 3 ? 'disabled' : ''}`} selected={layoutId === 'grid-4'} disabled={poses === 3} onClick={() => poses === 4 && setLayoutId('grid-4')}>Grid 2×2 {layoutId === 'grid-4' && <Icon name="check" size={15} />}</SelectCard>
              {poses === 3 && <span className="setup-hint">Grid butuh 4 foto.</span>}
            </div>
          </div>
          <div className="setup-row" style={{ '--stagger-index': 2 }}>
            <h2>Tema frame</h2>
            <div className="theme-options">
              {FRAMES.map((frame) => {
                const artwork = frame.artwork?.[layoutId]
                const preview = artwork ? frameId === frame.id && templatePreview ? templatePreview : artwork.preview : undefined
                return <SelectCard key={frame.id} className="theme-option" selected={frameId === frame.id} onClick={() => setFrameId(frame.id)}>
                  <span className={`theme-art theme-${frame.id} ${artwork ? 'has-artwork' : ''}`} style={{ '--theme-bg': frame.bg, '--theme-accent': frame.accent, backgroundImage: preview ? `url("${preview}")` : undefined }}><i /><i /><i />{frameId === frame.id && <b><Icon name="check" size={13} /></b>}</span><span>{frame.name}</span>
                </SelectCard>
              })}
            </div>
          </div>
        </section>
        <aside className="setup-preview">
          <div className="setup-preview-head"><span>PRATINJAU LIVE</span><span>CONTOH FOTO</span></div>
          <div className="setup-preview-body"><div key={previewKey} className={`layout-preview ${layoutId.startsWith('grid') ? 'is-grid' : ''} ${selectedArtwork ? 'template-preview' : ''}`} style={{ '--frame-bg': selectedFrame.bg, '--frame-accent': selectedFrame.accent, width: selectedArtwork ? `${selectedArtwork.width / selectedArtwork.height * 280}px` : undefined, height: selectedArtwork ? '280px' : undefined, backgroundImage: selectedArtwork ? `url("${templatePreview || selectedArtwork.preview}")` : undefined }}>
            {Array.from({ length: poses }, (_, index) => <span key={index} className={`preview-slot sample-preview-${index + 1}`} />)}
            {selectedArtwork?.previewPeople !== false && selectedArtwork?.slots.map(([x, y, width, height], shotIndex) => <span key={`preview-shot-${shotIndex}`} className={`animated-photo-group photo-pose-${shotIndex % 3} ${selectedArtwork.slotShape === 'ellipse' ? 'is-ellipse' : ''}`} style={{ left: `${x / selectedArtwork.width * 100}%`, top: `${y / selectedArtwork.height * 100}%`, width: `${width / selectedArtwork.width * 100}%`, height: `${height / selectedArtwork.height * 100}%` }}>
              {PREVIEW_PEOPLE.map((person, personIndex) => <span key={personIndex} className={`animated-person person-${personIndex}`} style={{ '--person-skin': person.skin, '--person-shirt': person.shirt }}>
                <span className="person-head" /><span className="person-body" /><span className="person-arm arm-left" /><span className="person-arm arm-right" />
              </span>)}
            </span>)}
            <img className="preview-logo" src="/pens-logo.png" alt="Logo PENS" /><span className="preview-footer">PENS JOSS!</span>
          </div></div>
          {templatePreviewError && <p className="error-message" role="alert">{templatePreviewError}</p>}
          <div className="setup-preview-foot"><b>{poses} POSE<br />{layoutId.startsWith('grid') ? 'GRID 2 × 2' : 'STRIP VERTIKAL'}</b><span>{selectedFrame.name}</span></div>
        </aside>
      </div>
      <div className="setup-actions">
        <button className="button button-quiet" onClick={onBack}>Kembali <kbd>B</kbd></button>
        <PressableButton className="button button-primary" onClick={onContinue}><Icon name="arrow" /> Lanjut <kbd>ENTER</kbd></PressableButton>
      </div>
    </main>
  )
}

function Review({ shots, frameId, mirrorResult, onRetake, onFinish, onStartOver }) {
  const frame = FRAMES.find((item) => item.id === frameId) || FRAMES[0]
  return (
    <main className="review page-enter">
      <div className="section-heading review-heading">
        <AnimatedHeading text="Cek dulu hasilnya!" />
        <p>Pilih pose yang mau diulang, atau lanjut kalau semuanya sudah JOSS.</p>
        <span className="review-mode">HASIL FOTO: {mirrorResult ? 'CERMIN' : 'NORMAL'}</span>
      </div>
      <div className="review-shots" style={{ '--shot-count': Math.max(1, shots.length) }}>
        {shots.map((shot, index) => <article className="shot-card" style={{ '--stagger-index': index }} key={`shot-${index}`}>
          <div className="shot-image" style={{ background: frame.bg }}><img src={shot.toDataURL('image/jpeg', 0.88)} alt={`Pose ${index + 1}`} /><span className="shot-index">POSE {String(index + 1).padStart(2, '0')}</span></div>
          <h2>Pose {index + 1}</h2>
          <button className="shot-retake" onClick={() => onRetake(index)}>Ulang pose ini</button>
        </article>)}
      </div>
      <div className="review-actions">
        <button className="button button-outline" onClick={onStartOver}>Ulang Semua <kbd>R</kbd></button>
        <PressableButton className="button button-primary" onClick={onFinish}>Lihat Hasil</PressableButton>
      </div>
    </main>
  )
}

const STATS_STORAGE_KEY = 'pens-joss-stats'

function getTodayKey() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function loadDailyStats() {
  const today = getTodayKey()
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY)
    if (!raw) return { date: today, sessions: 0, downloads: 0 }
    const parsed = JSON.parse(raw)
    if (parsed?.date !== today) return { date: today, sessions: 0, downloads: 0 }
    return {
      date: today,
      sessions: Number(parsed.sessions) || 0,
      downloads: Number(parsed.downloads) || 0,
    }
  } catch {
    return { date: today, sessions: 0, downloads: 0 }
  }
}

function saveDailyStats(stats) {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats))
  } catch {
    // Ignore storage quota errors
  }
}

function formatSessionTime(timestamp) {
  const date = new Date(timestamp)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function formatLayoutName(layoutId) {
  if (layoutId === 'grid-4') return 'Grid 2×2'
  if (layoutId === 'strip-3') return 'Strip 3 Pose'
  return 'Strip 4 Pose'
}

function OperatorPanel({
  devices,
  deviceId,
  setDeviceId,
  countdownSeconds,
  setCountdownSeconds,
  muted,
  onToggleMuted,
  dailyStats,
  lastSession,
  onDownloadLastSession,
  onReset,
  onClose,
  error,
}) {
  return (
    <div className="operator-backdrop">
      <section className="operator-panel" role="dialog" aria-modal="true" aria-labelledby="operator-title">
        <h1 id="operator-title">Menu Operator</h1>
        <p>Pengaturan kios · tidak tampil untuk pengunjung</p>
        <div className="operator-stats" aria-label="Statistik hari ini">
          <div className="operator-stat-card">
            <span>TOTAL SESI HARI INI</span>
            <b>{dailyStats.sessions}</b>
          </div>
          <div className="operator-stat-card">
            <span>TOTAL UNDUHAN</span>
            <b>{dailyStats.downloads}</b>
          </div>
        </div>
        <div className="operator-last-session">
          <div>
            <b>Sesi terakhir</b>
            {lastSession?.blob
              ? <small>{formatSessionTime(lastSession.createdAt)} · {lastSession.frameName} · {formatLayoutName(lastSession.layoutId)} · {(lastSession.blob.size / 1024).toFixed(0)} KB</small>
              : <small>Belum ada sesi foto selesai di perangkat ini.</small>}
          </div>
          <button
            type="button"
            className="button button-outline operator-download-btn"
            onClick={onDownloadLastSession}
            disabled={!lastSession?.blob}
          >
            <Icon name="download" size={16} /> Unduh Ulang
          </button>
        </div>
        <label><b>Pilih kamera</b><select value={deviceId} onChange={(event) => setDeviceId(event.target.value)}><option value="">Kamera bawaan</option>{devices.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{device.label || `Kamera ${index + 1}`}</option>)}</select></label>
        <label><b>Durasi countdown</b><select value={countdownSeconds} onChange={(event) => setCountdownSeconds(Number(event.target.value))}><option value={3}>3 detik</option><option value={5}>5 detik</option></select></label>
        <label><b>Suara</b><button className={`operator-state ${muted ? 'off' : ''}`} onClick={onToggleMuted}>{muted ? 'Mati ●' : 'Aktif ●'}</button></label>
        <label><b>Berbagi QR</b><span className="operator-disabled">Otomatis · butuh internet</span></label>
        {error && <p className="operator-error" role="alert">{error}</p>}
        <div className="operator-actions"><button className="button button-danger" onClick={onReset}>Reset Total</button><button className="button button-primary" onClick={onClose}>Tutup</button></div>
        <span className="operator-hint">Tahan pojok kiri atas atau tekan Ctrl+Shift+O.</span>
      </section>
    </div>
  )
}

function App() {
  const [year] = useState(() => new Date().getFullYear())
  const [theme, setTheme] = useState(() => localStorage.getItem('pens-joss-theme') === 'light' ? 'light' : 'dark')
  const [screen, setScreen] = useState('landing')
  const [poses, setPoses] = useState(4)
  const [layoutId, setLayoutId] = useState('strip-4')
  const [frameId, setFrameId] = useState('kampus')
  const [filterId, setFilterId] = useState('normal')
  const [mirrorResult, setMirrorResult] = useState(false)
  const [muted, setMuted] = useState(false)
  const [countdownSeconds, setCountdownSeconds] = useState(BOOTH.countdownSeconds)
  const [deviceId, setDeviceId] = useState('')
  const [devices, setDevices] = useState([])
  const [operatorOpen, setOperatorOpen] = useState(false)
  const [operatorError, setOperatorError] = useState('')
  const [shots, setShots] = useState([])
  const [retakeIndex, setRetakeIndex] = useState(null)
  const [idleCountdown, setIdleCountdown] = useState(null)
  const [idleReset, setIdleReset] = useState(0)
  const [confirmExit, setConfirmExit] = useState(false)
  const [hasDownloaded, setHasDownloaded] = useState(false)
  const [dailyStats, setDailyStats] = useState(loadDailyStats)
  const [lastSession, setLastSession] = useState(null)
  const lastShortcut = useRef(0)
  const operatorHoldTimer = useRef(null)
  useButtonFeedback(muted)

  const changeScreen = useCallback((nextScreen, update) => {
    transitionScreen(() => {
      update?.()
      setScreen(nextScreen)
    })
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('pens-joss-theme', theme)
  }, [theme])

  const reset = useCallback(() => {
    changeScreen('landing', () => {
      setShots([])
      setFrameId('kampus')
      setFilterId('normal')
      setMirrorResult(false)
      setRetakeIndex(null)
      setIdleCountdown(null)
      setConfirmExit(false)
      setHasDownloaded(false)
      setIdleReset((value) => value + 1)
    })
  }, [changeScreen])

  const handleHome = useCallback(() => {
    if (screen === 'result' && !hasDownloaded) setConfirmExit(true)
    else reset()
  }, [hasDownloaded, screen, reset])

  const handleShot = useCallback((index, canvas) => {
    setShots((previous) => {
      const next = [...previous]
      next[index] = canvas
      return next
    })
  }, [])

  const finishCapture = useCallback(() => {
    changeScreen('review', () => setRetakeIndex(null))
  }, [changeScreen])

  const activeIndices = useMemo(() => retakeIndex === null ? Array.from({ length: poses }, (_, index) => index) : [retakeIndex], [poses, retakeIndex])
  const activeShots = useMemo(() => shots.slice(0, poses), [poses, shots])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch (error) {
      console.error('Fullscreen tidak tersedia:', error)
    }
  }, [])

  const refreshCameras = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        setOperatorError('Daftar kamera tidak tersedia di browser ini.')
        return
      }
      const inputs = await navigator.mediaDevices.enumerateDevices()
      setDevices(inputs.filter((item) => item.kind === 'videoinput'))
      setOperatorError('')
    } catch (error) {
      console.error('Gagal membaca daftar kamera:', error)
      setOperatorError('Daftar kamera tidak dapat dibaca.')
    }
  }, [])

  const openOperator = useCallback(() => {
    setOperatorOpen(true)
    refreshCameras()
  }, [refreshCameras])

  const toggleOperator = useCallback(() => {
    if (operatorOpen) setOperatorOpen(false)
    else openOperator()
  }, [openOperator, operatorOpen])

  const updateDailyStats = useCallback((updater) => {
    setDailyStats((previous) => {
      const today = getTodayKey()
      const base = previous.date === today ? previous : { date: today, sessions: 0, downloads: 0 }
      const next = updater(base)
      saveDailyStats(next)
      return next
    })
  }, [])

  const openResult = useCallback(() => {
    updateDailyStats((stats) => ({ ...stats, sessions: stats.sessions + 1 }))
    changeScreen('result')
  }, [changeScreen, updateDailyStats])

  const handleDownloaded = useCallback(() => {
    setHasDownloaded(true)
    updateDailyStats((stats) => ({ ...stats, downloads: stats.downloads + 1 }))
  }, [updateDailyStats])

  const downloadLastSession = useCallback(() => {
    if (!lastSession?.blob) return
    const now = new Date(lastSession.createdAt || Date.now())
    const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`
    const url = URL.createObjectURL(lastSession.blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `photobooth-${date}.jpg`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    updateDailyStats((stats) => ({ ...stats, downloads: stats.downloads + 1 }))
  }, [lastSession, updateDailyStats])

  const startOver = useCallback(() => {
    changeScreen('capture', () => {
      setShots([])
      setFrameId('kampus')
      setFilterId('normal')
      setMirrorResult(false)
      setRetakeIndex(null)
      setHasDownloaded(false)
      setConfirmExit(false)
    })
  }, [changeScreen])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault()
        toggleOperator()
        return
      }
      if (event.repeat || event.target.closest('button, input, select, textarea, a')) return
      const key = event.key.toLowerCase()
      if (confirmExit) {
        if (key === 'b' || key === 'escape') setConfirmExit(false)
        return
      }
      if (key === 'f') {
        event.preventDefault()
        toggleFullscreen()
        return
      }
      if (key === 'b' && screen !== 'landing') {
        event.preventDefault()
        if (screen === 'capture') changeScreen(retakeIndex === null ? 'setup' : 'review')
        else if (screen === 'result' && !hasDownloaded) setConfirmExit(true)
        else reset()
        return
      }
      if (screen === 'capture') return
      if (key !== ' ' && key !== 'enter') {
        if (key === 'r' && screen === 'result') startOver()
        return
      }
      event.preventDefault()
      const now = Date.now()
      if (now - lastShortcut.current < 400) return
      lastShortcut.current = now
      if (screen === 'landing') changeScreen('setup')
      else if (screen === 'setup') changeScreen('capture')
      else if (screen === 'review') openResult()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [changeScreen, confirmExit, hasDownloaded, openResult, reset, retakeIndex, screen, startOver, toggleFullscreen, toggleOperator])

  useEffect(() => {
    if (screen === 'landing' || screen === 'capture') return undefined
    let timeout
    let interval
    const clearTimers = () => {
      window.clearTimeout(timeout)
      window.clearInterval(interval)
    }
    const restart = () => {
      clearTimers()
      setIdleCountdown(null)
      timeout = window.setTimeout(() => {
        setIdleCountdown(10)
        let remaining = 10
        interval = window.setInterval(() => {
          remaining -= 1
          setIdleCountdown(remaining)
          if (remaining <= 0) {
            clearTimers()
            reset()
          }
        }, 1000)
      }, BOOTH.idleTimeout - 10_000)
    }
    const activityEvents = ['pointerdown', 'keydown', 'touchstart']
    activityEvents.forEach((event) => window.addEventListener(event, restart))
    restart()
    return () => {
      clearTimers()
      activityEvents.forEach((event) => window.removeEventListener(event, restart))
    }
  }, [screen, reset, idleReset])

  const currentFrame = FRAMES.find((frame) => frame.id === frameId) || FRAMES[0]

  return (
    <div className="app-shell">
      <Header screen={screen} onHome={handleHome} onFullscreen={toggleFullscreen} muted={muted} onToggleMuted={() => setMuted((value) => !value)} operatorOpen={operatorOpen} theme={theme} onToggleTheme={() => setTheme((value) => value === 'dark' ? 'light' : 'dark')} />
      <ScreenTransition>
        {screen === 'landing' && <Landing onStart={() => changeScreen('setup')} />}
        {screen === 'setup' && <Setup poses={poses} setPoses={setPoses} layoutId={layoutId} setLayoutId={setLayoutId} frameId={frameId} setFrameId={setFrameId} onBack={reset} onContinue={() => changeScreen('capture')} />}
        {screen === 'capture' && <CameraBooth indices={activeIndices} shots={shots} poseCount={poses} layoutId={layoutId} frame={currentFrame} muted={muted} countdownSeconds={countdownSeconds} deviceId={deviceId} onShot={handleShot} onDone={finishCapture} onCancel={() => changeScreen(retakeIndex === null ? 'setup' : 'review')} />}
        {screen === 'review' && <Review shots={activeShots} frameId={frameId} mirrorResult={mirrorResult} onRetake={(index) => changeScreen('capture', () => setRetakeIndex(index))} onFinish={openResult} onStartOver={startOver} />}
        {screen === 'result' && <ResultView shots={activeShots} frameId={frameId} onFrameChange={setFrameId} layoutId={layoutId} filterId={filterId} filters={FILTERS} onFilterChange={setFilterId} mirrorResult={mirrorResult} onMirrorChange={setMirrorResult} onRetake={startOver} onHome={handleHome} confirmExit={confirmExit} onCancelExit={() => setConfirmExit(false)} onConfirmExit={reset} onDownloaded={handleDownloaded} onResultReady={setLastSession} IconComponent={Icon} ConfirmExitComponent={ConfirmExit} />}
      </ScreenTransition>
      {idleCountdown !== null && <div className="idle-dialog-backdrop"><section className="idle-dialog" role="dialog" aria-modal="true"><div className="idle-progress-ring" role="timer" aria-label="Waktu sebelum kembali ke awal"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="24" /><circle cx="27" cy="27" r="24" style={{ strokeDashoffset: `${151 * (1 - idleCountdown / 10)}` }} /></svg><b>{idleCountdown}</b></div><AnimatedHeading as="h2" text="Masih di sini?" /><p>Kembali ke awal dalam <span className="idle-count-value" key={idleCountdown}>{idleCountdown}</span>...</p><div className="idle-progress"><i style={{ '--progress': idleCountdown / 10 }} /></div><PressableButton className="button button-primary" onClick={() => setIdleReset((value) => value + 1)}>Lanjutkan</PressableButton></section></div>}
      {operatorOpen && <OperatorPanel devices={devices} deviceId={deviceId} setDeviceId={setDeviceId} countdownSeconds={countdownSeconds} setCountdownSeconds={setCountdownSeconds} muted={muted} onToggleMuted={() => setMuted((value) => !value)} dailyStats={dailyStats} lastSession={lastSession} onDownloadLastSession={downloadLastSession} onReset={() => { reset(); setOperatorOpen(false) }} onClose={() => setOperatorOpen(false)} error={operatorError} />}
      <button className="operator-hotspot" aria-label="Buka panel operator" onPointerDown={() => { operatorHoldTimer.current = window.setTimeout(openOperator, 3000) }} onPointerUp={() => window.clearTimeout(operatorHoldTimer.current)} onPointerLeave={() => window.clearTimeout(operatorHoldTimer.current)} />
      <footer className={`global-footer ${screen === 'landing' ? 'landing-footer' : ''} ${screen === 'result' ? 'result-global-footer' : ''}`}>
        {screen === 'landing'
          ? <><span>{BOOTH.instagram} <i /> {BOOTH.hashtag}</span><span>{BOOTH.eventDate.toUpperCase()} <i /> {BOOTH.location.toUpperCase()}</span></>
          : screen === 'review'
            ? <><span>4 POSE &nbsp;/&nbsp; CEK HASIL</span><span>PILIH POSE TERBAIKMU</span></>
            : screen === 'capture'
              ? <><span>PENS JOSS! &nbsp;/&nbsp; SESI FOTO</span><span>JIKA PERLU, MINTA BANTUAN PETUGAS</span></>
              : <><span>© {year} PENS JOSS! PHOTOBOOTH</span><span>FOTO DIPROSES DI PERANGKAT INI</span></>}
      </footer>
    </div>
  )
}

export default App
