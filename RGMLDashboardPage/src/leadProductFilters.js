/** Fixed filter lists (dropdown labels include "All …" sentinel values). */
export const REGION_FILTER_OPTIONS = [
  'All Regions',
  'Chennai',
  'Bengaluru',
  'Mumbai',
  'Hyderabad',
  'Delhi NCR',
]

export const SERVICE_FILTER_OPTIONS = [
  'All Services',
  'Employee Transfers',
  'Airport Transfers',
  'Spot Rental',
  'Outstation Rides',
  'Business Travel',
]

const REGION_LOOKUP = new Map(
  REGION_FILTER_OPTIONS.filter((r) => r !== 'All Regions').map((r) => [normalizeMatchKey(r), r]),
)

const SERVICE_LOOKUP = new Map(
  SERVICE_FILTER_OPTIONS.filter((s) => s !== 'All Services').map((s) => [normalizeMatchKey(s), s]),
)

/** Delhi NCR aliases in city / address / product text */
const DELHI_NCR_PATTERN = /\b(delhi\s*ncr|new\s*delhi|delhi|gurgaon|gurugram|noida|faridabad|ghaziabad)\b/i

export function normalizeMatchKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '')
}

export function splitLeadProductParts(productRaw) {
  if (!productRaw) return []
  const raw = String(productRaw).trim()
  if (!raw) return []

  const parts = raw
    .split(/,(?!\s*\n)/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  const out = []
  const seen = new Set()
  for (const p of parts) {
    const k = p.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(p)
  }
  return out
}

function canonicalRegion(value) {
  const key = normalizeMatchKey(value)
  if (!key) return ''
  if (REGION_LOOKUP.has(key)) return REGION_LOOKUP.get(key)

  if (key.includes('bengaluru') || key.includes('bangalore')) return 'Bengaluru'
  if (key.includes('chennai')) return 'Chennai'
  if (key.includes('mumbai') || key.includes('bombay')) return 'Mumbai'
  if (key.includes('hyderabad')) return 'Hyderabad'
  if (
    key.includes('delhincr') ||
    key.includes('newdelhi') ||
    key.includes('delhi') ||
    key.includes('gurgaon') ||
    key.includes('gurugram') ||
    key.includes('noida') ||
    key.includes('faridabad') ||
    key.includes('ghaziabad')
  ) {
    return 'Delhi NCR'
  }
  return ''
}

function canonicalService(value) {
  const key = normalizeMatchKey(value)
  if (!key) return ''
  if (SERVICE_LOOKUP.has(key)) return SERVICE_LOOKUP.get(key)

  for (const [svcKey, svcLabel] of SERVICE_LOOKUP.entries()) {
    if (key.includes(svcKey) || svcKey.includes(key)) return svcLabel
  }
  return ''
}

/** Primary region label for a lead (first resolved region, or empty). */
export function resolvePrimaryLeadRegion(lead) {
  const regions = resolveLeadRegions(lead)
  return regions[0] || ''
}

/** Regions inferred from Product parts, City, Region, State, or address. */
export function resolveLeadRegions(lead) {
  const found = new Set()
  const add = (value) => {
    const canon = canonicalRegion(value)
    if (canon) found.add(canon)
  }

  splitLeadProductParts(lead?.product).forEach(add)
  add(lead?.region)
  add(lead?.city)
  add(lead?.state)

  const address = String(lead?.address || '')
  if (address) {
    REGION_FILTER_OPTIONS.filter((r) => r !== 'All Regions').forEach((region) => {
      if (address.toLowerCase().includes(region.toLowerCase())) add(region)
    })
    if (DELHI_NCR_PATTERN.test(address)) add('Delhi NCR')
  }

  return Array.from(found)
}

/** Services inferred from Product field (Products / Products_1 / Product). */
export function resolveLeadServices(lead) {
  const found = new Set()
  for (const part of splitLeadProductParts(lead?.product)) {
    const canon = canonicalService(part)
    if (canon) found.add(canon)
  }
  return Array.from(found)
}

export function leadMatchesRegionFilter(lead, regionFilter) {
  if (!regionFilter || regionFilter === 'All Regions') return true
  const regions = resolveLeadRegions(lead)
  if (regions.includes(regionFilter)) return true

  const hay = [
    lead?.product,
    lead?.city,
    lead?.region,
    lead?.address,
    lead?.state,
  ]
    .filter(Boolean)
    .join(' ')
  if (!hay) return false
  if (regionFilter === 'Delhi NCR') return DELHI_NCR_PATTERN.test(hay)
  return hay.toLowerCase().includes(regionFilter.toLowerCase())
}

export function leadMatchesServiceFilter(lead, serviceFilter) {
  if (!serviceFilter || serviceFilter === 'All Services') return true
  const services = resolveLeadServices(lead)
  if (services.includes(serviceFilter)) return true

  const key = normalizeMatchKey(serviceFilter)
  const productKey = normalizeMatchKey(lead?.product)
  if (!productKey) return false
  return productKey.includes(key) || key.includes(productKey)
}
