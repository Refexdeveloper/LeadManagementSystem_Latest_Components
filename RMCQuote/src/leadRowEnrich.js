const FILLABLE_LEAD_FIELDS = [
  'fullName',
  'phoneNumber',
  'emailId',
  'product',
  'rmcProduct',
  'deadline',
  'message',
  'botsSummary',
  'recordingUrl',
  'website',
  'address',
  'leadStatus',
]

export function pickFilled(primary, fallback) {
  if (primary != null && String(primary).trim() !== '') return primary
  if (fallback != null && String(fallback).trim() !== '') return fallback
  return primary ?? fallback ?? ''
}

/** Overlay mapped detail onto a list row without blanking already-filled fields. */
export function mergeLeadPreferFilled(base, overlay) {
  if (!base) return overlay || null
  if (!overlay) return base
  const out = {
    ...base,
    ...overlay,
    id: base.id || overlay.id,
    _id: base._id || overlay._id || base.id || overlay.id,
    activityInstanceId: pickFilled(base.activityInstanceId, overlay.activityInstanceId),
    activityId: pickFilled(base.activityId, overlay.activityId),
    rawItem: base.rawItem || overlay.rawItem,
  }
  for (const field of FILLABLE_LEAD_FIELDS) {
    out[field] = pickFilled(overlay[field], base[field])
  }
  // Queue/list _status is authoritative for table badges. Admin/detail payloads often
  // report Completed for a participated step even when the lead is still In progress.
  out.status = pickFilled(base.status, overlay.status)
  if (Array.isArray(overlay.followUpDetails) && overlay.followUpDetails.length) {
    out.followUpDetails = overlay.followUpDetails
  } else if (Array.isArray(base.followUpDetails)) {
    out.followUpDetails = base.followUpDetails
  }
  return out
}

/** Keep list/queue workflow status when applying accordion/detail enrichment. */
export function withPreservedListStatus(listRow, enriched) {
  if (!enriched) return enriched
  const listStatus = String(listRow?.status || '').trim()
  if (!listStatus) return enriched
  return { ...enriched, status: listStatus }
}

/** Merge admin/KPI list fields into slim myitems/pending rows (deadline, product, bot fields, etc.). */
export function enrichLeadRowFromKpi(row, kpiLeads) {
  if (!row || !Array.isArray(kpiLeads) || kpiLeads.length === 0) return row
  const id = String(row._id ?? row.id ?? '').trim()
  if (!id) return row
  const kpiMatch = kpiLeads.find((lead) => String(lead?._id ?? lead?.id ?? '') === id)
  if (!kpiMatch) return row
  // Prefer already-filled list/detail values; backfill empties from KPI/admin list.
  // Keep the queue row's workflow status (Participated/My Leads/My Tasks).
  return withPreservedListStatus(row, mergeLeadPreferFilled(kpiMatch, row))
}

export function resolveLeadRowView(row, detailsById, kpiLeads) {
  if (!row) return row
  const cached = detailsById?.[row.id]
  return enrichLeadRowFromKpi(cached || row, kpiLeads)
}
