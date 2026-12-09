/** Project Tracker visual language for Lead pages (not Venwind). */

export const PT_PAGE_SHELL =
  'tasks-fx lead-pt text-[#0e1726] bg-[#f3f8fb]'

export const PT_AVATAR =
  'h-10 w-10 shrink-0 rounded-[14px] bg-gradient-to-br from-[#17a2b4] to-[#0b5361] flex items-center justify-center text-white text-sm font-semibold shadow-[0_10px_20px_-8px_rgba(13,95,110,0.6)]'

export const PT_CARD =
  'lead-panel rounded-[20px] border border-[#e3eaef] bg-white shadow-[0_14px_40px_-18px_rgba(13,95,110,0.25)]'

export const PT_SECTION = `${PT_CARD} p-3 sm:p-4 md:p-5`

export const PT_TABLE_WRAP =
  'lead-panel rounded-[20px] border-0 sm:border sm:border-[#e3eaef] bg-transparent sm:bg-white shadow-none sm:shadow-[0_14px_40px_-18px_rgba(13,95,110,0.22)]'

export const PT_TABLE_SHELL =
  'lead-panel lead-table-shell overflow-hidden rounded-[20px] border border-[#c5d5de] bg-white shadow-[0_0_0_1px_#c5d5de,0_14px_40px_-18px_rgba(13,95,110,0.25)] lg:rounded-[22px]'

export const PT_TABLE_TOOLBAR =
  'flex flex-col gap-3 border-b border-slate-100 bg-gradient-to-r from-white to-blue-50/40 px-3 py-3 sm:flex-row sm:items-center sm:px-5 sm:py-4'

export const PT_THEAD_ROW = 'border-b border-slate-100 bg-slate-50/70'

export const PT_TABLE_PULSE =
  'ring-2 ring-[#17a2b4] ring-offset-2 ring-offset-[#f3f8fb] shadow-[0_0_0_6px_rgba(23,162,180,0.16)]'

export const PT_KPI_THEME = {
  total: {
    valueClass: 'text-[#2B5AED]',
    iconWrap: 'bg-[#2B5AED]/15 text-[#2B5AED] ring-1 ring-[#2B5AED]/20',
    cardBg: 'from-sky-50/92 via-white to-indigo-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(43,90,237,0.22)]',
    hoverRing: 'hover:ring-[#2B5AED]/25 hover:border-[#2B5AED]/40',
  },
  today: {
    valueClass: 'text-[#0084AD]',
    iconWrap: 'bg-[#0084AD]/15 text-[#0084AD] ring-1 ring-[#0084AD]/20',
    cardBg: 'from-cyan-50/92 via-white to-sky-50/75',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(0,132,173,0.2)]',
    hoverRing: 'hover:ring-[#0084AD]/25 hover:border-[#0084AD]/38',
  },
  week: {
    valueClass: 'text-[#8B5CF6]',
    iconWrap: 'bg-[#8B5CF6]/15 text-[#8B5CF6] ring-1 ring-[#8B5CF6]/20',
    cardBg: 'from-violet-50/92 via-white to-purple-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(139,92,246,0.2)]',
    hoverRing: 'hover:ring-[#8B5CF6]/25 hover:border-[#8B5CF6]/38',
  },
  sources: {
    valueClass: 'text-[#F97316]',
    iconWrap: 'bg-[#F97316]/15 text-[#F97316] ring-1 ring-[#F97316]/20',
    cardBg: 'from-amber-50/92 via-white to-orange-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(249,115,22,0.2)]',
    hoverRing: 'hover:ring-[#F97316]/25 hover:border-[#F97316]/38',
  },
  pending: {
    valueClass: 'text-[#F97316]',
    iconWrap: 'bg-[#F97316]/15 text-[#F97316] ring-1 ring-[#F97316]/20',
    cardBg: 'from-amber-50/92 via-white to-orange-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(249,115,22,0.2)]',
    hoverRing: 'hover:ring-[#F97316]/25 hover:border-[#F97316]/38',
  },
  closed: {
    valueClass: 'text-[#22C55E]',
    iconWrap: 'bg-[#22C55E]/15 text-[#22C55E] ring-1 ring-[#22C55E]/20',
    cardBg: 'from-emerald-50/92 via-white to-green-50/78',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(34,197,94,0.18)]',
    hoverRing: 'hover:ring-[#22C55E]/25 hover:border-[#22C55E]/38',
  },
  pipeline: {
    valueClass: 'text-[#2B5AED]',
    iconWrap: 'bg-[#2B5AED]/15 text-[#2B5AED] ring-1 ring-[#2B5AED]/20',
    cardBg: 'from-sky-50/92 via-white to-indigo-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(43,90,237,0.22)]',
    hoverRing: 'hover:ring-[#2B5AED]/25 hover:border-[#2B5AED]/40',
  },
  weighted: {
    valueClass: 'text-[#8B5CF6]',
    iconWrap: 'bg-[#8B5CF6]/15 text-[#8B5CF6] ring-1 ring-[#8B5CF6]/20',
    cardBg: 'from-violet-50/92 via-white to-purple-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(139,92,246,0.2)]',
    hoverRing: 'hover:ring-[#8B5CF6]/25 hover:border-[#8B5CF6]/38',
  },
  near: {
    valueClass: 'text-[#0084AD]',
    iconWrap: 'bg-[#0084AD]/15 text-[#0084AD] ring-1 ring-[#0084AD]/20',
    cardBg: 'from-cyan-50/92 via-white to-sky-50/75',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(0,132,173,0.2)]',
    hoverRing: 'hover:ring-[#0084AD]/25 hover:border-[#0084AD]/38',
  },
  booked: {
    valueClass: 'text-[#22C55E]',
    iconWrap: 'bg-[#22C55E]/15 text-[#22C55E] ring-1 ring-[#22C55E]/20',
    cardBg: 'from-emerald-50/92 via-white to-green-50/78',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(34,197,94,0.18)]',
    hoverRing: 'hover:ring-[#22C55E]/25 hover:border-[#22C55E]/38',
  },
  lost: {
    valueClass: 'text-[#EF4444]',
    iconWrap: 'bg-[#EF4444]/15 text-[#EF4444] ring-1 ring-[#EF4444]/20',
    cardBg: 'from-rose-50/92 via-white to-red-50/78',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(239,68,68,0.2)]',
    hoverRing: 'hover:ring-[#EF4444]/22 hover:border-[#EF4444]/38',
  },
  all: {
    valueClass: 'text-[#0F766E]',
    iconWrap: 'bg-[#0F766E]/15 text-[#0F766E] ring-1 ring-[#0F766E]/20',
    cardBg: 'from-teal-50/92 via-white to-emerald-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(15,118,110,0.18)]',
    hoverRing: 'hover:ring-[#0F766E]/25 hover:border-[#0F766E]/38',
  },
  velocity: {
    valueClass: 'text-[#0084AD]',
    iconWrap: 'bg-[#0084AD]/15 text-[#0084AD] ring-1 ring-[#0084AD]/20',
    cardBg: 'from-cyan-50/92 via-white to-sky-50/75',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(0,132,173,0.2)]',
    hoverRing: 'hover:ring-[#0084AD]/25 hover:border-[#0084AD]/38',
  },
  peak: {
    valueClass: 'text-[#F97316]',
    iconWrap: 'bg-[#F97316]/15 text-[#F97316] ring-1 ring-[#F97316]/20',
    cardBg: 'from-amber-50/92 via-white to-orange-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(249,115,22,0.2)]',
    hoverRing: 'hover:ring-[#F97316]/25 hover:border-[#F97316]/38',
  },
  message: {
    valueClass: 'text-[#2B5AED]',
    iconWrap: 'bg-[#2B5AED]/15 text-[#2B5AED] ring-1 ring-[#2B5AED]/20',
    cardBg: 'from-sky-50/92 via-white to-indigo-50/72',
    cardShadow: 'shadow-[0_10px_28px_-14px_rgba(43,90,237,0.22)]',
    hoverRing: 'hover:ring-[#2B5AED]/25 hover:border-[#2B5AED]/40',
  },
}

export function ptKpiCardClass(theme, { active = false, clickable = false } = {}) {
  return [
    'kpi-card group relative flex h-full min-h-[88px] w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-gradient-to-br p-3 text-left sm:min-h-[112px] sm:rounded-2xl sm:p-4',
    theme?.cardBg || 'from-white via-white to-slate-50',
    theme?.cardShadow || '',
    'transition-[box-shadow,border-color,ring,transform] duration-300 ease-out',
    'hover:shadow-[0_20px_48px_-16px_rgba(15,23,42,0.22)]',
    'ring-transparent hover:ring-2',
    theme?.hoverRing || '',
    active ? 'border-[#0f6b7a] ring-2 ring-[#17a2b4]/35' : 'border-[#e3eaef]',
    clickable ? 'cursor-pointer select-none' : '',
  ].join(' ')
}
