import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import useReducedMotion from './useReducedMotion.js'

const COLORS = ['#F58220', '#F3C903', '#4DD0FF']

export default function Confetti() {
  const canvasRef = useRef(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || reducedMotion) return undefined

    const width = window.innerWidth
    const height = window.innerHeight
    const scale = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    context.scale(scale, scale)

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * width,
      y: -Math.random() * height * 0.35,
      velocityX: (Math.random() - 0.5) * 2.4,
      velocityY: 1.6 + Math.random() * 3.2,
      size: 3 + Math.random() * 4,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.12,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }))
    const startTime = performance.now()
    let frameId = 0

    function draw(now) {
      const progress = (now - startTime) / 1500
      if (progress >= 1) {
        context.clearRect(0, 0, width, height)
        return
      }

      context.clearRect(0, 0, width, height)
      context.globalAlpha = Math.min(1, (1 - progress) * 1.8)
      particles.forEach((particle) => {
        particle.x += particle.velocityX
        particle.y += particle.velocityY
        particle.rotation += particle.rotationSpeed
        context.save()
        context.translate(particle.x, particle.y)
        context.rotate(particle.rotation)
        context.fillStyle = particle.color
        context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 1.8)
        context.restore()
      })
      context.globalAlpha = 1
      frameId = window.requestAnimationFrame(draw)
    }

    frameId = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(frameId)
      context.clearRect(0, 0, width, height)
    }
  }, [reducedMotion])

  if (reducedMotion) return null
  return createPortal(<canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />, document.body)
}
