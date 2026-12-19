import { useCallback, useEffect, useRef, useState } from 'react'
import { BOOTH } from '../config/booth.js'
import { FRAMES, LAYOUTS } from '../config/frames.js'
import { captureFrame } from '../utils/canvasHelper.js'
import AnimatedHeading from './ui/AnimatedHeading.jsx'
import Countdown from './ui/Countdown.jsx'
import PressableButton from './ui/PressableButton.jsx'
import '../styles/CameraBooth.css'

function getCameraMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return { title: 'Kamera belum diizinkan', detail: 'Kamera butuh izin supaya bisa ambil fotomu.', steps: [['Klik ikon gembok', 'Klik ikon di sebelah alamat situs.'], ['Izinkan Kamera', 'Pilih Izinkan pada akses kamera.'], ['Muat ulang', 'Tekan Coba Lagi untuk tes kamera.']]}
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return { title: 'Kameranya lagi dipakai.', detail: 'Tutup aplikasi lain yang sedang pakai kamera.', steps: [['Cek aplikasi lain', 'Cari aplikasi rapat atau tab kamera.'], ['Tutup akses kamera', 'Keluar dari aplikasi yang memakainya.'], ['Balik ke photobooth', 'Tekan Coba Lagi untuk tes kamera.']]}
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return { title: 'Kamera tidak ditemukan.', detail: 'Sambungkan kamera atau webcam, lalu coba lagi.', steps: [['Cek perangkat', 'Pastikan webcam terhubung ke perangkat.'], ['Pilih kamera', 'Periksa pilihan kamera di menu operator.'], ['Coba lagi', 'Muat ulang akses kamera.']]}
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return { title: 'Browser tidak mendukung kamera.', detail: 'Buka halaman melalui HTTPS atau localhost dengan Chrome/Edge.', steps: [['Gunakan Chrome/Edge', 'Pastikan browser sudah diperbarui.'], ['Buka koneksi aman', 'Kamera perlu HTTPS atau localhost.'], ['Muat ulang', 'Buka ulang halaman photobooth.']]}
  }
  return { title: 'Kamera belum siap', detail: 'Kamera tidak dapat dinyalakan. Pastikan kamera terhubung dan izin sudah diberikan.', steps: [['Cek kamera', 'Pastikan kamera terhubung dengan baik.'], ['Izinkan Kamera', 'Pilih Izinkan pada akses kamera.'], ['Coba lagi', 'Tekan Coba Lagi untuk tes kamera.']]}
}

function beep(frequency = 880, duration = 100) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return
  const context = new AudioContextClass()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.12, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration / 1000)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + duration / 1000)
  oscillator.onended = () => context.close()
}

function CameraError({ error, onRetry, onBack }) {
  const message = getCameraMessage(error)
  return (
    <main className="camera-error-page page-enter">
      <section className="camera-error-copy">
        <div className="camera-error-icon"><span><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 19h12l5-7h17l5 7h8v33H8z" /><circle cx="32" cy="34" r="10" /><path d="m13 7 39 48" /></svg></span></div>
        <span className="error-kicker">KAMERA BELUM SIAP</span>
        <AnimatedHeading text={message.title} />
        <p>{message.detail}</p>
        <div className="error-actions"><PressableButton className="button button-primary" onClick={onRetry}>↻ &nbsp; Coba Lagi</PressableButton><button className="error-back" onClick={onBack}>Kembali</button></div>
      </section>
      <aside className="error-guide">
        <h2>Coba 3 langkah ini</h2>
        {message.steps.map(([title, detail], index) => <div className="guide-step" style={{ '--stagger-index': index }} key={title}><span className="guide-icon">{index === 0 ? '☷' : index === 1 ? '♙' : '◎'}</span><div><b>0{index + 1} &nbsp;{title}</b><p>{detail}</p></div></div>)}
      </aside>
    </main>
  )
}

export default function CameraBooth({ indices, shots, poseCount, layoutId, frame, muted, countdownSeconds = BOOTH.countdownSeconds, deviceId = '', onShot, onDone, onCancel }) {
  const videoRef = useRef(null)
  const flashTimer = useRef(null)
  const mutedRef = useRef(muted)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)
  const [countdown, setCountdown] = useState(null)
  const [activePosition, setActivePosition] = useState(0)
  const [flash, setFlash] = useState(false)
  const [shotComplete, setShotComplete] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const currentFrame = FRAMES.find((item) => item.id === frame.id) || FRAMES[0]
  const activeIndex = indices[activePosition] ?? indices[0] ?? 0

  useEffect(() => { mutedRef.current = muted }, [muted])

  useEffect(() => {
    let cancelled = false
    let stream
    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          const unsupported = new Error('getUserMedia is unavailable')
          unsupported.name = 'NotSupportedError'
          throw unsupported
        }
        const video = deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
        stream = await navigator.mediaDevices.getUserMedia({ video, audio: false })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const element = videoRef.current
        element.srcObject = stream
        await element.play()
        if (!cancelled) {
          stream.getVideoTracks().forEach((track) => track.addEventListener('ended', () => setError({ name: 'NotReadableError' })))
          setReady(true)
        }
      } catch (cameraError) {
        if (!cancelled) setError(cameraError)
      }
    }
    startCamera()
    const handleVisibility = () => {
      if (document.hidden) {
        stream?.getTracks().forEach((track) => track.stop())
        setReady(false)
      } else if (!cancelled) setRetryCount((count) => count + 1)
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      window.clearTimeout(flashTimer.current)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [deviceId, retryCount])

  const capture = useCallback(() => {
    try {
      const captureSlot = currentFrame.artwork?.[layoutId]?.slots[activeIndex] || LAYOUTS[layoutId]?.slots[activeIndex]
      const captureWidth = 720
      const captureHeight = captureSlot ? Math.round(captureWidth * captureSlot[3] / captureSlot[2]) : 900
      const canvas = captureFrame(videoRef.current, captureWidth, captureHeight)
      onShot(activeIndex, canvas)
      setCountdown(null)
      setShotComplete(true)
      setFlash(true)
      if (!mutedRef.current) {
        try { beep(1320, 70) } catch (audioError) { console.error('Bunyi shutter gagal:', audioError) }
      }
      window.clearTimeout(flashTimer.current)
      flashTimer.current = window.setTimeout(() => setFlash(false), 180)
    } catch (captureError) {
      setError(captureError)
      setCountdown(null)
    }
  }, [activeIndex, currentFrame, layoutId, onShot])

  useEffect(() => {
    if (countdown === null || countdown <= 0) return undefined
    if (!mutedRef.current) {
      try { beep(countdown === 1 ? 1050 : 780, 90) } catch (audioError) { console.error('Bunyi countdown gagal:', audioError) }
    }
    const timer = window.setTimeout(() => {
      if (countdown === 1) capture()
      else setCountdown((value) => value - 1)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [countdown, capture])

  const startOrAdvance = useCallback(() => {
    if (!ready || error || countdown !== null) return
    if (shotComplete) {
      const nextPosition = activePosition + 1
      if (nextPosition >= indices.length) {
        onDone()
        return
      }
      setActivePosition(nextPosition)
      setShotComplete(false)
    }
    setCountdown(countdownSeconds)
  }, [activePosition, countdown, countdownSeconds, error, indices.length, onDone, ready, shotComplete])

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.code === 'Space' || event.key === 'Enter') && !event.repeat && !event.target.closest('button')) {
        event.preventDefault()
        startOrAdvance()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [startOrAdvance])

  if (error) {
    return <CameraError error={error} onRetry={() => { setError(null); setReady(false); setShotComplete(false); setRetryCount((count) => count + 1) }} onBack={onCancel} />
  }

  const completedCount = shots.slice(0, poseCount).filter(Boolean).length
  const displayedProgress = Math.min(poseCount, Math.max(completedCount, activeIndex + 1))
  return (
    <main className="camera-screen page-enter">
      <div className="camera-title"><AnimatedHeading key={`${countdown !== null ? countdown === 1 ? 'smile' : 'ready' : 'pose'}-${activeIndex}`} text={`${countdown !== null ? countdown === 1 ? 'Senyum! ' : 'Bersiap! ' : ''}Pose ${activeIndex + 1} dari ${poseCount}`} /><p>Pas di tengah bingkai, ya!</p></div>
      <div className="camera-content">
        <section className="camera-stage">
          <div className="camera-frame" style={{ '--camera-accent': currentFrame.accent }}>
            <video ref={videoRef} className="camera-video" autoPlay playsInline muted aria-label="Pratinjau kamera" />
            <div className="camera-vignette" />
            <span className="camera-ready-label"><i /> KAMERA AKTIF</span>
            {ready && !shotComplete && countdown === null && <PressableButton className="camera-start-overlay" onClick={startOrAdvance}><span>SPASI</span><b>untuk mulai</b></PressableButton>}
            {countdown !== null && <div className="camera-countdown"><Countdown value={countdown} /></div>}
            {shotComplete && <PressableButton className="shot-success" onClick={startOrAdvance}><b>JOSS!</b><span>✓ &nbsp; Foto siap! · Lanjut</span></PressableButton>}
            {!ready && !error && <div className="camera-loading"><span className="loader" /><p>Menghubungkan kamera...</p></div>}
            {flash && <div className="camera-flash" />}
          </div>
          <div className="camera-bottom-progress"><div className="progress-swoosh" /><div className="pose-dots">{Array.from({ length: poseCount }, (_, index) => <i key={index} className={shots[index] ? 'done' : index === activeIndex ? 'current' : ''} />)}<b>{String(displayedProgress).padStart(2, '0')} / {String(poseCount).padStart(2, '0')}</b></div><span>{shotComplete && activePosition === indices.length - 1 ? 'SPASI UNTUK LIHAT HASIL' : 'Spasi untuk mulai'} <kbd>SPACE</kbd></span></div>
        </section>
        <aside className="camera-side">
          <h2>Pose kamu</h2><p>HASIL MUNCUL DI SINI</p>
          <div className="camera-thumbnails">{Array.from({ length: poseCount }, (_, index) => <div className={`camera-thumb ${index === activeIndex ? 'active' : ''} ${shotComplete && index === activeIndex ? 'pose-arrival' : ''}`} style={{ '--stagger-index': index }} key={index}>{shots[index] ? <img src={shots[index].toDataURL('image/jpeg', 0.8)} alt={`Pose ${index + 1}`} /> : <><IconPlaceholder /><b>POSE {String(index + 1).padStart(2, '0')}</b></>}</div>)}</div>
        </aside>
      </div>
      <div className="camera-bottom-note"><span>{frame.name.toUpperCase()}</span><button onClick={onCancel}>Kembali <kbd>ESC</kbd></button></div>
    </main>
  )
}

function IconPlaceholder() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4 16 7h3a2 2 0 0 1 2 2v10H3V9a2 2 0 0 1 2-2h3l2-3z" /><circle cx="12" cy="13" r="3" /></svg>
}
