#!/usr/bin/env node
// QA siti PropagandaADV — sola lettura: niente login, niente invio moduli, niente carrello.
// Uso: node qa.mjs [url ...]   (senza argomenti legge il Google Sheet, o l'elenco di riserva)
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import tls from 'node:tls';

const PROXY = process.env.HTTPS_PROXY;
// Il fetch di Node ignora HTTPS_PROXY senza questa variabile, da impostare prima dell'avvio
if (PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const { spawnSync } = await import('node:child_process');
  process.exit(spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } }).status ?? 1);
}

const SHEET = 'https://docs.google.com/spreadsheets/d/10A7LDpsEuJ-2xaF6jDy6LNh8Z5Ilsj_mabJKrBIjHBA/export?format=csv';
const FALLBACK = `bortesicalzature.it nicfruit.it centromedicoreggiolo.it foroniivan.com hotelmarinatorridelbenaco.it
mantuaginexperience.com reggiolofactory.it ristorantehoteloldriver.com agrilombricolturaterraviva.it studioiaquinto.it
implementagroup.com piccolaosteriaandes.it rossigiardini.com cemis-sistemi.propagandaadv.com magface.it
biochemsolution.it baschieri.com autotechnology.it 3bpolirim.propagandaadv.com gruppoirideacque.com
leantech.propagandaadv.com nironigioielli.it`.split(/\s+/);
const UA = 'Mozilla/5.0 (compatible; PropagandaADV-QA-Bot)';
const TIMEOUT = 30000, MAX_PAGES = 30, HEAVY = 500 * 1024;
const OUT = path.join('report', new Date().toISOString().slice(0, 10));
const RANK = { CRITICO: 0, ALTO: 1, MEDIO: 2, BASSO: 3 };
const ICONS = ['CRITICO', 'ALTO', 'MEDIO', 'BASSO'];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const nextSlot = new Map();
async function throttle(url) { // almeno 1 s tra richieste allo stesso host
  const h = new URL(url).host.replace(/^www\./, '');
  const at = Math.max(Date.now(), nextSlot.get(h) || 0);
  nextSlot.set(h, at + 1000);
  await sleep(at - Date.now());
}
const isStaging = h => /(^|\.)propagandaadv\.com$/.test(h);
const STAGING_LINK = /(^|\.)(propagandaadv\.com|vercel\.app)$|^localhost$|^127\.0\.0\.1$/;
const errText = e => String(e.message || e).split('\n')[0];

function normalize(lines) {
  const seen = new Map();
  for (let l of lines) {
    l = l.replace(/["\s]/g, '').split(',')[0];
    if (!/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(:\d+)?(\/|$)/i.test(l) && !/^https?:\/\/(localhost|127\.)/.test(l)) continue;
    if (!/^https?:\/\//i.test(l)) l = 'https://' + l;
    const u = new URL(l);
    if (!/^(localhost|127\.)/.test(u.hostname)) u.protocol = 'https:';
    if (u.pathname.includes('/wp-admin')) u.pathname = '/';
    const key = u.host.replace(/^www\./, '');
    if (!seen.has(key)) seen.set(key, u.origin + '/');
  }
  return [...seen.values()];
}

async function siteList(skipped) {
  if (process.argv.length > 2) return normalize(process.argv.slice(2));
  try {
    const r = await fetch(SHEET, { signal: AbortSignal.timeout(TIMEOUT) });
    const t = await r.text();
    if (!r.ok || /<html/i.test(t)) throw new Error(`HTTP ${r.status} o pagina di login: condividere il foglio come "Chiunque abbia il link – Visualizzatore"`);
    return normalize(t.split(/\r?\n/));
  } catch (e) {
    skipped.push({ site: '(tutti)', check: 'Download Google Sheet', why: errText(e) + ' — usato elenco di riserva' });
    return normalize(FALLBACK);
  }
}

// Segue i redirect a mano per contare i salti
async function chain(url) {
  const hops = [];
  let cur = url;
  for (let i = 0; i < 8; i++) {
    await throttle(cur);
    const t0 = Date.now();
    const r = await fetch(cur, { redirect: 'manual', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
    const ttfb = Date.now() - t0;
    await r.body?.cancel();
    hops.push({ url: cur, status: r.status, ttfb });
    const loc = r.headers.get('location');
    if (r.status < 300 || r.status >= 400 || !loc) return { hops, final: cur, status: r.status, ttfb };
    cur = new URL(loc, cur).href;
    if (hops.some(h => h.url === cur)) return { hops, final: cur, loop: true, status: r.status, ttfb };
  }
  return { hops, final: cur, loop: true, status: 0, ttfb: 0 };
}

function certificate(host) {
  return new Promise(resolve => {
    const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false, timeout: TIMEOUT }, () => {
      const c = s.getPeerCertificate();
      resolve({ to: c.valid_to, issuer: c.issuer?.O, error: s.authorizationError && String(s.authorizationError) });
      s.end();
    });
    s.on('timeout', () => { s.destroy(); resolve({ error: 'timeout' }); });
    s.on('error', e => resolve({ error: e.code || e.message }));
  });
}

// ---------- analisi di una pagina ----------
async function visit(ctx, url) {
  const page = await ctx.newPage();
  const log = { errors: [], warnings: [], failed: [], heavy: new Map() };
  page.on('console', m => {
    if (m.type() === 'error') log.errors.push(`${m.text()} (${m.location().url})`);
    if (m.type() === 'warning') log.warnings.push(m.text());
  });
  page.on('pageerror', e => log.errors.push('Eccezione: ' + e.message));
  page.on('requestfailed', r => {
    const why = r.failure()?.errorText || '';
    if (!why.includes('ERR_ABORTED')) log.failed.push(`${why} ${r.url()}`);
  });
  page.on('response', r => {
    if (r.status() >= 400 && r.url() !== url) log.failed.push(`HTTP ${r.status()} ${r.url()}`);
    const len = +r.headers()['content-length'] || 0;
    if (len > HEAVY && r.request().resourceType() === 'image') log.heavy.set(r.url(), len);
  });
  await throttle(url);
  const t0 = Date.now();
  const res = await page.goto(url, { waitUntil: 'load', timeout: TIMEOUT });
  const loadMs = Date.now() - t0;
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  return { page, res, log, loadMs };
}

// scorre la pagina per attivare il lazy load
const scroll = page => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight && y < 30000; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
  scrollTo(0, 0);
});

const inspect = page => page.evaluate(() => {
  const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
  const sel = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 3).map(c => '.' + c).join('');
  const meta = n => document.querySelector(`meta[name="${n}" i]`)?.content?.trim() || '';
  const links = [...document.querySelectorAll('a')].map(a => ({
    raw: a.getAttribute('href'), abs: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 60),
    sel: sel(a), nav: !!a.closest('nav,header,footer'),
    interactive: a.matches('[data-toggle],[data-bs-toggle],[aria-controls],[aria-expanded],[role=button],[role=tab],[data-elementor-open-lightbox],[onclick]') || /popup|toggle|accordion|tab-|cky|iubenda|cmplz|lightbox/i.test(a.className + ''),
  }));
  const forms = [...document.forms].filter(f => !f.matches('[role=search]') && f.querySelector('input:not([type=hidden]),textarea')).map(f => ({
    plugin: f.closest('.wpcf7') ? 'Contact Form 7' : f.closest('.wpforms-container') ? 'WPForms' : f.matches('.elementor-form') ? 'Elementor Forms' : f.closest('.gform_wrapper') ? 'Gravity Forms' : 'altro',
    sel: sel(f), action: f.getAttribute('action'),
    required: f.querySelectorAll('[required],[aria-required=true],.wpcf7-validates-as-required').length,
    consent: [...f.querySelectorAll('input[type=checkbox]')].some(c => /privacy|consens|gdpr|acceptance|trattamento/i.test(c.name + c.id + (c.closest('label,.wpcf7-list-item,.elementor-field-group,.wpforms-field')?.innerText || ''))),
  }));
  return {
    title: document.title.trim(), desc: meta('description'), robots: meta('robots'),
    h1: document.querySelectorAll('h1').length, links, forms,
    text: document.body?.innerText || '',
    ids: [...document.querySelectorAll('[id],a[name]')].map(e => e.id || e.getAttribute('name')),
    broken: [...document.images].filter(i => i.complete && !i.naturalWidth && i.currentSrc && !i.currentSrc.startsWith('data:')).map(i => i.currentSrc),
    favicon: !!document.querySelector('link[rel*="icon" i]'),
    deadButtons: [...document.querySelectorAll('button[type=button]:not([aria-controls]):not([aria-expanded]):not([onclick]):not([class]):not([id])')].filter(vis).map(sel),
    cookie: [...document.querySelectorAll('[id*=cookie i],[class*=cookie i],[id*=iubenda i],[class*=iubenda i],[class*=cmplz i],[class*=cky i],[id*=Cookiebot i]')].some(e => vis(e) && e.getBoundingClientRect().height > 30 && e.innerText.trim().length > 30),
  };
});

const TEXT_SIGNS = [
  [/(Fatal error|Parse error)\s*:?.{0,160}/i, 'CRITICO', 'errore PHP visibile'],
  [/(Warning|Notice|Deprecated)\s*:\s.{0,160}\.php.{0,40}/, 'CRITICO', 'errore PHP visibile'],
  [/lorem ipsum|Hello world!?|Sample Page|Pagina di esempio|Add Your Heading Text Here|Click here to change this text|Inserisci qui il (tuo )?titolo|Clicca per modificare|This is the heading/i, 'MEDIO', 'testo placeholder'],
  [/\[\/?[a-z]+[_-][a-z0-9_-]+( [^\]]*)?\]/i, 'MEDIO', 'shortcode non renderizzato'],
];

async function auditSite(browser, home, skipped) {
  const host = new URL(home).hostname, domain = host.replace(/^www\./, '');
  const staging = isStaging(host), local = /^(localhost|127\.)/.test(host);
  const site = { domain, type: staging ? 'staging' : 'produzione', ssl: 'n/d', issues: [], forms: [] };
  const seen = new Set();
  const add = (priority, category, url, description, proof, fix, sure = true) => {
    const k = category + description + (/SEO|link/.test(category) ? url : '');
    if (seen.has(k)) return; seen.add(k);
    site.issues.push({ priority, category, url, description, proof: String(proof).slice(0, 600), fix, status: sure ? 'confermato' : 'da verificare' });
  };
  const skip = (check, why) => skipped.push({ site: domain, check, why });
  const shots = path.join(OUT, 'screenshots', domain);
  await fs.mkdir(shots, { recursive: true });

  // 1. infrastruttura
  let main;
  try { main = await chain(home); }
  catch (e) { // www come seconda prova
    try { main = await chain(home.replace('://', '://www.')); add('ALTO', 'raggiungibilità', home, 'Il dominio senza www non risponde', errText(e), 'Sistemare DNS/redirect'); }
    catch {
      const why = errText(e.cause || e);
      add('CRITICO', 'raggiungibilità', home, 'Homepage non raggiungibile', why, 'Verificare hosting e DNS', false);
      skip('tutti i controlli', why); return site;
    }
  }
  if ([401, 403, 429, 503].includes(main.status)) {
    add(main.status === 503 ? 'CRITICO' : 'MEDIO', 'raggiungibilità', home, `Homepage risponde HTTP ${main.status}`, JSON.stringify(main.hops), 'Verificare firewall/manutenzione', false);
  } else if (main.status >= 400 || main.loop) add('CRITICO', 'raggiungibilità', home, main.loop ? 'Loop di redirect' : `Homepage HTTP ${main.status}`, JSON.stringify(main.hops), 'Correggere server/redirect');
  if (main.hops.length > 3) add('MEDIO', 'redirect', home, 'Più di 2 salti di redirect', main.hops.map(h => `${h.status} ${h.url}`).join(' → '), 'Redirect diretto alla URL finale');
  const finalUrl = new URL(main.final);
  if (main.ttfb > 4000) add('MEDIO', 'prestazioni', main.final, 'TTFB oltre 4 s', main.ttfb + ' ms', 'Cache / hosting');

  if (!local) {
    // dietro proxy: niente http in chiaro e il certificato visto è quello del proxy
    const bare = domain, variants = PROXY ? [] : [`http://${bare}/`];
    if (!staging && bare.split('.').length === 2) variants.push(...(PROXY ? [] : [`http://www.${bare}/`]), `https://www.${bare}/`, `https://${bare}/`);
    for (const v of variants) {
      try {
        const c = await chain(v), f = new URL(c.final);
        if (f.protocol !== 'https:') add('ALTO', 'https', v, 'Non reindirizza a https', c.final, 'Redirect 301 verso https');
        else if (f.hostname !== finalUrl.hostname && f.hostname.replace(/^www\./, '') === bare) add('BASSO', 'www', v, 'www e non-www non coerenti', `${v} → ${c.final}; homepage su ${main.final}`, 'Redirect 301 verso un solo host');
      } catch (e) { add('MEDIO', 'www/http', v, 'Variante non raggiungibile', errText(e.cause || e), 'Configurare DNS/redirect e certificato', false); }
    }
    if (PROXY) skip('SSL e redirect http→https', 'esecuzione dietro proxy: non misurabili');
    const cert = PROXY ? {} : await certificate(finalUrl.hostname);
    if (cert.to) {
      const days = Math.floor((new Date(cert.to) - Date.now()) / 864e5);
      site.ssl = `${new Date(cert.to).toISOString().slice(0, 10)} (${days} gg)`;
      if (days < 0) add('CRITICO', 'ssl', main.final, 'Certificato SSL scaduto', cert.to, 'Rinnovare il certificato');
      else if (days < 21) add('ALTO', 'ssl', main.final, `SSL in scadenza tra ${days} giorni`, cert.to, 'Verificare il rinnovo automatico');
    }
    if (cert.error) add('CRITICO', 'ssl', main.final, 'Certificato SSL non valido', cert.error, 'Installare un certificato valido', false);
  } else skip('SSL, http→https, www', 'host locale');

  // 2. homepage desktop + mobile
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: UA, ignoreHTTPSErrors: true });
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
  const pages = new Map(); // url -> dati
  const queue = [main.final], queued = new Set([main.final.split('#')[0]]);
  const links = new Map(); // url -> {from, text}
  const enqueue = u => {
    const c = u.split('#')[0];
    if (queued.has(c) || queued.size >= MAX_PAGES) return;
    if (/\.(pdf|jpe?g|png|webp|gif|zip|mp4|xml|docx?)($|\?)|\/wp-(admin|login|json)|add-to-cart|logout|\/(cart|carrello|checkout)\/?|\?/i.test(c)) return;
    queued.add(c); queue.push(c);
  };
  const internal = u => { try { return new URL(u).hostname.replace(/^www\./, '') === finalUrl.hostname.replace(/^www\./, '') && new URL(u).port === finalUrl.port; } catch { return false; } };

  // sitemap e robots
  const get = async u => { await throttle(u); const r = await desktop.request.get(u, { timeout: TIMEOUT }); return { status: r.status(), body: await r.text() }; };
  const sitemapUrls = [];
  try {
    const robots = await get(new URL('/robots.txt', main.final).href);
    if (!staging && robots.status === 200) {
      const block = robots.body.split(/(?=^user-agent:)/im).find(b => /^user-agent:\s*\*/i.test(b));
      if (block && /^disallow:\s*\/\s*$/im.test(block)) add('CRITICO', 'SEO', main.final + 'robots.txt', 'robots.txt blocca tutto il sito in produzione', block, 'Rimuovere "Disallow: /"');
    }
    let found = false;
    for (const name of ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml']) {
      const s = await get(new URL(name, main.final).href);
      if (s.status !== 200 || !/<(urlset|sitemapindex)/.test(s.body)) continue;
      found = true;
      let locs = [...s.body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));
      if (/<sitemapindex/.test(s.body)) {
        const sub = [];
        for (const l of locs.slice(0, 5)) sub.push(...[...(await get(l)).body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*<\/loc>/g)].map(m => m[1]));
        locs = sub;
      }
      sitemapUrls.push(...locs);
      break;
    }
    if (!found) add('MEDIO', 'SEO', main.final + 'sitemap.xml', 'Sitemap assente', 'sitemap.xml, sitemap_index.xml, wp-sitemap.xml non disponibili', 'Generare la sitemap');
  } catch (e) { skip('robots.txt / sitemap', errText(e)); }

  const textChecks = (url, d) => {
    for (const [re, pr, cat] of TEXT_SIGNS) { const m = d.text.match(re); if (m) add(pr, cat, url, `${cat}: ${m[0].slice(0, 80)}`, m[0], 'Correggere il contenuto/codice'); }
  };
  const logChecks = (url, log, view) => {
    for (const e of log.errors.filter(e => !/Failed to load resource/.test(e))) add(/Uncaught|Eccezione|is not defined|TypeError|ReferenceError|SyntaxError/.test(e) ? 'ALTO' : 'BASSO', 'JavaScript', url, `Errore console: ${e.slice(0, 140)}`, `${view}: ${e}`, 'Correggere lo script', /Eccezione/.test(e));
    if (log.warnings.length) add('BASSO', 'console', url, 'Warning in console', log.warnings.slice(0, 3).join(' | '), 'Verificare i warning');
    for (const f of log.failed) add('MEDIO', /CORS|mixed|CORP/i.test(f) ? 'CORS/mixed content' : 'risorsa', url, `Richiesta fallita: ${f.slice(0, 160)}`, f, 'Ripristinare o rimuovere la risorsa', /HTTP (404|410|5\d\d)/.test(f));
    for (const [src, n] of log.heavy) add('MEDIO', 'immagine pesante', url, `Immagine oltre 500 KB: ${src}`, `${Math.round(n / 1024)} KB`, 'Comprimere / WebP / ridimensionare');
    if (url.startsWith('https:')) for (const w of [...log.warnings, ...log.errors].filter(x => /Mixed Content/.test(x))) add('MEDIO', 'mixed content', url, w.slice(0, 160), w, 'Usare URL https');
  };

  async function analyze(url, isHome) {
    let v;
    try { v = await visit(desktop, url); }
    catch (e) { skip('pagina ' + url, errText(e)); return; }
    const { page, res, log, loadMs } = v;
    try {
      const status = res?.status() ?? 0;
      if (status >= 400) { add(isHome ? 'CRITICO' : 'ALTO', 'link interno', url, `Pagina HTTP ${status}`, url, 'Ripristinare la pagina o correggere il link', ![403, 429].includes(status)); return; }
      await scroll(page).catch(() => {});
      await sleep(500);
      const d = await inspect(page);
      pages.set(url, d);
      textChecks(url, d); logChecks(url, log, 'desktop');
      for (const s of d.broken) add('MEDIO', 'immagine rotta', url, `Immagine rotta: ${s}`, 'naturalWidth = 0', 'Ricaricare il file');
      if (loadMs > 4000) add('MEDIO', 'prestazioni', url, `Caricamento completo oltre 4 s`, `${url}: ${loadMs} ms`, 'Ottimizzare risorse e cache', false);
      if (!d.title) add('MEDIO', 'SEO', url, 'Title mancante', url, 'Aggiungere title');
      if (!d.desc) add('MEDIO', 'SEO', url, 'Meta description mancante', url, 'Aggiungere meta description');
      if (d.h1 !== 1) add('MEDIO', 'SEO', url, `H1 presenti: ${d.h1}`, `document.querySelectorAll('h1').length = ${d.h1}`, 'Un solo H1 per pagina');
      const noindex = /noindex/i.test(d.robots + ' ' + (res.headers()['x-robots-tag'] || ''));
      if (!staging && noindex) add('CRITICO', 'SEO', url, 'noindex in produzione', d.robots || res.headers()['x-robots-tag'], 'Rimuovere il noindex');
      if (staging && !noindex) add('MEDIO', 'SEO', url, 'noindex mancante su staging', url, 'Attivare "scoraggia i motori di ricerca"');
      if (d.forms.length) site.forms.push(...d.forms.map(f => ({ url, ...f })));
      for (const f of d.forms) {
        if (!f.required) add('MEDIO', 'moduli', url, `Modulo ${f.plugin} senza campi required`, f.sel, 'Rendere obbligatori i campi essenziali', false);
        if (!f.consent) add('MEDIO', 'moduli', url, `Modulo ${f.plugin} senza checkbox privacy`, f.sel, 'Aggiungere consenso privacy', false);
        if (!f.action && f.plugin === 'altro') add('MEDIO', 'moduli', url, 'Modulo senza action', f.sel, 'Verificare che sia gestito via JS', false);
      }
      for (const s of d.deadButtons) add('BASSO', 'CTA', url, `Pulsante forse senza azione: ${s}`, s, 'Collegare un\'azione', false);
      const ids = new Set(d.ids);
      for (const a of d.links) {
        const raw = (a.raw ?? '').trim();
        if (a.raw === null || raw === '' || raw === '#' || /^javascript:/i.test(raw)) {
          if (!a.interactive && a.text) add('ALTO', 'CTA', url, `Link/CTA senza destinazione: "${a.text}"`, `${a.sel} href=${JSON.stringify(a.raw)}`, 'Impostare l\'URL corretto', false);
          continue;
        }
        if (/^tel:/i.test(raw)) { if (!/^tel:\+?[\d\s().\-/]{5,}$/i.test(decodeURI(raw))) add('MEDIO', 'tel/mailto', url, `Link tel malformato: ${raw}`, a.sel, 'Formato tel:+39...'); continue; }
        if (/^mailto:/i.test(raw)) { if (!/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}(\?.*)?$/i.test(raw)) add('MEDIO', 'tel/mailto', url, `Link mailto malformato: ${raw}`, a.sel, 'Formato mailto:nome@dominio.it'); continue; }
        if (!/^https?:/i.test(a.abs)) continue;
        const target = new URL(a.abs);
        if (!staging && !local && STAGING_LINK.test(target.hostname)) {
          // il credito agenzia in footer (homepage propagandaadv.com) non è un link a staging
          if (!/^(www\.)?propagandaadv\.com$/.test(target.hostname)) add('CRITICO', 'link a staging', url, `Link a staging in produzione: ${a.abs}`, a.sel, 'Sostituire con l\'URL di produzione');
        }
        if (raw.startsWith('#') && raw.length > 1 && !ids.has(decodeURIComponent(raw.slice(1))) && !a.interactive) add('ALTO', 'ancora', url, `Ancora inesistente ${raw}`, a.sel, 'Correggere id o link');
        if (!links.has(a.abs)) links.set(a.abs, { from: url, text: a.text });
        if (internal(a.abs) && a.nav) enqueue(a.abs);
      }
      if (isHome) {
        if (!d.favicon) { const r = await get(new URL('/favicon.ico', url).href).catch(() => null); if (r?.status !== 200) add('MEDIO', 'SEO', url, 'Favicon assente', '/favicon.ico non disponibile', 'Caricare la favicon'); }
        if (!d.cookie) add('MEDIO', 'conformità', url, 'Banner cookie non rilevato al primo accesso', 'vedi screenshot desktop', 'Verificare il plugin cookie', false);
        if (!d.links.some(a => /privacy/i.test(a.text + a.abs))) add('MEDIO', 'conformità', url, 'Link Privacy Policy non trovato', url, 'Aggiungere in footer', false);
        if (!d.links.some(a => /cookie/i.test(a.text + a.abs))) add('MEDIO', 'conformità', url, 'Link Cookie Policy non trovato', url, 'Aggiungere in footer', false);
        if (!/(p\.?\s?iva|partita iva|c\.f\.|vat)\D{0,30}\d{11}/i.test(d.text)) add('MEDIO', 'conformità', url, 'P.IVA non trovata', 'testo homepage', 'Inserire la P.IVA nel footer', false);
        await page.screenshot({ path: path.join(shots, 'desktop.png'), fullPage: true, timeout: TIMEOUT }).catch(e => skip('screenshot desktop', errText(e)));
      } else if (log.errors.length || d.broken.length) {
        await page.screenshot({ path: path.join(shots, `problema-${pages.size}.png`), fullPage: true, timeout: TIMEOUT }).catch(() => {});
      }
    } catch (e) { skip('analisi ' + url, errText(e)); }
    finally { await page.close(); }
  }

  await analyze(main.final, true);

  // mobile
  try {
    const { page, log } = await visit(mobile, main.final);
    await scroll(page);
    logChecks(main.final, log, 'mobile');
    const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, wide: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 2).slice(0, 4).map(e => e.tagName + '.' + [...e.classList].join('.')) }));
    if (o.sw > 392) add('ALTO', 'mobile', main.final, 'Scroll orizzontale su mobile', `scrollWidth=${o.sw}px > 390; ${o.wide.join(', ')}`, 'Correggere elementi troppo larghi');
    await page.screenshot({ path: path.join(shots, 'mobile.png'), fullPage: true, timeout: TIMEOUT });
    const burger = page.locator('.elementor-menu-toggle, .navbar-toggler, .menu-toggle, .hamburger, .mobile-menu-toggle, .e-n-menu-toggle, button[aria-label*="menu" i], button[aria-controls*="menu" i]').filter({ visible: true }).first();
    if (await burger.count()) {
      const visibleLinks = () => page.locator('a').filter({ visible: true }).count();
      const before = await visibleLinks();
      await burger.click({ timeout: 5000 }); await sleep(800);
      const open = await visibleLinks();
      await page.screenshot({ path: path.join(shots, 'mobile-menu.png') });
      if (open <= before) add('ALTO', 'mobile', main.final, 'Il menu hamburger non sembra aprirsi', 'screenshot mobile-menu.png', 'Verificare JS del menu', false);
      else {
        await burger.click({ timeout: 5000 }).catch(() => page.keyboard.press('Escape')); await sleep(800);
        if (await visibleLinks() >= open) add('ALTO', 'mobile', main.final, 'Il menu hamburger non sembra chiudersi', 'screenshot mobile-menu.png', 'Verificare JS del menu', false);
      }
    } else skip('menu hamburger', 'pulsante non individuato: controllare mobile.png');
    await page.close();
  } catch (e) { skip('controlli mobile', errText(e)); }

  // 3. crawl
  sitemapUrls.filter(internal).forEach(enqueue);
  for (let i = 1; i < queue.length; i++) await analyze(queue[i], false);

  for (const key of ['title', 'desc']) {
    const by = new Map();
    for (const [u, d] of pages) if (d[key]) by.set(d[key], [...(by.get(d[key]) || []), u]);
    for (const [val, us] of by) if (us.length > 1) add('MEDIO', 'SEO', us[0], `${key === 'title' ? 'Title' : 'Meta description'} duplicato: "${val.slice(0, 70)}"`, us.join(' '), 'Differenziare per pagina');
  }

  // status di tutti i link e ancore verso altre pagine
  for (const [href, info] of links) {
    const [clean, frag] = href.split('#');
    let status, why = '';
    if (PROXY && clean.startsWith('http:')) { skip('link ' + clean, 'http in chiaro non supportato dal proxy'); continue; }
    if (pages.has(clean)) status = 200;
    else try {
      await throttle(clean);
      let r = await desktop.request.head(clean, { timeout: TIMEOUT }).catch(() => null);
      if (!r || r.status() >= 400) { await throttle(clean); r = await desktop.request.get(clean, { timeout: TIMEOUT }); }
      status = r.status();
    } catch (e) { status = 0; why = errText(e); }
    if (status === 0 || status >= 400) {
      const sure = [404, 410].includes(status) || status >= 500;
      add(internal(href) ? 'ALTO' : 'MEDIO', internal(href) ? 'link interno' : 'link esterno', info.from, `Link rotto "${info.text}": ${href}`, status ? `HTTP ${status}` : why, 'Correggere o rimuovere il link', sure);
    } else if (frag && internal(href) && pages.has(clean) && clean !== info.from.split('#')[0] && !/^(elementor-action|!)/.test(decodeURIComponent(frag)) && !pages.get(clean).ids.includes(decodeURIComponent(frag))) {
      add('ALTO', 'ancora', info.from, `Ancora inesistente: ${href}`, `#${frag} non presente nella pagina di destinazione`, 'Correggere id o link');
    }
  }

  // 404
  try {
    const u = new URL('/qa-test-404-xyz', main.final).href;
    const r = await get(u);
    if (r.status !== 404) add('MEDIO', 'SEO', u, `Pagina inesistente risponde HTTP ${r.status}`, u, 'Restituire un vero 404');
    else if (r.body.length < 1000) add('BASSO', 'SEO', u, 'Pagina 404 non personalizzata', r.body.slice(0, 200), 'Creare una pagina 404');
  } catch (e) { skip('pagina 404', errText(e)); }

  await desktop.close(); await mobile.close();
  site.pages = pages.size;
  return site;
}

// ---------- report ----------
async function report(sites, skipped) {
  const count = (s, p) => s.issues.filter(i => i.priority === p).length;
  const light = s => !s.pages ? '⚪' : count(s, 'CRITICO') ? '🔴' : count(s, 'ALTO') ? '🟠' : '🟢';
  let md = `# QA siti – ${path.basename(OUT)}\n\n| Sito | Stato | Critici | Alti | Medi | Bassi | Pagine | Scadenza SSL |\n|---|---|---|---|---|---|---|---|\n`;
  for (const s of sites) md += `| ${s.domain} | ${light(s)} | ${ICONS.map(p => count(s, p)).join(' | ')} | ${s.pages || 0} | ${s.ssl} |\n`;
  md += '\n⚪ = non controllato. Gli screenshot vanno guardati a occhio: sezioni vuote, sovrapposizioni e tagli non sono rilevati in automatico.\n';
  for (const s of sites) {
    s.issues.sort((a, b) => RANK[a.priority] - RANK[b.priority]);
    md += `\n## ${s.domain} (${s.type})\n`;
    if (!s.issues.length) md += s.pages ? '\nNessun problema rilevato.\n' : '\nNon controllato.\n';
    for (const i of s.issues) md += `\n### [${i.priority} · ${i.status}] ${i.description}\n- Categoria: ${i.category}\n- Dove: ${i.url}\n- Prova: ${i.proof.replace(/\n/g, ' ')}\n- Impatto: ${IMPACT[i.priority]}\n- Fix: ${i.fix}\n`;
    if (s.forms.length) md += `\n**Moduli:** ${[...new Set(s.forms.map(f => `${f.plugin} su ${f.url} (required: ${f.required}, privacy: ${f.consent ? 'sì' : 'no'})`))].join('; ')}\n`;
  }
  md += `\n## Controlli non eseguiti\n\n- Invio moduli, login, carrello, checkout: esclusi per regola.\n${skipped.map(x => `- ${x.site} — ${x.check}: ${x.why}`).join('\n')}\n`;
  const q = v => `"${String(v).replace(/"/g, '""').replace(/\n/g, ' ')}"`;
  const csv = ['sito,tipo,priorità,stato,categoria,url,descrizione,prova,fix_suggerito', ...sites.flatMap(s => s.issues.map(i => [s.domain, s.type, i.priority, i.status, i.category, i.url, i.description, i.proof, i.fix].map(q).join(',')))].join('\n') + '\n';
  await fs.writeFile(path.join(OUT, 'riepilogo.md'), md);
  await fs.writeFile(path.join(OUT, 'problemi.csv'), csv);
}
const IMPACT = {
  CRITICO: 'il sito è inutilizzabile, non sicuro o invisibile su Google',
  ALTO: 'i visitatori incontrano funzioni o percorsi che non vanno',
  MEDIO: 'peggiora immagine, SEO o conformità',
  BASSO: 'effetto marginale',
};

await fs.mkdir(OUT, { recursive: true });
const skipped = [];
const list = await siteList(skipped);
const browser = await chromium.launch(PROXY ? { proxy: { server: PROXY, bypass: 'localhost,127.0.0.1' } } : {});
const sites = [];
let next = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (next < list.length) {
    const i = next++;
    try { sites[i] = await auditSite(browser, list[i], skipped); }
    catch (e) {
      const domain = new URL(list[i]).hostname.replace(/^www\./, '');
      sites[i] = { domain, type: isStaging(domain) ? 'staging' : 'produzione', ssl: 'n/d', issues: [], forms: [] };
      skipped.push({ site: domain, check: 'tutti', why: errText(e) });
    }
    console.log(`fatto ${sites[i].domain}: ${sites[i].issues.length} problemi`);
  }
}));
await browser.close();
await report(sites, skipped);
console.log(`Report: ${OUT}/`);
