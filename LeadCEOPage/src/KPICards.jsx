import { useMemo, useEffect, useRef, useState } from 'react';
import VenwindKPICardsView from './venwind/components/VenwindKPICardsView.jsx';

const KPI_TONE = {
  total: 'all',
  today: 'pending_approval',
  week: 'draft',
  sources: 'returned',
  pending: 'overdue',
  closed: 'approved',
  duplicates: 'rejected',
}

const KPI_PULSE = {
  closed: 'fx-breathe',
  pending: 'fx-nudge-back',
  today: 'fx-bounce',
}

function tiltKpi(e) {
  if (!window.matchMedia('(hover: hover)').matches) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width
  const y = (e.clientY - r.top) / r.height
  el.style.setProperty('--mx', `${x * 100}%`)
  el.style.setProperty('--my', `${y * 100}%`)
  el.classList.add('tilting')
  el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 10}deg) translateY(-6px)`
}

function leaveKpi(e) {
  e.currentTarget.classList.remove('tilting')
  e.currentTarget.style.transform = ''
}

function overlayFx(el, className, html, ms) {
  const r = el.getBoundingClientRect()
  const node = document.createElement('div')
  node.className = `fx-ov ${className}`
  node.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`
  node.innerHTML = html
  document.body.appendChild(node)
  window.setTimeout(() => node.remove(), ms)
}

function burstConfetti(el) {
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const colors = ['#17a2b4', '#34d9a0', '#f39a1f', '#5fe0e6', '#ffd34d']
  for (let i = 0; i < 26; i += 1) {
    const piece = document.createElement('i')
    piece.className = 'fx-confetti'
    piece.style.background = colors[i % colors.length]
    document.body.appendChild(piece)
    const angle = Math.random() * Math.PI * 2
    const distance = 80 + Math.random() * 130
    piece.animate(
      [
        { transform: `translate(${cx}px,${cy}px) rotate(0)`, opacity: 1 },
        { transform: `translate(${cx + Math.cos(angle) * distance}px,${cy + Math.sin(angle) * distance + 70}px) rotate(200deg)`, opacity: 0 },
      ],
      { duration: 900, easing: 'cubic-bezier(.2,.7,.4,1)' },
    ).onfinish = () => piece.remove()
  }
}

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => (
  `<line class="tick" x1="24" y1="6.5" x2="24" y2="${i % 3 === 0 ? 10 : 8.5}" transform="rotate(${i * 30} 24 24)"/>`
)).join('')

const CLOCK_HTML = `<i class="fx-ring r1"></i><i class="fx-ring r2"></i><i class="fx-ring r3"></i><div class="fx-clock"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" class="face"/>${CLOCK_TICKS}<line class="hand h" x1="24" y1="24" x2="24" y2="14"/><line class="hand m" x1="24" y1="24" x2="24" y2="9"/><circle cx="24" cy="24" r="2.2" class="pin"/></svg></div>`

function pulseKpi(el, id) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.classList.remove('fx-bounce', 'fx-breathe', 'fx-nudge-back', 'fx-reject-shake')
  void el.offsetWidth
  const tone = KPI_TONE[id] || 'all'
  const clear = () => el.classList.remove('fx-bounce', 'fx-breathe', 'fx-nudge-back', 'fx-reject-shake')
  if (tone === 'pending_approval') {
    el.classList.add('fx-breathe')
    overlayFx(el, 'fx-pending', CLOCK_HTML, 1600)
  } else if (tone === 'overdue') {
    el.classList.add('fx-reject-shake')
    overlayFx(el, 'fx-overdue', '<i class="fx-wave v1"></i><i class="fx-wave v2"></i><i class="fx-wave v3"></i><div class="fx-alarm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5M4 5l3-2.5M20 5l-3-2.5"/></svg></div>', 1500)
  } else if (tone === 'approved') {
    el.classList.add('fx-breathe')
    burstConfetti(el)
  } else if (tone === 'draft') {
    el.classList.add('fx-bounce')
    overlayFx(el, 'fx-draft', '<div class="fx-sheet"><svg viewBox="0 0 120 80" class="fx-lines"><path class="l l1" d="M14 22 C30 16,44 28,60 21 S90 16,104 22"/><path class="l l2" d="M14 40 C28 35,42 46,58 39 S84 35,96 40"/><path class="l l3" d="M14 58 C24 54,36 62,48 57 S64 54,72 58"/></svg></div>', 1600)
  } else if (tone === 'returned') {
    el.classList.add('fx-nudge-back')
    overlayFx(el, 'fx-returned', '<svg viewBox="0 0 160 90" class="fx-uturn"><path class="trail" d="M140 70 H70 a28 28 0 0 1 0 -56 H40"/><path class="head" d="M52 2 L36 14 L52 26"/></svg>', 1500)
  } else if (tone === 'rejected') {
    el.classList.add('fx-reject-shake')
  } else {
    el.classList.add(KPI_PULSE[id] || 'fx-bounce')
    overlayFx(el, 'fx-all', '<div class="fx-all-glow"></div>', 1200)
  }
  window.setTimeout(clear, 1600)
}


/** Normalize status for comparisons */
function statusNorm(lead) {
  return String(lead?.status ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

/** Completed / closed (workflow finished successfully) */
function isClosedSuccess(lead) {
  const s = String(lead?.status ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
  return (
    s === 'completed' ||
    s === 'complete' ||
    s === 'closed' ||
    s.includes('completed') ||
    s.includes('closed') ||
    (s.includes('complete') && !s.includes('incomplete'))
  )
}

/** Rejected or withdrawn — terminal, not “pending” */
function isTerminalNegative(lead) {
  const s = statusNorm(lead)
  return s.includes('rejected') || s.includes('withdrawn')
}

/** Open pipeline: not completed/closed and not rejected/withdrawn */
function isOpenPipelineLead(lead) {
  return !isClosedSuccess(lead) && !isTerminalNegative(lead)
}

const KPI_COUNT_KEYS = ['total', 'today', 'thisWeek', 'sources', 'pending', 'closed', 'duplicates']

function emptyKpiCounts() {
  return { total: 0, today: 0, thisWeek: 0, sources: 0, pending: 0, closed: 0, duplicates: 0 }
}

export default function KPICards({
  leads,
  allLeads,
  datasetCapReached,
  dateRange,
  onCardClick,
  activeCardId,
  showSourcesCard = true,
  variant = 'default',
}) {
  const displayedRef = useRef(emptyKpiCounts())
  const [animatedValues, setAnimatedValues] = useState(emptyKpiCounts)
  const [barsReady, setBarsReady] = useState(false)

  const stats = useMemo(() => {
    const baseLeads = Array.isArray(allLeads) && allLeads.length ? allLeads : leads;
    const list = Array.isArray(baseLeads) ? baseLeads : [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endToday = new Date(today);
    endToday.setHours(23, 59, 59, 999);
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const fourteenDaysAgo = new Date(today);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const leadsToday = list.filter((lead) => {
      const leadDate = new Date(lead.createdDate);
      return !isNaN(leadDate.getTime()) && leadDate >= today && leadDate <= endToday;
    }).length;

    const leadsThisWeek = list.filter((lead) => {
      const leadDate = new Date(lead.createdDate);
      return !isNaN(leadDate.getTime()) && leadDate >= sevenDaysAgo && leadDate <= endToday;
    }).length;

    const leadsPrevWeek = list.filter((lead) => {
      const leadDate = new Date(lead.createdDate);
      return !isNaN(leadDate.getTime()) && leadDate >= fourteenDaysAgo && leadDate < sevenDaysAgo;
    }).length;

    const uniqueSources = new Set(
      list.map((lead) => lead.website).filter((w) => w != null && String(w).trim() !== '')
    ).size;

    const phoneNumbers = list.map((lead) => lead.phoneNumber);
    const duplicates = phoneNumbers.length - new Set(phoneNumbers).size;

    const pending = list.filter(isOpenPipelineLead).length;

    const closedLeads = list.filter(isClosedSuccess).length;

    /** Week-over-week new leads (by createdDate), live from loaded rows */
    let weekOverWeekLabel = null;
    let weekOverWeekUp = true;
    if (leadsPrevWeek > 0) {
      const pct = Math.round(((leadsThisWeek - leadsPrevWeek) / leadsPrevWeek) * 100);
      weekOverWeekLabel = `${pct >= 0 ? '+' : ''}${pct}%`;
      weekOverWeekUp = pct >= 0;
    } else if (leadsThisWeek > 0) {
      weekOverWeekLabel = 'New';
      weekOverWeekUp = true;
    }

    const total = list.length;
    const totalSubtitle = datasetCapReached
      ? `${total.toLocaleString()} shown (load cap — raise MAX_PAGES in dashboard if needed)`
      : `${total.toLocaleString()} matching filters`;

    return {
      total,
      totalSubtitle,
      today: leadsToday,
      thisWeek: leadsThisWeek,
      sources: uniqueSources,
      pending,
      closed: closedLeads,
      duplicates,
      weekOverWeekLabel,
      weekOverWeekUp,
    };
  }, [leads, allLeads, datasetCapReached]);

  useEffect(() => {
    const timer = window.setTimeout(() => setBarsReady(true), 40)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const from = { ...displayedRef.current }
    const to = emptyKpiCounts()
    KPI_COUNT_KEYS.forEach((key) => {
      to[key] = Number(stats[key]) || 0
    })
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const unchanged = KPI_COUNT_KEYS.every((key) => Math.round(from[key]) === to[key])
    if (reduceMotion || unchanged) {
      displayedRef.current = to
      setAnimatedValues(to)
      return undefined
    }

    const start = performance.now()
    const duration = 720
    let frame = 0
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      if (t >= 1) {
        displayedRef.current = to
        setAnimatedValues(to)
        return
      }
      const next = emptyKpiCounts()
      KPI_COUNT_KEYS.forEach((key) => {
        next[key] = from[key] + (to[key] - from[key]) * eased
      })
      displayedRef.current = next
      setAnimatedValues(next)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [stats.total, stats.today, stats.thisWeek, stats.sources, stats.pending, stats.closed, stats.duplicates])

  const cards = [
    {
      id: 'total',
      title: 'Total Leads',
      value: animatedValues.total,
      target: stats.total,
      subtitle: stats.totalSubtitle,
      icon: 'ri-group-line',
      gradient: 'from-sky-200 via-sky-100 to-blue-200',
      iconGradient: 'from-sky-600 to-blue-700',
      accentRgb: '14,165,233',
      // showGrowth: !!stats.weekOverWeekLabel, // Temporarily hidden; keep WoW calc for future re-enable.
      growthLabel: stats.weekOverWeekLabel || '',
      growthIcon: stats.weekOverWeekUp ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line',
    },
    {
      id: 'today',
      title: 'Leads Today',
      value: animatedValues.today,
      target: stats.today,
      subtitle: 'Today',
      icon: 'ri-user-add-line',
      gradient: 'from-emerald-200 via-mint-100 to-teal-200',
      iconGradient: 'from-emerald-600 to-teal-700',
      accentRgb: '16,185,129',
    },
    {
      id: 'week',
      title: 'Leads This Week',
      value: animatedValues.thisWeek,
      target: stats.thisWeek,
      subtitle: 'This week',
      icon: 'ri-calendar-event-line',
      gradient: 'from-violet-200 via-indigo-100 to-purple-200',
      iconGradient: 'from-violet-600 to-indigo-700',
      accentRgb: '124,58,237',
    },
    {
      id: 'sources',
      title: 'Lead Sources',
      value: animatedValues.sources,
      target: stats.sources,
      subtitle: `${stats.sources} Websites`,
      icon: 'ri-node-tree',
      gradient: 'from-orange-200 via-amber-100 to-yellow-200',
      iconGradient: 'from-amber-600 to-orange-700',
      accentRgb: '234,179,8',
    },
    {
      id: 'pending',
      title: 'Open Leads',
      value: animatedValues.pending,
      target: stats.pending,
      subtitle: 'Still open',
      icon: 'ri-notification-3-line',
      gradient: 'from-pink-200 via-rose-100 to-rose-200',
      iconGradient: 'from-rose-600 to-pink-700',
      accentRgb: '244,63,94',
    },
    {
      id: 'closed',
      title: 'Closed Leads',
      value: animatedValues.closed,
      target: stats.closed,
      subtitle: 'Completed status',
      icon: 'ri-checkbox-circle-line',
      gradient: 'from-teal-200 via-cyan-100 to-emerald-200',
      iconGradient: 'from-teal-600 to-emerald-700',
      accentRgb: '20,184,166',
    },
    // Duplicate Leads card hidden for now; re-add id 'duplicates' to cards to show again
  ]
    .filter((card) => !(dateRange === 'Today' && card.id === 'week'))
    .filter((card) => (showSourcesCard ? true : card.id !== 'sources'));

  if (variant === 'venwind') {
    return (
      <VenwindKPICardsView
        cards={cards}
        activeCardId={activeCardId}
        onCardClick={onCardClick}
      />
    );
  }

  const settledTotal = Number(stats.total) || 0

  return (
    <section className="tfx-kpis tfx-kpis-row lead-kpi-row mb-0 w-full min-w-0 max-w-full">
      <div className="grid w-full min-w-0 items-stretch gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))]">
        {cards.map((card, index) => {
          const tone = KPI_TONE[card.id] || 'all'
          const targetValue = Number(card.target) || 0
          const share = barsReady && settledTotal > 0 ? Math.min(100, (targetValue / settledTotal) * 100) : 0
          const pct = Math.round(share)
          const selected = activeCardId === card.id
          return (
            <button
              key={card.id}
              type="button"
              aria-pressed={selected}
              onClick={
                onCardClick
                  ? (e) => {
                      pulseKpi(e.currentTarget, card.id)
                      onCardClick(card.id)
                    }
                  : undefined
              }
              onMouseMove={tiltKpi}
              onMouseLeave={leaveKpi}
              className={`tfx-kpi ${tone}${selected ? ' selected' : ''}${onCardClick ? '' : ' is-static'}`}
              style={{ '--i': index }}
            >
              <span className="tfx-kpi-shine" />
              <span className="tfx-kpi-spot" />
              <div className="tfx-kpi-head">
                <div className="tfx-kpi-icon" aria-hidden="true">
                  <i className={card.icon} />
                </div>
                <div className="tfx-kpi-title">
                  <h3>{card.title}</h3>
                  <span>
                    {card.id === 'pending' || card.id === 'today' ? <i className="tfx-live-dot" /> : null}
                    {card.subtitle || 'Leads'}
                  </span>
                </div>
                <span className="tfx-kpi-chip">{pct}%</span>
              </div>
              <div className="tfx-kpi-body">
                <div>
                  <div className="tfx-kpi-num">{Math.round(Number(card.value) || 0).toLocaleString('en-IN')}</div>
                  <div className="tfx-kpi-foot">
                    <b>{pct}%</b> of {settledTotal.toLocaleString('en-IN')} leads
                  </div>
                </div>
              </div>
              <div className="tfx-kpi-progress">
                <div className="track">
                  <span className="fill" style={{ '--p': `${share}%` }} />
                </div>
                <em>{pct}%</em>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
