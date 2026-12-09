import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logoUrl from '../assets/rmc/refex-logo.png'
import barUrl from '../assets/rmc/refex-bar.png'
import letterheadUrl from '../assets/rmc/refex-letterhead.jpg'
import documentCopy from './quotationDocument.json'
import { buildLeadProcessApiPaths } from '../kfLeadPaths.js'
import { fetchLeadInstanceDetailRaw } from '../leadAccordionApi.js'

function textOf(value) {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
  if (typeof value === 'object') {
    return String(value.Name ?? value.name ?? value.Value ?? value.value ?? '').trim()
  }
  return ''
}

function pick(row, keys) {
  for (const key of keys) {
    const value = textOf(row?.[key])
    if (value) return value
  }
  const wanted = new Set(keys.map((key) => key.replace(/[^a-z0-9]/gi, '').toLowerCase()))
  for (const [key, value] of Object.entries(row || {})) {
    if (!wanted.has(String(key).replace(/[^a-z0-9]/gi, '').toLowerCase())) continue
    const text = textOf(value)
    if (text) return text
  }
  return ''
}

function flattenKfRecord(detail) {
  const out = {}
  const sources = [detail, detail?.Data, detail?.data, detail?._data].filter((value) => value && typeof value === 'object' && !Array.isArray(value))
  sources.forEach((source) => {
    Object.assign(out, source)
    const fields = source._fields || source.Fields
    if (Array.isArray(fields)) {
      fields.forEach((field) => {
        const key = field?.Id || field?.Name || field?.Field_Id || field?.fieldId
        if (!key) return
        out[key] = field.Value ?? field.value ?? field.Field_value ?? out[key]
      })
    }
  })
  return out
}

function mergeRecord(detail, row) {
  const base = flattenKfRecord(detail)
  const out = { ...base, ...(row || {}) }
  Object.entries(base).forEach(([key, value]) => {
    const current = out[key]
    const currentEmpty = Array.isArray(current) ? current.length === 0 : !textOf(current)
    const baseHas = Array.isArray(value) ? value.length > 0 : Boolean(textOf(value)) || (value && typeof value === 'object')
    if (currentEmpty && baseHas) out[key] = value
  })
  return out
}

async function withApiFields(row) {
  const kf = typeof window !== 'undefined' ? window.kf : null
  const paths = buildLeadProcessApiPaths(kf)
  const instanceId = row?.id || row?._id
  if (!paths || !instanceId) return row
  const detail = await fetchLeadInstanceDetailRaw(kf, paths, instanceId, row?.activityInstanceId)
  if (!detail) return row
  return mergeRecord(detail, row)
}

const HL_START = '\uE000'
const HL_END = '\uE001'

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function token(value) {
  return `${HL_START}${value ?? ''}${HL_END}`
}

function mark(value) {
  const text = esc(value)
  if (!text) return ''
  return `<mark class="hl">${text}</mark>`
}

function highlightMarks(html) {
  return String(html).split(HL_START).join('<mark class="hl">').split(HL_END).join('</mark>')
}

function absUrl(url) {
  try {
    return new URL(url, window.location.href).href
  } catch {
    return url
  }
}

export function isRmcWebsite(website) {
  return textOf(website).toLowerCase() === 'rmc'
}

const SALES_ORDER_STEP = 'followup lead & attach sales order'

function leadStatusKey(row) {
  return textOf(row?.status || row?.leadStatus || row?._status)
    .toLowerCase()
    .replace(/\s+/g, '')
}

function leadStepKey(row) {
  return textOf(row?.currentStep || row?._current_step || row?.Current_step)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function isCompletedLead(row) {
  const status = leadStatusKey(row)
  return status === 'completed' || status === 'complete'
}

export function canGenerateQuotation(row) {
  if (!isRmcWebsite(row?.website)) return false
  if (isCompletedLead(row)) return true
  return leadStatusKey(row) === 'inprogress' && leadStepKey(row) === SALES_ORDER_STEP
}

/** Preview for Draft and any In Progress RMC lead. Download stays on canGenerateQuotation. */
export function canPreviewQuotation(row) {
  if (!isRmcWebsite(row?.website)) return false
  if (canGenerateQuotation(row)) return true
  const status = leadStatusKey(row)
  return status === 'draft' || status === 'inprogress'
}

function formatIssueDate(value) {
  const raw = textOf(value)
  if (!raw) return ''
  const slash = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (slash) return `${slash[1].padStart(2, '0')}/${slash[2].padStart(2, '0')}/${slash[3]}`
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return raw
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${date.getFullYear()}`
}

function bare(value, fallback = '') {
  const raw = textOf(value).replace(/^₹\s*/, '').replace(/%$/, '').trim()
  return raw || fallback
}

function mixFromItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null
  const grade = textOf(item.Mix_Title_Grade ?? item.Grade__Mix_Title ?? item.Mix_Title ?? item.Grade_Mix_Title ?? item.Grade)
  const rate = textOf(item.Rate_Per_CUM_Excl_Taxes_ ?? item.Rate_Per_CUM_Excl_Taxes ?? item.Rate_Per_CUM ?? item.Rate)
  if (!grade && !rate) return null
  return { grade: grade || '—', rate: rate ? formatRate(rate) : '—' }
}

function isMixTable(value) {
  return Array.isArray(value) && value.some((item) => item && typeof item === 'object' && (item.Mix_Title_Grade || item.Grade__Mix_Title || item.Mix_Title || item.Rate_Per_CUM_Excl_Taxes_ || item.Rate_Per_CUM_Excl_Taxes))
}

function mixRows(row) {
  const collected = []
  const visit = (value) => {
    if (!isMixTable(value)) return
    value.forEach((item) => {
      const mix = mixFromItem(item)
      if (mix) collected.push(mix)
    })
  }
  const record = row || {}
  visit(record['Table::MIX_DESIGN__RATE_CHART'])
  visit(record.mixChart)
  Object.entries(record).forEach(([key, value]) => {
    if (/mix.?design|rate.?chart/i.test(key)) visit(value)
  })
  Object.values(record).forEach(visit)
  const seen = new Set()
  return collected.filter((item) => {
    const key = `${item.grade}|${item.rate}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function detentionPhrase(row) {
  return bare(pick(row, ['WaitingDetention_Charge_Rate'])) || '50 per 15 minutes / 100 per hour'
}

function formatRate(value) {
  const raw = textOf(value)
  if (!raw) return '—'
  const amount = Number(raw.replace(/,/g, ''))
  if (!Number.isFinite(amount)) return raw
  return amount.toLocaleString('en-IN')
}

export function quotationFromLead(row) {
  const contactPerson = pick(row, ['Contact_Person_Name'])
  const phone = pick(row, ['Phone_Number'])
  const email = pick(row, ['Email_Id'])
  const phoneEmail = [phone, email].filter(Boolean).join('/')
  const contact = [contactPerson, phoneEmail].filter(Boolean).join(', ')
  const dateRaw = pick(row, ['Quotation_Date'])

  return {
    reference: pick(row, ['Quotation_Ref_No']),
    date: formatIssueDate(dateRaw),
    yourReference: pick(row, ['Customer_EnquiryPO_Ref']),
    validityDays: bare(pick(row, ['Quotation_Validity_PeriodDays'])).replace(/\s*days$/i, ''),
    validityPeriod: bare(pick(row, ['This_Offer_is_valid_for'])).replace(/\s*days$/i, '') || '7–20',
    validityForDays: bare(pick(row, ['Valid_for_no_of_days'])).replace(/\s*days$/i, '') || '7–20',
    customer: pick(row, ['Customer__Company_Name']),
    address: pick(row, ['Customer_Address']),
    gstin: pick(row, ['Customer_GSTIN']),
    contact,
    project: pick(row, ['Project_Name']),
    site: pick(row, ['Site_Location']),
    quantity: pick(row, ['Total_Quantity']),
    gstPercent: bare(pick(row, ['GST_Percentage']), '18'),
    pumpingPerCum: bare(pick(row, ['Pumping_Charge_Rate']), '250'),
    mobilization: bare(pick(row, ['Lumpsum_Mobilization_Charge']), '40,000'),
    pumpMinCum: bare(pick(row, ['Pumped_Qty_CUM_per_day'])).replace(/\s*CUM$/i, '') || '30',
    pumpHeight: pick(row, ['Max_Base_Pumping_HeightFloor']) || '6th floor/30 m',
    extraPerCum: bare(pick(row, ['Additional_Height_Charge']), '100'),
    heightInterval: pick(row, ['Height_Interval_Step']) || '4 floors/interval',
    fullLoadCum: bare(pick(row, ['Qty_CUM'])).replace(/\s*CUM$/i, '') || '7',
    partLoadCharge: bare(pick(row, ['Part_Load_Charges'])) || '150–400',
    dieselStep: bare(pick(row, ['Diesel_Price_Escalation_Trigger']), '1'),
    dieselRateStep: bare(pick(row, ['Rate_Escalation_Amount']), '6–20'),
    interestRate: bare(pick(row, ['Delayed_Payment_Interest_Rate']), '18–21'),
    creditDays: bare(pick(row, ['This_Offer_is_valid_for'])).replace(/\s*days$/i, '') || '15',
    chequeCharge: bare(pick(row, ['Cheque_Collection_Charge']), '500'),
    noticeHours: bare(pick(row, ['Delivery_Schedule_Advance_Notice'])).replace(/\s*hours$/i, '') || '48',
    dischargeMinutes: bare(pick(row, ['Standard_Free_Discharge_Time'])).replace(/\s*minutes$/i, '') || '60',
    detentionCharge: detentionPhrase(row),
    detentionHours: bare(pick(row, ['Maximum_Free_Detention_Limit'])).replace(/\s*hours$/i, '') || '3',
    truckLoad: bare(pick(row, ['Delivery_is_based_on_a_full_truck_load_of_X_CUM'])).replace(/\s*CUM$/i, '') || '6–7',
    partDeliveryCum: bare(pick(row, ['Part_delivery_of_a_load_below_X_CUM'])).replace(/\s*CUM$/i, '') || '5',
    deliveryExtraCharge: bare(pick(row, ['Subject_to_an_additional_charge_of_XY_per_CUM'])) || '150–400',
    cubeQtyPerDay: bare(pick(row, ['Qty_CUM_per_day'])).replace(/\s*CUM$/i, '') || '30',
    cubeCharge: bare(pick(row, ['Cube_Testing_Charge']), '2,000'),
    discrepancyWindow: pick(row, ['Discrepancy_Reporting_Window']) || '24 hours / 2 days',
    claimDays: bare(pick(row, ['Breach_Claim_Notification_Window'])).replace(/\s*days$/i, '') || '7–40',
    quantityClaimDays: bare(pick(row, ['Delivery_Challan_Query_Window'])).replace(/\s*days$/i, '') || '7',
    forceMajeureDays: bare(pick(row, ['Force_Majeure_Notification_Window'])).replace(/\s*days$/i, '') || '15',
    poEmail: pick(row, ['Contact_Email']) || 'info@refex.co.in',
    grades: mixRows(row),
    signatory: pick(row, ['Authorized_Signatory_Name']),
    designation: pick(row, ['Authorized_Signatory_Designation']),
    signatoryContact: pick(row, ['Authorized_Signatory_Contact_Number']),
  }
}

function fillTerms(text, quote) {
  const pairs = [
    [/\[X\] CUM/g, quote.quantity ? `${token(quote.quantity)} CUM` : '[X] CUM'],
    [/\[X\] days from date of issue/g, quote.validityDays ? `${token(quote.validityDays)} days from date of issue` : '[X] days from date of issue'],
    [/This quotation is valid for \[7[–-]20\] days/g, `This quotation is valid for ${token(quote.validityForDays)} days`],
    [/This offer is valid for \[7[–-]20\] days/g, `This offer is valid for ${token(quote.validityPeriod)} days`],
    [/\[7[–-]20\] days/g, `${token(quote.validityPeriod)} days`],
    [/\[7[–-]20\]/g, token(quote.validityPeriod)],
    [/GST @ \[18\]%/g, `GST @ ${token(quote.gstPercent)}%`],
    [/₹\[250\]/g, `₹${token(quote.pumpingPerCum)}`],
    [/₹\[40,000\]/g, `₹${token(quote.mobilization)}`],
    [/below \[30\] CUM per day/g, `below ${token(quote.cubeQtyPerDay)} CUM per day`],
    [/below \[30\] CUM/g, `below ${token(quote.cubeQtyPerDay)} CUM`],
    [/above \[30\] CUM/g, `above ${token(quote.cubeQtyPerDay)} CUM`],
    [/up to \[6th floor\/30 m\]/g, `up to ${token(quote.pumpHeight)}`],
    [/₹\[100\]/g, `₹${token(quote.extraPerCum)}`],
    [/\[4 floors\/interval\]/g, token(quote.heightInterval)],
    [/full truck load of \[7\] CUM/g, `full truck load of ${token(quote.fullLoadCum)} CUM`],
    [/subject to an additional charge of ₹\[150[–-]400\]/g, `subject to an additional charge of ₹${token(quote.deliveryExtraCharge)}`],
    [/₹\[150[–-]400\]/g, `₹${token(quote.partLoadCharge)}`],
    [/every \[1\]% increase/g, `every ${token(quote.dieselStep)}% increase`],
    [/every ₹\[1\] hike/g, `every ₹${token(quote.dieselStep)} hike`],
    [/₹\[6[–-]20\]/g, `₹${token(quote.dieselRateStep)}`],
    [/\[18[–-]21\]%/g, `${token(quote.interestRate)}%`],
    [/valid for \[15\] days credit/g, `valid for ${token(quote.creditDays)} days credit`],
    [/₹\[500\]/g, `₹${token(quote.chequeCharge)}`],
    [/at least \[48\] hours/g, `at least ${token(quote.noticeHours)} hours`],
    [/is \[60\] minutes/g, `is ${token(quote.dischargeMinutes)} minutes`],
    [/₹\[50 per 15 minutes \/ 100 per hour\]/g, `₹${token(quote.detentionCharge)}`],
    [/exceeds \[3\] hours/g, `exceeds ${token(quote.detentionHours)} hours`],
    [/full truck load of \[6[–-]7\] CUM/g, `full truck load of ${token(quote.truckLoad)} CUM`],
    [/below \[5\] CUM/g, `below ${token(quote.partDeliveryCum)} CUM`],
    [/₹\[2,000\]/g, `₹${token(quote.cubeCharge)}`],
    [/within \[24 hours \/ 2 days\]/g, `within ${token(quote.discrepancyWindow)}`],
    [/within \[7[–-]40\] days/g, `within ${token(quote.claimDays)} days`],
    [/within \[7\] days of delivery/g, `within ${token(quote.quantityClaimDays)} days of delivery`],
    [/within \[15\] days of the occurrence/g, `within ${token(quote.forceMajeureDays)} days of the occurrence`],
    [/sent to \[contact\/email\]/g, `sent to ${token(quote.poEmail)}`],
  ]
  return pairs.reduce((out, [from, to]) => out.replace(from, to), text)
}

function paintLine(line, quote) {
  return highlightMarks(esc(fillTerms(line, quote))).replace(/authorized/gi, '<u>$&</u>')
}

function renderTerms(lines, quote) {
  let html = ''
  let open = false
  lines.forEach((line) => {
    const filled = paintLine(line, quote)
    if (/^[A-P]\.\s/.test(line)) {
      if (open) {
        html += '</ul>'
        open = false
      }
      // Separate underline element — html2canvas collapses border-bottom into the glyph baseline.
      html += `<h3>${filled}</h3><div class="term-rule" aria-hidden="true"></div>`
      return
    }
    if (!open) {
      html += '<ul>'
      open = true
    }
    html += `<li>${filled}</li>`
  })
  if (open) html += '</ul>'
  return html
}

function termLines() {
  return documentCopy.filter((item) => typeof item === 'string')
}

function runningHead(bar) {
  return `<header class="run">
    <div class="run-line"><span>REFEX INDUSTRIES LIMITED</span><span>Ready Mix Concrete — Quotation</span></div>
    <img class="bar" src="${bar}" alt="" />
  </header>`
}

function pageFooter(letterhead, page, total) {
  return `<footer class="foot">
    <img src="${letterhead}" alt="Refex Industries Limited" />
    <div class="pageno">Page ${page} of ${total}</div>
  </footer>`
}

function termBlockHeight(text) {
  const heading = /^[A-P]\.\s/.test(text)
  const inner = heading ? 700 : 676
  const charWidth = heading ? 7.8 : 6.6
  const font = heading ? 15 : 13.2
  const rows = Math.max(1, Math.ceil((String(text).length * charWidth) / inner))
  // Extra room for heading underline gap (term-rule) used in PDF capture.
  return heading ? 22 + rows * font * 1.35 + 22 : rows * font * 1.35 + 8
}

function packTermPages(lines, budget) {
  const pages = []
  let bucket = []
  let used = 44
  lines.forEach((line) => {
    const height = termBlockHeight(line)
    if (bucket.length && used + height > budget) {
      pages.push(bucket)
      bucket = []
      used = 0
    }
    bucket.push(line)
    used += height
  })
  if (bucket.length) pages.push(bucket)
  return pages
}

function sheet(page, body) {
  return `<section class="page" data-page="${page}">${body}</section>`
}

function buildQuotationHtml(row, user) {
  const quote = quotationFromLead(row, user)
  const logo = absUrl(logoUrl)
  const bar = absUrl(barUrl)
  const letterhead = absUrl(letterheadUrl)
  const lines = termLines()
  const closing = lines.findIndex((line) => line.startsWith('We trust the above'))
  const termPages = packTermPages(lines.slice(lines.findIndex((line) => line.startsWith('A.  Price')), closing), 820)
  const closingHeight = 210
  const lastTerms = termPages[termPages.length - 1] || []
  const lastUsed = lastTerms.reduce((sum, line) => sum + termBlockHeight(line), 0)
  if (!termPages.length || lastUsed + closingHeight > 820) termPages.push([])
  const totalPages = 2 + termPages.length
  const gradeRows = quote.grades.map((item, index) => `
    <tr class="${index % 2 === 1 ? 'alt' : ''}">
      <td class="num">${index + 1}</td>
      <td class="mix">${mark(item.grade)}</td>
      <td class="rate">${mark(item.rate === '—' ? '' : item.rate)}</td>
    </tr>`).join('')
  const notes = [
    `GST @ ${mark(quote.gstPercent)}% (CGST + SGST, or IGST as applicable) is extra on the above rates.`,
    'TCS, if applicable under Section 206C(1H) of the Income Tax Act, is extra on the above rates.',
    `Pumping charges, where required: ₹${mark(quote.pumpingPerCum)} per CUM extra. A lump-sum mobilization charge of ₹${mark(quote.mobilization)} applies for pumped quantity below ${mark(quote.pumpMinCum)} CUM per day. Pumping rates are applicable up to ${mark(quote.pumpHeight)}; an additional ₹${mark(quote.extraPerCum)} per CUM applies for every ${mark(quote.heightInterval)} beyond this height.`,
    "Rates above are based on our standard mix design as per IS 456:2000 for 'Mild' exposure condition; rates will be revised if the Customer's requirement differs.",
  ]
  const page1 = sheet(1, `
    <div class="body">
      <table class="title-box">
        <tr>
          <td>
            <div class="title">Quotation</div>
            <div class="subtitle">Ready Mix Concrete</div>
          </td>
          <td class="logo-cell"><img class="logo" src="${logo}" alt="refex" /></td>
        </tr>
      </table>
      <img class="bar gap" src="${bar}" alt="" />
      <table class="box meta">
        <tr>
          <td>
            <table class="meta-grid">
              <tr>
                <td>
                  <div class="k">OUR REFERENCE</div>
                  <div class="val">${mark(quote.reference)}</div>
                </td>
                <td>
                  <div class="k">DATE</div>
                  <div class="val">${mark(quote.date)}</div>
                </td>
              </tr>
              <tr>
                <td>
                  <div class="k space">YOUR REFERENCE</div>
                  <div class="val">${mark(quote.yourReference)}</div>
                </td>
                <td>
                  <div class="k space">VALIDITY</div>
                  <div class="val">${quote.validityDays ? `${mark(quote.validityDays)} days from date of issue` : ''}</div>
                </td>
              </tr>
            </table>
          </td>
          <td></td>
        </tr>
      </table>
      <hr class="rule" />
      <table class="box parties">
        <tr>
          <td>
            <div class="tag">TO</div>
            <p class="plain">To,</p>
            <p class="plain"><b>Customer:</b> ${mark(quote.customer)}</p>
            <p class="plain"><b>Address:</b> ${mark(quote.address)}</p>
            <p class="plain"><b>GSTIN:</b> ${mark(quote.gstin)}</p>
            <p class="plain"><b>Contact:</b> ${mark(quote.contact)}</p>
          </td>
          <td>
            <div class="tag">SUBJECT</div>
            <p class="plain">Supply of Ready Mix Concrete for ${mark(quote.project)} at ${mark(quote.site)}</p>
          </td>
        </tr>
      </table>
      <p class="salute">Dear Sir/Madam,</p>
      <p>We thank you for your enquiry and are pleased to offer our rates for supply of Ready Mix Concrete to your project as detailed below, for the given quantity of ${mark(quote.quantity)} CUM. This quotation is made on, and is subject to, the terms and conditions stated herein.</p>
    </div>
    ${pageFooter(letterhead, 1, totalPages)}
  `)
  const page2 = sheet(2, `
    ${runningHead(bar)}
    <div class="body">
      <div class="band">MIX DESIGN &amp; RATE CHART</div>
      <table class="rates">
        <thead>
          <tr>
            <th class="num">Sr No</th>
            <th class="mix">Mix Title (Grade)</th>
            <th class="rate">Rate Per CUM Excl. Taxes (₹)</th>
          </tr>
        </thead>
        <tbody>${gradeRows}</tbody>
      </table>
      <ul class="notes">${notes.map((line) => `<li>${line}</li>`).join('')}</ul>
    </div>
    ${pageFooter(letterhead, 2, totalPages)}
  `)
  const closingLines = lines.slice(closing, lines.indexOf('Yours faithfully,'))
  const closingHtml = `
      ${closingLines.map((line) => `<p class="close">${paintLine(line, quote)}</p>`).join('')}
      <p class="close faith">Yours faithfully,<br/>For Refex Industries Limited</p>
      <table class="box sign">
        <tr>
          <td>
            <div class="k">Authorized Signatory</div>
            <div class="val">${mark(quote.signatory)}</div>
            <div class="val">${mark(quote.designation)}</div>
            <div class="val">${mark(quote.signatoryContact)}</div>
          </td>
          <td></td>
        </tr>
      </table>`
  const laterPages = termPages.map((chunk, index) => sheet(index + 3, `
    ${runningHead(bar)}
    <div class="body terms">
      ${index === 0 ? '<div class="band">TERMS AND CONDITIONS</div>' : ''}
      ${renderTerms(chunk, quote)}
      ${index === termPages.length - 1 ? closingHtml : ''}
    </div>
    ${pageFooter(letterhead, index + 3, totalPages)}
  `)).join('')

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>RMC Quotation ${esc(quote.reference)}</title>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #4a4d51; }
    body { padding: 12px 0 20px; font-family: "Century Gothic", "Trebuchet MS", "Segoe UI", sans-serif; color: #222; }
    .page {
      position: relative;
      width: 794px;
      height: 1123px;
      margin: 0 auto 14px;
      background: #fff;
      overflow: hidden;
    }
    .body { position: absolute; top: 28px; left: 40px; right: 40px; bottom: 176px; overflow: hidden; }
    .run + .body { top: 52px; }
    .run { position: absolute; top: 22px; left: 40px; right: 40px; }
    .run-line { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 3px; }
    .run-line span:first-child { color: #2878B2; font-weight: 700; font-size: 9px; letter-spacing: 0.06em; }
    .run-line span:last-child { color: #8a8f98; font-style: italic; font-size: 10px; }
    .bar { display: block; width: 100%; height: 5px; object-fit: cover; }
    .bar.gap { margin: 0 0 18px; }
    .rule { border: 0; border-top: 1px solid #d5d5d5; margin: 26px 0 22px; }
    .title-box, .box { width: 100%; border-collapse: collapse; }
    .title-box td, .box td { border: 1px solid #c8c8c8; vertical-align: middle; }
    .title-box td { height: 78px; padding: 8px 16px; }
    .title { font-size: 34px; font-weight: 700; line-height: 1; letter-spacing: -0.03em; color: #1a1a1a; }
    .subtitle { margin-top: 4px; color: #666666; font-size: 13px; }
    .logo-cell { width: 46%; text-align: center; }
    .logo { width: 168px; height: auto; display: inline-block; }
    .meta { margin-bottom: 28px; }
    .meta td, .parties td, .sign td { width: 50%; vertical-align: top; padding: 10px 12px; }
    .k { color: #8C8C8C; font-size: 7pt; font-weight: 700; letter-spacing: 0.04em; }
    .k.space { margin-top: 8px; }
    .meta-grid { width: 100%; border-collapse: collapse; }
    .meta-grid td { border: 0; width: 50%; padding: 0 10px 0 0; vertical-align: top; }
    .meta-grid .val { display: block; min-height: 16px; margin-top: 2px; }
    .val { font-weight: 700; font-size: 11pt; color: #1a1a1a; }
    .parties { margin-bottom: 22px; }
    .tag { color: #E76C30; font-weight: 700; letter-spacing: 0.04em; font-size: 8pt; margin-bottom: 6px; }
    p { margin: 0 0 8px; font-size: 12.5px; line-height: 1.45; text-align: justify; }
    .plain { margin: 0 0 2px; text-align: left; font-size: 12.5px; line-height: 1.4; }
    .salute { font-weight: 700; text-align: left; margin-bottom: 6px; }
    .band {
      background: #2878B2; color: #fff; font-weight: 700; font-size: 15px;
      letter-spacing: 0.03em; padding: 6px 10px;
    }
    table.rates { width: 100%; border-collapse: collapse; margin: 0 0 12px; table-layout: fixed; }
    table.rates th, table.rates td { text-align: center; vertical-align: middle; }
    table.rates th { background: #2878B2; color: #fff; font-size: 12px; font-weight: 700; padding: 7px 8px; }
    table.rates td { padding: 7px 8px; font-size: 13px; border-bottom: 1px solid #e4edf5; }
    table.rates tr.alt td { background: #eef4fa; }
    table.rates .num { width: 16%; }
    table.rates .mix { width: 53%; }
    table.rates .rate { width: 31%; font-weight: 700; }
    .notes { list-style: disc; margin: 0; padding: 8px 12px 8px 22px; background: #F5F7FA; border-left: 3px solid #E76C30; }
    .notes li { margin: 0 0 4.5pt; font-size: 9.5pt; line-height: 1.25; text-align: left; }
    .terms h3 {
      color: #2878B2;
      font-size: 11pt;
      font-weight: 700;
      margin: 10pt 0 0;
      padding: 0;
      line-height: 1.4;
      border: 0;
    }
    .terms h3:first-of-type { margin-top: 2px; }
    /* Standalone rule — top margin is the title→underline gap (doubled for PDF clarity). */
    .terms .term-rule {
      display: block;
      width: 100%;
      height: 1px;
      margin: 10px 0 7px;
      background: #2878B2;
      border: 0;
    }
    .terms ul { margin: 0 0 2px; padding-left: 16px; }
    .terms li { margin: 0 0 3.5pt; font-size: 9.5pt; line-height: 1.25; text-align: justify; }
    .close { text-align: left; font-size: 12.5px; margin: 0 0 8px; }
    .faith { font-weight: 700; margin-top: 12px; }
    .sign { margin-top: 8px; width: 100%; }
    .sign .k { margin-bottom: 6px; display: block; }
    .foot { position: absolute; left: 36px; right: 36px; bottom: 8px; }
    .foot img { width: 100%; height: auto; display: block; }
    .pageno { text-align: right; color: #9aa0a6; font-size: 10px; margin-top: 2px; }
    mark.hl { background: #FFFF00; color: inherit; padding: 0 1px; }
    u { text-decoration-color: #2878B2; }
  </style>
</head>
<body>
  ${page1}${page2}${laterPages}
</body>
</html>`
}

function quoteFileName(quote) {
  const slug = String(quote.customer || 'RMC')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'RMC'
  return `Quote_${slug}.pdf`
}

function waitForImages(root) {
  const images = Array.from(root.querySelectorAll('img'))
  return Promise.all(images.map((image) => {
    if (image.complete && image.naturalWidth) return Promise.resolve()
    return new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true })
      image.addEventListener('error', resolve, { once: true })
    })
  }))
}

function mountQuotation(html) {
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = 'position:fixed;top:0;left:0;width:794px;z-index:-1;pointer-events:none;background:#fff;'
  const style = parsed.querySelector('style')
  if (style) host.appendChild(style)
  const sheet = document.createElement('div')
  sheet.className = 'quotation-sheet'
  sheet.innerHTML = parsed.body.innerHTML
  host.appendChild(sheet)
  document.body.appendChild(host)
  return host
}

const pdfResultCache = new Map()
const pdfInflight = new Map()

function pdfCacheKey(row, purpose) {
  const id = row?.id || row?._id || ''
  const stamp = [
    row?.leadStatus || row?.status || '',
    row?.updatedAt || row?._modified_at || '',
    row?.emailId || '',
    purpose || 'print',
  ].join('|')
  return `${id}::${stamp}`
}

function hasShareQuoteBasics(row) {
  const customer =
    pick(row, ['Customer__Company_Name']) ||
    textOf(row?.customer) ||
    textOf(row?.fullName) ||
    textOf(row?.name)
  return Boolean(customer) && mixRows(row).length > 0
}

async function resolveQuoteSource(row, purpose) {
  // Share can skip the extra KF detail round-trip when the row already has quote fields.
  if (purpose === 'share' && hasShareQuoteBasics(row)) return row
  return withApiFields(row)
}

function waitForImagesBounded(root, timeoutMs = 1500) {
  return Promise.race([
    waitForImages(root),
    new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
  ])
}

/**
 * @param {'print'|'share'} [options.purpose]
 * share = faster/lighter PDF for email (lower scale + jpeg quality)
 */
export function quotationPdfFile(row, user, options = {}) {
  const purpose = options.purpose === 'share' ? 'share' : 'print'
  const cacheKey = pdfCacheKey(row, purpose)
  const cached = pdfResultCache.get(cacheKey)
  if (cached?.file) return Promise.resolve(cached)
  const pending = pdfInflight.get(cacheKey)
  if (pending) return pending

  const work = (async () => {
    const source = await resolveQuoteSource(row, purpose)
    const quote = quotationFromLead(source, user)
    const html = buildQuotationHtml(source, user)
    const host = mountQuotation(html)
    try {
      await (purpose === 'share' ? waitForImagesBounded(host, 1200) : waitForImages(host))
      host.querySelectorAll('mark.hl').forEach((node) => {
        const plain = document.createElement('span')
        plain.innerHTML = node.innerHTML
        node.replaceWith(plain)
      })
      const pages = Array.from(host.querySelectorAll('.page'))
      if (!pages.length) throw new Error('Quotation pages were empty')

      // Share email needs speed + smaller upload; download/print keeps sharper output.
      const scale = purpose === 'share' ? 1.15 : 2
      const jpegQuality = purpose === 'share' ? 0.68 : 0.95
      const captureOpts = {
        scale,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        imageTimeout: purpose === 'share' ? 1500 : 4000,
        width: 794,
        height: 1123,
        windowWidth: 794,
      }

      const canvases = await Promise.all(pages.map((page) => html2canvas(page, captureOpts)))

      const pdf = new jsPDF('p', 'pt', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      for (let index = 0; index < canvases.length; index += 1) {
        const canvas = canvases[index]
        if (!canvas.width || !canvas.height) throw new Error('Quotation page was empty')
        if (index > 0) pdf.addPage()
        pdf.addImage(canvas.toDataURL('image/jpeg', jpegQuality), 'JPEG', 0, 0, pageWidth, pageHeight)
      }
      const filename = quoteFileName(quote)
      pdf.setProperties({ title: filename })
      const file = new File([pdf.output('blob')], filename, { type: 'application/pdf' })
      const result = { file, filename, html, allowDownload: true }
      pdfResultCache.set(cacheKey, result)
      if (pdfResultCache.size > 16) {
        const first = pdfResultCache.keys().next().value
        pdfResultCache.delete(first)
      }
      return result
    } finally {
      host.remove()
    }
  })()

  pdfInflight.set(cacheKey, work)
  return work.finally(() => {
    pdfInflight.delete(cacheKey)
  })
}

/** Warm the share PDF cache on hover so Send feels near-instant. */
export function prefetchShareQuotationPdf(row, user) {
  if (!row || !canGenerateQuotation(row)) return Promise.resolve(null)
  return quotationPdfFile(row, user, { purpose: 'share' }).catch((error) => {
    console.warn('Share quotation prefetch failed:', error?.message || error)
    return null
  })
}

export async function openRmcQuotationPreview(row, user) {
  if (canGenerateQuotation(row)) return quotationPdfFile(row, user)
  const source = await withApiFields(row)
  const quote = quotationFromLead(source, user)
  return {
    html: buildQuotationHtml(source, user),
    file: null,
    filename: quoteFileName(quote),
    allowDownload: false,
  }
}

export function printRmcQuotation(row, user) {
  return openRmcQuotationPreview(row, user)
}
