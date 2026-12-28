#!/usr/bin/env node
// Actualizare automată zilnică a monitorului legislativ notarial.
// Node 22+, ESM, fără dependențe npm (doar fetch, node:fs, node:path, node:url).
//
// Utilizare:
//   node scripts/update-legislatie.mjs                 # rulare completă (scrie fișierele)
//   node scripts/update-legislatie.mjs --dry-run       # afișează rezumatul, nu scrie nimic
//   node scripts/update-legislatie.mjs --verify-only   # doar verifică URL-urile surselor existente
//
// Fișiere:
//   public/data/legislatie.json       (array de LegislationItem, vezi src/domain/types.ts)
//   public/data/legislatie-meta.json  (rezumatul ultimei rulări)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'public', 'data', 'legislatie.json');
const META_FILE = path.join(ROOT, 'public', 'data', 'legislatie-meta.json');

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const VERIFY_ONLY = args.has('--verify-only');

const TIMEOUT_MS = 12_000;
const RETRIES = 4; // unele servere oficiale (.ro) resetează aleatoriu conexiunea TLS
const CONCURRENCY = 4;
const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 ' +
  'GenerareActeNotariale-LegislatieBot/1.0 (+https://github.com/trifmarius1/generare-acte-notariale)';

// Schema exactă din src/domain/types.ts
const CATEGORIES = [
  'Codul Civil',
  'Legea 36/1995 & UNNPR',
  'Cadastru & ANCPI',
  'Codul Fiscal',
  'ONPCSB & AML',
  'Tarife & Onorarii',
];
const STATUSES = ['În vigoare', 'Actualizat recent', 'Atenție practică'];
const REQUIRED_FIELDS = [
  'id', 'titlu', 'actNormativ', 'categorie', 'dataVigoare',
  'ultimaVerificare', 'status', 'rezumatPractica', 'impactZilnic', 'surse',
];
const DATE_RE = /^\d{2}\.\d{2}\.\d{4}$/;

// Surse oficiale verificate de pe box (HTTP 200 + elemente parsabile).
// Excluse după testare: ancpi.ro/feed/ (404), just.ro HTML (403 Cloudflare),
// static.anaf.ro noutati (404), senat.ro/rss.aspx (404), onpcsb.ro (conexiune resetată constant),
// monitoruloficial.ro/feed/ (RSS valid, dar conține doar articole editoriale din 2023).
const FEEDS = [
  { id: 'unnpr', name: 'UNNPR', url: 'https://uniuneanotarilor.ro/feed/', kind: 'rss', trust: 'notarial' },
  { id: 'mj', name: 'Ministerul Justiției', url: 'https://www.just.ro/feed/', kind: 'rss', trust: 'general' },
  { id: 'ancpi', name: 'ANCPI', url: 'https://www.ancpi.ro/', kind: 'ancpi-html', trust: 'cadastru' },
];

// ---------------------------------------------------------------- utilitare

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fixDiacritics(s) {
  return String(s ?? '')
    .replace(/\u015f/g, '\u0219').replace(/\u0163/g, '\u021b')
    .replace(/\u015e/g, '\u0218').replace(/\u0162/g, '\u021a');
}

function decodeEntities(s) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', bdquo: '„', ldquo: '“', rdquo: '”', sbquo: '‚', lsquo: '‘', rsquo: '’' };
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return named[e.toLowerCase()] ?? m;
  });
}

function stripHtml(s) {
  return decodeEntities(String(s ?? '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}

function clean(s) {
  return fixDiacritics(stripHtml(s));
}

function stripDiacritics(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0219/g, 's').replace(/\u021b/g, 't');
}

function normalizeTitle(s) {
  return stripDiacritics(fixDiacritics(s)).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function canonicalUrl(u) {
  try {
    const url = new URL(u);
    url.hash = '';
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    url.protocol = 'https:';
    for (const k of [...url.searchParams.keys()]) if (/^utm_/i.test(k)) url.searchParams.delete(k);
    let p = url.pathname.replace(/\/+$/, '');
    url.pathname = p || '/';
    return url.toString().replace(/\/$/, url.pathname === '/' && !url.search ? '/' : '');
  } catch {
    return String(u ?? '').trim();
  }
}

function slugify(s) {
  return stripDiacritics(fixDiacritics(s)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/g, '');
}

function bucharestParts(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
    }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  return parts;
}

function todayRo() {
  const p = bucharestParts();
  return p.day + '.' + p.month + '.' + p.year;
}

function nowRo() {
  const p = bucharestParts();
  return p.day + '.' + p.month + '.' + p.year + ' ' + p.hour + ':' + p.minute + ' (ora României)';
}

function isoToRo(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? m[3] + '.' + m[2] + '.' + m[1] : null;
}

function rfc822ToRo(s) {
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  const p = bucharestParts(d);
  return p.day + '.' + p.month + '.' + p.year;
}

// ---------------------------------------------------------------- rețea

async function httpRequest(url, method) {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/rss+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'ro-RO,ro;q=0.9,en;q=0.5',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = method === 'HEAD' ? '' : await res.text();
  return { status: res.status, ok: res.ok, body, finalUrl: res.url, contentType: res.headers.get('content-type') || '' };
}

/** GET cu reîncercări la erori de rețea / 5xx / 429. */
async function fetchWithRetry(url) {
  let last = { ok: false, status: 0, error: 'necunoscut' };
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const r = await httpRequest(url, 'GET');
      if (r.ok) return { ...r, attempts: attempt };
      last = { ok: false, status: r.status, error: 'HTTP ' + r.status, attempts: attempt };
      if (![429, 500, 502, 503, 504].includes(r.status)) return last; // 403/404 nu se rezolvă prin reîncercare
    } catch (e) {
      last = { ok: false, status: 0, error: e.cause?.code || e.name || e.message, attempts: attempt };
    }
    if (attempt < RETRIES) await sleep(1200 * attempt);
  }
  return last;
}

/** Verifică un URL: HEAD, iar dacă HEAD nu dă 2xx, GET. */
async function checkUrl(url) {
  let headStatus = null;
  try {
    const h = await httpRequest(url, 'HEAD');
    headStatus = h.status;
    if (h.ok) return { url, ok: true, status: h.status, method: 'HEAD' };
  } catch (e) {
    headStatus = e.cause?.code || e.name;
  }
  const g = await fetchWithRetry(url);
  return { url, ok: Boolean(g.ok), status: g.ok ? g.status : (g.status || headStatus), method: 'GET', error: g.ok ? undefined : g.error };
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

// ---------------------------------------------------------------- parsare surse

function tag(block, name) {
  const m = new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i').exec(block);
  return m ? m[1].replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '') : '';
}

function parseRss(xml, feed) {
  const items = [];
  for (const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const b = m[1];
    const link = decodeEntities(tag(b, 'link')).trim() || decodeEntities(tag(b, 'guid')).trim();
    const title = clean(tag(b, 'title'));
    if (!title || !/^https?:\/\//.test(link)) continue;
    const descRaw = tag(b, 'description');
    const contentRaw = tag(b, 'content:encoded');
    items.push({
      feed,
      title,
      url: link,
      dateRo: rfc822ToRo(tag(b, 'pubDate').trim()),
      description: clean(descRaw),
      content: clean(contentRaw).slice(0, 4000),
    });
  }
  return items;
}

function parseAncpiHtml(html, feed) {
  const items = [];
  const seen = new Set();
  for (const m of html.matchAll(/<article[\s\S]*?<\/article>/gi)) {
    const b = m[0];
    const a = /<h3[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(b);
    if (!a) continue;
    const href = decodeEntities(a[1]);
    if (!href.startsWith('/media/') && !href.startsWith('https://www.ancpi.ro/media/')) continue;
    const url = new URL(href, 'https://www.ancpi.ro/').href;
    if (seen.has(url)) continue;
    seen.add(url);
    const time = /<time[^>]*datetime="(\d{4}-\d{2}-\d{2})"/i.exec(b);
    const p = /<p[^>]*>([\s\S]*?)<\/p>/i.exec(b);
    items.push({
      feed,
      title: clean(a[2]),
      url,
      dateRo: time ? isoToRo(time[1]) : null,
      description: p ? clean(p[1]) : '',
      content: '',
    });
  }
  return items;
}

// ---------------------------------------------------------------- relevanță

const KEYWORDS = [
  'notar', 'notarial', 'notariat', 'autentific', 'succesiun', 'succesoral', 'mosten', 'mostenitor',
  'cadastr', 'carte funciar', 'cartii funciare', 'intabul', 'ancpi', 'eterra', 'unnpr',
  'legea 36/1995', 'legea nr. 36/1995', 'imobil', 'vanzare-cumparare', 'vanzare cumparare',
  'ipotec', 'tva', 'cod civil', 'codul civil', 'cod fiscal', 'codul fiscal', 'spalarea banilor',
  'spalarii banilor', 'onpcsb', 'procura', 'procuri', 'divort', 'nordis', 'onorari',
  'registru national notarial', 'registrul national notarial', 'registrele nationale notariale', 'urbanism', 'autorizatie de construire',
];

// Semnale că elementul chiar privește o regulă / procedură / act normativ (nu doar o știre de protocol).
const NORMATIVE_SIGNALS = [
  'lege', 'legii', 'legea', 'ordin', 'ordinul', 'ordonanta', 'oug', 'hotarare', 'regulament',
  'codul', 'cod ', 'proiect', 'norma', 'norme', 'metodolog', 'tarif', 'onorari', 'impozit', 'taxa',
  'taxe', 'tva', 'procedur', 'obligat', 'in vigoare', 'modific', 'reglement', 'formular',
  'declarati', 'certificat', 'intabul', 'carte funciar', 'extras', 'platforma', 'aplicati',
  'functional', 'functiune', 'termen', 'act normativ', 'acte normative',
];

const NOISE = [
  'concurs', 'interviu', 'mesaj', 'mesajul', 'colind', 'sarbator', 'album', 'simpozion',
  'conferint', 'aniversar', 'posturi vacante', 'angajar', 'penitenciar', 'vizita', 'intalnire',
  'intalnirea', 'participarea', 'delegatie', 'protocol', 'tranzactiile imobiliare', 'statistici',
  'ziua notarului', 'lansare', 'premiu', 'gala', 'simpozion', 'cultelor', 'culte', 'bisericii', 'patriarhi', 'registrul national al persoanelor',
];

function hits(text, list) {
  const t = ' ' + stripDiacritics(fixDiacritics(text)).toLowerCase().replace(/\s+/g, ' ') + ' ';
  return list.filter((k) => t.includes(stripDiacritics(k).toLowerCase()));
}

function relevance(item) {
  const titleAndDesc = item.title + ' ' + item.description;
  const full = titleAndDesc + ' ' + item.content;
  const kw = hits(item.feed.trust === 'general' ? titleAndDesc : full, KEYWORDS);
  const noise = hits(titleAndDesc + ' ' + item.content.slice(0, 600), NOISE);
  const signals = hits(titleAndDesc, NORMATIVE_SIGNALS);
  let relevant = kw.length > 0 && noise.length === 0;
  // Pentru sursele generale (MJ) cerem și un semnal normativ în titlu/descriere.
  if (item.feed.trust === 'general' && signals.length === 0) relevant = false;
  // Pentru UNNPR/ANCPI cerem semnal normativ/procedural în titlu sau descriere, ca să nu adăugăm comunicate de presă generale.
  if (item.feed.trust !== 'general' && signals.length === 0) relevant = false;
  return { relevant, kw, noise, signals };
}

function categorize(item) {
  const t = item.title + ' ' + item.description + ' ' + item.content.slice(0, 1500);
  const order = [
    ['ONPCSB & AML', ['spalarea banilor', 'spalarii banilor', 'onpcsb', 'finantarea terorismului', 'cunoasterea clientelei']],
    ['Tarife & Onorarii', ['onorari', 'onorar']],
    ['Codul Fiscal', ['cod fiscal', 'codul fiscal', 'tva', 'impozit', 'anaf', 'certificat de atestare fiscala', 'declaratia 208']],
    ['Cadastru & ANCPI', ['cadastr', 'carte funciar', 'cartii funciare', 'intabul', 'ancpi', 'eterra', 'urbanism', 'autorizatie de construire']],
    ['Legea 36/1995 & UNNPR', ['legea 36/1995', 'legea nr. 36/1995', 'unnpr', 'registru national notarial', 'registrele nationale']],
  ];
  for (const [cat, kws] of order) if (hits(t, kws).length) return cat;
  if (item.feed.trust === 'cadastru') return 'Cadastru & ANCPI';
  if (item.feed.trust === 'notarial') return 'Legea 36/1995 & UNNPR';
  return 'Codul Civil';
}

function extractAct(text) {
  const m = /(Legea|Ordonanța de urgență|Ordonanţa de urgenţă|Ordonanța|Hotărârea|Ordinul|O\.U\.G\.|OUG|H\.G\.)\s*(?:Guvernului\s*)?(?:nr\.\s*)?(\d+(?:\/C)?)\s*\/\s*(\d{4})/i.exec(fixDiacritics(text));
  return m ? fixDiacritics(m[0]).replace(/\s+/g, ' ') : null;
}

function actKey(text) {
  const m = /(legea|ordonanta de urgenta|ordonanta|hotararea|ordinul|o\.u\.g\.|oug|h\.g\.)\s*(?:guvernului\s*)?(?:nr\.\s*)?(\d+)(?:\/c)?\s*\/\s*(\d{4})/i.exec(stripDiacritics(fixDiacritics(text)));
  return m ? m[2] + '/' + m[3] : null;
}

function truncate(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(' '));
  return cut.slice(0, i > 40 ? i : n).trim() + '…';
}

function buildEntry(item, today) {
  const categorie = categorize(item);
  const act = extractAct(item.title + ' ' + item.description);
  const isProject = /\bproiect/i.test(stripDiacritics(item.title));
  const date = item.dateRo && DATE_RE.test(item.dateRo) ? item.dateRo : today;
  const desc = item.description && !/^vezi articolul/i.test(item.description) && !/^apasa aici/i.test(stripDiacritics(item.description).toLowerCase())
    ? item.description
    : (item.content ? truncate(item.content, 500) : '');
  const prefix = 'Semnalare automată din ' + item.feed.name + ' (' + date + '). ';
  const rezumat = prefix + (desc
    ? truncate(desc, 700)
    : 'A fost publicat materialul „' + item.title + '”. Consultați sursa oficială pentru textul integral.') +
    ' Verificați textul oficial înainte de a aplica informația în practică.';
  const idBase = slugify(item.title) || 'element';
  return {
    id: 'auto-' + idBase,
    titlu: item.title,
    actNormativ: (act ? act + ' — ' : '') + item.feed.name + ', publicat la ' + date + (isProject ? ' (proiect / anunț)' : ''),
    categorie,
    dataVigoare: date,
    ultimaVerificare: today,
    status: 'Atenție practică',
    rezumatPractica: rezumat,
    impactZilnic: [
      'Citiți integral materialul oficial „' + truncate(item.title, 120) + '” de pe ' + item.feed.name + '.',
      'Stabiliți dacă informația modifică o procedură, un termen, un tarif sau un document cerut la birou.',
      'Dacă este vorba despre un proiect sau un anunț, nu îl aplicați ca drept în vigoare până la publicarea în Monitorul Oficial.',
    ],
    surse: [{ label: item.feed.name + ' — ' + truncate(item.title, 90), url: item.url }],
  };
}

// ---------------------------------------------------------------- validare

function validateItems(items) {
  const errors = [];
  if (!Array.isArray(items) || items.length === 0) return ['legislatie.json trebuie să fie un array nevid'];
  const ids = new Set();
  items.forEach((it, i) => {
    const where = '#' + i + ' (' + (it && it.id) + ')';
    if (!it || typeof it !== 'object') { errors.push(where + ': nu este obiect'); return; }
    for (const f of REQUIRED_FIELDS) if (!(f in it)) errors.push(where + ': lipsește ' + f);
    for (const f of ['id', 'titlu', 'actNormativ', 'rezumatPractica']) if (typeof it[f] !== 'string' || !it[f].trim()) errors.push(where + ': ' + f + ' invalid');
    if (!/^[a-z0-9][a-z0-9-]*$/.test(it.id || '')) errors.push(where + ': id nu este slug');
    if (ids.has(it.id)) errors.push(where + ': id duplicat');
    ids.add(it.id);
    if (!CATEGORIES.includes(it.categorie)) errors.push(where + ': categorie invalidă ' + it.categorie);
    if (!STATUSES.includes(it.status)) errors.push(where + ': status invalid ' + it.status);
    if (!DATE_RE.test(it.dataVigoare || '')) errors.push(where + ': dataVigoare invalidă ' + it.dataVigoare);
    if (!DATE_RE.test(it.ultimaVerificare || '')) errors.push(where + ': ultimaVerificare invalidă ' + it.ultimaVerificare);
    if (!Array.isArray(it.impactZilnic) || it.impactZilnic.length === 0 || it.impactZilnic.some((x) => typeof x !== 'string' || !x.trim())) errors.push(where + ': impactZilnic invalid');
    if (!Array.isArray(it.surse) || it.surse.length === 0 || it.surse.some((s) => !s || typeof s.label !== 'string' || !/^https?:\/\//.test(s.url || ''))) errors.push(where + ': surse invalide');
    if (/[\u015f\u0163\u015e\u0162]/.test(JSON.stringify(it))) errors.push(where + ': conține diacritice cu sedilă');
  });
  return errors;
}

// ---------------------------------------------------------------- main

async function main() {
  const started = new Date();
  const today = todayRo();
  const original = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!Array.isArray(original)) throw new Error('public/data/legislatie.json nu este un array');
  const existing = structuredClone(original);

  // 1. Verificarea URL-urilor din fișele existente
  const urls = [...new Set(existing.flatMap((it) => (it.surse || []).map((s) => s.url)))];
  const checks = await mapLimit(urls, CONCURRENCY, checkUrl);
  const byUrl = new Map(checks.map((c) => [c.url, c]));
  const verifiedUrls = checks.filter((c) => c.ok).map((c) => c.url);
  const brokenUrls = checks.filter((c) => !c.ok).map((c) => ({ url: c.url, status: c.status ?? null, error: c.error ?? null }));

  let refreshed = 0;
  for (const it of existing) {
    const srcs = it.surse || [];
    if (srcs.length && srcs.every((s) => byUrl.get(s.url)?.ok)) {
      if (it.ultimaVerificare !== today) refreshed++;
      it.ultimaVerificare = today;
    }
  }

  // 2. Surse oficiale noi
  const sourcesChecked = checks.map((c) => ({ url: c.url, kind: 'existing-source', ok: c.ok, status: c.status ?? null }));
  const fetched = [];
  if (!VERIFY_ONLY) {
    for (const feed of FEEDS) {
      const r = await fetchWithRetry(feed.url);
      const info = { url: feed.url, kind: 'feed', name: feed.name, ok: Boolean(r.ok), status: r.status ?? null, attempts: r.attempts, items: 0, relevant: 0 };
      if (r.ok) {
        try {
          const items = feed.kind === 'rss' ? parseRss(r.body, feed) : parseAncpiHtml(r.body, feed);
          info.items = items.length;
          if (items.length === 0) info.note = 'răspuns 200, dar niciun element parsat';
          fetched.push(...items);
        } catch (e) {
          info.ok = false;
          info.error = 'parsare: ' + e.message;
        }
      } else {
        info.error = r.error;
      }
      sourcesChecked.push(info);
    }
  }

  // 3. Filtrare, deduplicare, construire fișe noi
  const existingUrls = new Set(existing.flatMap((it) => (it.surse || []).map((s) => canonicalUrl(s.url))));
  const existingTitles = new Set(existing.map((it) => normalizeTitle(it.titlu)));
  const existingIds = new Set(existing.map((it) => it.id));
  const seenBatch = new Set();
  const newItems = [];
  const candidates = [];
  for (const item of fetched) {
    const rel = relevance(item);
    const feedInfo = sourcesChecked.find((s) => s.kind === 'feed' && s.url === item.feed.url);
    if (rel.relevant && feedInfo) feedInfo.relevant++;
    const cu = canonicalUrl(item.url);
    const nt = normalizeTitle(item.title);
    let decision = 'adăugat';
    if (!rel.relevant) decision = rel.noise.length ? 'exclus (nerelevant: ' + rel.noise.join(', ') + ')' : 'exclus (fără relevanță notarială/normativă)';
    else if (existingUrls.has(cu)) decision = 'duplicat (URL existent)';
    else if (existingTitles.has(nt)) decision = 'duplicat (titlu existent)';
    else if (seenBatch.has(cu) || seenBatch.has(nt)) decision = 'duplicat (în aceeași rulare)';
    if (decision === 'adăugat') {
      const entry = buildEntry(item, today);
      let id = entry.id;
      let n = 2;
      while (existingIds.has(id)) id = entry.id + '-' + n++;
      entry.id = id;
      existingIds.add(id);
      // Verificăm că linkul noului element răspunde 200 înainte de publicare.
      const chk = await checkUrl(item.url);
      if (!chk.ok) decision = 'exclus (link inaccesibil: ' + (chk.status ?? chk.error) + ')';
      else {
        seenBatch.add(cu); seenBatch.add(nt);
        newItems.push(entry);
      }
    }
    candidates.push({ source: item.feed.name, title: item.title, url: item.url, date: item.dateRo, keywords: rel.kw, decision });
  }

  const result = [...existing, ...newItems].map((it) => JSON.parse(fixDiacritics(JSON.stringify(it))));
  const errors = validateItems(result);
  if (errors.length) {
    console.error('Validare eșuată:\n - ' + errors.join('\n - '));
    process.exitCode = 1;
    return;
  }
  // Fișele curatoriate trebuie să rămână, în aceeași ordine.
  if (result.length < original.length || original.some((o, i) => result[i].id !== o.id)) {
    console.error('Eroare: fișele existente ar fi modificate ca ordine sau număr.');
    process.exitCode = 1;
    return;
  }

  const meta = {
    lastRunIso: started.toISOString(),
    lastRunRo: nowRo(),
    mode: VERIFY_ONLY ? 'verify-only' : DRY_RUN ? 'dry-run' : 'full',
    sourcesChecked,
    existingEntries: original.length,
    verifiedUrls,
    brokenUrls,
    entriesRefreshed: refreshed,
    newItemsAdded: newItems.length,
    newItemIds: newItems.map((n) => n.id),
    totalEntries: result.length,
  };

  const jsonText = JSON.stringify(result, null, 2) + '\n';
  const changed = jsonText !== fs.readFileSync(DATA_FILE, 'utf8');
  if (!DRY_RUN) {
    if (changed) fs.writeFileSync(DATA_FILE, jsonText);
    fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2) + '\n');
  }

  console.log(JSON.stringify({ dryRun: DRY_RUN, verifyOnly: VERIFY_ONLY, wrote: !DRY_RUN, legislatieChanged: changed, ...meta, candidates }, null, 2));
}

main().catch((e) => {
  console.error('Eroare neașteptată:', e);
  process.exitCode = 1;
});
