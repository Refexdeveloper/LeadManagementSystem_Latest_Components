import {
  SHARE_QUOTE_MAIL_PROXY_URL,
  SHARE_QUOTE_MAIL_SECRET,
} from './smtpConfig.js'

function proxyBaseUrl() {
  return String(SHARE_QUOTE_MAIL_PROXY_URL || '').replace(/\/$/, '').trim()
}

function buildFormData({ to, subject, body, file, filename, requestId }) {
  const form = new FormData()
  form.append('to', to)
  form.append('subject', subject)
  form.append('body', body)
  form.append('filename', filename)
  form.append('secret', SHARE_QUOTE_MAIL_SECRET)
  if (requestId) form.append('requestId', requestId)
  form.append('file', file, filename)
  return form
}

async function sendViaFetch(endpoint, { to, subject, body, file, filename }) {
  const response = await fetch(endpoint, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      Accept: 'application/json',
      'x-rmc-mail-secret': SHARE_QUOTE_MAIL_SECRET,
    },
    // FormData = binary PDF (much faster than giant base64 JSON)
    body: buildFormData({ to, subject, body, file, filename }),
  })

  let result = null
  try {
    result = await response.json()
  } catch {
    result = null
  }

  if (!response.ok || result?.ok === false) {
    throw new Error(result?.error || `Mail relay failed (${response.status})`)
  }
  return { ok: true, messageId: result?.messageId || null }
}

/**
 * Multipart form POST into a hidden iframe — CORS-safe and faster than base64 fields.
 */
function sendViaFormIframe(formEndpoint, { to, subject, body, file, filename }) {
  return new Promise((resolve, reject) => {
    const requestId = `rmc-mail-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const iframe = document.createElement('iframe')
    iframe.name = requestId
    iframe.setAttribute('aria-hidden', 'true')
    iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;border:0;'
    document.body.appendChild(iframe)

    let settled = false
    const cleanup = () => {
      window.removeEventListener('message', onMessage)
      window.clearTimeout(timer)
      try {
        form.remove()
      } catch {
        /* ignore */
      }
      try {
        iframe.remove()
      } catch {
        /* ignore */
      }
    }

    const finish = (fn, value) => {
      if (settled) return
      settled = true
      cleanup()
      fn(value)
    }

    const onMessage = (event) => {
      const data = event?.data
      if (!data || data.source !== 'rmcquote-mail-proxy' || data.requestId !== requestId) return
      if (data.ok) finish(resolve, { ok: true, messageId: data.messageId || null })
      else finish(reject, new Error(data.error || 'Mail relay failed'))
    }

    window.addEventListener('message', onMessage)

    const form = document.createElement('form')
    form.method = 'POST'
    form.action = formEndpoint
    form.target = requestId
    form.enctype = 'multipart/form-data'
    form.style.display = 'none'

    const fields = {
      to,
      subject,
      body,
      filename,
      requestId,
      secret: SHARE_QUOTE_MAIL_SECRET,
    }
    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = value == null ? '' : String(value)
      form.appendChild(input)
    })

    const fileInput = document.createElement('input')
    fileInput.type = 'file'
    fileInput.name = 'file'
    const transfer = new DataTransfer()
    transfer.items.add(file)
    fileInput.files = transfer.files
    form.appendChild(fileInput)

    document.body.appendChild(form)
    form.submit()

    const timer = window.setTimeout(() => {
      finish(reject, new Error('Mail send timed out waiting for relay response'))
    }, 60000)
  })
}

/**
 * Send quote email. Tries multipart fetch → multipart form/iframe.
 */
export async function sendShareQuoteMail({ to, subject, body, file, filename }) {
  const trimmedTo = String(to || '').trim()
  if (!trimmedTo) throw new Error('Customer email is missing on this lead')
  if (!file) throw new Error('Quotation PDF is missing')

  const base = proxyBaseUrl()
  if (!base) throw new Error('Mail relay URL is empty')

  const meta = {
    to: trimmedTo,
    subject: String(subject || 'Quotation from Refex RMC').trim(),
    body: String(body || '').trim(),
    file,
    filename: String(filename || file.name || 'quotation.pdf'),
  }

  const jsonEndpoint = `${base}/send-quote`
  const formEndpoint = `${base}/send-quote-form`
  const errors = []

  try {
    return await sendViaFetch(jsonEndpoint, meta)
  } catch (error) {
    errors.push(`fetch: ${error?.message || error}`)
  }

  try {
    return await sendViaFormIframe(formEndpoint, meta)
  } catch (error) {
    errors.push(`form: ${error?.message || error}`)
  }

  throw new Error(
    `Mail relay is unreachable. Keep RMCQuote/mail-proxy + Cloudflare tunnel running, then rebuild with the current tunnel URL. Details: ${errors.join(' | ')}`,
  )
}
