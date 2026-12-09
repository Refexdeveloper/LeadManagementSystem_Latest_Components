import { getApiBase } from './apiBase.js'
import {
  extractActivityInstanceIdFromItem,
  extractActivityInstanceIdFromProgress,
  isKfActivityDefinitionId,
} from './leadPopupIds.js'

const RECORDING_KEYS = ['Recording_URL', 'Recording_Url', 'RecordingURL', 'recording_url', 'Recording']

function coerceRecordingUrl(val, depth = 0) {
  if (val == null || val === '' || depth > 4) return ''
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    const text = String(val).trim()
    if (!text || text === '[object Object]') return ''
    return text
  }
  if (Array.isArray(val)) {
    for (const item of val) {
      const url = coerceRecordingUrl(item, depth + 1)
      if (url) return url
    }
    return ''
  }
  if (typeof val === 'object') {
    const link =
      val.url ||
      val.Url ||
      val.URL ||
      val.href ||
      val.Href ||
      val.link ||
      val.Link ||
      val.download_url ||
      val.DownloadUrl ||
      val.signed_url ||
      val.SignedUrl ||
      val.file_url ||
      val.FileUrl ||
      val.value ||
      val.Value
    if (link != null && link !== val) {
      const nested = coerceRecordingUrl(link, depth + 1)
      if (nested && nested !== String(val.Name || val.name || '').trim()) return nested
      if (nested && /^https?:\/\//i.test(nested)) return nested
    }
  }
  return ''
}

/** Read Recording_URL from a Kissflow item, including attachment objects and Data wrappers. */
export function extractRecordingUrl(raw) {
  if (!raw || typeof raw !== 'object') return ''
  const sources = [raw, raw.Data, raw.data].filter((src) => src && typeof src === 'object')
  for (const src of sources) {
    for (const key of RECORDING_KEYS) {
      const url = coerceRecordingUrl(src[key])
      if (url) return url
    }
    for (const [key, value] of Object.entries(src)) {
      if (!/recording/i.test(key)) continue
      const url = coerceRecordingUrl(value)
      if (url) return url
    }
  }
  return ''
}

function isKfErrorPayload(raw) {
  if (!raw || typeof raw !== 'object') return true
  if (Array.isArray(raw)) return false
  if (raw.status === 'error' || raw.error_code) return true
  if (raw.type === 'ServiceRaisedException') return true
  if (raw.Status === 'not_found') return true
  return false
}

function unwrapDetail(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (isKfErrorPayload(raw)) return null
  if (raw.Data && typeof raw.Data === 'object' && !Array.isArray(raw.Data)) return raw.Data
  if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) return raw.data
  return raw
}

function detailLooksUseful(raw) {
  const detail = unwrapDetail(raw)
  if (!detail) return false
  const keys = ['Phone_Number', 'Email_Id', 'Products', 'Products_1', 'Bots_Summary', 'Deadline', 'Untitled_Field', 'Name']
  return keys.some((key) => detail[key] != null && String(detail[key]).trim() !== '')
}

/**
 * CDN embeds (resource.as.kissflow.store) MUST use kf.api only.
 * Direct fetch() to refexgroup.kissflow.com is CORS-blocked and floods preflights.
 */
export async function fetchKfJson(kf, path) {
  if (kf?.api) {
    const resp = await kf.api(path, { method: 'GET', headers: { Accept: 'application/json' } })
    const data = resp?.data ?? resp ?? null
    if (isKfErrorPayload(data)) {
      throw new Error(data?.en_message || data?.message || `Kissflow error for ${path}`)
    }
    return data
  }
  // Local vite only — never used from kissflow.store CDN.
  const res = await fetch(getApiBase() + path, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (isKfErrorPayload(data)) {
    throw new Error(data?.en_message || data?.message || `Kissflow error for ${path}`)
  }
  return data
}

/** GET /process/2/{account}/{process}/{instanceId}/progress — one call via SDK. */
export async function fetchLeadWorkflowProgress(kf, leadPaths, instanceId) {
  if (!leadPaths || !instanceId) return null
  const progressPath = `/process/2/${leadPaths.accountId}/${leadPaths.processId}/${encodeURIComponent(String(instanceId))}/progress`
  try {
    const data = await fetchKfJson(kf, progressPath)
    return data && typeof data === 'object' ? data : null
  } catch (e) {
    console.warn('Lead workflow progress fetch failed:', e?.message || e)
    return null
  }
}

/** Cap parallel detail GETs (Project Tracker UserHubTasks uses 8; LMS stays lower to avoid 429). */
const LIST_DETAIL_CONCURRENCY = 3

export async function runWithConcurrency(items, concurrency, worker) {
  const list = Array.isArray(items) ? items : []
  if (!list.length) return []
  const limit = Math.max(1, Math.min(concurrency, list.length))
  const results = new Array(list.length)
  let nextIndex = 0
  async function runWorker() {
    for (;;) {
      const index = nextIndex
      nextIndex += 1
      if (index >= list.length) break
      results[index] = await worker(list[index], index)
    }
  }
  await Promise.all(Array.from({ length: limit }, runWorker))
  return results
}

/**
 * Minimal detail fetch (SDK only):
 *  - preferAdmin (Project Tracker list enrich): admin item first, then activity
 *  - default (accordion / assignee): activity first, then admin
 * No cross-origin fetch, no access-key fan-out, no bare /{instanceId} (404).
 */
export async function fetchLeadInstanceDetailRaw(
  kf,
  leadPaths,
  instanceId,
  activityInstanceId,
  applicationId,
  { preferAdmin = false } = {},
) {
  if (!leadPaths || !instanceId) return null
  const appId = applicationId || leadPaths.applicationId
  const appQ = `_application_id=${encodeURIComponent(appId || '')}`
  const id = encodeURIComponent(String(instanceId))

  let actId =
    activityInstanceId && !isKfActivityDefinitionId(activityInstanceId)
      ? String(activityInstanceId).trim()
      : ''

  async function tryAdmin() {
    const adminPath = `/process/2/${leadPaths.accountId}/admin/${leadPaths.processId}/${id}?${appQ}`
    try {
      const detail = unwrapDetail(await fetchKfJson(kf, adminPath))
      if (detail && detailLooksUseful(detail)) return detail
      if (detail) return detail
    } catch (e) {
      if (!/404|not found|429|not authorized|forbidden|401/i.test(String(e?.message || e))) {
        console.warn('Lead admin detail fetch failed:', e?.message || e)
      }
    }
    return null
  }

  async function tryActivity() {
    let resolvedAct = actId
    if (!resolvedAct) {
      const progress = await fetchLeadWorkflowProgress(kf, leadPaths, instanceId)
      resolvedAct = extractActivityInstanceIdFromProgress(progress) || ''
      actId = resolvedAct
    }
    if (!resolvedAct) return null
    const activityPath =
      `/process/2/${leadPaths.accountId}/${leadPaths.processId}/${id}/${encodeURIComponent(resolvedAct)}?${appQ}`
    try {
      const detail = unwrapDetail(await fetchKfJson(kf, activityPath))
      if (detail && detailLooksUseful(detail)) return detail
      if (detail) return detail
    } catch (e) {
      if (!/404|not found|429|not authorized|forbidden/i.test(String(e?.message || e))) {
        console.warn('Lead activity detail fetch failed:', e?.message || e)
      }
    }
    return null
  }

  if (preferAdmin) {
    const admin = await tryAdmin()
    if (admin) return admin
    return tryActivity()
  }

  const activity = await tryActivity()
  if (activity) return activity
  return tryAdmin()
}

/**
 * Project Tracker `enrichRawTaskRowsWithInstanceDetail` adapted for Lead My Tasks:
 * pending/myitems lists omit Phone/Email/Deadline → fill from admin (then activity) via kf.api.
 */
export async function enrichLeadListRowsWithInstanceDetail(
  kf,
  leadPaths,
  rows,
  {
    applicationId,
    concurrency = LIST_DETAIL_CONCURRENCY,
    isSparse,
    mergeDetail,
  } = {},
) {
  const list = Array.isArray(rows) ? rows : []
  if (!list.length || !kf || !leadPaths || typeof mergeDetail !== 'function') return list

  const needIdx = []
  list.forEach((row, idx) => {
    if (typeof isSparse === 'function' ? isSparse(row) : true) needIdx.push(idx)
  })
  if (!needIdx.length) return list

  const appId = applicationId || leadPaths.applicationId
  const details = await runWithConcurrency(needIdx, concurrency, async (idx) => {
    const row = list[idx]
    const id = String(row?.id || row?._id || '').trim()
    if (!id) return { idx, detail: null }
    const actId =
      String(row?.activityInstanceId || '').trim() ||
      extractActivityInstanceIdFromItem(row) ||
      extractActivityInstanceIdFromItem(row?.rawItem) ||
      ''
    try {
      const detail = await fetchLeadInstanceDetailRaw(kf, leadPaths, id, actId, appId, {
        preferAdmin: true,
      })
      return { idx, detail }
    } catch {
      return { idx, detail: null }
    }
  })

  const out = list.slice()
  for (const entry of details) {
    if (!entry?.detail) continue
    out[entry.idx] = mergeDetail(out[entry.idx], entry.detail) || out[entry.idx]
  }
  return out
}

/** Recording fallback — one admin GET via SDK only. */
export async function fetchRecordingUrlFallback(kf, leadPaths, instanceId) {
  if (!leadPaths || !instanceId) return ''
  const id = encodeURIComponent(String(instanceId))
  const appQ = `_application_id=${encodeURIComponent(leadPaths.applicationId || '')}`
  const path = `/process/2/${leadPaths.accountId}/admin/${leadPaths.processId}/${id}?${appQ}`
  try {
    const data = await fetchKfJson(kf, path)
    return extractRecordingUrl(data)
  } catch (e) {
    console.warn('Recording lookup failed:', e?.message || e)
    return ''
  }
}
