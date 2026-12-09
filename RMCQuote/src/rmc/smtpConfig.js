/**
 * Share-quote mail relay config.
 * Secrets come from Vite env (RMCQuote/.env) — never hardcode passwords in source.
 */
export const SHARE_QUOTE_MAIL_SECRET = String(
  import.meta.env.VITE_SHARE_QUOTE_MAIL_SECRET || '',
).trim()

/** Public HTTPS URL of RMCQuote/mail-proxy (no trailing slash). */
export const SHARE_QUOTE_MAIL_PROXY_URL = String(
  import.meta.env.VITE_SHARE_QUOTE_MAIL_URL || '',
).trim()
