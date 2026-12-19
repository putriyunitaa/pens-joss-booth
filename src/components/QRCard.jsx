import { QRCodeCanvas } from 'qrcode.react'

export default function QRCard({ status, url, onRetry }) {
  const isReady = status === 'ready' && Boolean(url)

  return (
    <div className={`qr-card ${isReady ? 'is-ready' : ''}`} data-status={isReady ? 'ready' : status} aria-live="polite">
      <div className="qr-code-box">
        {isReady
          ? <QRCodeCanvas value={url} size={256} level="M" marginSize={4} bgColor="#ffffff" fgColor="#000000" title="QR untuk mengunduh foto" />
          : status === 'uploading'
            ? <span className="qr-spinner" role="status" aria-label="Menyiapkan QR" />
            : <span className="qr-placeholder" aria-hidden="true">QR</span>}
      </div>
      <div className="qr-card-copy">
        {status === 'uploading' && <><b>Menyiapkan QR…</b><span>Download sudah bisa dipakai sambil menunggu.</span></>}
        {isReady && <><b>Scan untuk simpan di HP</b><span>Buka kamera HP dan arahkan ke kode QR.</span></>}
        {status === 'error' && <><b>QR belum tersedia. Pakai tombol Download dulu.</b><button className="qr-retry" type="button" onClick={onRetry}>Coba lagi</button></>}
        <small>QR SHARE · PERLU INTERNET</small>
      </div>
    </div>
  )
}
