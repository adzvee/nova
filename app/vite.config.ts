import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
// lists every built file in the offline helper, so a new build always replaces the old one as a set
const offline = (): Plugin => ({ name: 'offline', apply: 'build', closeBundle() { const d = 'dist', files = (readdirSync(d, { recursive: true, withFileTypes: true }) as any[]).filter(f => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.') && !f.parentPath.endsWith('launch')).map(f => `${f.parentPath}/${f.name}`.slice(d.length + 1)).sort(), h = createHash('sha1'); files.forEach(f => h.update(readFileSync(`${d}/${f}`))); writeFileSync(`${d}/sw.js`, readFileSync('sw.template.js', 'utf8').replace('__V__', h.digest('hex').slice(0, 10)).replace('__F__', JSON.stringify(['./', ...files]))) } })
// a page shows nothing until the styles listed in its head have arrived, so they go after the opening screen instead
const later = (): Plugin => ({ name: 'later', apply: 'build', transformIndexHtml: { order: 'post', handler: h => { const at = /\s*<link rel="stylesheet"[^>]*>/g, css = h.match(at) || []; return h.replace(at, '').replace('</body>', css.join('') + '</body>') } } })
export default defineConfig({ base: './', plugins: [react(), later(), offline()], build: { target: 'es2022' } })
