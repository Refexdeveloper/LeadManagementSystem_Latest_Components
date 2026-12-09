import { useRef, useState } from 'react'
import {
  canGenerateQuotation,
  canPreviewQuotation,
  openRmcQuotationPreview,
  prefetchShareQuotationPdf,
  quotationPdfFile,
} from './printRmcQuotation.js'
import QuotationPreview from './QuotationPreview.jsx'
import ShareQuoteCompose from './ShareQuoteCompose.jsx'

export default function GenerateQuotationButton({ row, user, block = false, enabled = false }) {
  const [busy, setBusy] = useState(false)
  const [shareBusy, setShareBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareAttachment, setShareAttachment] = useState(null)
  const [shareError, setShareError] = useState('')
  const prefetchOnceRef = useRef(false)

  if (!enabled || !canPreviewQuotation(row)) return null

  const canShare = canGenerateQuotation(row)
  const wrapClass = block ? 'flex w-full flex-col gap-2' : 'inline-flex items-center gap-1.5'

  const warmSharePdf = () => {
    if (!canShare || prefetchOnceRef.current) return
    prefetchOnceRef.current = true
    prefetchShareQuotationPdf(row, user)
  }

  const openShare = () => {
    if (!canShare || shareBusy) return
    setShareOpen(true)
    setShareError('')

    // Reuse an already-generated downloadable PDF when available.
    if (preview?.allowDownload && preview?.file) {
      setShareAttachment({ file: preview.file, filename: preview.filename })
      return
    }

    setShareAttachment(null)
    setShareBusy(true)
    // Same promise as hover prefetch when already in flight / cached.
    quotationPdfFile(row, user, { purpose: 'share' })
      .then((result) => {
        setShareAttachment({ file: result.file, filename: result.filename })
      })
      .catch((error) => {
        console.warn('Share quotation prepare failed:', error?.message || error)
        setShareError('Could not prepare the quotation PDF. Please try again.')
      })
      .finally(() => setShareBusy(false))
  }

  return (
    <>
      <div className={wrapClass}>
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

        {canShare ? (
          <button
            type="button"
            disabled={shareBusy}
            onMouseEnter={warmSharePdf}
            onFocus={warmSharePdf}
            onTouchStart={warmSharePdf}
            onClick={(event) => {
              event.stopPropagation()
              openShare()
            }}
            aria-label="Share quote to customer"
            title="Share quote to customer"
            className={`inline-flex h-8 items-center justify-center gap-1 rounded-full border border-[#d7e6f2] bg-white px-2.5 text-[12px] font-medium leading-none tracking-tight text-[#1d5f8f] shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:border-[#2878B2] hover:bg-[#f3f8fc] disabled:opacity-60 touch-manipulation ${
              block ? 'h-10 w-full' : 'whitespace-nowrap'
            }`}
          >
            <i
              className={`${shareBusy ? 'ri-loader-4-line animate-spin' : 'ri-share-forward-line'} text-[14px] leading-none`}
              aria-hidden
            />
            {block ? 'Share' : null}
          </button>
        ) : null}
      </div>

      {preview ? (
        <QuotationPreview
          html={preview.html}
          file={preview.file}
          filename={preview.filename}
          allowDownload={preview.allowDownload === true && Boolean(preview.file)}
          onClose={() => setPreview(null)}
        />
      ) : null}

      <ShareQuoteCompose
        open={shareOpen}
        toEmail={
          row?.emailId ||
          row?.Email_Id ||
          row?.Email ||
          row?.email ||
          ''
        }
        attachment={shareAttachment}
        preparing={shareBusy}
        prepareError={shareError}
        onClose={() => {
          if (shareBusy) return
          setShareOpen(false)
          setShareAttachment(null)
          setShareError('')
        }}
      />
    </>
  )
}
