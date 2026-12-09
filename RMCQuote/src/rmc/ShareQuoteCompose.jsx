import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { sendShareQuoteMail } from './sendShareQuoteMail.js'

const DEFAULT_SUBJECT = 'Quotation from Refex RMC'
const DEFAULT_BODY = [
  'Dear Customer,',
  '',
  'Please find attached our quotation for your reference.',
  'Kindly review the details and let us know if you need any further information.',
  '',
  'We look forward to your response.',
  '',
  'Thanks & Regards,',
  'Refex RMC Team',
].join('\n')

function customerEmailOf(value) {
  return String(value || '').trim()
}

function SuccessBurst() {
  const dots = [
    { x: -42, y: -28, delay: 0.05, color: '#34d399' },
    { x: 46, y: -24, delay: 0.1, color: '#2878B2' },
    { x: -28, y: 36, delay: 0.14, color: '#60a5fa' },
    { x: 34, y: 40, delay: 0.08, color: '#10b981' },
    { x: 0, y: -48, delay: 0.12, color: '#6ee7b7' },
    { x: -50, y: 8, delay: 0.16, color: '#93c5fd' },
    { x: 52, y: 10, delay: 0.18, color: '#34d399' },
  ]

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {dots.map((dot, index) => (
        <motion.span
          key={index}
          className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
          style={{ backgroundColor: dot.color }}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0], x: dot.x, y: dot.y, scale: [0.4, 1.15, 0.2] }}
          transition={{ duration: 1.05, delay: 0.35 + dot.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}

function SentSuccessView({ email, onDone }) {
  return (
    <motion.div
      className="relative flex min-h-[320px] flex-col items-center justify-center px-6 py-10 text-center"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="relative mb-6 flex h-28 w-28 items-center justify-center">
        <SuccessBurst />
        <motion.div
          className="absolute inset-0 rounded-full bg-emerald-100/80"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: [0.6, 1.15, 1], opacity: [0, 0.9, 1] }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
        <motion.div
          className="absolute inset-[-10px] rounded-full border-2 border-emerald-300/70"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: [0.7, 1.08, 1], opacity: [0, 0.85, 0] }}
          transition={{ duration: 1.1, delay: 0.2, ease: 'easeOut' }}
        />
        <motion.div
          className="relative z-[1] flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_12px_30px_rgba(16,185,129,0.35)]"
          initial={{ scale: 0.4, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.08 }}
        >
          <motion.svg viewBox="0 0 52 52" className="h-11 w-11" fill="none" aria-hidden>
            <motion.path
              d="M14 27.5 L22.5 35.5 L38 17.5"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.35, ease: 'easeOut' }}
            />
          </motion.svg>
        </motion.div>

        <motion.span
          className="absolute -right-1 top-2 z-[2] inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#2878B2] text-white shadow-lg"
          initial={{ opacity: 0, y: 18, x: -8, scale: 0.6 }}
          animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 14, delay: 0.45 }}
        >
          <i className="ri-send-plane-fill text-base" aria-hidden />
        </motion.span>
      </div>

      <motion.p
        className="text-xl font-semibold tracking-tight text-slate-900"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.35 }}
      >
        Successfully sent to the customer
      </motion.p>
      <motion.p
        className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.35 }}
      >
        The quotation PDF is on its way
        {email ? (
          <>
            {' '}
            to <span className="font-medium text-slate-700 break-all">{email}</span>
          </>
        ) : null}
        .
      </motion.p>

      <motion.button
        type="button"
        onClick={onDone}
        className="mt-8 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.3 }}
        whileTap={{ scale: 0.98 }}
      >
        Done
      </motion.button>
    </motion.div>
  )
}

export default function ShareQuoteCompose({
  open,
  toEmail = '',
  attachment,
  preparing = false,
  prepareError = '',
  onClose,
}) {
  const customerEmail = customerEmailOf(toEmail)
  const [subject, setSubject] = useState(DEFAULT_SUBJECT)
  const [body, setBody] = useState(DEFAULT_BODY)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [status, setStatus] = useState('')
  const [statusTone, setStatusTone] = useState('neutral')

  useEffect(() => {
    if (!open) return
    setSubject(DEFAULT_SUBJECT)
    setBody(DEFAULT_BODY)
    setSending(false)
    setSent(false)
    setStatus('')
    setStatusTone('neutral')
  }, [open, customerEmail])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape' && !sending) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, sending])

  useEffect(() => {
    if (!open || !sent) return undefined
    const timer = window.setTimeout(() => onClose(), 4200)
    return () => window.clearTimeout(timer)
  }, [open, sent, onClose])

  const filename = useMemo(
    () => String(attachment?.filename || attachment?.file?.name || 'quotation.pdf'),
    [attachment],
  )
  const ready = Boolean(attachment?.file) && !preparing && !prepareError
  const canSend = ready && Boolean(customerEmail) && !sending && !sent

  if (!open) return null

  const send = async () => {
    if (!canSend) return
    setSending(true)
    setStatus('Sending quote…')
    setStatusTone('neutral')
    try {
      await sendShareQuoteMail({
        to: customerEmail,
        subject: String(subject || DEFAULT_SUBJECT).trim(),
        body: String(body || DEFAULT_BODY).trim(),
        file: attachment.file,
        filename,
      })
      setSent(true)
      setStatus('')
      setStatusTone('success')
    } catch (error) {
      console.warn('Share quote SMTP failed:', error?.message || error)
      setStatusTone('error')
      setStatus(error?.message || 'Could not send the quote email.')
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[10020] flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="share-quote-title">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close share quote" onClick={() => !sending && onClose()} />
      <motion.div
        className="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.28)] max-h-[92vh]"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p id="share-quote-title" className="text-sm font-semibold text-slate-900">
              {sent ? 'Quote shared' : 'Share quote to customer'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {sent ? 'Delivery confirmed' : 'Sends the quotation PDF to the lead customer email'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => !sending && onClose()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            <i className="ri-close-line text-xl" aria-hidden />
          </button>
        </header>

        <AnimatePresence mode="wait">
          {sent ? (
            <SentSuccessView key="success" email={customerEmail} onDone={onClose} />
          ) : (
            <motion.div
              key="compose"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">To (customer email)</span>
                  <input
                    type="email"
                    value={customerEmail}
                    readOnly
                    placeholder="No customer email on this lead"
                    className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-900 outline-none cursor-default"
                  />
                  {!customerEmail ? (
                    <p className="mt-1 text-xs text-amber-700">This lead has no customer email — update Email_Id on the lead first.</p>
                  ) : null}
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Subject</span>
                  <input
                    type="text"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2878B2] focus:bg-white focus:ring-2 focus:ring-[#2878B2]/20"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Body</span>
                  <textarea
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    rows={4}
                    className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2878B2] focus:bg-white focus:ring-2 focus:ring-[#2878B2]/20"
                  />
                </label>

                <div>
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Attachment</span>
                  <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5">
                    <i className={`text-lg ${preparing ? 'ri-loader-4-line animate-spin text-[#2878B2]' : 'ri-attachment-2 text-slate-500'}`} aria-hidden />
                    <div className="min-w-0 flex-1">
                      {preparing ? (
                        <p className="text-sm text-slate-600">Preparing quotation PDF…</p>
                      ) : prepareError ? (
                        <p className="text-sm text-red-600">{prepareError}</p>
                      ) : ready ? (
                        <p className="truncate text-sm font-medium text-slate-800" title={filename}>
                          {filename}
                        </p>
                      ) : (
                        <p className="text-sm text-slate-500">No attachment yet</p>
                      )}
                    </div>
                  </div>
                </div>

                {status ? (
                  <p className={`text-xs leading-relaxed ${statusTone === 'error' ? 'text-red-600' : 'text-slate-600'}`}>
                    {status}
                  </p>
                ) : null}
              </div>

              <footer className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-slate-200 bg-slate-50/80 px-4 py-3 sm:px-5">
                <button
                  type="button"
                  disabled={sending}
                  onClick={onClose}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canSend}
                  onClick={send}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#2878B2] px-4 text-sm font-semibold text-white hover:bg-[#1f6496] disabled:opacity-60"
                >
                  <i className={`${sending ? 'ri-loader-4-line animate-spin' : 'ri-send-plane-fill'} text-base`} aria-hidden />
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>,
    document.body,
  )
}
