import { useEffect } from 'react'
import { playUiTick } from '../../utils/audio.js'

function getButton(target) {
  return target instanceof Element ? target.closest('button:not(:disabled)') : null
}

export default function useButtonFeedback(muted) {
  useEffect(() => {
    const timers = new Set()
    let pressedButton = null

    function addRipple(button, x, y) {
      const ripple = document.createElement('span')
      ripple.className = 'button-ripple'
      ripple.style.left = `${x}px`
      ripple.style.top = `${y}px`
      button.prepend(ripple)
      const timer = window.setTimeout(() => {
        ripple.remove()
        timers.delete(timer)
      }, 480)
      timers.add(timer)
    }

    function pulseKeyboardBadge(key) {
      const badgeText = key === ' ' ? 'SPACE' : 'ENTER'
      document.querySelectorAll('.space-key, .camera-bottom-progress kbd, .setup-actions kbd, .review-actions kbd')
        .forEach((badge) => {
          if (badge.textContent.trim().toUpperCase() !== badgeText) return
          const nextPulse = badge.dataset.keyboardPulse === 'a' ? 'b' : 'a'
          badge.dataset.keyboardPulse = nextPulse
          badge.classList.remove('keyboard-pulse-a', 'keyboard-pulse-b')
          badge.classList.add(`keyboard-pulse-${nextPulse}`)
          const timer = window.setTimeout(() => {
            badge.classList.remove(`keyboard-pulse-${nextPulse}`)
            timers.delete(timer)
          }, 420)
          timers.add(timer)
        })
    }

    function onPointerDown(event) {
      const button = getButton(event.target)
      if (!button) return
      const bounds = button.getBoundingClientRect()
      addRipple(button, event.clientX - bounds.left, event.clientY - bounds.top)
      playUiTick(muted)
    }

    function onKeyDown(event) {
      if (event.repeat || (event.code !== 'Space' && event.key !== 'Enter')) return
      const button = getButton(event.target)
      const isEditable = event.target instanceof Element
        && event.target.closest('input, textarea, select, [contenteditable="true"]')
      if (isEditable) return
      const dialogButton = document.querySelector('.idle-dialog .button-primary:not(:disabled), .operator-panel .button-primary:not(:disabled), .unsaved-exit-card .button-primary:not(:disabled)')
      const primaryButton = button || dialogButton || document.querySelector('.screen-transition main .button-primary:not(:disabled), .screen-transition main .camera-start-overlay:not(:disabled), .screen-transition main .shot-success:not(:disabled)')
      if (!primaryButton) return

      const bounds = primaryButton.getBoundingClientRect()
      addRipple(primaryButton, bounds.width / 2, bounds.height / 2)
      primaryButton.classList.add('keyboard-pressed')
      pressedButton = primaryButton
      pulseKeyboardBadge(event.code === 'Space' ? ' ' : 'ENTER')
      playUiTick(muted)
    }

    function onKeyUp(event) {
      if (event.code !== 'Space' && event.key !== 'Enter') return
      pressedButton?.classList.remove('keyboard-pressed')
      pressedButton = null
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('keyup', onKeyUp)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('keyup', onKeyUp)
      pressedButton?.classList.remove('keyboard-pressed')
      timers.forEach((timer) => window.clearTimeout(timer))
      document.querySelectorAll('.button-ripple').forEach((ripple) => ripple.remove())
    }
  }, [muted])
}
