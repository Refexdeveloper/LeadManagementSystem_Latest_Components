import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

function lockFramePrinting(doc) {
  const style = doc.createElement('style')
  style.textContent = '@media print { html, body { display: none !important; } }'
  doc.head?.appendChild(style)
  const script = doc.createElement('script')
  script.textContent = `
    window.print = function () {};
    window.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'p') {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
    window.addEventListener('beforeprint', function (event) {
      if (event && event.preventDefault) event.preventDefault();
    }, true);
  `
  doc.body?.appendChild(script)
}

export default function QuotationPreview({ html, file, filename, allowDownload = false, onClose }) {
  const frameRef = useRef(null)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return undefined
    const doc = frame.contentDocument
    doc.open()
    doc.write(html)
    doc.close()
    if (!allowDownload) lockFramePrinting(doc)

    const fit = () => {
      const height = doc.body?.scrollHeight || 1100
      frame.style.height = `${height}px`
    }
    fit()
    const images = Array.from(doc.images || [])
    images.forEach((image) => image.addEventListener('load', fit))
    return () => images.forEach((image) => image.removeEventListener('load', fit))
  }, [html, allowDownload])

  useEffect(() => {
    const onKey = (event) => {
      if (!allowDownload && (event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'p') {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey, true)
    if (allowDownload) return () => window.removeEventListener('keydown', onKey, true)
    const previousPrint = window.print
    window.print = () => {}
    const blockBeforePrint = (event) => {
      event?.preventDefault?.()
    }
    window.addEventListener('beforeprint', blockBeforePrint, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('beforeprint', blockBeforePrint, true)
      window.print = previousPrint
    }
  }, [onClose, allowDownload])

  const download = () => {
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex flex-col bg-[#323639] text-white">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-black/40 px-3 sm:px-4">
        <p className="min-w-0 truncate text-sm font-medium">{filename}</p>
        <div className="flex shrink-0 items-center gap-2">
          {allowDownload ? (
            <button
              type="button"
              onClick={download}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-white px-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              <i className="ri-download-2-line text-base" aria-hidden />
              Download
            </button>
          ) : (
            <style>{'@media print { html, body { display: none !important; } }'}</style>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-white hover:bg-white/10"
            aria-label="Close preview"
          >
            <i className="ri-close-line text-xl" aria-hidden />
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-auto px-3 py-6 sm:px-6">
        <iframe
          ref={frameRef}
          title={filename}
          sandbox={allowDownload ? undefined : 'allow-same-origin'}
          className="mx-auto block w-full max-w-[820px] border-0 bg-[#4a4d51]"
        />
      </div>
    </div>,
    document.body,
  )
}
