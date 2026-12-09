/**
 * Copy the LMS Kissflow pages into standalone apps under Raghul_LMS,
 * matching For_Murugesh_VMS (one folder, one page, its own zip).
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT = path.join(ROOT, 'Raghul_LMS')
const LEAD_SRC = path.join(ROOT, 'src')
const RGML_SRC = path.resolve(ROOT, '../RGML_KF_Components/src')

const APPS = [
  {
    dir: 'RMCQuote',
    title: 'RMC Quote',
    component: 'RMCQuote',
    importPath: './RMCQuote.jsx',
    entry: 'RMCQuote.jsx',
    src: LEAD_SRC,
    extraDeps: {
      html2canvas: '^1.4.1',
      jspdf: '^4.2.1',
    },
  },
  {
    dir: 'LeadCEOPage',
    title: 'Lead CEO Page',
    component: 'LeadCEOPage',
    importPath: './LeadCEOPage.jsx',
    entry: 'LeadCEOPage.jsx',
    src: LEAD_SRC,
  },
  {
    dir: 'LeadDashboardPage',
    title: 'Lead Dashboard',
    component: 'LeadDashboardPage',
    importPath: './LeadDashboardPage.jsx',
    entry: 'LeadDashboardPage.jsx',
    src: LEAD_SRC,
  },
  {
    dir: 'LeadsManagementPage',
    title: 'Leads Management',
    component: 'LeadsManagementPage',
    importPath: './LeadsManagementPage.jsx',
    entry: 'LeadsManagementPage.jsx',
    src: LEAD_SRC,
  },
  {
    dir: 'RGMLDashboardPage',
    title: 'RGML Dashboard',
    component: 'RGMLDashboardPage',
    importPath: './RGMLDashboardPage.jsx',
    entry: 'RGMLDashboardPage.jsx',
    src: RGML_SRC,
  },
]

const IMPORT_RE =
  /(?:import\s+(?:[\s\S]*?from\s+)?|export\s+[\s\S]*?from\s+|import\s*\(\s*)['"](\.[^'"]+)['"]/g
const CSS_IMPORT_RE = /@import\s+['"](\.[^'"]+)['"]/g

function resolveLocal(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec)
  const candidates = [
    base,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.css`,
    `${base}.json`,
    `${base}.png`,
    `${base}.jpg`,
    `${base}.jpeg`,
    `${base}.svg`,
    `${base}.webp`,
    path.join(base, 'index.js'),
    path.join(base, 'index.jsx'),
  ]
  return candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile()) || null
}

function collectFrom(srcRoot, entryRel) {
  const files = new Set()
  const missing = []
  const queue = [path.join(srcRoot, entryRel), path.join(srcRoot, 'index.css')]
  while (queue.length) {
    const file = queue.pop()
    if (!file || files.has(file) || !fs.existsSync(file)) continue
    if (!file.startsWith(srcRoot)) continue
    files.add(file)
    const text = fs.readFileSync(file, 'utf8')
    const specs = []
    for (const re of [IMPORT_RE, CSS_IMPORT_RE]) {
      re.lastIndex = 0
      let match
      while ((match = re.exec(text))) specs.push(match[1])
    }
    for (const spec of specs) {
      const resolved = resolveLocal(file, spec)
      if (resolved) queue.push(resolved)
      else missing.push(`${path.relative(srcRoot, file)} -> ${spec}`)
    }
  }
  return { files, missing }
}

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(from, to)
}

function writeText(to, contents) {
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.writeFileSync(to, contents)
}

function packageJson(name, extraDeps = {}) {
  const dependencies = {
    '@kissflow/lowcode-client-sdk': 'latest',
    aos: '^2.3.4',
    'framer-motion': '^12.38.0',
    react: '^18.2.0',
    'react-dom': '^18.2.0',
    recharts: '^3.2.0',
    ...extraDeps,
  }
  return `${JSON.stringify(
    {
      name,
      private: true,
      version: '0.0.0',
      type: 'module',
      scripts: {
        dev: 'vite',
        zip: 'node scripts/zip.js',
        build: 'vite build',
        preview: 'vite preview',
      },
      dependencies,
      engines: { node: '^18.0.0 || >=20.0.0' },
      devDependencies: {
        '@tailwindcss/postcss': '^4.2.1',
        '@tailwindcss/vite': '^4.0.0',
        '@types/react': '^18.2.64',
        '@types/react-dom': '^18.2.21',
        '@vitejs/plugin-react': '^4.2.1',
        archiver: '^7.0.1',
        autoprefixer: '^10.4.27',
        eslint: '^8.57.0',
        'eslint-plugin-react': '^7.34.0',
        'eslint-plugin-react-hooks': '^4.6.0',
        'eslint-plugin-react-refresh': '^0.4.5',
        postcss: '^8.5.8',
        tailwindcss: '^4.0.0',
        vite: '^5.1.6',
      },
    },
    null,
    4,
  )}\n`
}

const VITE_CONFIG = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { existsSync, writeFileSync } from 'fs'
import { resolve } from 'path'

const cert = path.resolve('./cert/localhost.crt')
const key = path.resolve('./cert/localhost.key')
const https = existsSync(cert) && existsSync(key) ? { cert, key } : undefined

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        {
            name: 'emit-manifest-vite-plugin',
            writeBundle() {
                writeFileSync(
                    resolve(__dirname, 'dist/manifest.json'),
                    JSON.stringify({ Category: 'Page', Framework: 'React' }, null, 2),
                )
            },
        },
    ],
    base: '',
    build: {
        target: 'es2022',
    },
    server: {
        https,
        host: '0.0.0.0',
    },
})
`

const POSTCSS = `module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
};
`

const NPMRC = 'engine-strict=true\n'

const GITIGNORE = `logs
*.log
node_modules
dist
*.local
*.zip
.DS_Store
`

const ZIP_JS = `import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

import archiver from 'archiver'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const distPath = path.resolve(__dirname, '../dist')

const data = fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8')
const { name: packageName } = JSON.parse(data)
const zipFilePath = path.resolve(__dirname, \`../\${packageName}.zip\`)

if (fs.existsSync(zipFilePath)) {
    fs.unlinkSync(zipFilePath)
}

function removeDirSafe(targetPath, phase) {
    if (!fs.existsSync(targetPath)) return
    try {
        fs.rmSync(targetPath, {
            recursive: true,
            force: true,
            maxRetries: 6,
            retryDelay: 200,
        })
    } catch (err) {
        if (err?.code === 'EPERM' || err?.code === 'EBUSY') {
            console.warn(\`[zip] Skipping \${phase} cleanup: \${err.code} on \${targetPath}\`)
            return
        }
        throw err
    }
}
removeDirSafe(distPath, 'pre-build')

function buildProject() {
    execSync('npm run build', { stdio: 'inherit' })
}

async function zipDistFolder() {
    const output = fs.createWriteStream(zipFilePath)
    const archive = archiver('zip', { zlib: { level: 9 } })
    output.on('close', () => {})
    archive.on('error', (err) => {
        throw err
    })
    archive.pipe(output)
    archive.directory(distPath, false)
    await archive.finalize()
}

buildProject()
await zipDistFolder()
removeDirSafe(distPath, 'post-zip')
`

function indexHtml(title) {
  return `<!doctype html>
<html lang="en" style="height:100%;width:100%;">
    <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=5, user-scalable=yes" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/remixicon@4.2.0/fonts/remixicon.css" rel="stylesheet" />
        <title>${title}</title>
    </head>
    <body style="height:100%;width:100%;margin:0;">
        <div id="root" style="height:100%;min-height:100%;width:100%;background:#f3f8fb"></div>
        <script type="module" src="/src/main.jsx"></script>
    </body>
</html>
`
}

const MAIN_JSX = `import React from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.jsx'
import { SDKWrapper } from './sdk/index.js'

import './index.css'

const Root = createRoot(document.getElementById('root'))
Root.render(
    <SDKWrapper>
        <App />
    </SDKWrapper>
)
`

function appJsx(component, importPath) {
  return `import ${component} from '${importPath}'

function App() {
    return (
        <div className="rootDiv">
            <${component} />
        </div>
    )
}

export default App
`
}

function scaffold(app) {
  if (!fs.existsSync(app.src)) {
    throw new Error(`Missing source root for ${app.dir}: ${app.src}`)
  }
  const dest = path.join(OUT, app.dir)
  fs.mkdirSync(dest, { recursive: true })

  const { files, missing } = collectFrom(app.src, app.entry)
  for (const file of files) {
    const rel = path.relative(app.src, file)
    copyFile(file, path.join(dest, 'src', rel))
  }

  writeText(path.join(dest, 'src/App.jsx'), appJsx(app.component, app.importPath))
  writeText(path.join(dest, 'src/main.jsx'), MAIN_JSX)
  writeText(path.join(dest, 'package.json'), packageJson(app.dir, app.extraDeps))
  writeText(path.join(dest, 'vite.config.js'), VITE_CONFIG)
  writeText(path.join(dest, 'postcss.config.cjs'), POSTCSS)
  writeText(path.join(dest, '.npmrc'), NPMRC)
  writeText(path.join(dest, '.gitignore'), GITIGNORE)
  writeText(path.join(dest, 'index.html'), indexHtml(app.title))
  writeText(path.join(dest, 'scripts/zip.js'), ZIP_JS)
  writeText(
    path.join(dest, 'public/manifest.json'),
    `${JSON.stringify({ Category: 'Page', Framework: 'React' }, null, 2)}\n`,
  )

  const favicon = path.join(ROOT, 'Lead_Single_Component/LeadCEOPage/public/favicon.svg')
  if (fs.existsSync(favicon)) copyFile(favicon, path.join(dest, 'public/favicon.svg'))

  console.log(`${app.dir}: ${files.size} source files`)
  if (missing.length) {
    console.log(`  unresolved:`)
    for (const line of missing) console.log(`    ${line}`)
  }
}

for (const app of APPS) scaffold(app)
console.log('done')
