# Raghul LMS — Kissflow Custom Components

Monorepo of **Kissflow low-code custom components** for Refex lead management and RMC quotation workflows.

Each folder is a standalone Vite + React app. Build a zip from that folder and upload it as a Kissflow custom component.

---

## Components

| Folder | Purpose |
|--------|---------|
| `RMCQuote` | RMC sales quote hub — My Tasks / My Leads / Participated, quotation preview/download, **Share quote to customer** email |
| `LeadCEOPage` | CEO / leadership lead dashboard (My Team accordion, status tracker, RMC quote where applicable) |
| `LeadDashboardPage` | Lead dashboard with period filters, My Team accordion, quote actions |
| `RGMLDashboardPage` | Refex Mobility (RGML) lead dashboard |
| `LeadsManagementPage` | Leads management hub |

Optional helper:

- `_scaffold-lms-apps.mjs` — scaffolding utility used when spinning up LMS apps

Build artifacts (for Kissflow upload) live under local folders like `Build-27-2026/` and are **not** committed.

---

## Requirements

- Node.js **18+** or **20+**
- npm

---

## Quick start (any component)

```bash
cd RMCQuote          # or LeadCEOPage / LeadDashboardPage / ...
npm install
npm run dev          # local Vite preview
```

### Build Kissflow zip

```bash
cd RMCQuote
npm run zip          # runs vite build + packs dist into RMCQuote.zip
```

Upload the generated `*.zip` into Kissflow as the custom component package.

---

## RMCQuote — Share quote email (mail relay)

Browsers cannot send SMTP directly, and Kissflow blocks typical client SMTP libraries.  
`RMCQuote` sends share-mail through a small **mail-proxy** (Nodemailer + Gmail SMTP).

### 1) Configure env (do not commit secrets)

```bash
cp RMCQuote/.env.example RMCQuote/.env
cp RMCQuote/mail-proxy/.env.example RMCQuote/mail-proxy/.env
```

Fill in SMTP + proxy URL values in those `.env` files.

### 2) Run mail-proxy

```bash
cd RMCQuote/mail-proxy
npm install
npm start            # default http://localhost:8787
```

Expose it with a stable HTTPS URL (Cloud Run, VM, or a tunnel for local testing), then set:

```bash
# RMCQuote/.env
VITE_SHARE_QUOTE_MAIL_URL=https://your-mail-proxy.example.com
VITE_SHARE_QUOTE_MAIL_SECRET=your-shared-secret
```

Rebuild the component zip after changing env:

```bash
cd RMCQuote
npm run zip
```

### Share flow

1. Open Share on an RMC lead that can generate a quotation  
2. Compose uses the lead’s customer email  
3. PDF is attached and sent via the mail-proxy  

---

## Project layout

```text
Raghul_LMS/
├── README.md
├── .gitignore
├── RMCQuote/
│   ├── src/
│   ├── mail-proxy/          # Nodemailer relay for Share quote
│   ├── scripts/zip.js
│   └── package.json
├── LeadCEOPage/
├── LeadDashboardPage/
├── RGMLDashboardPage/
├── LeadsManagementPage/
└── Build-*/                 # local zip dumps (gitignored)
```

---

## Scripts (per component)

| Script | Description |
|--------|-------------|
| `npm run dev` | Local development server |
| `npm run build` | Production build into `dist/` |
| `npm run zip` | Build + create uploadable Kissflow zip |
| `npm run preview` | Preview production build |

---

## Git / GitHub notes

This repo **ignores**:

- `node_modules/`
- `dist/`, `build/`, `Build*/`
- `*.zip`
- `.env` / secret files
- Vite caches, logs, OS junk

Commit **source only**. Generate zips locally when deploying to Kissflow.

---

## Security

- Never commit SMTP passwords, app passwords, or live tunnel URLs  
- Keep secrets in `.env` (gitignored); use `.env.example` as the template  
- Rotate any credentials that were previously hardcoded in local history before making the repo public  

---

## Stack

- React 18 + Vite  
- Tailwind CSS  
- `@kissflow/lowcode-client-sdk`  
- RMCQuote extras: `html2canvas`, `jspdf`, `framer-motion`  
- Share mail relay: Express + Nodemailer (`RMCQuote/mail-proxy`)
