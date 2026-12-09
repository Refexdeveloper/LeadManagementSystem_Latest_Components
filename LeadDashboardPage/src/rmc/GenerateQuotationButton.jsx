import { useState } from 'react'
import { canPreviewQuotation, openRmcQuotationPreview } from './printRmcQuotation.js'
import QuotationPreview from './QuotationPreview.jsx'

export default function GenerateQuotationButton({ row, user, block = false, enabled = false }) {
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  if (!enabled || !canPreviewQuotation(row)) return null
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={(event) => {
          event.stopPropagation()
          if (busy) return
          setBusy(true)
          openRmcQuotationPreview(row, user)
            .then((result) => setPreview(result))
            .catch((error) => {
              console.warn('Quotation preview failed:', error?.message || error)
              window.alert('Could not open the quotation preview. Please try again.')
            })
            .finally(() => setBusy(false))
        }}
        aria-label={busy ? 'Opening quotation' : 'Preview quotation'}
        title="Preview quotation"
        className={`inline-flex h-8 items-center justify-center gap-1 rounded-full border border-[#d7e6f2] bg-white pl-2 pr-2.5 text-[12px] font-medium leading-none tracking-tight text-[#1d5f8f] shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:border-[#2878B2] hover:bg-[#f3f8fc] disabled:opacity-60 touch-manipulation ${
          block ? 'h-10 w-full' : 'whitespace-nowrap'
        }`}
      >
        <i
          className={`${busy ? 'ri-loader-4-line animate-spin' : 'ri-eye-line'} text-[14px] leading-none`}
          aria-hidden
        />
        Quote
      </button>
      {preview ? (
        <QuotationPreview
          html={preview.html}
          file={preview.file}
          filename={preview.filename}
          allowDownload={preview.allowDownload === true && Boolean(preview.file)}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </>
  )
}
