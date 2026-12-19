import { flushSync } from 'react-dom'

let activeTransition = null

export default function transitionScreen(update) {
  if (typeof document.startViewTransition !== 'function') {
    update()
    window.scrollTo(0, 0)
    return
  }

  activeTransition?.skipTransition()
  const transition = document.startViewTransition(() => {
    flushSync(update)
    window.scrollTo(0, 0)
  })
  activeTransition = transition
  document.documentElement.classList.add('native-view-transition')
  transition.finished.then(
    () => {
      if (activeTransition === transition) {
        activeTransition = null
        document.documentElement.classList.remove('native-view-transition')
      }
    },
    () => {
      if (activeTransition === transition) {
        activeTransition = null
        document.documentElement.classList.remove('native-view-transition')
      }
    },
  )
}
