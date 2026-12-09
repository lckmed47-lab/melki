// Downloads free-licence demo photos from Wikimedia Commons (1280px thumbnails) into public/demo/
// and writes public/demo/CREDITS.md with author, licence and source for each one.
// Run: node scripts/fetch-photos.mjs
import { writeFileSync } from 'node:fs'

const UA = { 'User-Agent': 'MELKI-app-builder/1.0 (demo photos; contact via GitHub repo)' }
const PHOTOS = {
  'apt-1': 'File:Residential buildings in Oran and Mosquée Imam el-Houari.jpg',
  'apt-2': 'File:Alger Immeuble rue didouche PB280026.JPG',
  'apt-3': 'File:Alger Immeuble-Lafayette IMG 1310.jpg',
  'apt-4': 'File:Alger View Oct-2010 IMG 0570.jpg',
  'apt-5': 'File:Residential buildings in Oran 1.jpg',
  'int-1': 'File:Living room in apartment of Condomínio do Edifício Zaher, Le Blond, Rio de Janeiro, Brazil.jpg',
  'int-2': 'File:Modern kitchen and dining area with stylish furnishings and natural light in a contemporary home setting.jpg',
  'int-3': 'File:A stylish living area features a modern kitchen, comfortable seating, and large windows allowing ample natural ligh.jpg',
  'int-4': 'File:Modern dining area with stylish table and chairs in cozy interior design.jpg',
  'villa-1': 'File:3D Rendering of Modern Luxury Villa Exterior with Pool.jpg',
  'villa-2': 'File:Villa moderniste.jpg',
  'villa-3': 'File:Architectural Design by Mario Kleff in 2007 Villa 01.jpg',
  'villa-4': 'File:Villa Passlitang in Spiez am Thunersee.jpg',
  'shop-1': 'File:Woman looking at shop window (Unsplash).jpg',
  'shop-2': 'File:Storefront of Cafélia, Avenida de Roma, Lisbon, Portugal julesvernex2.jpg',
  'shop-3': 'File:The storefront. Vicenza, Italy.jpg',
  'hero-1': 'File:Alger View Oct-2010 IMG 0576.jpg',
}
const ALLOWED = /^(CC0|Public domain|CC BY(-SA)? \d\.\d)$/

const titles = Object.values(PHOTOS).join('|')
const api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&titles=' + encodeURIComponent(titles)
const pages = Object.values((await (await fetch(api, { headers: UA })).json()).query.pages)
const byTitle = Object.fromEntries(pages.map((p) => [p.title, p]))

const credits = ['# Demo photo credits', '', 'All photos from Wikimedia Commons, resized to 1280px. Licences allow reuse with attribution.', '', '| File | Author | Licence | Source |', '|---|---|---|---|']
for (const [slug, title] of Object.entries(PHOTOS)) {
  const p = byTitle[title.replace(/_/g, ' ')] || Object.values(byTitle).find((x) => x.title.normalize() === title.normalize())
  if (!p?.imageinfo) { console.warn('missing', title); continue }
  const i = p.imageinfo[0], m = i.extmetadata || {}
  const licence = m.LicenseShortName?.value || ''
  if (!ALLOWED.test(licence)) { console.warn('skipped licence', licence, title); continue }
  const author = (m.Artist?.value || 'unknown').replace(/<[^>]+>/g, '').trim()
  const img = await fetch(i.thumburl, { headers: UA })
  if (!img.ok) { console.warn('download failed', img.status, title); continue }
  const buf = Buffer.from(await img.arrayBuffer())
  writeFileSync(new URL(`../public/demo/${slug}.jpg`, import.meta.url), buf)
  credits.push(`| ${slug}.jpg | ${author.replace(/\|/g, '/')} | ${licence} | ${i.descriptionurl} |`)
  console.log(slug, Math.round(buf.length / 1024) + ' KB', licence)
  await new Promise((r) => setTimeout(r, 400))
}
writeFileSync(new URL('../public/demo/CREDITS.md', import.meta.url), credits.join('\n') + '\n')
