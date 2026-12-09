import { useState } from 'react'

const PAGES = [
  { id: 'LeadDashboardPage', label: 'LeadDashboardPage', src: '/?page=live' },
  { id: 'LeadCEOPage', label: 'LeadCEOPage', src: 'http://127.0.0.1:5176/' },
  { id: 'LeadsManagementPage', label: 'LeadsManagementPage', src: 'http://127.0.0.1:5177/' },
  { id: 'RGMLDashboardPage', label: 'RGMLDashboardPage', src: 'http://127.0.0.1:5178/' },
  { id: 'RMCQuote', label: 'RMCQuote', src: 'http://127.0.0.1:5179/' },
]

function pageFromUrl() {
  const id = new URLSearchParams(window.location.search).get('app')
  return PAGES.find((page) => page.id === id) || PAGES[0]
}

export default function ThemeReviewPage() {
  const [page, setPage] = useState(pageFromUrl)

  const select = (next) => {
    setPage(next)
    const url = new URL(window.location.href)
    url.searchParams.set('review', '1')
    url.searchParams.set('app', next.id)
    window.history.replaceState(null, '', url)
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#f3f8fb]">
      <div className="z-20 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#d5e6ec] bg-[#f3f8fb] px-3 py-2.5">
        {PAGES.map((item) => {
          const on = page.id === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => select(item)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                on
                  ? 'bg-[#0f6b7a] text-white shadow-[0_8px_18px_-10px_rgba(15,107,122,0.9)]'
                  : 'border border-[#e3eaef] bg-white text-[#3a4656] hover:border-[#a9dbe2]'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>
      <iframe
        key={page.id}
        title={page.label}
        src={page.src}
        className="min-h-0 w-full flex-1 border-0 bg-[#f3f8fb]"
      />
    </div>
  )
}
