import { FRAMES, LAYOUTS } from '../config/frames.js'
import { BOOTH } from '../config/booth.js'

const FILTERS = {
  normal: 'none',
  bright: 'brightness(1.15) contrast(1.05) saturate(1.1)',
  bw: 'grayscale(1) contrast(1.1)',
  warm: 'sepia(0.35) saturate(1.2) contrast(1.05) brightness(1.05)',
}

const binderOverlayCache = new Map()
const imageCache = new Map()
const MAX_IMAGE_CACHE_SIZE = 8
const MAX_COMPOSITE_PIXELS = 6_000_000

export function getCoverCrop(srcW, srcH, destW, destH) {
  const sourceRatio = srcW / srcH
  const destinationRatio = destW / destH
  if (sourceRatio > destinationRatio) {
    const width = srcH * destinationRatio
    return { sx: (srcW - width) / 2, sy: 0, sWidth: width, sHeight: srcH }
  }
  const height = srcW / destinationRatio
  return { sx: 0, sy: (srcH - height) / 2, sWidth: srcW, sHeight: height }
}

export function drawCover(ctx, source, srcW, srcH, x, y, width, height) {
  const { sx, sy, sWidth, sHeight } = getCoverCrop(srcW, srcH, width, height)
  ctx.drawImage(source, sx, sy, sWidth, sHeight, x, y, width, height)
}

export function captureFrame(video, width = 720, height = 900) {
  if (!video.videoWidth || !video.videoHeight) throw new Error('Kamera belum siap. Coba ambil foto lagi.')
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Browser tidak dapat memproses foto.')
  drawCover(ctx, video, video.videoWidth, video.videoHeight, 0, 0, width, height)
  return canvas
}

async function loadImage(src, errorMessage) {
  let imagePromise = imageCache.get(src)
  if (imagePromise) {
    imageCache.delete(src)
    imageCache.set(src, imagePromise)
  } else {
    const image = new Image()
    image.src = src
    imagePromise = image.decode().then(() => image)
    imageCache.set(src, imagePromise)
    imagePromise.catch(() => {
      if (imageCache.get(src) === imagePromise) imageCache.delete(src)
    })
    while (imageCache.size > MAX_IMAGE_CACHE_SIZE) imageCache.delete(imageCache.keys().next().value)
  }

  try {
    return await imagePromise
  } catch {
    throw new Error(errorMessage)
  }
}

function getBinderOverlays(template, regions) {
  const cacheKey = `${template.src}:${JSON.stringify(regions)}`
  if (binderOverlayCache.has(cacheKey)) return binderOverlayCache.get(cacheKey)

  const overlays = regions.map(([x, y, width, height]) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Browser tidak dapat memproses detail binder frame.')

    ctx.drawImage(template, x, y, width, height, 0, 0, width, height)
    const image = ctx.getImageData(0, 0, width, height)
    for (let index = 0; index < image.data.length; index += 4) {
      const red = image.data[index]
      const green = image.data[index + 1]
      const blue = image.data[index + 2]
      const chroma = Math.max(red, green, blue) - Math.min(red, green, blue)
      const brightness = (red + green + blue) / 3
      const neutralAlpha = Math.max(0, Math.min(1, (32 - chroma) / 20))
      const brightnessAlpha = Math.max(0, Math.min(1, (brightness - 35) / 15, (238 - brightness) / 15))
      image.data[index + 3] *= neutralAlpha * brightnessAlpha
    }
    ctx.putImageData(image, 0, 0)
    return { canvas, x, y }
  })

  binderOverlayCache.set(cacheKey, overlays)
  return overlays
}

function drawPhotoSlot(ctx, shot, [x, y, width, height], artwork, filterId, mirror) {
  ctx.save()
  if (artwork?.slotShape === 'ellipse') {
    const inset = artwork.photoInset || 0
    ctx.beginPath()
    ctx.ellipse(x + width / 2, y + height / 2, width / 2 - inset, height / 2 - inset, 0, 0, Math.PI * 2)
    ctx.clip()
  } else if (artwork?.slotShape === 'rounded-rect') {
    const radius = Math.min(artwork.photoRadius || 0, width / 2, height / 2)
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + width - radius, y)
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
    ctx.lineTo(x + width, y + height - radius)
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
    ctx.lineTo(x + radius, y + height)
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
    ctx.clip()
  }

  if ('filter' in ctx) ctx.filter = FILTERS[filterId] || 'none'
  if (mirror) {
    ctx.translate(x + width, y)
    ctx.scale(-1, 1)
    drawCover(ctx, shot, shot.width, shot.height, 0, 0, width, height)
  } else {
    drawCover(ctx, shot, shot.width, shot.height, x, y, width, height)
  }
  ctx.restore()
}

export async function composeStrip({ shots, layoutId, frameId, filterId = 'normal', mirror = false }) {
  const layout = LAYOUTS[layoutId]
  const frame = FRAMES.find((item) => item.id === frameId) || FRAMES[0]
  if (!layout || shots.length !== layout.slots.length || shots.some((shot) => !shot)) {
    throw new Error('Jumlah foto belum sesuai dengan layout yang dipilih.')
  }

  const artwork = frame.artwork?.[layoutId]
  if (artwork) {
    const base = artwork.base ? await loadImage(artwork.base, 'Latar frame gagal dimuat.') : null
    const overlay = artwork.overlay ? await loadImage(artwork.overlay, 'Overlay frame gagal dimuat.') : null
    const logo = artwork.logo ? await loadImage('/pens-logo.png', 'Logo PENS gagal dimuat untuk photo strip.') : null
    const pixelCount = artwork.width * artwork.height
    const rasterScale = Math.min(1, Math.sqrt(MAX_COMPOSITE_PIXELS / pixelCount))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(artwork.width * rasterScale))
    canvas.height = Math.max(1, Math.round(artwork.height * rasterScale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Browser tidak dapat membuat photo strip.')
    ctx.scale(canvas.width / artwork.width, canvas.height / artwork.height)

    if (base) ctx.drawImage(base, 0, 0)
    else {
      ctx.fillStyle = frame.bg
      ctx.fillRect(0, 0, artwork.width, artwork.height)
    }

    artwork.slots.forEach((slot, index) => {
      drawPhotoSlot(ctx, shots[index], slot, artwork, filterId, mirror)
    })

    if (overlay) ctx.drawImage(overlay, 0, 0)
    if (artwork.binderRegions) {
      getBinderOverlays(base || overlay, artwork.binderRegions).forEach(({ canvas: binderOverlay, x, y }) => {
        ctx.drawImage(binderOverlay, x, y)
      })
    }
    if (logo && artwork.logo) ctx.drawImage(logo, ...artwork.logo)
    return canvas
  }

  const logo = await loadImage('/pens-logo.png', 'Logo PENS gagal dimuat untuk photo strip.')
  const canvas = document.createElement('canvas')
  canvas.width = layout.width
  canvas.height = layout.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Browser tidak dapat membuat photo strip.')

  ctx.fillStyle = frame.bg
  ctx.fillRect(0, 0, layout.width, layout.height)
  ctx.strokeStyle = frame.accent
  ctx.lineWidth = Math.max(5, layout.width * 0.009)
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, layout.width - ctx.lineWidth, layout.height - ctx.lineWidth)

  layout.slots.forEach(([x, y, width, height], index) => {
    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.22)'
    ctx.shadowBlur = layout.width * 0.012
    ctx.fillStyle = '#fff'
    ctx.fillRect(x - 5, y - 5, width + 10, height + 10)
    ctx.restore()
    drawPhotoSlot(ctx, shots[index], [x, y, width, height], null, filterId, mirror)
  })

  layout.slots.forEach(([x, y, width, height]) => {
    ctx.strokeStyle = frame.accent
    ctx.lineWidth = Math.max(3, layout.width * 0.004)
    ctx.strokeRect(x, y, width, height)
  })

  const footerCenter = layout.width / 2
  const logoSize = Math.round(layout.width * 0.075)
  ctx.drawImage(logo, footerCenter - logoSize / 2, layout.footerY + 8, logoSize, logoSize)
  ctx.fillStyle = frame.text
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(layout.width * 0.047)}px Arial, sans-serif`
  ctx.fillText(BOOTH.eventName, footerCenter, layout.footerY + layout.width * 0.12)
  ctx.font = `600 ${Math.round(layout.width * 0.024)}px Arial, sans-serif`
  ctx.fillText(`${BOOTH.hashtag}  ·  ${BOOTH.eventDate.toUpperCase()}`, footerCenter, layout.footerY + layout.width * 0.17)
  return canvas
}

export function composePhotoStrip(shots, layoutId, frameId) {
  return composeStrip({ shots, layoutId, frameId, filterId: 'normal', mirror: false })
}

export async function exportJpeg(canvas, maxBytes = 1_000_000, targetBytes = 500_000) {
  const qualities = [0.92, 0.8]
  const scales = [1, 0.75, 0.55]
  let fallback = null

  for (const scale of scales) {
    let exportCanvas = canvas
    if (scale < 1) {
      exportCanvas = document.createElement('canvas')
      exportCanvas.width = Math.round(canvas.width * scale)
      exportCanvas.height = Math.round(canvas.height * scale)
      const context = exportCanvas.getContext('2d')
      if (!context) throw new Error('Browser tidak dapat mengompres foto.')
      context.drawImage(canvas, 0, 0, exportCanvas.width, exportCanvas.height)
    }

    for (const quality of qualities) {
      const blob = await new Promise((resolve, reject) => {
        exportCanvas.toBlob((result) => result ? resolve(result) : reject(new Error('Gagal mengekspor foto.')), 'image/jpeg', quality)
      })
      if (blob.size <= targetBytes) return blob
      if (blob.size <= maxBytes && !fallback) fallback = blob
    }
  }

  if (fallback) return fallback
  throw new Error('Foto terlalu besar untuk dibagikan. Coba foto ulang.')
}
