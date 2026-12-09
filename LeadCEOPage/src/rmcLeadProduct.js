import { getApiBase } from './apiBase.js'
import { isKfActivityDefinitionId } from './leadPopupIds.js'

function textOf(value) {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(', ')
  if (typeof value === 'object') {
    return String(value.Name ?? value.name ?? value.Value ?? value.value ?? '').trim()
  }
  return ''
}

export function isRmcWebsiteName(value) {
  return textOf(value).toLowerCase() === 'rmc'
}

/** RMC leads store the table product on RMC_Product, not the generic product field. */
export function readRmcProductValue(source) {
  if (!source || typeof source !== 'object') return ''
  const layers = [source, source.Data, source.data, source._data].filter(
    (layer) => layer && typeof layer === 'object' && !Array.isArray(layer),
  )
  for (const layer of layers) {
    const value = textOf(layer.RMC_Product ?? layer.rmcProduct ?? '').trim()
    if (value) return value
  }
  return ''
}

/** Product shown in Latest Leads. RMC rows use RMC_Product only. */
export function leadTableProduct(lead) {
  if (!lead) return ''
  if (isRmcWebsiteName(lead.website)) return readRmcProductValue(lead)
  return textOf(lead.product)
}

async function fetchKfJson(kf, path) {
  if (kf?.api) {
    const resp = await kf.api(path, { method: 'GET', headers: { Accept: 'application/json' } })
    return resp?.data ?? resp ?? null
  }
  const res = await fetch(getApiBase() + path, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

async function fetchLeadInstanceDetailRaw(kf, leadPaths, instanceId, activityInstanceId) {
  if (!leadPaths || !instanceId) return null
  const appQ = `_application_id=${encodeURIComponent(leadPaths.applicationId || '')}`
  const safeActivityInstanceId =
    activityInstanceId && !isKfActivityDefinitionId(activityInstanceId) ? activityInstanceId : ''
  const detailPath = safeActivityInstanceId
    ? `/process/2/${leadPaths.accountId}/${leadPaths.processId}/${encodeURIComponent(String(instanceId))}/${encodeURIComponent(String(safeActivityInstanceId))}?${appQ}`
    : null
  const fallbackPath = `/process/2/${leadPaths.accountId}/${leadPaths.processId}/${encodeURIComponent(String(instanceId))}?${appQ}`
  try {
    if (detailPath) {
      const detail = await fetchKfJson(kf, detailPath)
      if (detail && typeof detail === 'object') return detail
    }
    return await fetchKfJson(kf, fallbackPath)
  } catch (error) {
    console.warn('Lead instance detail fetch failed:', error?.message || error)
    return null
  }
}

/** Same lookup as RMC Quote: row field, then instance detail, then the admin item. */
export async function fetchRmcProductForLead(kf, leadPaths, lead) {
  const direct = readRmcProductValue(lead) || readRmcProductValue(lead?.rawItem)
  if (direct) return direct
  const id = String(lead?.id || lead?._id || '').trim()
  if (!kf || !leadPaths || !id) return ''
  const appId = leadPaths.applicationId || ''
  try {
    const detail = await fetchLeadInstanceDetailRaw(kf, leadPaths, id, lead.activityInstanceId)
    let value = readRmcProductValue(detail) || readRmcProductValue(lead?.rawItem) || readRmcProductValue(lead)
    if (!value) {
      const admin = await fetchKfJson(
        kf,
        `/process/2/${leadPaths.accountId}/admin/${leadPaths.processId}/${encodeURIComponent(id)}?_application_id=${encodeURIComponent(appId)}`,
      )
      value = readRmcProductValue(admin)
    }
    return value || ''
  } catch (error) {
    console.warn('RMC product lookup failed:', error?.message || error)
    return ''
  }
}
