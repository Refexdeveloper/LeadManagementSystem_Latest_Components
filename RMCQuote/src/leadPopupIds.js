/** Kissflow workflow activity definition ids (e.g. Activity_dux67q9IsO) — not valid in detail URLs or as instance ids. */
export function isKfActivityDefinitionId(id) {
  const s = String(id || '').trim()
  return /^Activity[_-]/i.test(s)
}

export function pickFirstActivityInstanceId(...candidates) {
  for (const c of candidates) {
    const raw = Array.isArray(c) ? c[0] : c
    const id = String(raw ?? '').trim()
    if (id && !isKfActivityDefinitionId(id)) return id
  }
  return ''
}

function normalizeStepStatus(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
}

function flattenProgressSteps(steps, out = []) {
  if (!Array.isArray(steps)) return out
  for (const s of steps) {
    if (!s || typeof s !== 'object') continue
    out.push(s)
    const processes = Array.isArray(s.Process) ? s.Process : []
    for (const p of processes) {
      if (Array.isArray(p?.Steps)) flattenProgressSteps(p.Steps, out)
    }
  }
  return out
}

function stepNodeType(step) {
  return String(step?.NodeType || step?.node_type || '')
    .trim()
    .toLowerCase()
}

/** Skip gateway/start nodes — their _activity_instance_id 404s on detail GET. */
function isDetailableProgressStep(step) {
  const node = stepNodeType(step)
  if (!node) return true
  if (node === 'parallel' || node === 'exclusive' || node === 'inclusive') return false
  if (node.includes('gateway')) return false
  if (node.includes('startevent') || node === 'start') return false
  if (node.includes('endevent') || node === 'end') return false
  return true
}

/**
 * Resolve activity instance id from GET …/progress.
 * Prefer in-progress UserTask ids (e.g. Assign Sales Person → PkE4sJ4RQTj2),
 * never the parent Parallel id (e.g. PkE4sJ4QkXoP) — that path 404s.
 */
export function extractActivityInstanceIdFromProgress(progress) {
  const flat = flattenProgressSteps(progress?.Steps)
  const readId = (s) =>
    pickFirstActivityInstanceId(
      s?._activity_instance_id,
      s?._id,
      s?.ActivityInstanceId,
      s?.activityInstanceId,
    )

  for (const s of flat) {
    const st = normalizeStepStatus(s?._status)
    if (!st.includes('inprogress') && !st.includes('in progress')) continue
    if (!isDetailableProgressStep(s)) continue
    const id = readId(s)
    if (id) return id
  }
  for (const s of flat) {
    if (!isDetailableProgressStep(s)) continue
    const id = readId(s)
    if (id) return id
  }
  for (const s of flat) {
    const id = readId(s)
    if (id) return id
  }
  return ''
}

/** SLA due date from in-progress UserTask ExpectedAt when Deadline field is empty. */
export function extractExpectedAtFromProgress(progress) {
  const flat = flattenProgressSteps(progress?.Steps)
  for (const s of flat) {
    const st = normalizeStepStatus(s?._status)
    if (!st.includes('inprogress') && !st.includes('in progress')) continue
    if (!isDetailableProgressStep(s)) continue
    const expected = s?.ExpectedAt || s?.expected_at || s?.Deadline || s?._deadline || ''
    if (expected != null && String(expected).trim() !== '') return String(expected).trim()
  }
  return ''
}

/** From process item / detail JSON (same fields as My Tasks list rows). */
export function extractActivityInstanceIdFromItem(item) {
  if (!item || typeof item !== 'object') return ''
  const ctx = Array.isArray(item._current_context) ? item._current_context : []
  const firstCtx = ctx.length > 0 ? ctx[0] : null
  return pickFirstActivityInstanceId(
    item.activityInstanceId,
    item._activity_instance_id,
    item._context_activity_instance_id,
    item._activityInstanceId,
    item._activity_instance?._id,
    item._activity_instance?.id,
    item._context_activity_instance?._id,
    item._context_activity_instance?.id,
    firstCtx?._context_activity_instance_id,
    firstCtx?._context_activity_instance,
  )
}

/**
 * Popup + detail API ids for a lead row.
 * ActivityID / ActivityInstanceId must be the activity *instance* id (e.g. PkDUOCKbCPDe), never Activity_*.
 */
export function resolveLeadPopupIds(row, { progress = null, detailRaw = null } = {}) {
  const instanceId = String(row?.id || row?._id || '').trim()
  const activityInstanceId = pickFirstActivityInstanceId(
    extractActivityInstanceIdFromItem(row),
    extractActivityInstanceIdFromItem(detailRaw),
    extractActivityInstanceIdFromProgress(progress),
  )
  const activityIdForPopup = activityInstanceId
  return { instanceId, activityInstanceId, activityIdForPopup }
}
