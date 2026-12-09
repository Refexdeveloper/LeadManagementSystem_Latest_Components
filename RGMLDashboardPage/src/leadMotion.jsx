import { useEffect, useState } from 'react'

const EASE_MS = 480

function motionMs(ms) {
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0
  return ms
}

/** Keep a panel mounted long enough for its close animation. */
export function useLeadPresence(open, ms = EASE_MS) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      return undefined
    }
    setShown(false)
    const timer = window.setTimeout(() => setMounted(false), motionMs(ms))
    return () => window.clearTimeout(timer)
  }, [open, ms])

  useEffect(() => {
    if (!open || !mounted) return undefined
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setShown(true))
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [open, mounted])

  return { mounted, shown }
}

/** Table detail row that eases open and closed, then leaves the table. */
export function SmoothExpandRow({ open, colSpan, tdClassName = 'p-0', children }) {
  const { mounted, shown } = useLeadPresence(open, 720)
  if (!mounted) return null
  return (
    <tr>
      <td colSpan={colSpan} className={tdClassName}>
        <div className={`lead-reveal ${shown ? 'is-open' : ''}`}>
          <div className="lead-reveal-clip">{children}</div>
        </div>
      </td>
    </tr>
  )
}
