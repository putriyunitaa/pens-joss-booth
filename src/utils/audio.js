let audioContext = null

export function playUiTick(muted) {
  if (muted) return
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return

  try {
    audioContext ||= new AudioContextClass()
    if (audioContext.state === 'suspended') audioContext.resume()
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(1180, audioContext.currentTime)
    gain.gain.setValueAtTime(0.025, audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.035)
    oscillator.connect(gain).connect(audioContext.destination)
    oscillator.start()
    oscillator.stop(audioContext.currentTime + 0.035)
    oscillator.onended = () => {
      oscillator.disconnect()
      gain.disconnect()
    }
  } catch (error) {
    console.error('Bunyi antarmuka gagal diputar:', error)
  }
}
