// Assembles the public site for melki.surge.sh:
//   /        -> landing page (landing/)
//   /app/    -> the MELKI web app (dist/, built by `vite build`)
// Shared assets (logo, icons, demo photos) are copied to the root for the landing page.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs'

const out = 'site'
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
if (!existsSync('dist/index.html')) throw new Error('Run `vite build` first')
cpSync('dist', `${out}/app`, { recursive: true })
cpSync('landing', out, { recursive: true })
for (const p of ['logo.svg', 'icon.svg', 'icons', 'demo']) cpSync(`public/${p}`, `${out}/${p}`, { recursive: true })
console.log('site/ ready: landing at /, app at /app/')
