import {
  extractRecordingUrl,
  fetchLeadInstanceDetailRaw,
  fetchLeadWorkflowProgress,
  fetchRecordingUrlFallback,
} from './leadAccordionApi.js'
import { extractActivityInstanceIdFromProgress, extractExpectedAtFromProgress } from './leadPopupIds.js'
import { mergeLeadPreferFilled } from './leadRowEnrich.js'
import { enrichLeadFromDetailRaw } from './leadWorkflowUi.js'

function extractDeadlineFromProgress(progressRaw) {
  if (!progressRaw || typeof progressRaw !== 'object') return ''
  const queue = []
  const visit = (node) => {
    if (!node || typeof node !== 'object') return
    queue.push(node)
    if (Array.isArray(node.Steps)) node.Steps.forEach(visit)
    if (Array.isArray(node.Process)) node.Process.forEach(visit)
  }
  visit(progressRaw)
  for (const step of queue) {
    const status = String(step?._status || step?.Status || '')
      .toLowerCase()
      .replace(/\s+/g, '')
    if (status && !status.includes('inprogress')) continue
    const deadline =
      step?.Deadline || step?._deadline || step?.Dead_Line || step?.deadline || step?.SLA_Deadline || ''
    if (deadline != null && String(deadline).trim() !== '') return String(deadline).trim()
  }
  for (const step of queue) {
    const deadline =
      step?.Deadline || step?._deadline || step?.Dead_Line || step?.deadline || step?.SLA_Deadline || ''
    if (deadline != null && String(deadline).trim() !== '') return String(deadline).trim()
  }
  return ''
}

/**
 * Expand-only hydrate: progress (for activity id + SLA) then activity/admin detail.
 */
export async function hydrateAccordionLead({
  kf,
  leadPaths,
  baseRow,
  applicationId,
  mapRow,
  kpiLeads,
  enrichFromKpi,
  detailCache,
  progressCache,
}) {
  const instanceId = baseRow?._id || baseRow?.id
  if (!instanceId || !leadPaths) return null

  const progressKey = String(instanceId)
  let progressRaw = progressCache.get(progressKey)
  if (progressRaw === undefined) {
    progressRaw = await fetchLeadWorkflowProgress(kf, leadPaths, instanceId)
    progressCache.set(progressKey, progressRaw)
  }

  const activityInstanceId =
    baseRow?.activityInstanceId ||
    baseRow?._activity_instance_id ||
    extractActivityInstanceIdFromProgress(progressRaw) ||
    ''

  const detailKey = `${instanceId}:${activityInstanceId || 'none'}`
  let detailRaw = detailCache.get(detailKey)
  if (detailRaw === undefined) {
    detailRaw = await fetchLeadInstanceDetailRaw(
      kf,
      leadPaths,
      instanceId,
      activityInstanceId,
      applicationId,
    )
    detailCache.set(detailKey, detailRaw)
  }

  const mapped = detailRaw && mapRow ? mapRow(detailRaw) : null
  let merged = mapped ? mergeLeadPreferFilled(baseRow, mapped) : { ...baseRow }
  if (activityInstanceId && !String(merged.activityInstanceId || '').trim()) {
    merged = { ...merged, activityInstanceId }
  }
  if (detailRaw) merged = enrichLeadFromDetailRaw(merged, detailRaw)
  if (enrichFromKpi) merged = enrichFromKpi(merged, kpiLeads)
  if (!String(merged.deadline || '').trim()) {
    const fromProgress =
      extractExpectedAtFromProgress(progressRaw) || extractDeadlineFromProgress(progressRaw)
    if (fromProgress) merged = { ...merged, deadline: fromProgress }
  }
  if (!String(merged.recordingUrl || '').trim()) {
    const fromDetail = extractRecordingUrl(detailRaw)
    const recordingUrl = fromDetail || (await fetchRecordingUrlFallback(kf, leadPaths, instanceId))
    if (recordingUrl) merged = { ...merged, recordingUrl }
  }

  return {
    ...merged,
    workflowProgress: progressRaw,
    progressLoading: false,
    _accordionHydrated: true,
  }
}
