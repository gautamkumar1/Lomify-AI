'use client'

/**
 * BanterLoader — animated 3×3 grid of shifting diamond tiles.
 * Exported as both `LumaSpin` (drop-in replacement) and `BanterLoader`.
 *
 * Sizes: 'sm' (0.55×), 'md' (0.85×, default), 'lg' (1×, full 72px)
 */

const SCALE = { sm: 0.55, md: 0.85, lg: 1 }

function BanterLoader({ size = 'md', className = '' }) {
  const scale = SCALE[size] ?? SCALE.md
  const dim   = Math.round(72 * scale)

  return (
    <div
      role="status"
      aria-label="Loading"
      className={className}
      style={{ width: dim, height: dim, flexShrink: 0 }}
    >
      <div
        className="banter-loader"
        style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="banter-loader__box" />
        ))}
      </div>
    </div>
  )
}

export { BanterLoader }
export { BanterLoader as LumaSpin }
export default BanterLoader
