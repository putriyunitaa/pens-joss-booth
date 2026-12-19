import { createSupabaseClient, supabaseConfigured } from './supabaseClient.js'

const BUCKET = 'photobooth'
const MAX_UPLOAD_BYTES = 1_000_000
const UPLOAD_TIMEOUT_MS = 10_000
const MAX_ATTEMPTS = 2

function createAbortError() {
  const error = new Error('Upload dibatalkan.')
  error.name = 'AbortError'
  return error
}

export async function uploadPhoto(blob, { signal } = {}) {
  if (!(blob instanceof Blob) || blob.type !== 'image/jpeg') {
    throw new Error('Hasil foto harus berupa file JPEG.')
  }
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Ukuran foto melebihi batas 1 MB.')
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Internet tidak tersedia untuk membuat QR.')
  }
  if (!supabaseConfigured) {
    throw new Error('QR belum dikonfigurasi. Gunakan tombol Download.')
  }
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('Browser ini belum mendukung QR. Gunakan tombol Download.')
  }
  if (signal?.aborted) throw createAbortError()

  const controller = new AbortController()
  const client = createSupabaseClient((input, init = {}) => (
    globalThis.fetch(input, { ...init, signal: controller.signal })
  ))
  if (!client) throw new Error('QR belum dikonfigurasi. Gunakan tombol Download.')

  let timedOut = false
  const abortUpload = () => controller.abort()
  signal?.addEventListener('abort', abortUpload, { once: true })

  const timeout = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, UPLOAD_TIMEOUT_MS)

  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      if (controller.signal.aborted) {
        if (timedOut) throw new Error('Upload QR melewati batas waktu 10 detik.')
        throw createAbortError()
      }

      const path = `${globalThis.crypto.randomUUID()}.jpg`
      try {
        const { error } = await client.storage.from(BUCKET).upload(path, blob, {
          cacheControl: '3600',
          contentType: 'image/jpeg',
          upsert: false,
        })
        if (error) throw error

        const { data } = client.storage.from(BUCKET).getPublicUrl(path, {
          download: 'pens-joss-booth.jpg',
        })
        if (!data.publicUrl) throw new Error('URL foto tidak tersedia.')
        return data.publicUrl
      } catch (error) {
        if (signal?.aborted) throw createAbortError()
        if (timedOut) throw new Error('Upload QR melewati batas waktu 10 detik.')
        if (attempt === MAX_ATTEMPTS - 1) {
          throw new Error('Foto belum bisa dibagikan lewat QR. Gunakan tombol Download.', { cause: error })
        }
      }
    }

    throw new Error('Foto belum bisa dibagikan lewat QR. Gunakan tombol Download.')
  } finally {
    window.clearTimeout(timeout)
    signal?.removeEventListener('abort', abortUpload)
  }
}
