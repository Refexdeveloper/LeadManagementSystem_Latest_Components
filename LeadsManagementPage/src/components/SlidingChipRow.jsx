import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Selected chip or tab highlight that glides to the newly chosen option.
 * Buttons must set data-chip to the same value passed as activeKey.
 */
export function SlidingChipRow({
  activeKey,
  pillClassName = '',
  className = '',
  trackClassName = '',
  scroll = false,
  children,
  ...rest
}) {
  const rowRef = useRef(null)
  const [box, setBox] = useState(null)

  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row || activeKey == null || activeKey === '') return undefined
    const btn = row.querySelector(`[data-chip="${CSS.escape(String(activeKey))}"]`)
    if (!btn) {
      setBox(null)
      return undefined
    }
    const measure = () => {
      setBox({
        left: btn.offsetLeft,
        top: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(row)
    ro.observe(btn)
    return () => ro.disconnect()
  }, [activeKey, children])

  const track = (
    <div
      ref={rowRef}
      className={scroll ? `relative flex w-max min-w-full ${trackClassName}` : `relative ${className}`}
      {...(scroll ? {} : rest)}
    >
      {box ? (
        <span
          aria-hidden
          className={`lead-chip-pill pointer-events-none absolute z-0 transition-[left,top,width,height] duration-[575ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${pillClassName}`}
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        />
      ) : null}
      {children}
    </div>
  )

  if (!scroll) return track
  return (
    <div className={`overflow-x-auto ${className}`} {...rest}>
      {track}
    </div>
  )
}
