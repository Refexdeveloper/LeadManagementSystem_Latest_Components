function previewCreated(daysAgo, hour = 10) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(hour, 20, 0, 0)
  return date.toISOString()
}

const ROWS = [
  ['Rajesh Kumar', 'Draft', 'Solar EPC', 'Venwind', 0],
  ['Priya Sharma', 'Draft', 'Wind', 'RIL', 1],
  ['Ankit Verma', 'In progress', 'Hybrid', 'RRIL', 2],
  ['Meera Iyer', 'In progress', 'Solar EPC', 'Venwind', 3],
  ['Sanjay Patel', 'Completed', 'Wind', 'RIL', 5],
  ['Lakshmi Narayanan', 'Completed', 'Hybrid', 'RRIL', 7],
  ['Vikram Singh', 'Withdrawn', 'Solar EPC', 'Venwind', 9],
  ['Neha Gupta', 'Rejected', 'Wind', 'RIL', 11],
]

export function buildPreviewLeads(website) {
  return ROWS.map(([fullName, status, product, rowWebsite, daysAgo], index) => ({
    id: `preview-${index + 1}`,
    fullName,
    name: fullName,
    phoneNumber: `+91 98000 100${index}`,
    emailId: `${fullName.split(' ')[0].toLowerCase()}@example.com`,
    website: website || rowWebsite,
    status,
    product,
    createdDate: previewCreated(daysAgo),
    address: 'MG Road, Bengaluru',
    message: 'Preview lead so the page can be reviewed without Kissflow.',
    currentStep: 'Review Lead Details',
    leadStatus: status,
  }))
}

export function previewLeadsForStatus(leads, status) {
  const want = String(status || '').trim().toLowerCase()
  return leads.filter((row) => String(row.status).trim().toLowerCase() === want)
}
