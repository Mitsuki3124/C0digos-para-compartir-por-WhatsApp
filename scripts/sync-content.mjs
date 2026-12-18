#!/usr/bin/env node
// Fuente de verdad para datos que se repiten en varios archivos:
//  - Dominio: site.config.json (siteHost) se aplica a todos los archivos de HOST_FILES.
//  - Plantillas: se cuentan las tarjetas <div class="code-card"> de index.html y se actualizan
//    "N plantillas" (index.html y llms.txt), numberOfItems y el ItemList del JSON-LD.
//  - Fondos: se cuentan wallpapers/fondoN.webp (deben ser 1..N sin huecos). Se actualizan
//    TOTAL_FONDOS (share.js y dev/share.source.js) y las imagenes de sitemap.xml.
// Uso:  node scripts/sync-content.mjs          -> escribe
//       node scripts/sync-content.mjs --check  -> solo verifica (falla si algo esta desincronizado)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const read = (f) => readFileSync(join(root, f), 'utf8');

const { siteHost } = JSON.parse(read('site.config.json'));
if (!/^[a-z0-9-]+\.pages\.dev$/.test(siteHost)) fail('siteHost invalido en site.config.json');

const HOST_RE = /[a-z0-9-]+\.pages\.dev/g;
const HOST_FILES = ['index.html', '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt',
  'ai-catalog.json', '_headers', '_worker.js', 'wrangler.toml'];
const SHARE_FILES = ['share.js', 'dev/share.source.js'];

const out = {};
const get = (f) => (f in out ? out[f] : read(f));
const set = (f, text) => { out[f] = text; };

// ---- Plantillas ----
const EMOJI_RE = /\p{Extended_Pictographic}|\uFE0F|\u200D/gu;
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function templateNames(html) {
  const cards = html.split(/(?=<div class="code-card")/).slice(1);
  return cards.map((card, i) => {
    const m = card.match(/class="code-title"[^>]*>([\s\S]*?)</) ||
              card.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/);
    if (!m) fail(`la tarjeta #${i} no tiene titulo`);
    return decode(m[1].replace(/<[^>]+>/g, '')).replace(EMOJI_RE, '').replace(/\s+/g, ' ').trim();
  });
}

let html = get('index.html');
const names = templateNames(html);
const n = names.length;
const totalCards = (html.match(/class="code-card"/g) || []).length;
if (totalCards !== n) fail(`hay ${totalCards} tarjetas pero se leyeron ${n} titulos`);

const itemList = {
  '@context': 'https://schema.org', '@type': 'ItemList',
  name: 'Plantillas HTML Románticas',
  description: 'Colección de plantillas HTML gratuitas para WhatsApp',
  numberOfItems: n,
  itemListElement: names.map((name, i) => ({
    '@type': 'SoftwareApplication', position: i + 1, name,
    applicationCategory: 'DesignApplication',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    operatingSystem: 'Web Browser'
  }))
};
const ITEM_RE = /(<script type="application\/ld\+json">)\s*\{\s*"@context": "https:\/\/schema\.org",\s*"@type": "ItemList"[\s\S]*?<\/script>/;
if (!ITEM_RE.test(html)) fail('no se encontro el ItemList JSON-LD en index.html');
html = html.replace(ITEM_RE, (_, open) => `${open}\n${JSON.stringify(itemList, null, 2)}\n</script>`);
html = html.replace(/\b\d+ plantillas\b/g, () => `${n} plantillas`);
set('index.html', html);
set('llms.txt', get('llms.txt').replace(/\b\d+ plantillas\b/g, () => `${n} plantillas`));

// ---- Fondos ----
const fondos = readdirSync(join(root, 'wallpapers'))
  .map((f) => /^fondo(\d+)\.webp$/.exec(f)).filter(Boolean)
  .map((m) => Number(m[1])).sort((a, b) => a - b);
const N = fondos.length;
if (N === 0 || fondos.some((v, i) => v !== i + 1)) fail('wallpapers/ debe tener fondo1.webp ... fondoN.webp sin huecos');
for (const f of SHARE_FILES) {
  const t = get(f);
  if (!/const TOTAL_FONDOS\s*=\s*\d+;/.test(t)) fail(`${f}: no se encontro TOTAL_FONDOS`);
  set(f, t.replace(/const TOTAL_FONDOS\s*=\s*\d+;/, `const TOTAL_FONDOS = ${N};`));
}

const sm = get('sitemap.xml');
const lastmod = (/<lastmod>([^<]+)<\/lastmod>/.exec(sm) || [])[1];
if (!lastmod) fail('sitemap.xml sin <lastmod>');
const origin = `https://${siteHost}`;
const images = fondos.map((i) => `        <image:image>
            <image:loc>${origin}/wallpapers/fondo${i}.webp</image:loc>
            <image:title>Fondo romántico ${i}</image:title>
            <image:caption>Fondo de pantalla romántico para móvil</image:caption>
        </image:image>`).join('\n');
set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
    <url>
        <loc>${origin}/</loc>
        <lastmod>${lastmod}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>1.0</priority>
        <image:image>
            <image:loc>${origin}/preview.jpg</image:loc>
            <image:title>Códigos HTML de Amor</image:title>
            <image:caption>Plantillas HTML románticas gratis para WhatsApp</image:caption>
        </image:image>
${images}
    </url>
</urlset>
`);

// ---- Dominio en todos los archivos ----
for (const f of HOST_FILES) set(f, get(f).replace(HOST_RE, siteHost));

const changed = Object.keys(out).filter((f) => out[f] !== read(f));
if (check) {
  if (changed.length) fail('Desincronizado (corre: node scripts/sync-content.mjs):\n - ' + changed.join('\n - '));
  console.log(`OK: contenido sincronizado (${n} plantillas, ${N} fondos, ${siteHost})`);
} else {
  for (const f of changed) writeFileSync(join(root, f), out[f]);
  console.log(changed.length ? `actualizado: ${changed.join(', ')}` : 'OK: sin cambios');
  console.log(`Resumen: ${n} plantillas, ${N} fondos, dominio ${siteHost}`);
}

function fail(msg) { console.error(msg); process.exit(1); }
