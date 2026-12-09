import cors from 'cors'
import express from 'express'
import multer from 'multer'
import nodemailer from 'nodemailer'
import { readFileSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** Lightweight .env loader (no dotenv dependency). */
function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return
  const text = readFileSync(filePath, 'utf8')
  text.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return
    const eq = trimmed.indexOf('=')
    if (eq < 1) return
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] == null || process.env[key] === '') {
      process.env[key] = value
    }
  })
}

loadEnvFile(join(__dirname, '.env'))

const PORT = Number(process.env.PORT || 8787)
const SHARED_SECRET = String(process.env.SHARE_QUOTE_MAIL_SECRET || '').trim()

const SMTP = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || 'false') === 'true',
  user: String(process.env.SMTP_USER || '').trim(),
  pass: String(process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '').replace(/\s+/g, ''),
  from: String(process.env.SMTP_FROM || process.env.SMTP_USER || '').trim(),
}

if (!SMTP.user || !SMTP.pass) {
  console.warn('[mail-proxy] SMTP_USER / SMTP_PASS missing — copy .env.example to .env and fill values')
}
if (!SHARED_SECRET) {
  console.warn('[mail-proxy] SHARE_QUOTE_MAIL_SECRET missing — set it in .env')
}

const transporter = nodemailer.createTransport({
  host: SMTP.host,
  port: SMTP.port,
  secure: SMTP.secure,
  auth: SMTP.user && SMTP.pass ? { user: SMTP.user, pass: SMTP.pass } : undefined,
})

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
})

const app = express()
app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-rmc-mail-secret', 'Accept'],
    maxAge: 86400,
  }),
)
app.options('*', cors({ origin: true }))
app.use(express.json({ limit: '20mb' }))
app.use(express.urlencoded({ extended: true, limit: '20mb' }))

function bridgeHtml(requestId, result) {
  const payload = JSON.stringify({
    source: 'rmcquote-mail-proxy',
    requestId: requestId || '',
    ok: Boolean(result.ok),
    error: result.error || null,
    messageId: result.messageId || null,
  })
  return `<!doctype html><html><body><script>
try { parent.postMessage(${payload}, '*'); } catch (e) {}
try { window.close(); } catch (e) {}
</script><p>${result.ok ? 'Sent' : 'Failed'}</p></body></html>`
}

function pdfBufferFromRequest(req) {
  if (req.file?.buffer?.length) return req.file.buffer
  const raw = String(req.body?.pdfBase64 || '').replace(/^data:application\/pdf;base64,/i, '').trim()
  if (!raw) return null
  return Buffer.from(raw, 'base64')
}

async function sendQuoteMail({ to, subject, body, filename, pdfBuffer, secret }) {
  const auth = String(secret || '').trim()
  if (!SHARED_SECRET || auth !== SHARED_SECRET) {
    const err = new Error('Unauthorized')
    err.status = 401
    throw err
  }
  if (!SMTP.user || !SMTP.pass) {
    const err = new Error('SMTP is not configured on mail-proxy')
    err.status = 500
    throw err
  }

  const trimmedTo = String(to || '').trim()
  if (!trimmedTo) {
    const err = new Error('Missing to')
    err.status = 400
    throw err
  }
  if (!pdfBuffer?.length) {
    const err = new Error('Missing PDF attachment')
    err.status = 400
    throw err
  }

  const info = await transporter.sendMail({
    from: SMTP.from.includes('<') ? SMTP.from : `"RMC Quote" <${SMTP.from}>`,
    to: trimmedTo,
    subject: String(subject || 'Quotation from Refex RMC').trim(),
    text: String(body || '').trim(),
    html: String(body || '').trim().replace(/\n/g, '<br/>'),
    attachments: [
      {
        filename: String(filename || 'quotation.pdf').trim(),
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  })

  return {
    ok: true,
    messageId: info.messageId || null,
    accepted: info.accepted || [],
    rejected: info.rejected || [],
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'rmcquote-mail-proxy' })
})

app.post('/send-quote', upload.single('file'), async (req, res) => {
  try {
    const result = await sendQuoteMail({
      to: req.body?.to,
      subject: req.body?.subject,
      body: req.body?.body,
      filename: req.body?.filename || req.file?.originalname,
      pdfBuffer: pdfBufferFromRequest(req),
      secret: req.headers['x-rmc-mail-secret'] || req.body?.secret,
    })
    return res.json(result)
  } catch (error) {
    console.error('[send-quote]', error)
    return res.status(error.status || 500).json({ ok: false, error: error?.message || String(error) })
  }
})

app.post('/send-quote-form', upload.single('file'), async (req, res) => {
  const requestId = String(req.body?.requestId || '').trim()
  try {
    const result = await sendQuoteMail({
      to: req.body?.to,
      subject: req.body?.subject,
      body: req.body?.body,
      filename: req.body?.filename || req.file?.originalname,
      pdfBuffer: pdfBufferFromRequest(req),
      secret: req.body?.secret,
    })
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(200).send(bridgeHtml(requestId, result))
  } catch (error) {
    console.error('[send-quote-form]', error)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(200).send(
      bridgeHtml(requestId, { ok: false, error: error?.message || String(error) }),
    )
  }
})

app.listen(PORT, () => {
  console.log(`RMCQuote mail proxy listening on http://localhost:${PORT}`)
  console.log(`SMTP ${SMTP.host}:${SMTP.port} as ${SMTP.user || '(not set)'} → from ${SMTP.from || '(not set)'}`)
})
