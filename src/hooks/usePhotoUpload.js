import { useCallback, useEffect, useState } from 'react'
import { uploadPhoto } from '../utils/upload.js'

const uploadTasks = new WeakMap()

function acquireUploadTask(blob) {
  const existingTask = uploadTasks.get(blob)
  if (existingTask) {
    existingTask.subscribers += 1
    return existingTask
  }

  const controller = new AbortController()
  const task = {
    controller,
    status: 'uploading',
    subscribers: 1,
    url: null,
  }
  task.promise = uploadPhoto(blob, { signal: controller.signal }).then(
    (url) => {
      task.status = 'ready'
      task.url = url
      return url
    },
    (error) => {
      task.status = 'error'
      task.error = error
      throw error
    },
  )
  task.promise.catch(() => {})
  uploadTasks.set(blob, task)
  return task
}

function releaseUploadTask(blob, task) {
  task.subscribers = Math.max(0, task.subscribers - 1)
  if (task.subscribers || task.status !== 'uploading') return

  Promise.resolve().then(() => {
    if (task.subscribers === 0 && task.status === 'uploading') {
      task.controller.abort()
      uploadTasks.delete(blob)
    }
  })
}

export function usePhotoUpload(blob, uploadAfter = 0) {
  const [uploadState, setUploadState] = useState({ blob: null, status: 'idle', url: null })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!blob) return undefined

    let active = true
    let task
    const timer = window.setTimeout(() => {
      task = acquireUploadTask(blob)
      task.promise.then(
        (url) => {
          if (active) setUploadState({ blob, status: 'ready', url })
        },
        () => {
          if (active) setUploadState({ blob, status: 'error', url: null })
        },
      )
    }, Math.max(0, uploadAfter - Date.now()))

    return () => {
      active = false
      window.clearTimeout(timer)
      if (task) releaseUploadTask(blob, task)
    }
  }, [blob, retryCount, uploadAfter])

  const retry = useCallback(() => {
    const task = blob && uploadTasks.get(blob)
    if (task?.status === 'error') {
      uploadTasks.delete(blob)
      setUploadState({ blob, status: 'uploading', url: null })
    }
    setRetryCount((count) => count + 1)
  }, [blob])

  if (!blob) return { status: 'idle', url: null, retry }
  const task = uploadTasks.get(blob)
  if (task?.status === 'ready') return { status: 'ready', url: task.url, retry }
  if (task?.status === 'error') return { status: 'error', url: null, retry }
  if (uploadState.blob !== blob) return { status: 'uploading', url: null, retry }
  return { status: uploadState.status, url: uploadState.url, retry }
}
