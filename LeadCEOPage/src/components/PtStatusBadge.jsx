export function ptStatusTone(status) {
  const s = String(status || '').trim().toLowerCase()
  if (s.includes('completed') || s.includes('closed') || s.includes('done') || s.includes('booked')) {
    return { wrap: 'border-emerald-300 bg-emerald-50 text-[#1b7a45]', dot: 'bg-[#1b7a45]' }
  }
  if (s.includes('rejected') || s.includes('lost') || s.includes('cancel')) {
    return { wrap: 'border-red-300 bg-red-50 text-[#c62828]', dot: 'bg-[#c62828]' }
  }
  if (s.includes('withdrawn') || s.includes('hold') || s.includes('risk') || s.includes('delayed')) {
    return { wrap: 'border-orange-300 bg-orange-50 text-[#e65100]', dot: 'bg-[#e65100]' }
  }
  if (s.includes('progress') || s.includes('review') || s.includes('open') || s.includes('active')) {
    return { wrap: 'border-[#17a2b4]/45 bg-[#e7f6f8] text-[#0f6b7a]', dot: 'bg-[#17a2b4]' }
  }
  if (s.includes('draft') || s.includes('not started') || s.includes('notstarted')) {
    return { wrap: 'border-slate-300 bg-slate-50 text-[#3a4656]', dot: 'bg-slate-400' }
  }
  return { wrap: 'border-[#17a2b4]/45 bg-[#e7f6f8] text-[#0f6b7a]', dot: 'bg-[#17a2b4]' }
}

export default function PtStatusBadge({ status, label, className = '' }) {
  const tone = ptStatusTone(status)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:py-1 sm:text-xs ${tone.wrap} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {label || status || '—'}
    </span>
  )
}
