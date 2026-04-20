/**
 * Confetti helpers using canvas-confetti.
 * Safe to call in SSR — only fires on client.
 */

let confetti = null

async function getConfetti() {
  if (confetti) return confetti
  const mod = await import('canvas-confetti')
  confetti = mod.default
  return confetti
}

/**
 * Clean celebratory burst — good for upload success, form submit, etc.
 */
export async function fireCelebration(options = {}) {
  const fire = await getConfetti()
  const defaults = {
    particleCount: 72,
    spread: 70,
    origin: { y: 0.62 },
    colors: ['#a3a3a3', '#d4d4d8', '#f5f5f5', '#1e1e24', '#a3a3a3', '#fff'],
    disableForReducedMotion: true,
  }
  fire({ ...defaults, ...options })
}

/**
 * Side cannons burst — used for bigger moments.
 */
export async function fireSideCannons() {
  const fire = await getConfetti()
  const shared = {
    particleCount: 45,
    spread: 55,
    colors: ['#a3a3a3', '#d4d4d8', '#f5f5f5', '#e5e7eb'],
    disableForReducedMotion: true,
  }
  fire({ ...shared, origin: { x: 0.1, y: 0.65 }, angle: 60 })
  setTimeout(() => {
    fire({ ...shared, origin: { x: 0.9, y: 0.65 }, angle: 120 })
  }, 120)
}
