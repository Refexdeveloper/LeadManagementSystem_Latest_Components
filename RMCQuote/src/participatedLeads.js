import { getApiBase } from './apiBase.js'

const KF_LIST_PAGE_SIZE = 50
const KF_LIST_MAX_PAGES = 500
const LEAD_TRACKER_APPLICATION_ID = 'Lead_Trcaker_A00'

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

function extractListPayload(response) {
  if (Array.isArray(response)) return response
  if (!response || typeof response !== 'object') return []
  const direct = response.Data ?? response.data ?? response.Item ?? response.items ?? response.Rows ?? response.rows
  if (Array.isArray(direct)) return direct
  if (direct && typeof direct === 'object') {
    const nested = direct.Data ?? direct.data ?? direct.Item ?? direct.items
    if (Array.isArray(nested)) return nested
  }
  return []
}

function toText(val) {
  if (val == null) return ''
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return String(val).trim()
  if (typeof val === 'object') {
    if (Array.isArray(val)) {
      return val.map(toText).filter(Boolean).join(', ')
    }
    return String(val.Name ?? val.name ?? val.Value ?? val.value ?? val._name ?? '').trim()
  }
  return String(val).trim()
}

function normalizeFieldKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function getVal(item, keys, def = '') {
  const layers = [item, item?.Data, item?.data, item?._data].filter((layer) => layer && typeof layer === 'object')
  for (const src of layers) {
    for (const k of keys) {
      const v = src?.[k]
      if (v !== undefined && v !== null && v !== '') return v
    }
    const lowerKeys = keys.map((k) => String(k).toLowerCase())
    for (const [k, v] of Object.entries(src || {})) {
      if (v !== undefined && v !== null && v !== '' && lowerKeys.includes(String(k).toLowerCase())) return v
    }
  }
  const patterns = keys.map(normalizeFieldKey).filter(Boolean)
  for (const src of layers) {
    for (const [k, v] of Object.entries(src || {})) {
      if (v === undefined || v === null || v === '') continue
      const kn = normalizeFieldKey(k)
      if (patterns.some((p) => kn === p || (p.length > 4 && kn.includes(p)) || (kn.length > 4 && p.includes(kn)))) {
        return v
      }
    }
  }
  return def
}

function formatStatus(raw) {
  if (raw == null || raw === '') return ''
  const t = typeof raw === 'object' ? toText(raw) : String(raw).trim()
  const norm = t.replace(/\s+/g, '')
  const map = {
    InProgress: 'In progress',
    inprogress: 'In progress',
    INPROGRESS: 'In progress',
    Draft: 'Draft',
    draft: 'Draft',
    Completed: 'Completed',
    completed: 'Completed',
    Withdrawn: 'Withdrawn',
    withdrawn: 'Withdrawn',
    Rejected: 'Rejected',
    rejected: 'Rejected',
  }
  return map[t] || map[norm] || t
}

function pickRowId(item) {
  const raw = getVal(item, ['_id', 'Id', 'id', 'Lead_ID', 'Instance_Id'], '')
  if (raw == null || raw === '') return ''
  if (typeof raw === 'object') return toText(raw._id ?? raw.Id ?? raw.id ?? raw)
  return String(raw).trim()
}

function stringifyProducts(value) {
  if (!value) return ''
  if (Array.isArray(value)) {
    return value
      .map((v) => {
        if (v == null) return ''
        if (typeof v === 'string') return v.trim()
        if (typeof v === 'object') return String(v.Name ?? v.name ?? v.Value ?? v.value ?? '').trim()
        return String(v).trim()
      })
      .filter(Boolean)
      .join(', ')
  }
  return toText(value)
}

/** Map participated/activity list row to LeadsTable lead shape. */
export function mapParticipatedRowToLead(item) {
  if (!item || typeof item !== 'object') return null
  const id = pickRowId(item)
  const fullNameRaw = toText(getVal(item, ['Untitled_Field', 'Full_Name', 'Name'], ''))
  const fullName = fullNameRaw.includes(' - ')
    ? String(fullNameRaw.split(' - ').pop() || '').trim()
    : fullNameRaw

  return {
    id: id || `participated-${Math.random().toString(36).slice(2, 10)}`,
    _id: id,
    fullName: fullName || fullNameRaw,
    name: toText(getVal(item, ['Name', 'Untitled_Field'], '')) || fullName,
    phoneNumber: toText(getVal(item, ['Phone_Number', 'Phone', 'Mobile_Number', 'Contact_Number', 'PhoneNumber', 'Mobile'], '')),
    emailId: toText(getVal(item, ['Email_Id', 'Email', 'Email_ID', 'EmailId', 'Email_Address', 'EmailAddress'], '')),
    address: toText(getVal(item, ['Address_1', 'Address'], '')),
    message: toText(getVal(item, ['Your_Message', 'Message', 'Description', 'YourMessage'], '')),
    product:
      stringifyProducts(getVal(item, ['Products_List', 'Products', 'Products_1'], '')) ||
      toText(
        getVal(item, ['Product', 'Product_Name', 'Product_Type', 'Lead_Product', 'RMC_Product', 'Type', 'product', 'ProductsList'], ''),
      ),
    rmcProduct: toText(getVal(item, ['RMC_Product', 'rmcProduct'], '')),
    botsSummary: toText(
      getVal(
        item,
        ['Bots_Summary', 'Bot_Summary', 'BotsSummary', 'bots_summary', 'Bot_s_Summary', 'AI_Summary', 'Call_Summary'],
        '',
      ),
    ),
    website: toText(getVal(item, ['Website_and_form', 'Website', 'website'], '')),
    createdDate: toText(getVal(item, ['Created_at', '_created_at'], '')),
    modifiedAt: toText(getVal(item, ['_modified_at', 'Modified_at'], '')),
    completedAt: toText(getVal(item, ['_completed_at', 'Completed_at'], '')),
    deadline: toText(
      getVal(
        item,
        ['Deadline', 'Dead_Line', 'Deadline_Date_Time', 'Deadline_Date', 'SLA_Deadline', 'sla_deadline', 'deadline'],
        '',
      ),
    ),
    status: formatStatus(getVal(item, ['_status', 'Status', 'status'], '')),
    activityInstanceId: (() => {
      const raw = getVal(item, ['_activity_instance_id', 'activityInstanceId'], '')
      if (raw == null || raw === '') return ''
      return String(Array.isArray(raw) ? raw[0] : raw).trim()
    })(),
    currentStep: toText(getVal(item, ['_current_step', 'Current_step'], '')),
    rawItem: item,
  }
}

function normalizeActivitySteps(data) {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.Data)
      ? data.Data
      : Array.isArray(data?.data)
        ? data.data
        : []
  return list
    .map((step) => {
      if (!step || typeof step !== 'object') return null
      const id = pickRowId(step) || toText(step.ActivityId || step.activity_id || step.Activity_Id)
      if (!id) return null
      return {
        ...step,
        _id: id,
        StepName: toText(step.StepName || step.Name || step.ActivityName || step.step_name) || 'Participated',
        Count: Number(step.Count ?? step.count ?? step.Total ?? 0) || 0,
      }
    })
    .filter(Boolean)
}

/**
 * GET /process/2/{account}/{process}/participated/activity/count
 * @returns {Promise<Array<{ _id, StepName, Count }>>}
 */
export async function fetchParticipatedActivitySteps(kf, leadPaths) {
  if (!leadPaths?.accountId || !leadPaths?.processId) return []
  const appCandidates = [leadPaths.applicationId, LEAD_TRACKER_APPLICATION_ID, ''].filter(
    (value, index, arr) => arr.indexOf(value) === index,
  )
  for (const appId of appCandidates) {
    const appQ = appId ? `?_application_id=${encodeURIComponent(appId)}` : ''
    const path = `/process/2/${leadPaths.accountId}/${leadPaths.processId}/participated/activity/count${appQ}`
    try {
      const data = await fetchKfJson(kf, path)
      const steps = normalizeActivitySteps(data)
      if (steps.length) return steps
    } catch {
      // try next application id variant
    }
  }
  return []
}

async function fetchParticipatedPage(kf, leadPaths, activityId, pageNumber, pageSize, appId, applyPreference) {
  const appQ = appId ? `&_application_id=${encodeURIComponent(appId)}` : ''
  const path =
    `/process/2/${leadPaths.accountId}/${leadPaths.processId}/participated/activity/${encodeURIComponent(String(activityId))}` +
    `?apply_preference=${applyPreference ? 'true' : 'false'}&page_number=${pageNumber}&page_size=${pageSize}&skip_aggregation=true${appQ}`
  return fetchKfJson(kf, path)
}

function rowLooksSparse(lead) {
  if (!lead) return true
  const missingContact = !String(lead.phoneNumber || '').trim() && !String(lead.emailId || '').trim()
  const missingProduct = !String(lead.product || '').trim()
  const missingDeadline = !String(lead.deadline || '').trim()
  const missingBots = !String(lead.botsSummary || '').trim()
  return missingContact || missingProduct || missingDeadline || missingBots
}

async function fetchAllParticipatedPages(kf, leadPaths, activityId, pageSize, appId, applyPreference) {
  const merge = []
  let pageNumber = 1
  let totalCount = 0

  while (pageNumber <= KF_LIST_MAX_PAGES) {
    const response = await fetchParticipatedPage(
      kf,
      leadPaths,
      activityId,
      pageNumber,
      pageSize,
      appId,
      applyPreference,
    )
    const batch = extractListPayload(response)
      .map((row) => mapParticipatedRowToLead(row))
      .filter(Boolean)

    if (batch.length === 0) break
    merge.push(...batch)

    if (response?.Aggregation && typeof response.Aggregation === 'object') {
      const agg = Object.values(response.Aggregation)[0]
      if (agg?.Count != null) totalCount = Number(agg.Count) || merge.length
    }

    if (batch.length < pageSize) break
    pageNumber += 1
  }

  if (!totalCount) totalCount = merge.length
  return { leads: merge, totalCount }
}

/**
 * GET /process/2/{account}/{process}/participated/activity/{activityId}
 * @returns {Promise<{ leads: object[], totalCount: number }>}
 */
export async function fetchParticipatedLeadsForActivity(kf, leadPaths, activityId, pageSize = KF_LIST_PAGE_SIZE) {
  if (!leadPaths?.accountId || !leadPaths?.processId || !activityId) {
    return { leads: [], totalCount: 0 }
  }

  const appCandidates = [leadPaths.applicationId, LEAD_TRACKER_APPLICATION_ID, ''].filter(
    (value, index, arr) => arr.indexOf(value) === index,
  )

  let best = { leads: [], totalCount: 0 }

  for (const appId of appCandidates) {
    for (const applyPreference of [true, false]) {
      try {
        const result = await fetchAllParticipatedPages(kf, leadPaths, activityId, pageSize, appId, applyPreference)
        if (!result.leads.length) continue
        best = result
        const sparseCount = result.leads.filter(rowLooksSparse).length
        // Prefer a payload that already carries contact / product / SLA fields.
        if (sparseCount < result.leads.length) return result
        if (sparseCount === 0) return result
      } catch {
        // try next variant
      }
    }
  }

  return best
}
