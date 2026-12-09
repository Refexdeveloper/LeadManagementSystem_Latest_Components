/**
 * Optional free HTTPS relay (same Google account as tech@helpdesksupport.co.in).
 *
 * 1. https://script.google.com → New project
 * 2. Paste this file
 * 3. Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the Web App URL into RMCQuote smtpConfig.js → SHARE_QUOTE_MAIL_PROXY_URL
 *    (or VITE_SHARE_QUOTE_MAIL_URL)
 */
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}'
    var data = JSON.parse(raw)
    var to = String(data.to || '').trim()
    var subject = String(data.subject || 'Share Quote').trim()
    var body = String(data.body || '').trim()
    var filename = String(data.filename || 'quotation.pdf').trim()
    var pdfBase64 = String(data.pdfBase64 || '').replace(/^data:application\/pdf;base64,/i, '')

    if (!to) {
      return json_({ ok: false, error: 'Missing to' })
    }
    if (!pdfBase64) {
      return json_({ ok: false, error: 'Missing pdfBase64' })
    }

    var blob = Utilities.newBlob(
      Utilities.base64Decode(pdfBase64),
      'application/pdf',
      filename,
    )

    GmailApp.sendEmail(to, subject, body, {
      htmlBody: String(body).replace(/\n/g, '<br/>'),
      attachments: [blob],
      name: 'RMC Quote',
    })

    return json_({ ok: true })
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) })
  }
}

function doGet() {
  return json_({ ok: true, service: 'rmcquote-mail-gas' })
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  )
}
