{
'use strict';
/* ============================================================
   Oholio Docs: a simple word processor by MJ Designs
   ============================================================ */
const APP_VERSION = '0.1.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = isMac ? '⌘' : 'Ctrl+';
const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
const exec = (c, v = null) => { try { return document.execCommand(c, false, v); } catch (e) { return false; } };
const FILE_IC = `<svg class="file-ic" viewBox="0 0 32 32" aria-hidden="true"><path d="M8.5 3.5h10l6.5 6.5v17a2 2 0 0 1-2 2H8.5a2 2 0 0 1-2-2v-21.5a2 2 0 0 1 2-2z" fill="var(--panel)" stroke="var(--line-2)" stroke-width="1.2"/><path d="M18.5 3.5v6.5h6.5" fill="none" stroke="var(--line-2)" stroke-width="1.2" stroke-linejoin="round"/><rect x="10" y="14" width="11" height="2" rx="1" fill="#14b39d"/><rect x="10" y="18.5" width="11" height="2" rx="1" fill="#5ff0dc"/><rect x="10" y="23" width="7" height="2" rx="1" fill="#b5f8ee"/></svg>`;

/* ---------- constants ---------- */
const SIZES = { letter: [816, 1056, 'Letter', '8.5 × 11 in'], legal: [816, 1344, 'Legal', '8.5 × 14 in'], a4: [794, 1123, 'A4', '8.27 × 11.69 in'], a5: [559, 794, 'A5', '5.83 × 8.27 in'], executive: [696, 1008, 'Executive', '7.25 × 10.5 in'] };
const MARGINS = { normal: { t: 96, b: 96, l: 96, r: 96 }, narrow: { t: 48, b: 48, l: 48, r: 48 }, moderate: { t: 96, b: 96, l: 72, r: 72 }, wide: { t: 96, b: 96, l: 192, r: 192 } };
const MARGIN_LABELS = { normal: ['Normal', '1" all around'], narrow: ['Narrow', '0.5" all around'], moderate: ['Moderate', '1" top and bottom, 0.75" sides'], wide: ['Wide', '1" top and bottom, 2" sides'] };
const GAP = 24;
const FONTS = ['Times New Roman', 'Georgia', 'Garamond', 'Palatino', 'Cambria', 'Calibri', 'Arial', 'Helvetica', 'Verdana', 'Trebuchet MS', 'Courier New', 'Inter', 'Lora', 'Merriweather', 'Montserrat', 'Open Sans', 'Playfair Display', 'Plus Jakarta Sans', 'Roboto', 'Source Serif 4'];
const FONT_SIZES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
const PALETTE = ['#000000', '#ffffff', '#44546a', '#1f2a7a', '#2b37b8', '#5465ff', '#788bff', '#9bb1ff', '#bfd7ff', '#eef0ff',
  '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0',
  '#7f7f7f', '#bfbfbf', '#e5484d', '#f5a524', '#22a06b', '#0ea5e9', '#6366f1', '#a855f7', '#ec4899', '#8b5e3c'];
const HILITES = ['#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#0000ff', '#ff0000', '#000080', '#008080', '#008000', '#800080', '#800000', '#808000', '#808080', '#c0c0c0', '#ffe58a', '#bfd7ff', '#c9f7d4', '#ffd6e8', '#e8dcff', '#000000'];
const INK_COLORS = ['#1b1c22', '#5465ff', '#e5484d', '#22a06b', '#f5a524', '#a855f7', '#ffe14d', '#7ad7ff'];
const THICKS = [2, 4, 7];
const SYMBOLS = '© ® ™ § ¶ † ‡ • · … – — ‘ ’ “ ” « » ° ± × ÷ ≈ ≠ ≤ ≥ ∞ √ ½ ¼ ¾ € £ ¥ ¢ → ← ↑ ↓ ✓ ✗ ★ ☆ ♥ ✝ ✞ α β γ δ π Ω µ ∑'.split(' ');
const STYLES = { normal: ['P', ''], nospace: ['P', 'nospace'], h1: ['H1', ''], h2: ['H2', ''], h3: ['H3', ''], title: ['P', 'title'], subtitle: ['P', 'subtitle'], quote: ['P', 'quote'] };
const BLOCK_SEL = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,td,th';
/* list kinds (same set as Oholio Design) and how each one is drawn */
const LIST_CSS = { disc: 'disc', circle: 'circle', square: 'square', dash: '"–  "', check: '"✓  "', arrow: '"➤  "', decimal: 'decimal', 'decimal-paren': 'decimal-paren', 'upper-roman': 'upper-roman', 'lower-roman': 'lower-roman', 'upper-alpha': 'upper-alpha', 'lower-alpha': 'lower-alpha' };
const ORDERED_LS = new Set(['decimal', 'decimal-paren', 'upper-roman', 'lower-roman', 'upper-alpha', 'lower-alpha']);
const LIST_GALLERY = {
  bullets: [['disc', '•', 'Bullets'], ['circle', '◦', 'Hollow bullets'], ['square', '▪', 'Square bullets'], ['dash', '–', 'Dashes'], ['check', '✓', 'Checkmarks'], ['arrow', '➤', 'Arrows']],
  numbers: [['decimal', ['1.', '2.', '3.'], 'Numbers'], ['decimal-paren', ['1)', '2)', '3)'], 'Numbers with brackets'], ['upper-roman', ['I.', 'II.', 'III.'], 'Roman numerals'], ['lower-roman', ['i.', 'ii.', 'iii.'], 'Small roman numerals'], ['upper-alpha', ['A.', 'B.', 'C.'], 'Letters'], ['lower-alpha', ['a.', 'b.', 'c.'], 'Small letters']],
};
const TOP_BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'HR', 'BLOCKQUOTE', 'DIV', 'PRE', 'FIGURE']);

/* ---------- storage (browser storage now, files on disk in the desktop app) ---------- */
/* In the desktop app, documents live as files (see main.js); in a browser, in this browser's storage. */
const DESK = window.oholioDesktop || null;
let flushNow = false;
const LS = (() => { try { const k = '__oh_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
const mem = {};
function sget(k) { try { const v = DESK ? DESK.store.get(k) : LS ? LS.getItem(k) : mem[k]; return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
function sset(k, v) { const s = JSON.stringify(v); try { if (DESK) return DESK.store.set(k, s, flushNow) !== false; if (LS) LS.setItem(k, s); else mem[k] = s; return true; } catch (e) { mem[k] = s; return false; } }
function sdel(k) { try { if (DESK) DESK.store.del(k); else if (LS) LS.removeItem(k); delete mem[k]; } catch (e) { /* ignore */ } }
const K_INDEX = 'ohdocs:index', K_PREFS = 'ohdocs:prefs', kDoc = id => 'ohdocs:doc:' + id;
const hotData = (window.claude && window.claude.hot && window.claude.hot.data) || null;
let prefs = Object.assign({ theme: 'system', stripCollapsed: false, sort: 'desc', zoom: 1, autosave: true }, sget(K_PREFS) || (hotData && hotData.prefs) || {});
const savePrefs = () => sset(K_PREFS, prefs);
let index = sget(K_INDEX) || (hotData && hotData.index) || null;
const bodies = new Map(hotData && hotData.bodies ? Object.entries(hotData.bodies) : []);
let warnedStorage = false;
function storageWarn() { if (warnedStorage) return; warnedStorage = true; toast('Browser storage is full. Export this document to keep a copy.'); }
const defSettings = () => ({ size: 'letter', orient: 'portrait', margins: 'normal', header: '', footer: '', pageNum: 'none', pageNumFmt: 'page', diffFirst: false });
function getBody(id) {
  if (!bodies.has(id)) bodies.set(id, sget(kDoc(id)) || { html: '<p><br></p>', ink: [], comments: [], settings: defSettings() });
  const b = bodies.get(id);
  b.settings = Object.assign(defSettings(), b.settings || {}); b.ink = b.ink || []; b.comments = b.comments || [];
  return b;
}
const saveIndex = () => { if (!sset(K_INDEX, index)) storageWarn(); };
const saveBody = id => { if (!sset(kDoc(id), bodies.get(id))) storageWarn(); };
try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => (LS ? {} : { index, prefs, bodies: Object.fromEntries(bodies) })); } catch (e) { /* ignore */ }

function htmlText(html) {
  const t = document.createElement('template');
  t.innerHTML = String(html).replace(/<\/(p|h\d|li|td|th|div)>/gi, ' $&');
  return t.content.textContent.replace(/\s+/g, ' ').trim();
}
const tidy = h => h.replace(/>\s*\n\s*</g, '><').trim();
function createDoc(title, html, loc, extra = {}) {
  const id = uid(), now = Date.now();
  bodies.set(id, { html: html || '<p><br></p>', ink: extra.ink || [], comments: extra.comments || [], settings: Object.assign(defSettings(), extra.settings || {}) });
  index.unshift({ id, title: title || 'Untitled', loc: loc || 'Oholio Docs', created: now, updated: now, opened: now, fav: false, text: htmlText(html || '').slice(0, 4000) });
  saveBody(id); saveIndex();
  return id;
}

/* ---------- sample documents ---------- */
function seed() {
  const now = Date.now(), D = 86400000, M = 60000;
  const at = (days, h, m) => { const d = new Date(now - days * D); if (h != null) d.setHours(h, m, 0, 0); return d.getTime(); };
  const docs = [
    { title: 'Welcome to Oholio Docs', loc: 'Oholio Docs', opened: now - 3 * M, fav: true, html: `
<p class="title">Welcome to Oholio Docs</p>
<p class="subtitle">A simple word processor from Oholio</p>
<p>Everything you type saves on its own. The tabs across the top work the way they do in Word: <b>Home</b> for fonts, paragraphs and styles, <b>Insert</b> for tables, pictures, links and page breaks, <b>Draw</b> to write on the page, <b>Layout</b> for margins and page size, <b>References</b> for a table of contents and footnotes, <b>Review</b> for spelling, AutoCorrect, comments and word count, and <b>View</b> for zoom, focus mode and dark mode.</p>
<h1>Handy shortcuts</h1>
<table class="tbl"><tbody>
<tr><th>Do this</th><th>Mac</th><th>Windows</th></tr>
<tr><td>Bold, italic, underline</td><td>⌘B, ⌘I, ⌘U</td><td>Ctrl+B, Ctrl+I, Ctrl+U</td></tr>
<tr><td>Undo and redo</td><td>⌘Z, ⇧⌘Z</td><td>Ctrl+Z, Ctrl+Y</td></tr>
<tr><td>Find and replace</td><td>⌘F</td><td>Ctrl+F</td></tr>
<tr><td>Insert a link</td><td>⌘K</td><td>Ctrl+K</td></tr>
<tr><td>New page</td><td>⌘Enter</td><td>Ctrl+Enter</td></tr>
<tr><td>Heading 1, 2 or 3</td><td>⌥⌘1, ⌥⌘2, ⌥⌘3</td><td>Ctrl+Alt+1, 2, 3</td></tr>
</tbody></table>
<h1>Try it out</h1>
<ul><li>Select a line and pick a style from the Styles gallery on the Home tab.</li><li>Open the Insert tab and add a table or a picture.</li><li>Switch between light and dark mode with the sun button at the top right.</li></ul>
<p>Start a list by typing <b>1.</b>, <b>a.</b>, <b>i.</b> or <b>-</b> and a space at the start of a line. Click the Oholio logo at the top left any time to go back to your documents.</p>` },
    { title: 'Silent Rebellion 12.2.26', loc: 'Batavia Youth › Sermons › Misc.', opened: at(3, 10, 5), html: `
<p class="title">Silent Rebellion</p>
<p class="subtitle">Batavia Youth · December 2, 2026</p>
<p class="quote">“For rebellion is as the sin of witchcraft, and stubbornness is as iniquity and idolatry.” 1 Samuel 15:23</p>
<h1>Introduction</h1>
<p>Rebellion is not always loud. Sometimes it looks like doing the right thing on the outside while your heart has already walked away.</p>
<h1>I. Rebellion that looks like obedience</h1>
<ul><li>Saul did most of what God said, but not all of it (1 Samuel 15:9).</li><li>Partial obedience is still disobedience.</li></ul>
<h1>II. Rebellion that lives in the heart</h1>
<p class="quote">“This people draweth nigh unto me with their mouth, and honoureth me with their lips; but their heart is far from me.” Matthew 15:8</p>
<ul><li>Eye rolls, the silent treatment and quiet resentment.</li><li>Saying yes while meaning no.</li></ul>
<h1>III. The way back</h1>
<p class="quote">“Keep thy heart with all diligence; for out of it are the issues of life.” Proverbs 4:23</p>
<ol><li>Admit it honestly.</li><li>Surrender it daily.</li><li>Replace it with real obedience.</li></ol>` },
    { title: 'Managing my Social Media', loc: 'Youth Ministry › Sunday School Lessons › FYP › Week 1', opened: at(11, 15, 42), html: `
<p class="title">Managing my Social Media</p>
<p class="subtitle">FYP (For You Preaching) · Week 1</p>
<p class="quote">“See then that ye walk circumspectly, not as fools, but as wise, Redeeming the time, because the days are evil.” Ephesians 5:15–16</p>
<h1>Discussion questions</h1>
<ol><li>How much time do you spend on your phone each day?</li><li>What does your feed say about what you love?</li><li>Who are you following, and where are they leading you?</li></ol>
<h1>Three filters before you post</h1>
<table class="tbl"><tbody><tr><th>Filter</th><th>Ask yourself</th></tr><tr><td>True</td><td>Is it honest?</td></tr><tr><td>Kind</td><td>Would I say it to their face?</td></tr><tr><td>Christ-honoring</td><td>Would I be glad for Jesus to read it?</td></tr></tbody></table>` },
    { title: 'What is the Big Deal with Music?', loc: 'Youth Ministry › Sunday School Lessons › FYP › Week 12', opened: at(11, 15, 30), html: `
<p class="title">What is the Big Deal with Music?</p>
<p class="subtitle">FYP (For You Preaching) · Week 12</p>
<p class="quote">“Let the word of Christ dwell in you richly in all wisdom; teaching and admonishing one another in psalms and hymns and spiritual songs, singing with grace in your hearts to the Lord.” Colossians 3:16</p>
<h1>Music shapes us</h1>
<p>What we listen to on repeat becomes what we think about on repeat.</p>
<ul><li>What do the words say?</li><li>What does the song make me want to do?</li><li>Would I be comfortable singing it in front of Jesus?</li></ul>
<h1>A filter for your playlist</h1>
<p class="quote">“Whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.” Philippians 4:8</p>` },
    { title: 'In Everything Give Thanks 11.18.26', loc: 'Batavia Youth › Sermons › Misc.', opened: at(17, 19, 12), html: `
<p class="title">In Everything Give Thanks</p>
<p class="subtitle">Batavia Youth · November 18, 2026</p>
<p class="quote">“In every thing give thanks: for this is the will of God in Christ Jesus concerning you.” 1 Thessalonians 5:18</p>
<h1>I. Thankful in every thing</h1>
<p>Not for every thing, but in every thing. Gratitude is possible even on a hard week.</p>
<h1>II. Thankfulness is God’s will for you</h1>
<p>Wondering what God wants from you this week? This verse tells you plainly.</p>
<h1>III. Make it a habit</h1>
<ol><li>Write down three things each night.</li><li>Thank someone out loud this week.</li><li>Pray before you complain.</li></ol>` },
    { title: 'Count the Cost 11.11.26', loc: 'Batavia Youth › Sermons › Misc.', opened: at(24, 18, 50), html: `
<p class="title">Count the Cost</p>
<p class="subtitle">Batavia Youth · November 11, 2026</p>
<p class="quote">“For which of you, intending to build a tower, sitteth not down first, and counteth the cost, whether he have sufficient to finish it?” Luke 14:28</p>
<h1>I. Following Jesus costs something</h1>
<p>Jesus never hid the price tag. He wants followers who finish.</p>
<h1>II. Not following Him costs more</h1>
<p>Whatever we give up is small next to what we gain in Him.</p>` },
  ];
  index = [];
  for (const d of DESK ? docs.slice(0, 1) : docs) {
    const id = uid(), html = tidy(d.html);
    bodies.set(id, { html, ink: [], comments: [], settings: defSettings() });
    index.push({ id, title: d.title, loc: d.loc, created: d.opened - 3600000, updated: d.opened, opened: d.opened, fav: !!d.fav, text: htmlText(html).slice(0, 4000) });
    saveBody(id);
  }
  saveIndex();
}

/* ---------- time ---------- */
function relTime(ts) {
  const now = new Date(), d = new Date(ts), diff = now - d;
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return Math.floor(diff / 3600000) + 'h ago';
  if (d.toDateString() === y.toDateString()) return 'Yesterday at ' + time;
  if (diff < 6 * 86400000) return d.toLocaleDateString([], { weekday: 'short' }) + ' at ' + time;
  if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ---------- theme ----------
   The viewer may put its own data-theme on the page. Oholio Docs never touches that
   attribute: the person's own choice lives in data-oh-theme, so the two can't fight. */
const root = document.documentElement;
const LOGO = '@@LOGO@@';   // the app icon, kept once and shown wherever the logo appears
document.querySelectorAll('img[data-logo]').forEach(i => { i.src = LOGO; });
function isDark() {
  const o = root.getAttribute('data-oh-theme'); if (o) return o === 'dark';
  const a = root.getAttribute('data-theme'); if (a === 'dark' || a === 'light') return a === 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches;
}
function themeIcons() {
  $$('[data-theme-set]').forEach(b => b.classList.toggle('on', b.dataset.themeSet === prefs.theme));
  const tb = $('#themeBtn'); if (tb) tb.innerHTML = ic(isDark() ? 'moon' : 'sun');
  const rt = $('#railTheme');
  if (rt) { const t = isDark() ? 'Switch to light mode' : 'Switch to dark mode'; rt.innerHTML = ic(isDark() ? 'sun' : 'moon'); rt.title = t; rt.setAttribute('aria-label', t); }
}
function applyTheme() {
  const t = prefs.theme, want = t === 'light' || t === 'dark' ? t : null;
  if (root.getAttribute('data-oh-theme') !== want) { if (want) root.setAttribute('data-oh-theme', want); else root.removeAttribute('data-oh-theme'); }
  themeIcons();
}
function setTheme(t) { prefs.theme = t; savePrefs(); applyTheme(); }
new MutationObserver(themeIcons).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeIcons);

/* ---------- toast, menus, dialogs ---------- */
let toastTimer;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms); }

const menuEl = $('#menu');
let menuState = null;
function menuItemHTML(it, i) {
  if (it.sep) return '<div class="msep"></div>';
  if (it.head) return `<div class="mlabel">${esc(it.head)}</div>`;
  return `<button class="mi ${it.danger ? 'danger' : ''} ${it.cls || ''}" data-mi="${i}" ${it.style ? `style="${esc(it.style)}"` : ''} role="menuitem">${it.icon ? ic(it.icon) : ''}<span>${esc(it.label)}</span>${it.note ? `<small>${esc(it.note)}</small>` : ''}${it.check ? `<span class="chk">${ic('check')}</span>` : ''}${it.kbd ? `<span class="kbd">${esc(it.kbd)}</span>` : ''}</button>`;
}
function openMenu(anchor, content, opts = {}) {
  const wasSame = menuState && menuState.anchor === anchor;
  closeMenu();
  if (wasSame && !opts.force) return;
  menuEl.innerHTML = Array.isArray(content) ? content.map(menuItemHTML).join('') : content;
  menuEl.hidden = false;
  menuState = { anchor, items: Array.isArray(content) ? content : null, onClick: opts.onClick, onHover: opts.onHover };
  anchor.classList.add('open');
  const r = anchor.getBoundingClientRect(), m = menuEl.getBoundingClientRect();
  let left = opts.alignRight ? r.right - m.width : r.left;
  left = clamp(left, 8, innerWidth - m.width - 8);
  let top = r.bottom + 6;
  if (top + m.height > innerHeight - 8) top = Math.max(8, r.top - m.height - 6);
  menuEl.style.left = left + 'px'; menuEl.style.top = top + 'px';
  if (opts.onOpen) opts.onOpen(menuEl);
}
function closeMenu() { if (!menuState) return; menuState.anchor.classList.remove('open'); menuState = null; menuEl.hidden = true; menuEl.innerHTML = ''; }
menuEl.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
menuEl.addEventListener('click', e => {
  if (!menuState) return;
  const b = e.target.closest('[data-mi]');
  if (b && menuState.items) { const it = menuState.items[+b.dataset.mi]; closeMenu(); if (it && it.act) it.act(); return; }
  if (menuState.onClick) menuState.onClick(e);
});
menuEl.addEventListener('mouseover', e => { if (menuState && menuState.onHover) menuState.onHover(e); });
document.addEventListener('mousedown', e => { if (menuState && !menuEl.contains(e.target) && !menuState.anchor.contains(e.target)) closeMenu(); }, true);
addEventListener('resize', closeMenu);

const modalEl = $('#modal'), modalBox = $('#modalBox');
let modalState = null;
function openModal(html, handlers = {}) {
  closeMenu();
  modalBox.innerHTML = html; modalEl.hidden = false;
  modalState = { handlers };
  const first = modalBox.querySelector('input, select, textarea, .btn-primary');
  setTimeout(() => { if (first) { first.focus(); if (first.select) first.select(); } }, 20);
  return modalBox;
}
function closeModal() { if (!modalState) return; const h = modalState.handlers; modalState = null; modalEl.hidden = true; modalBox.innerHTML = ''; if (h.onClose) h.onClose(); }
modalEl.addEventListener('click', e => {
  if (e.target === modalEl) { closeModal(); return; }
  const b = e.target.closest('[data-m]'); if (!b || !modalState) return;
  const k = b.dataset.m, fn = modalState.handlers[k];
  if (k === 'cancel') { closeModal(); return; }
  if (fn) { const keep = fn(modalBox) === false; if (!keep) closeModal(); }
});
modalEl.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && modalState && modalState.handlers.ok) { e.preventDefault(); const keep = modalState.handlers.ok(modalBox) === false; if (!keep) closeModal(); }
});
const confirmModal = (title, sub, label, fn) => openModal(`<h3>${esc(title)}</h3><p class="sub">${esc(sub)}</p><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-danger" data-m="ok">${esc(label)}</button></div>`, { ok: fn });

/* ============================================================
   START SCREEN
   ============================================================ */
const H = { view: 'home', list: 'recents', q: '', showAll: false };
const homeEl = $('#home'), editorEl = $('#editor');
function pageDims(s) { const z = s.size === 'custom' && s.custom ? [clamp(+s.custom.w || 816, 96, 2112), clamp(+s.custom.h || 1056, 96, 2112)] : (SIZES[s.size] || SIZES.letter); return s.orient === 'landscape' ? [z[1], z[0]] : [z[0], z[1]]; }
function marginsOf(s) { return (s.margins && typeof s.margins === 'object') ? s.margins : (MARGINS[s.margins] || MARGINS.normal); }
function matchesQ(d) { if (!H.q) return true; const q = H.q.toLowerCase(); return d.title.toLowerCase().includes(q) || (d.text || '').toLowerCase().includes(q); }
function cardHTML(d) {
  const b = getBody(d.id), s = b.settings, [W, Hh] = pageDims(s), m = marginsOf(s);
  return `<div class="card" role="button" tabindex="0" data-open="${esc(d.id)}" title="${esc(d.title)}"><div class="thumb"><div class="mini-page" data-w="${W}" style="width:${W}px;height:${Hh}px"><div class="dc" style="padding:${m.t}px ${m.r}px 0 ${m.l}px">${b.html}</div></div>${d.fav ? `<span class="fav-badge">${ic('star')}</span>` : ''}</div><div class="t-title">${esc(d.title)}</div><div class="t-meta">${esc(relTime(d.opened))}</div></div>`;
}
function rowHTML(d) {
  const when = esc(relTime(d.opened));
  const loc = d.path ? folderLabel(d.path) : DESK ? 'Not saved to a file yet' : d.loc;
  return `<div class="dt-row" role="row" tabindex="0" data-open="${esc(d.id)}"><span>${FILE_IC}</span><span class="dt-name"><b>${esc(d.title)}</b><span class="dt-path">${esc(loc)}<span class="dt-when-sm"> · ${when}</span></span></span><span class="dt-when">${when}</span><span class="row-acts"><button class="row-btn ${d.fav ? 'fav' : ''}" data-fav="${esc(d.id)}" title="${d.fav ? 'Remove from Favorites' : 'Add to Favorites'}" aria-label="${d.fav ? 'Remove from Favorites' : 'Add to Favorites'}">${ic('star')}</button><button class="row-btn" data-more="${esc(d.id)}" title="More options" aria-label="More options">${ic('ellipsis')}</button></span></div>`;
}
function renderHome() {
  $$('.rail-btn[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === H.view));
  const stripSec = $('#stripSec');
  stripSec.hidden = H.view !== 'home';
  stripSec.classList.toggle('collapsed', !!prefs.stripCollapsed);
  $('#stripToggle').setAttribute('aria-expanded', String(!prefs.stripCollapsed));
  const all = [...index].filter(matchesQ);
  if (H.view === 'home') {
    const recent = [...all].sort((a, b) => b.opened - a.opened).slice(0, 12);
    $('#strip').innerHTML = recent.length ? recent.map(cardHTML).join('') : `<div class="strip-empty">${H.q ? 'No documents match your search.' : 'You have no documents yet.'}<button class="btn btn-primary" data-act="new">${ic('plus')}New document</button></div>`;
    $$('#strip .mini-page').forEach(p => { p.style.transform = `scale(${164 / +p.dataset.w})`; });
  }
  const kind = H.view === 'home' ? H.list : H.view;
  $('#pills').hidden = H.view !== 'home';
  $$('#pills .pill').forEach(p => { p.classList.toggle('on', p.dataset.list === H.list); p.setAttribute('aria-selected', String(p.dataset.list === H.list)); });
  const lt = $('#listTitle'); lt.hidden = H.view === 'home'; lt.textContent = H.view === 'favorites' ? 'Favorites' : 'Recent documents';
  all.sort((a, b) => prefs.sort === 'asc' ? a.opened - b.opened : b.opened - a.opened);
  const rows = kind === 'favorites' ? all.filter(d => d.fav) : all;
  const limit = H.view === 'home' && !H.showAll ? 10 : Infinity;
  $('#listCount').textContent = H.view === 'home' ? '' : `${rows.length} ${rows.length === 1 ? 'document' : 'documents'}`;
  $('#sortBtn').classList.toggle('asc', prefs.sort === 'asc');
  $('#docRows').innerHTML = rows.length ? rows.slice(0, limit).map(rowHTML).join('')
    : `<div class="list-empty">${H.q ? '<b>Nothing found</b>Try a different word.' : kind === 'favorites' ? '<b>No favorites yet</b>Click the star next to a document to keep it here.' : '<b>No documents yet</b>Click New document to start writing.'}</div>`;
  $('#moreDocs').hidden = rows.length <= limit;
}
function showHome() {
  root.classList.remove('editing');
  leaveDoc();
  E.id = null; E.meta = null; E.body = null;
  editorEl.hidden = true; homeEl.hidden = false;
  document.title = 'Oholio Docs';
  renderHome();
}
function toggleFav(id) { const d = index.find(x => x.id === id); if (!d) return; d.fav = !d.fav; saveIndex(); renderHome(); toast(d.fav ? 'Added to Favorites' : 'Removed from Favorites'); }
function nextUntitled() { let n = 1; const names = new Set(index.map(d => d.title)); while (names.has('Document' + n)) n++; return 'Document' + n; }
/* New document: in the desktop app you name it and pick its folder first (it's a Word file from the start) */
async function newDoc() {
  if (!DESK) {
    openModal(`<h3>New document</h3><p class="sub">Give your document a name.</p><div class="field"><label for="ndName">Name</label><input id="ndName" value="${esc(nextUntitled())}" maxlength="140"></div><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Create</button></div>`, {
      ok: box => { const v = box.querySelector('#ndName').value.trim(); if (!v) return false; setTimeout(() => openDoc(createDoc(v, '<p><br></p>', 'Oholio Docs')), 0); },
    });
    return;
  }
  const p = await askSavePath(nextUntitled(), 'docx', 'New document');
  if (!p) return;
  index = index.filter(d => !(d.path && samePath(d.path, p)));
  const id = createDoc(stripExt(baseName(p)), '<p><br></p>', '');
  const meta = index.find(d => d.id === id); meta.path = p; saveIndex();
  openDoc(id);
  FILEQ.rev++;
  if (await writeCurrentFile()) toast('Created ' + baseName(p));
}
async function renameEntry(d, v) {
  v = String(v || '').trim(); if (!v || v === d.title) return false;
  if (DESK && d.path) {
    const r = await DESK.renameFile(d.path, safeName(v) + '.docx');
    if (!r || !r.ok) { toast(r && r.error === 'exists' ? `There’s already a file called “${safeName(v)}.docx” in that folder.` : 'Couldn’t rename the file. ' + (r && r.error || ''), 4500); return false; }
    d.path = r.path; v = stripExt(baseName(r.path));
  }
  d.title = v; d.updated = Date.now(); saveIndex();
  if (E.id === d.id) { $('#docTitle').value = v; document.title = v + ' · Oholio Docs'; } else renderHome();
  return true;
}
function renameDoc(id) {
  const d = index.find(x => x.id === id); if (!d) return;
  openModal(`<h3>Rename</h3>${d.path ? '<p class="sub">This renames the file in its folder too.</p>' : ''}<div class="field"><label for="rnIn">Document name</label><input id="rnIn" value="${esc(d.title)}" maxlength="140"></div><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Rename</button></div>`, {
    ok: box => { const v = box.querySelector('#rnIn').value.trim(); if (!v) return false; renameEntry(d, v); }
  });
}
async function duplicateDoc(id) {
  const d = index.find(x => x.id === id); if (!d) return;
  if (E.id === id) saveNow();
  const b = getBody(id);
  let p = '';
  if (DESK) { p = await askSavePath('Copy of ' + d.title, 'docx', 'Make a copy'); if (!p) return; index = index.filter(x => !(x.path && samePath(x.path, p))); }
  const nid = createDoc(p ? stripExt(baseName(p)) : 'Copy of ' + d.title, b.html, d.loc, JSON.parse(JSON.stringify({ ink: b.ink, comments: b.comments, settings: b.settings })));
  if (p) { index.find(x => x.id === nid).path = p; saveIndex(); openDoc(nid); FILEQ.rev++; await writeCurrentFile(); toast('Opened the copy'); }
  else if (!E.id) renderHome();
  return nid;
}
function deleteDoc(id) {
  const d = index.find(x => x.id === id); if (!d) return;
  const onDisk = DESK && d.path;
  confirmModal(onDisk ? 'Remove from your documents?' : 'Delete this document?', onDisk ? `“${d.title}” comes off this list. The Word file stays in its folder, so you can open it again any time.` : `“${d.title}” will be removed from Oholio Docs. This can’t be undone.`, onDisk ? 'Remove' : 'Delete', () => {
    index = index.filter(x => x.id !== id); bodies.delete(id); sdel(kDoc(id)); saveIndex();
    if (E.id === id) { E.id = null; showHome(); } else renderHome();
    toast(onDisk ? 'Removed from your documents' : 'Document deleted');
  });
}
function rowMenu(anchor, id) {
  const d = index.find(x => x.id === id); if (!d) return;
  openMenu(anchor, [
    { label: 'Open', icon: 'file-text', act: () => openEntry(id) },
    { label: 'Rename', icon: 'pencil', act: () => renameDoc(id) },
    { label: 'Make a copy', icon: 'copy', act: () => duplicateDoc(id) },
    ...(DESK && d.path ? [{ label: DESK.platform === 'darwin' ? 'Show in Finder' : 'Show in File Explorer', icon: 'folder-open', act: () => DESK.reveal(d.path) }] : []),
    { label: d.fav ? 'Remove from Favorites' : 'Add to Favorites', icon: 'star', act: () => toggleFav(id) },
    { sep: true },
    { label: DESK && d.path ? 'Remove from list' : 'Delete', icon: 'trash-2', danger: true, act: () => deleteDoc(id) },
  ], { alignRight: true });
}
$('#homeSearch').addEventListener('input', e => { H.q = e.target.value.trim(); H.showAll = false; renderHome(); });
$('#stripToggle').addEventListener('click', () => { prefs.stripCollapsed = !prefs.stripCollapsed; savePrefs(); renderHome(); });
$('#stripPrev').addEventListener('click', () => $('#strip').scrollBy({ left: -$('#strip').clientWidth * 0.8, behavior: 'smooth' }));
$('#stripNext').addEventListener('click', () => $('#strip').scrollBy({ left: $('#strip').clientWidth * 0.8, behavior: 'smooth' }));
$('#sortBtn').addEventListener('click', () => { prefs.sort = prefs.sort === 'asc' ? 'desc' : 'asc'; savePrefs(); renderHome(); });
$('#moreDocs').addEventListener('click', () => { H.showAll = true; renderHome(); });
$('#strip').addEventListener('keydown', e => { const c = e.target.closest('.card'); if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEntry(c.dataset.open); } });
$('#docRows').addEventListener('keydown', e => { const r = e.target.closest('.dt-row'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEntry(r.dataset.open); } });
homeEl.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); homeEl.classList.add('dropping'); } });
homeEl.addEventListener('dragleave', e => { if (e.target === homeEl || !homeEl.contains(e.relatedTarget)) homeEl.classList.remove('dropping'); });
homeEl.addEventListener('drop', e => { e.preventDefault(); homeEl.classList.remove('dropping'); const f = [...(e.dataTransfer?.files || [])]; if (f.length) importFiles(f); });

/* ============================================================
   EDITOR
   ============================================================ */
const docEl = $('#doc'), zoomerEl = $('#zoomer'), pagesEl = $('#pages'), sheetsEl = $('#sheets'), inkEl = $('#ink'), canvasEl = $('#canvas');
const E = { id: null, meta: null, body: null, tab: 'home', tool: 'select', inkColor: '#1b1c22', hlColor: '#ffe14d', inkW: 4, view: 'print', zoom: prefs.zoom || 1, zoomMode: null, pages: 1, savedRange: null, painter: null, fore: '#e5484d', hilite: '#ffff00', lastSize: 12, spell: true, marks: false, darkpage: false, img: null };

/* selection helpers */
const getRange = () => { const s = getSelection(); return s && s.rangeCount ? s.getRangeAt(0) : null; };
const setRange = r => { const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
const selInDoc = () => { const r = getRange(); return !!(r && docEl.contains(r.commonAncestorContainer)); };
const elOf = n => (n && n.nodeType === 1 ? n : n && n.parentElement);
function selStartEl() {
  const r = getRange(); if (!r) return null;
  let n = r.startContainer;
  if (n.nodeType === 1 && n.childNodes[r.startOffset] && n.childNodes[r.startOffset].nodeType === 1 && n !== docEl) n = n.childNodes[r.startOffset];
  const el = elOf(n);
  return el && docEl.contains(el) ? el : (el === docEl ? docEl.firstElementChild : null);
}
function closestIn(n, sel) { const el = elOf(n); const c = el && el.closest(sel); return c && docEl.contains(c) && c !== docEl ? c : null; }
const closestBlock = n => closestIn(n, BLOCK_SEL);
function topBlock(n) { let el = elOf(n); if (!el || !docEl.contains(el) || el === docEl) return null; while (el.parentElement !== docEl) el = el.parentElement; return el; }
function placeCaret(el, off = 0) { const r = document.createRange(); r.setStart(el, Math.min(off, el.childNodes.length || (el.nodeType === 3 ? el.data.length : 0))); r.collapse(true); docEl.focus({ preventScroll: true }); setRange(r); }
function restoreSel() {
  if (selInDoc()) { if (document.activeElement !== docEl) docEl.focus({ preventScroll: true }); return; }
  docEl.focus({ preventScroll: true });
  if (E.savedRange && docEl.contains(E.savedRange.startContainer)) setRange(E.savedRange);
  else if (docEl.firstElementChild) placeCaret(docEl.firstElementChild, 0);
}
function selBlocks() {
  const r = getRange(); if (!r || !docEl.contains(r.commonAncestorContainer)) return [];
  const out = [];
  for (const b of docEl.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,pre')) {
    if (b.closest('.toc')) continue;
    if (r.intersectsNode(b) && !b.querySelector('p,h1,h2,h3,h4,li')) out.push(b);
  }
  if (!out.length) { const b = closestIn(r.startContainer, 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre'); if (b) out.push(b); }
  return out;
}
function boundary() { const r = getRange(); return r && docEl.contains(r.commonAncestorContainer) ? { sc: r.startContainer, so: r.startOffset, ec: r.endContainer, eo: r.endOffset } : null; }
function setBoundary(b, map) {
  if (!b) return;
  const fix = n => (map && map.get(n)) || n;
  try { const r = document.createRange(); const sc = fix(b.sc), ec = fix(b.ec); r.setStart(sc, Math.min(b.so, sc.nodeType === 3 ? sc.data.length : sc.childNodes.length)); r.setEnd(ec, Math.min(b.eo, ec.nodeType === 3 ? ec.data.length : ec.childNodes.length)); setRange(r); } catch (e) { /* ignore */ }
}
function nodePath(n) { const p = []; while (n && n !== docEl) { const par = n.parentNode; if (!par) return null; p.unshift([...par.childNodes].indexOf(n)); n = par; } return n === docEl ? p : null; }
function fromPath(p) { let n = docEl; for (const i of p) { n = n.childNodes[i]; if (!n) return null; } return n; }
function selPath() { const s = getSelection(); if (!s.rangeCount || !docEl.contains(s.anchorNode)) return null; return { a: nodePath(s.anchorNode), ao: s.anchorOffset, f: nodePath(s.focusNode), fo: s.focusOffset }; }
function setSelPath(p) {
  docEl.focus({ preventScroll: true });
  const a = p && p.a && fromPath(p.a), f = p && p.f && fromPath(p.f);
  if (!a || !f) { const last = docEl.lastElementChild; if (last) placeCaret(last, last.childNodes.length); return; }
  try { getSelection().setBaseAndExtent(a, Math.min(p.ao, a.nodeType === 3 ? a.data.length : a.childNodes.length), f, Math.min(p.fo, f.nodeType === 3 ? f.data.length : f.childNodes.length)); } catch (e) { /* ignore */ }
}
function textSegs(range) {
  const segs = [], rootN = range.commonAncestorContainer;
  if (rootN.nodeType === 3) { if (range.endOffset > range.startOffset) segs.push({ n: rootN, s: range.startOffset, e: range.endOffset }); return segs; }
  const w = document.createTreeWalker(rootN, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    if (!range.intersectsNode(n) || n.parentElement.closest('[contenteditable="false"]')) continue;
    const s = n === range.startContainer ? range.startOffset : 0, e = n === range.endContainer ? range.endOffset : n.data.length;
    if (e > s) segs.push({ n, s, e });
  }
  return segs;
}
function wrapRange(range, make) {
  const segs = textSegs(range); let first = null, last = null;
  for (const { n, s, e } of segs) {
    let t = n; if (s > 0) t = t.splitText(s);
    if (e - s < t.data.length) t.splitText(e - s);
    const w = make(); t.before(w); w.appendChild(t); first = first || w; last = w;
  }
  if (first) { const r = document.createRange(); r.setStartBefore(first); r.setEndAfter(last); setRange(r); }
  return first;
}

/* ---------- open / save ---------- */
function openDoc(id) {
  const meta = index.find(d => d.id === id); if (!meta) return;
  closeMenu();
  if (E.id && E.id !== id) leaveDoc();
  E.id = id; E.meta = meta; E.body = getBody(id);
  FILEQ.rev = 0; FILEQ.savedRev = 0; clearTimeout(FILEQ.timer);
  meta.opened = Date.now(); saveIndex();
  homeEl.hidden = true; editorEl.hidden = false; root.classList.add('editing');
  $('#docTitle').value = meta.title; document.title = meta.title + ' · Oholio Docs';
  docEl.innerHTML = E.body.html || '<p><br></p>';
  normalizeDoc(); fixOldLists(); tidyLists();
  setTool('select'); closeFind(); hideImgPop(); setTab('home');
  setViewMode('print', true);
  renderInk(); renderComments(); renderNav();
  hist.reset();
  setSaveState(DESK ? deskState() : 'saved');
  autoZoom(); paginate();
  schedulePrintPrep(1200);
  canvasEl.scrollTop = 0;
  const first = docEl.querySelector('p,h1,h2,h3,li,td') || docEl.firstElementChild;
  if (first) placeCaret(first, 0);
  exec('defaultParagraphSeparator', 'p'); exec('styleWithCSS', true);
  updateUI(); updateStats();
}
let saveTimer = null;
function setSaveState(s) {
  const el = $('#saveState');
  el.classList.toggle('unsaved', s === 'unsaved' || s === 'nofile' || s === 'error');
  el.innerHTML = s === 'saved' ? `${ic('circle-check')}<span>Saved</span>`
    : s === 'saving' ? '<span>Saving…</span>'
    : s === 'nofile' ? `<button class="save-link" data-cmd="save" title="Pick a name and folder for this document">${ic('info')}<span>Not saved to a file · Save…</span></button>`
    : s === 'error' ? `<button class="save-link" data-cmd="save">${ic('info')}<span>Couldn’t save · Try again</span></button>`
    : `${ic('info')}<span>Not saved</span>`;
}
/* Keep the print window up to date in the background so Print opens right away */
let printPrepTimer = null;
function schedulePrintPrep(ms = 2500) {
  if (!DESK || !DESK.preparePrint) return;
  clearTimeout(printPrepTimer);
  printPrepTimer = setTimeout(() => { if (E.id) { try { DESK.preparePrint(printHTML()); } catch (e) { /* print still works without it */ } } }, ms);
}
function deskState() { if (!E.meta || !E.meta.path) return 'nofile'; if (FILEQ.rev === FILEQ.savedRev) return 'saved'; return prefs.autosave ? 'saving' : 'unsaved'; }
function scheduleSave() {
  if (!E.id) return;
  if (DESK) { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 700); markFileDirty(); schedulePrintPrep(); return; }
  if (!prefs.autosave) { setSaveState('unsaved'); return; }
  setSaveState('saving'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 700);
}
function saveNow(now) {
  clearTimeout(saveTimer); if (!E.id) return;
  E.body.html = cleanHTML();
  E.meta.updated = Date.now();
  E.meta.text = (docEl.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 4000);
  flushNow = now === true;
  try { saveBody(E.id); saveIndex(); } finally { flushNow = false; }
  setSaveState(DESK ? deskState() : 'saved');
}
function leaveDoc() {
  if (!E.id) return;
  saveNow();
  if (DESK && E.meta.path && FILEQ.rev !== FILEQ.savedRev) queueWrite(snapshot());
  clearTimeout(FILEQ.timer);
  stopRead(); closeFind(); hideImgPop();
}

/* ---------- Word files on disk (desktop app) ----------
   Every document is a real .docx. Oholio Docs also tucks its own exact copy of the document inside the
   file, so reopening it here brings back every detail. If the file was changed in Word since, Oholio Docs
   reads Word's version instead. */
const FILEQ = { chain: Promise.resolve(), rev: 0, savedRev: 0, timer: null };
const baseName = p => String(p || '').split(/[\\/]/).pop();
const stripExt = n => String(n).replace(/\.[^.]+$/, '');
const dirOf = p => String(p).replace(/[\\/][^\\/]*$/, '');
const samePath = (a, b) => (DESK && DESK.platform === 'linux') ? a === b : String(a).toLowerCase() === String(b).toLowerCase();
function joinPath(dir, name) { if (!dir) return name; const sep = dir.includes('\\') && !dir.includes('/') ? '\\' : '/'; return dir.replace(/[\\/]+$/, '') + sep + name; }
function folderLabel(p) {
  let dir = dirOf(String(p).replace(/\\/g, '/'));
  const home = DESK && DESK.home ? DESK.home.replace(/\\/g, '/') : '';
  if (home && dir.toLowerCase().startsWith(home.toLowerCase())) dir = dir.slice(home.length);
  dir = dir.replace(/^\/Library\/Mobile Documents\/com~apple~CloudDocs/i, '/iCloud Drive');
  return dir.split('/').filter(Boolean).join(' › ') || 'Home folder';
}
async function askSavePath(name, ext, purpose) {
  const filters = { docx: [{ name: 'Word Document', extensions: ['docx'] }], pdf: [{ name: 'PDF', extensions: ['pdf'] }], png: [{ name: 'PNG Picture', extensions: ['png'] }], html: [{ name: 'Web Page', extensions: ['html'] }], txt: [{ name: 'Plain Text', extensions: ['txt'] }] }[ext];
  // Every save starts in Downloads; the full Finder (or File Explorer) window lets you pick any other folder.
  const startDir = DESK.downloads || DESK.documents || '';
  let p = await DESK.saveDialog({ title: purpose || 'Save', defaultPath: joinPath(startDir, safeName(name) + '.' + ext), filters, buttonLabel: purpose === 'New document' ? 'Create' : 'Save' });
  if (!p) return null;
  if (!new RegExp('\\.' + ext + '$', 'i').test(p)) p += '.' + ext;
  prefs.lastDir = dirOf(p); savePrefs();
  return p;
}
function markFileDirty() {
  if (!DESK || !E.id) return;
  FILEQ.rev++;
  if (E.meta.path && prefs.autosave) { clearTimeout(FILEQ.timer); FILEQ.timer = setTimeout(() => writeCurrentFile(), 1200); }
}
function snapshot() {
  const s = E.body.settings, [W, Hh] = pageDims(s), m = marginsOf(s);
  return {
    id: E.id, path: E.meta.path, title: E.meta.title, rev: FILEQ.rev, W, Hh, m, s: JSON.parse(JSON.stringify(s)),
    exportHtml: cleanHTML(true),
    sizes: [...docEl.querySelectorAll('img')].map(l => [l.offsetWidth || l.naturalWidth || 300, l.offsetHeight || l.naturalHeight || 200]),
    payload: { v: 1, html: cleanHTML(), ink: E.body.ink, comments: E.body.comments, settings: s },
  };
}
function writeCurrentFile() {
  clearTimeout(FILEQ.timer);
  if (!DESK || !E.id || !E.meta.path) return Promise.resolve(false);
  saveNow();
  return queueWrite(snapshot());
}
function queueWrite(snap) {
  const job = FILEQ.chain.then(async () => {
    if (E.id === snap.id) setSaveState('saving');
    try {
      const blob = await buildDocx(snap);
      const r = await DESK.writeFile(snap.path, new Uint8Array(await blob.arrayBuffer()));
      if (!r || !r.ok) throw new Error(r && r.error || 'Something went wrong.');
      if (E.id === snap.id) { if (FILEQ.rev === snap.rev) FILEQ.savedRev = snap.rev; setSaveState(deskState()); }
      return true;
    } catch (err) {
      if (E.id === snap.id) setSaveState('error');
      toast(`Couldn’t save “${snap.title}”. ${err && err.message || err}`, 6000);
      return false;
    }
  });
  FILEQ.chain = job.catch(() => false);
  return job;
}
async function flushFile() {
  if (DESK && E.id && E.meta.path && FILEQ.rev !== FILEQ.savedRev) await writeCurrentFile();
  await FILEQ.chain;
}
/* Save: the first time, pick a name and folder; after that it saves to the same Word file */
async function saveCommand() {
  if (!E.id) return;
  saveNow(true);
  if (!DESK) { toast('Saved'); return; }
  if (!E.meta.path) { await saveAsWord(); return; }
  FILEQ.rev++;
  if (await writeCurrentFile()) toast('Saved');
}
async function saveAsWord() {
  const p = await askSavePath(E.meta.title || 'Document', 'docx', 'Save As');
  if (!p) return false;
  index = index.filter(d => d.id === E.id || !(d.path && samePath(d.path, p)));
  E.meta.path = p; E.meta.title = stripExt(baseName(p));
  $('#docTitle').value = E.meta.title; document.title = E.meta.title + ' · Oholio Docs';
  saveIndex(); FILEQ.rev++;
  const ok = await writeCurrentFile();
  if (ok) toast('Saved as ' + baseName(p));
  return ok;
}
async function sha256hex(str) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const toAB = d => d instanceof ArrayBuffer ? d : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength);
function settingsFromDocx(xml) {
  const st = defSettings();
  const sz = xml.match(/<w:pgSz\b[^>]*>/), mar = xml.match(/<w:pgMar\b[^>]*>/);
  const at = (tag, a) => { const m = tag && tag[0].match(new RegExp('w:' + a + '="(\\d+)"')); return m ? +m[1] / 15 : null; };
  if (sz) {
    let w = at(sz, 'w'), h = at(sz, 'h');
    if (w && h) {
      const land = /w:orient="landscape"/.test(sz[0]) || w > h;
      if (land) [w, h] = [h, w];
      const known = Object.entries(SIZES).find(([, v]) => Math.abs(v[0] - w) < 3 && Math.abs(v[1] - h) < 3);
      if (known) st.size = known[0]; else { st.size = 'custom'; st.custom = { w: Math.round(w), h: Math.round(h) }; }
      st.orient = land ? 'landscape' : 'portrait';
    }
  }
  if (mar) {
    const t = at(mar, 'top'), b = at(mar, 'bottom'), l = at(mar, 'left') ?? at(mar, 'start'), r = at(mar, 'right') ?? at(mar, 'end');
    if ([t, b, l, r].every(v => v != null)) { const k = Object.entries(MARGINS).find(([, v]) => Math.abs(v.t - t) < 2 && Math.abs(v.b - b) < 2 && Math.abs(v.l - l) < 2 && Math.abs(v.r - r) < 2); st.margins = k ? k[0] : { t, b, l, r }; }
  }
  return st;
}
function validSettings(st = {}) {
  const okM = st.margins && typeof st.margins === 'object' ? { t: +st.margins.t || 96, b: +st.margins.b || 96, l: +st.margins.l || 96, r: +st.margins.r || 96 } : (MARGINS[st.margins] ? st.margins : 'normal');
  return { size: SIZES[st.size] || st.size === 'custom' ? st.size : 'letter', custom: st.custom && +st.custom.w > 0 && +st.custom.h > 0 ? { w: clamp(+st.custom.w, 96, 2112), h: clamp(+st.custom.h, 96, 2112) } : undefined, orient: st.orient === 'landscape' ? 'landscape' : 'portrait', margins: okM, header: String(st.header || ''), footer: String(st.footer || ''), pageNum: ['none', 'left', 'center', 'right', 'top-right'].includes(st.pageNum) ? st.pageNum : 'none', pageNumFmt: ['page', 'num', 'of'].includes(st.pageNumFmt) ? st.pageNumFmt : 'page', diffFirst: !!st.diffFirst };
}
const validComments = arr => (Array.isArray(arr) ? arr : []).filter(c => c && /^[a-z0-9]+$/i.test(c.id)).map(c => ({ id: c.id, text: String(c.text || ''), author: String(c.author || 'Micah Still'), ts: +c.ts || Date.now(), resolved: !!c.resolved }));
const MAMMOTH_STYLES = ["p[style-name='Title'] => p.title:fresh", "p[style-name='Subtitle'] => p.subtitle:fresh", "p[style-name='Quote'] => p.quote:fresh", "p[style-name='Intense Quote'] => p.quote:fresh", "p[style-name='No Spacing'] => p.nospace:fresh"];
/* Read a .docx: Oholio's own copy inside it when the file hasn't been changed in Word, otherwise Word's content */
async function docxToDoc(buf) {
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(buf.slice(0));
  const main = zip.file('word/document.xml');
  if (!main) throw new Error('not a Word document');
  const docXml = await main.async('string');
  for (const name of Object.keys(zip.files).filter(n => /^customXml\/item\d+\.xml$/i.test(n))) {
    const x = await zip.file(name).async('string');
    if (!x.includes('urn:mjdesigns:oholio-docs')) continue;
    const el = new DOMParser().parseFromString(x, 'application/xml').documentElement;
    if (!el || el.getAttribute('hash') !== await sha256hex(docXml)) break;
    let j; try { j = JSON.parse(el.textContent); } catch (e) { break; }
    let html = String(j.html || '');
    for (const ref of new Set(html.match(/oholio-media:[\w.-]+/g) || [])) {
      const nm = ref.slice(13), f = zip.file('word/media/' + nm); if (!f) continue;
      const ext = nm.split('.').pop().toLowerCase();
      html = html.split(ref).join(`data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,` + await f.async('base64'));
    }
    return { html: sanitize(html, true) || '<p><br></p>', ink: validInk(j.ink), comments: validComments(j.comments), settings: validSettings(j.settings || {}), exact: true };
  }
  const m = await loadMammoth();
  let layout = null, input = buf.slice(0);
  try { layout = await wordLayout(zip); if (layout) input = await zip.generateAsync({ type: 'arraybuffer' }); } catch (e) { layout = null; input = buf.slice(0); }
  const res = await m.convertToHtml({ arrayBuffer: input }, { styleMap: MAMMOTH_STYLES });
  let html = sanitize(res.value);
  if (layout) { try { html = applyWordLayout(html, layout); } catch (e) { html = html.replace(/\uE000\d+\uE001/g, ''); } }
  return { html: html || '<p><br></p>', ink: [], comments: [], settings: settingsFromDocx(docXml), exact: false };
}

/* ---------- Word files made in Word: numbering, spacing, alignment and fonts ----------
   The converter keeps a Word file's words, headings and lists, but not list numbers that carry on past
   other paragraphs (so 1. 2. 3. came out as 1. 1. 1.), the space around paragraphs, line spacing,
   alignment, indents or fonts. So every paragraph gets a small invisible tag before converting, and
   those details are read from the file and put back on the matching paragraph afterwards. */
const WNS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const MK_A = '\uE000', MK_B = '\uE001';
// How tall Word's "single" line spacing is for a font, as a multiple of the font size
const LINE_FACTOR = { 'times new roman': 1.15, times: 1.15, arial: 1.15, helvetica: 1.15, 'helvetica neue': 1.19, calibri: 1.22, 'calibri light': 1.22, cambria: 1.17, aptos: 1.22, georgia: 1.14, garamond: 1.12, verdana: 1.22, tahoma: 1.21, 'segoe ui': 1.33, 'century gothic': 1.23, 'trebuchet ms': 1.16, 'courier new': 1.13, 'book antiqua': 1.17, 'palatino linotype': 1.14, palatino: 1.14, avenir: 1.37, 'avenir next': 1.37, 'gill sans': 1.15, futura: 1.33, 'open sans': 1.36, lato: 1.2, montserrat: 1.22, inter: 1.21 };
const lineFactor = fam => LINE_FACTOR[String(fam || '').toLowerCase().split(',')[0].replace(/["']/g, '').trim()] || 1.15;
async function wordLayout(zip) {
  const xmlOf = async n => { const f = zip.file(n); return f ? new DOMParser().parseFromString(await f.async('string'), 'application/xml') : null; };
  const doc = await xmlOf('word/document.xml'); if (!doc || doc.getElementsByTagName('parsererror').length) return null;
  const sty = await xmlOf('word/styles.xml'), numx = await xmlOf('word/numbering.xml'), theme = await xmlOf('word/theme/theme1.xml');
  const kids = (el, n) => el ? [...el.children].filter(c => c.localName === n && c.namespaceURI === WNS) : [];
  const kid = (el, n) => kids(el, n)[0] || null;
  const at = (el, n) => el && el.hasAttributeNS(WNS, n) ? el.getAttributeNS(WNS, n) : null;
  const on = el => !!el && !/^(0|false|off)$/i.test(at(el, 'val') || '');
  // theme fonts (Word's "Body" and "Headings" fonts)
  const thFont = {};
  if (theme) { const A = 'http://schemas.openxmlformats.org/drawingml/2006/main'; for (const [k, tag] of [['minor', 'minorFont'], ['major', 'majorFont']]) { const f = theme.getElementsByTagNameNS(A, tag)[0], lat = f && f.getElementsByTagNameNS(A, 'latin')[0]; if (lat && lat.getAttribute('typeface')) thFont[k] = lat.getAttribute('typeface'); } }
  const fontOf = rf => { if (!rf) return null; const a = at(rf, 'ascii') || at(rf, 'hAnsi'); if (a) return a; const t = at(rf, 'asciiTheme') || at(rf, 'hAnsiTheme'); return t ? (/^major/.test(t) ? thFont.major : thFont.minor) || null : null; };
  // styles
  const styles = {}, numStyles = {}; let defStyle = null;
  const dd = sty && kid(sty.documentElement, 'docDefaults');
  const defP = kid(kid(dd, 'pPrDefault'), 'pPr'), defR = kid(kid(dd, 'rPrDefault'), 'rPr');
  if (sty) for (const st of kids(sty.documentElement, 'style')) {
    const type = at(st, 'type'), id = at(st, 'styleId');
    if (type === 'numbering') { const np = kid(kid(st, 'pPr'), 'numPr'); if (np) numStyles[id] = at(kid(np, 'numId'), 'val'); continue; }
    if (type !== 'paragraph') continue;
    styles[id] = { id, based: at(kid(st, 'basedOn'), 'val'), pPr: kid(st, 'pPr'), rPr: kid(st, 'rPr') };
    if (/^(1|true|on)$/i.test(at(st, 'default') || '')) defStyle = id;
  }
  const chain = id => { const out = [], seen = new Set(); while (id && styles[id] && !seen.has(id)) { seen.add(id); out.unshift(styles[id]); id = styles[id].based; } return out; };
  // numbering definitions
  const abs = {}, nums = {};
  const lvlOf = l => { const d = kid(kid(l, 'pPr'), 'ind'); return { start: kid(l, 'start') ? +at(kid(l, 'start'), 'val') : 1, fmt: at(kid(l, 'numFmt'), 'val') || 'decimal', text: at(kid(l, 'lvlText'), 'val') || '', restart: kid(l, 'lvlRestart') ? +at(kid(l, 'lvlRestart'), 'val') : null, left: d ? +(at(d, 'left') ?? at(d, 'start') ?? NaN) : NaN }; };
  if (numx) {
    for (const a of kids(numx.documentElement, 'abstractNum')) { const lv = {}; for (const l of kids(a, 'lvl')) lv[+at(l, 'ilvl')] = lvlOf(l); abs[at(a, 'abstractNumId')] = { lv, link: at(kid(a, 'numStyleLink'), 'val') }; }
    for (const n of kids(numx.documentElement, 'num')) {
      const ov = {};
      for (const o of kids(n, 'lvlOverride')) { const so = kid(o, 'startOverride'), l = kid(o, 'lvl'); ov[+at(o, 'ilvl')] = { start: so ? +at(so, 'val') : null, lvl: l ? lvlOf(l) : null }; }
      nums[at(n, 'numId')] = { abs: at(kid(n, 'abstractNumId'), 'val'), ov };
    }
  }
  const absOf = numId => { const n = nums[numId]; if (!n) return null; let a = n.abs; for (let i = 0; i < 4; i++) { const A = abs[a], ln = A && A.link && numStyles[A.link]; if (ln && nums[ln] && nums[ln].abs !== a) a = nums[ln].abs; else break; } return a; };
  // every paragraph, in order
  const paras = [];
  const ps = [...doc.getElementsByTagNameNS(WNS, 'p')];
  ps.forEach((p, i) => {
    const pPr = kid(p, 'pPr'), sid = at(kid(pPr, 'pStyle'), 'val') || defStyle, ch = chain(sid);
    const P = { i, style: sid, sp: {}, jc: null, ctx: false, ind: {}, dLeft: null, numPr: null, sz: null, font: null, box: null };
    for (const L of [defP, ...ch.map(c => c.pPr), pPr]) {
      if (!L) continue;
      if (L === pPr) { const d = kid(L, 'ind'); const v = d && (at(d, 'left') ?? at(d, 'start')); if (v != null) P.dLeft = +v; }
      const sp = kid(L, 'spacing'); if (sp) for (const k of ['before', 'after', 'line', 'lineRule', 'beforeAutospacing', 'afterAutospacing']) { const v = at(sp, k); if (v != null) P.sp[k] = v; }
      const j = kid(L, 'jc'); if (j) P.jc = at(j, 'val');
      const c = kid(L, 'contextualSpacing'); if (c) P.ctx = on(c);
      const d = kid(L, 'ind'); if (d) for (const k of ['left', 'start', 'right', 'end', 'firstLine', 'hanging']) { const v = at(d, k); if (v != null) P.ind[k] = +v; }
      const np = kid(L, 'numPr'); if (np) { const id = at(kid(np, 'numId'), 'val'), lv = at(kid(np, 'ilvl'), 'val'); P.numPr = { id: id != null ? id : (P.numPr && P.numPr.id), lvl: lv != null ? +lv : (P.numPr ? P.numPr.lvl : 0) }; }
    }
    for (const L of [defR, ...ch.map(c => c.rPr)]) { if (!L) continue; const z = kid(L, 'sz'); if (z) P.sz = +at(z, 'val') / 2; const f = fontOf(kid(L, 'rFonts')); if (f) P.font = f; }
    const r1 = [...p.getElementsByTagNameNS(WNS, 'r')].find(r => [...r.getElementsByTagNameNS(WNS, 't')].some(t => t.textContent.trim()));
    if (r1) { const rp = kid(r1, 'rPr'); const z = kid(rp, 'sz'); if (z) P.sz = +at(z, 'val') / 2; const f = fontOf(kid(rp, 'rFonts')); if (f) P.font = f; }
    for (let a = p.parentNode; a && a.nodeType === 1; a = a.parentNode) if (a.namespaceURI === WNS && /^(tc|body|txbxContent|footnote|endnote|hdr|ftr)$/.test(a.localName)) { P.box = a; break; }
    paras.push(P);
    // the tag that finds this paragraph again after converting
    const r = doc.createElementNS(WNS, 'w:r'), t = doc.createElementNS(WNS, 'w:t');
    t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = MK_A + i + MK_B; r.appendChild(t);
    if (pPr) pPr.after(r); else p.insertBefore(r, p.firstChild);
  });
  // list numbers, counted the way Word counts them (lists that share a definition carry on)
  const counters = {};
  for (const P of paras) {
    const id = P.numPr && P.numPr.id; if (!id || id === '0' || !nums[id]) continue;
    const a = absOf(id), A = abs[a]; if (!A) continue;
    const lvl = Math.max(0, Math.min(8, P.numPr.lvl || 0)), N = nums[id];
    const C = counters[a] || (counters[a] = { v: [], seen: new Set() });
    if (!C.seen.has(id)) { C.seen.add(id); for (const [l, o] of Object.entries(N.ov)) if (o.start != null) C.v[+l] = o.start - 1; }
    const L = (N.ov[lvl] && N.ov[lvl].lvl) || A.lv[lvl] || { start: 1, fmt: 'decimal', text: '%' + (lvl + 1) + '.' };
    if (C.v[lvl] == null) C.v[lvl] = (L.start == null ? 1 : L.start) - 1;
    C.v[lvl]++;
    for (let d = lvl + 1; d < 9; d++) { const Ld = A.lv[d]; if (!Ld || Ld.restart !== 0) C.v[d] = null; }
    // where the text starts: the paragraph's own indent, else the list level's, else its style's
    const left = P.dLeft != null ? P.dLeft : !isNaN(L.left) ? L.left : (P.ind.left != null ? P.ind.left : P.ind.start);
    P.num = { n: C.v[lvl], fmt: L.fmt, text: L.text, left: left != null && !isNaN(left) ? left : null };
  }
  // space around paragraphs. In Word the space after one paragraph and the space before the next add up
  // (a web page would only keep the bigger one), so the space before is moved onto the paragraph above.
  paras.forEach((P, i) => {
    const prev = paras[i - 1], next = paras[i + 1];
    let b = /^(1|true|on)$/i.test(P.sp.beforeAutospacing || '') ? 14 : (+P.sp.before || 0) / 20;
    let a = /^(1|true|on)$/i.test(P.sp.afterAutospacing || '') ? 14 : (+P.sp.after || 0) / 20;
    if (P.ctx && prev && prev.style === P.style) b = 0;
    if (P.ctx && next && next.style === P.style) a = 0;
    P.mt = b; P.mb = a;
  });
  for (let i = 0; i < paras.length - 1; i++) { const P = paras[i], Q = paras[i + 1]; if (P.box === Q.box && Q.mt) { P.mb += Q.mt; Q.mt = 0; } }
  zip.file('word/document.xml', new XMLSerializer().serializeToString(doc));
  return { paras };
}
const WORD_ORD = { decimal: 'decimal', decimalZero: 'decimal', lowerLetter: 'lower-alpha', upperLetter: 'upper-alpha', lowerRoman: 'lower-roman', upperRoman: 'upper-roman' };
function wordListKind(num, ordered) {
  if (!num) return null;
  if (ordered) { const k = WORD_ORD[num.fmt] || 'decimal'; return k === 'decimal' && /\)\s*$/.test(num.text) && !/\(/.test(num.text) ? 'decimal-paren' : k; }
  const c = (num.text || '').trim();
  if (c === 'o' || c === '◦' || c === '○') return 'circle';
  if (/^[§\uF0A7▪■□\uF0FC]$/.test(c)) return c === '\uF0FC' ? 'check' : 'square';
  if (/^[-–—]$/.test(c)) return 'dash';
  if (/^[✓✔]$/.test(c)) return 'check';
  if (/^[➢➤>\uF0D8]$/.test(c)) return 'arrow';
  return 'disc';
}
function applyWordLayout(html, L) {
  const t = document.createElement('template'); t.innerHTML = html;
  const root = t.content, info = new Map();
  const re = new RegExp(MK_A + '(\\d+)' + MK_B, 'g');
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hits = [];
  let n; while ((n = tw.nextNode())) if (n.data.indexOf(MK_A) >= 0) hits.push(n);
  for (const node of hits) {
    let first = null;
    node.data = node.data.replace(re, (m, id) => { if (first == null) first = +id; return ''; });
    const P = first != null && L.paras[first]; if (!P) continue;
    const blk = node.parentElement && node.parentElement.closest('p,h1,h2,h3,h4,h5,h6,li');
    if (blk && !info.has(blk)) info.set(blk, P);
    if (!node.data) node.remove();
  }
  const r3 = v => +v.toFixed(3);
  for (const list of root.querySelectorAll('ol,ul')) { list.style.marginTop = '0pt'; list.style.marginBottom = '0pt'; }
  const SERIF = /times|georgia|garamond|cambria|palatino|book antiqua|baskerville|didot|century schoolbook|minion|caslon|bodoni|serif/i;
  for (const [blk, P] of info) {
    const isLi = blk.tagName === 'LI', plain = isLi || (blk.tagName === 'P' && !blk.className);
    const own = [...blk.childNodes].filter(c => !(c.nodeType === 1 && /^(UL|OL)$/.test(c.tagName)));
    if (!own.some(c => c.nodeType === 3 ? c.data.trim() : c.nodeType === 1 && (c.textContent.trim() || c.querySelector('img,br') || /^(IMG|BR)$/.test(c.tagName)))) {
      const br = document.createElement('br'); const sub = [...blk.children].find(c => /^(UL|OL)$/.test(c.tagName));
      if (!(isLi && sub && !own.length)) blk.insertBefore(br, sub || null);   // a blank line in Word stays a blank line
    }
    const st = blk.style;
    // fonts (for ordinary paragraphs and list items; headings and titles keep the Oholio style)
    let fam = 'Times New Roman';
    if (plain && P.font) { fam = P.font; if (!/^times new roman$/i.test(P.font)) st.fontFamily = `"${P.font.replace(/"/g, '')}", ${SERIF.test(P.font) ? '"Times New Roman", serif' : 'Helvetica, Arial, sans-serif'}`; }
    if (plain && P.sz && Math.abs(P.sz - 12) > 0.01) st.fontSize = P.sz + 'pt';
    st.marginTop = r3(P.mt) + 'pt'; st.marginBottom = r3(P.mb) + 'pt';
    // a list item with a deeper list inside: its space after goes between its own line and the deeper list
    const subList = isLi && [...blk.children].find(c => /^(UL|OL)$/.test(c.tagName));
    if (subList) { subList.style.marginTop = r3(P.mb) + 'pt'; st.marginBottom = '0pt'; }
    const line = P.sp.line != null ? +P.sp.line : 240, rule = P.sp.lineRule || 'auto';
    if (rule === 'exact') st.lineHeight = r3(line / 20) + 'pt';
    else if (rule === 'atLeast') st.lineHeight = `max(${r3(line / 20)}pt, ${lineFactor(fam)}em)`;
    else { const v = r3(line / 240 * lineFactor(fam)); if (Math.abs(v - 1.15) > 0.004 || /^H/.test(blk.tagName) || blk.className) st.lineHeight = String(v); }
    const jc = { center: 'center', right: 'right', end: 'right', both: 'justify', distribute: 'justify', lowKashida: 'justify', mediumKashida: 'justify', highKashida: 'justify' }[P.jc];
    if (jc) st.textAlign = jc;
    if (!isLi) {
      const left = P.ind.left != null ? P.ind.left : P.ind.start, right = P.ind.right != null ? P.ind.right : P.ind.end;
      if (left) st.marginLeft = r3(left / 15) + 'px';
      if (right) st.marginRight = r3(right / 15) + 'px';
      if (P.ind.hanging) st.textIndent = -r3(P.ind.hanging / 15) + 'px'; else if (P.ind.firstLine) st.textIndent = r3(P.ind.firstLine / 15) + 'px';
    }
    if (isLi && P.num) blk.__num = P.num;
  }
  // lists: the right kind of number or bullet, and numbers that carry on from the list before
  for (const list of [...root.querySelectorAll('ol,ul')]) {
    const items = () => [...list.children].filter(c => c.tagName === 'LI');
    const firstNum = items().map(li => li.__num).find(Boolean);
    const kind = wordListKind(firstNum, list.tagName === 'OL');
    if (kind && LIST_CSS[kind]) list.style.listStyleType = LIST_CSS[kind];
    // the list's indent, as in Word (measured from the list it sits in)
    if (firstNum && firstNum.left != null) {
      const parentLi = list.parentElement && list.parentElement.closest('li');
      const pNum = parentLi && (parentLi.__num || [...parentLi.parentElement.children].map(x => x.__num).find(Boolean));
      const base = pNum && pNum.left != null ? pNum.left : 0;
      list.style.paddingLeft = Math.max(16, r3((firstNum.left - base) / 15)) + 'px';
    }
    if (list.tagName !== 'OL' || !firstNum) continue;
    list.setAttribute('start', firstNum.n);
    // if Word restarted or skipped numbers part way through, split the list there
    let expect = null, cur = list;
    for (const li of items()) {
      const num = li.__num; if (!num) continue;
      if (expect != null && num.n !== expect && li.previousElementSibling) {
        const nl = cur.cloneNode(false); nl.setAttribute('start', num.n);
        cur.after(nl); let x = li; while (x) { const nx = x.nextElementSibling; nl.appendChild(x); x = nx; } cur = nl;
      }
      expect = num.n + 1;
    }
  }
  // a top-level numbered list whose numbers follow on from the list above carries on from it, so the numbers stay right as you edit
  for (const ol of root.querySelectorAll(':scope > ol')) { const pv = prevOl(ol, listKind(ol)); if (pv && nextNum(pv) === listStart(ol)) ol.setAttribute('data-cont', ''); }
  const div = document.createElement('div'); div.appendChild(root);
  return div.innerHTML.replace(/\uE000\d+\uE001/g, '');
}
async function openPath(p) {
  if (!DESK) return null;
  if (E.id && E.meta.path && samePath(E.meta.path, p)) return E.id;
  const r = await DESK.readFile(p);
  if (!r || !r.ok) { toast(r && r.error === 'missing' ? `Couldn’t find “${baseName(p)}”. It may have been moved or deleted.` : `Couldn’t open “${baseName(p)}”. ${r && r.error || ''}`, 5000); return null; }
  let d;
  try { d = await docxToDoc(toAB(r.data)); } catch (err) { toast(`“${baseName(p)}” couldn’t be opened as a Word document.`, 5000); return null; }
  let meta = index.find(x => x.path && samePath(x.path, p));
  if (!meta) { const id = createDoc(stripExt(baseName(p)), d.html, '', { ink: d.ink, comments: d.comments, settings: d.settings }); meta = index.find(x => x.id === id); meta.path = p; }
  else { bodies.set(meta.id, { html: d.html, ink: d.ink, comments: d.comments, settings: Object.assign(defSettings(), d.settings) }); meta.title = stripExt(baseName(p)); meta.text = htmlText(d.html).slice(0, 4000); saveBody(meta.id); }
  saveIndex();
  return meta.id;
}
async function openEntry(id) {
  const meta = index.find(d => d.id === id); if (!meta) return;
  if (DESK && meta.path) {
    if (await DESK.fileExists(meta.path)) { const nid = await openPath(meta.path); if (nid) { openDoc(nid); return; } }
    else { toast(`“${meta.title}” isn’t where it was saved. It may have been moved or deleted. This is the last copy Oholio Docs kept, so click Save to pick a new place.`, 7000); meta.path = ''; saveIndex(); }
  }
  openDoc(id);
}
async function openFromDisk() {
  if (!DESK) { $('#fileOpen').click(); return; }
  const paths = await DESK.openDialog({ defaultPath: prefs.lastDir || DESK.documents });
  if (!paths || !paths.length) return;
  prefs.lastDir = dirOf(paths[0]); savePrefs();
  let last = null;
  for (const p of paths) {
    if (/\.docx$/i.test(p)) { const id = await openPath(p); if (id) last = id; continue; }
    const r = await DESK.readFile(p);
    if (r && r.ok) { const id = await importFile(new File([r.data], baseName(p))); if (id) last = id; }
  }
  if (last) openDoc(last);
}
function cleanHTML(forExport) {
  const c = docEl.cloneNode(true);
  for (const el of c.querySelectorAll('[data-push]')) { el.style.marginTop = el.dataset.omt || ''; el.removeAttribute('data-push'); el.removeAttribute('data-omt'); if (!el.getAttribute('style')) el.removeAttribute('style'); }
  c.querySelectorAll('[data-pgsp]').forEach(x => x.remove());
  // list items that only hold a deeper list (Word lets a list skip a level) show no bullet of their own
  for (const li of c.querySelectorAll('li[data-gap]')) { li.removeAttribute('data-gap'); if (forExport) li.style.listStyleType = 'none'; }
  c.querySelectorAll('img.sel, .cmt.active').forEach(x => { x.classList.remove('sel', 'active'); if (!x.className) x.removeAttribute('class'); });
  if (forExport) {
    c.querySelectorAll('span.cmt, span[data-ac]').forEach(s => s.replaceWith(...s.childNodes));
    c.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
  }
  return c.innerHTML;
}

/* ---------- undo history (snapshots) ---------- */
const hist = {
  stack: [], i: -1, timer: null,
  snap() { if (clearPageSpacers()) schedulePaginate(); return { html: cleanHTML(), ink: JSON.stringify(E.body.ink), cm: JSON.stringify(E.body.comments), sel: selPath() }; },
  reset() { clearTimeout(this.timer); this.timer = null; this.stack = [this.snap()]; this.i = 0; this.btns(); },
  schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => this.commit(), 450); },
  commit() {
    clearTimeout(this.timer); this.timer = null; if (!E.id) return;
    const s = this.snap(), cur = this.stack[this.i];
    if (cur && cur.html === s.html && cur.ink === s.ink && cur.cm === s.cm) { cur.sel = s.sel; return; }
    this.stack.splice(this.i + 1); this.stack.push(s);
    if (this.stack.length > 300) this.stack.shift();
    this.i = this.stack.length - 1; this.btns();
  },
  flush() { if (this.timer) this.commit(); },
  undo() { this.flush(); if (this.i <= 0) return; this.i--; this.load(this.stack[this.i]); },
  redo() { this.flush(); if (this.i >= this.stack.length - 1) return; this.i++; this.load(this.stack[this.i]); },
  load(s) { docEl.innerHTML = s.html; E.body.ink = JSON.parse(s.ink); E.body.comments = JSON.parse(s.cm); renderInk(); renderComments(); setSelPath(s.sel); afterChange({ noHist: true }); this.btns(); updateUI(); },
  btns() { $('#undoBtn').disabled = this.i <= 0; $('#redoBtn').disabled = this.i >= this.stack.length - 1; },
};

/* ---------- change pipeline ---------- */
function afterChange(o = {}) {
  normalizeDoc(); if (fixOldLists()) tidyLists(); else renumberLists(); renumberNotes(); fixSizes();
  schedulePaginate();
  if (!o.noHist) hist.schedule();
  scheduleSave(); scheduleStats();
  if (F.open) scheduleFind();
  if (!$('#cmtPane').hidden) scheduleCmtRender();
}
function docCmd(fn) {
  return (...a) => {
    if (!E.id) return;
    restoreSel(); hist.flush(); resetPushes();
    const r = fn(...a);
    afterChange({ noHist: true }); hist.commit(); updateUI();
    return r;
  };
}
function normalizeDoc() {
  let changed = false; const b = boundary(); const map = new Map();
  let run = null;
  for (const n of [...docEl.childNodes]) {
    if (n.nodeType === 8) { n.remove(); continue; }
    if (n.nodeType === 3 && !n.data.trim() && (n.data.includes('\n') || !n.data.length)) { n.remove(); continue; }
    if (n.nodeType === 1 && TOP_BLOCKS.has(n.tagName)) {
      run = null;
      if (n.tagName === 'DIV' && !n.className && !n.hasAttribute('contenteditable')) { const p = document.createElement('p'); if (n.getAttribute('style')) p.setAttribute('style', n.getAttribute('style')); p.append(...n.childNodes); n.replaceWith(p); map.set(n, p); changed = true; }
      continue;
    }
    if (!run) { run = document.createElement('p'); n.before(run); }
    run.appendChild(n); changed = true;
  }
  if (!docEl.firstElementChild) { docEl.innerHTML = '<p><br></p>'; placeCaret(docEl.firstElementChild, 0); return; }
  const last = docEl.lastElementChild;
  if (/^(TABLE|HR)$/.test(last.tagName) || last.matches('.pgbreak,.toc')) { docEl.appendChild(Object.assign(document.createElement('p'), { innerHTML: '<br>' })); }
  if (changed) setBoundary(b, map);
}
function fixSizes() {
  for (const el of docEl.querySelectorAll('span[style*="xxx-large"]')) el.style.fontSize = E.lastSize + 'pt';
  for (const el of docEl.querySelectorAll('font[size="7"]')) { const s = document.createElement('span'); s.style.fontSize = E.lastSize + 'pt'; s.append(...el.childNodes); el.replaceWith(s); }
}

/* ---------- pagination ---------- */
let pagRAF = 0;
function schedulePaginate() { if (!pagRAF) pagRAF = requestAnimationFrame(() => { pagRAF = 0; paginate(); }); }
function resetPushes() {
  for (const el of docEl.querySelectorAll('[data-push]')) { el.style.marginTop = el.dataset.omt || ''; el.removeAttribute('data-push'); el.removeAttribute('data-omt'); if (!el.getAttribute('style')) el.removeAttribute('style'); }
  clearPageSpacers();
}
/* Page spacers: when a paragraph or table runs past the bottom of a page, a small invisible spacer is put
   in at the start of the first line (or row) that doesn't fit, so the rest starts at the top of the next
   page, like Word. They're only on screen: they come out before every edit, copy, undo step and save,
   and are worked out again after. */
function clearPageSpacers() {
  const sps = docEl.querySelectorAll('[data-pgsp]');
  if (!sps.length) return false;
  for (const sp of sps) { const par = sp.parentNode; sp.remove(); if (par && sp.tagName !== 'TR') par.normalize(); }
  return true;
}
function makeSpacer() {
  const sp = document.createElement('span');
  sp.className = 'pgsp'; sp.setAttribute('data-pgsp', ''); sp.setAttribute('contenteditable', 'false'); sp.setAttribute('aria-hidden', 'true');
  return sp;
}
/* The pieces that move to the next page as a whole. A list item that has a deeper list inside it is split:
   its own line(s) are one piece and every item of the deeper list is its own piece, so long outlines
   (like ones made in Word) flow from page to page line by line instead of jumping as one big block. */
const isList = el => el && (el.tagName === 'UL' || el.tagName === 'OL');
function liOwnContent(li, until) {
  for (const n of li.childNodes) {
    if (n === until) return false;
    if (n.nodeType === 3 ? n.data.replace(/[\s\u200b\ufeff]+/g, '') : n.nodeType === 1 && !isList(n)) return true;
  }
  return false;
}
function units() {
  const out = [];
  const addList = list => {
    for (const c of list.children) {
      if (isList(c)) { addList(c); continue; }
      const sub = c.tagName === 'LI' ? [...c.children].find(isList) : null;
      if (!sub) { if (c.hasAttribute('data-gap')) c.removeAttribute('data-gap'); out.push({ el: c }); continue; }
      const own = liOwnContent(c, sub);
      if (c.hasAttribute('data-gap') === own) c.toggleAttribute('data-gap', !own);
      if (own) out.push({ el: c, until: sub });
      for (const k of c.children) if (isList(k)) addList(k);
    }
  };
  for (const el of docEl.children) {
    if (isList(el) && el.children.length) { addList(el); continue; }
    out.push({ el });
  }
  return out;
}
function paginate() {
  if (!E.id || editorEl.hidden) return;
  if (E.composing) return;   // never change the page while an accent or another language is being typed
  const s = E.body.settings, [W, Hh] = pageDims(s), m = marginsOf(s);
  const web = E.view === 'web';
  const pw = web ? Math.max(320, Math.min(canvasEl.clientWidth - 48, 1040)) : W;
  const zf = web ? 1 : E.zoom;
  const scrollTop = canvasEl.scrollTop;
  pagesEl.style.width = pw + 'px';
  pagesEl.style.transform = zf === 1 ? '' : `scale(${zf})`;
  zoomerEl.style.width = (pw * zf) + 'px';
  pagesEl.classList.toggle('web', web);
  docEl.style.padding = web ? '48px clamp(20px, 6vw, 72px)' : `${m.t}px ${m.r}px ${m.b}px ${m.l}px`;
  resetPushes();
  docEl.style.minHeight = '';
  pagesEl.style.height = '';
  if (web) { E.pages = 1; sheetsEl.innerHTML = ''; zoomerEl.style.height = ''; afterPaginate(); return; }
  const stride = Hh + GAP;
  const pr = pagesEl.getBoundingClientRect();
  const z = pr.width / W || 1, base = pr.top;
  const top = el => (el.getBoundingClientRect().top - base) / z;
  const bot = el => (el.getBoundingClientRect().bottom - base) / z;
  const rng = document.createRange();
  // bottom of a list item's own line(s), not counting the deeper list inside it
  const headBot = u => { rng.setStart(u.el, 0); rng.setEndBefore(u.until); const r = rng.getBoundingClientRect(); return r.height ? (r.bottom - base) / z : top(u.el); };
  const avail = Hh - m.t - m.b;
  const pushTo = (el, target) => {
    if (!el.dataset.push) { el.dataset.omt = el.style.marginTop || ''; el.dataset.push = '1'; }
    for (let k = 0; k < 3; k++) {
      const cur = parseFloat(getComputedStyle(el).marginTop) || 0, d = target - top(el);
      if (Math.abs(d) < 0.5) break;
      el.style.marginTop = (cur + d) + 'px';
    }
  };
  const pgTop = pg => pg * stride + m.t, pgBot = pg => pg * stride + Hh - m.b;
  const Y = v => (v - base) / z;
  // The lines of a paragraph (or a list item's own lines), from the text itself, top to bottom
  const leaves = u => {
    const out = [], w = document.createTreeWalker(u.el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: n => n.nodeType === 1 ? (isList(n) || n.hasAttribute('data-pgsp') ? NodeFilter.FILTER_REJECT : /^(IMG|BR)$/.test(n.tagName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) : (n.data.length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
    });
    let n; while ((n = w.nextNode())) out.push(n);
    return out;
  };
  const lineBoxes = u => {
    const rects = [];
    for (const n of leaves(u)) {
      if (n.nodeType === 3) { rng.selectNodeContents(n); for (const r of rng.getClientRects()) if (r.height > 0) rects.push([Y(r.top), Y(r.bottom)]); }
      else { const r = n.getBoundingClientRect(); if (r.height > 0) rects.push([Y(r.top), Y(r.bottom)]); }
    }
    rects.sort((a, b) => a[0] - b[0]);
    const lines = [];
    for (const [t, b] of rects) {
      const L = lines[lines.length - 1];
      if (L && Math.min(b, L.bottom) - Math.max(t, L.top) > 0.4 * Math.min(b - t, L.bottom - L.top)) { L.top = Math.min(L.top, t); L.bottom = Math.max(L.bottom, b); }
      else lines.push({ top: t, bottom: b });
    }
    return lines;
  };
  // Put a spacer at the start of line `cut`, so that line starts at the top of the next page
  const spaceBeforeLine = (u, lines, cut, target) => {
    const mid = l => (l.top + l.bottom) / 2, thr = (mid(lines[cut - 1]) + mid(lines[cut])) / 2;
    const charMid = (t, o) => { rng.setStart(t, o); rng.setEnd(t, o + 1); const r = rng.getBoundingClientRect(); return r.height ? Y((r.top + r.bottom) / 2) : -Infinity; };
    for (const n of leaves(u)) {
      let at = null;
      if (n.nodeType === 3) {
        rng.selectNodeContents(n); const rs = [...rng.getClientRects()].filter(r => r.height > 0);
        if (!rs.length || Y((rs[rs.length - 1].top + rs[rs.length - 1].bottom) / 2) < thr) continue;
        let lo = 0, hi = n.length - 1;
        if (charMid(n, hi) < thr) continue;
        while (lo < hi) { const md = (lo + hi) >> 1; if (charMid(n, md) >= thr) hi = md; else lo = md + 1; }
        at = lo;
      } else { const r = n.getBoundingClientRect(); if (Y((r.top + r.bottom) / 2) < thr) continue; at = 0; }
      const sp = makeSpacer();
      if (n.nodeType === 3 && at > 0) n.splitText(at).before(sp); else n.before(sp);
      const spTop = top(sp);
      sp.style.height = Math.max(0, target - spTop) + 'px';
      return true;
    }
    return false;
  };
  // A paragraph that runs past the bottom of page `pg` continues on the next page, line by line. Like Word,
  // it never leaves a single line alone at the bottom or the top of a page (widow and orphan control).
  // Returns 'push' when the whole paragraph should move to the next page instead.
  const flowLines = (u, pg) => {
    for (let guard = 0; guard < 200; guard++) {
      const lines = lineBoxes(u);
      const first = lines.findIndex(l => l.bottom > pgTop(pg) + 1);
      if (first < 0) return 'done';
      const k = lines.findIndex(l => l.bottom > pgBot(pg) + 0.5);
      if (k < 0) return 'done';                                 // the rest fits on this page
      let cut = k;
      if (lines.length - cut < 2) cut = lines.length - 2;       // no single line at the top of the next page
      if (cut - first < 2) {                                    // no single line at the bottom of this page
        if (first === 0 && top(u.el) > pgTop(pg) + 0.5) return 'push';
        cut = Math.max(k, first + 1);
      }
      if (cut <= 0 || cut >= lines.length) return first === 0 ? 'push' : 'done';
      if (!spaceBeforeLine(u, lines, cut, pgTop(pg + 1))) return 'done';
      pg++;
    }
    return 'done';
  };
  // A table that runs past the bottom of a page continues on the next page, row by row
  const flowRows = (tbl, pg) => {
    if ([...tbl.querySelectorAll('td,th')].some(c => c.rowSpan > 1)) return 'push';
    const cols = Math.max(1, ...[...tbl.rows].map(r => [...r.cells].reduce((a, c) => a + (c.colSpan || 1), 0)));
    for (let guard = 0; guard < 200; guard++) {
      const rows = [...tbl.rows].filter(r => !r.hasAttribute('data-pgsp'));
      const first = rows.findIndex(r => bot(r) > pgTop(pg) + 1);
      if (first < 0) return 'done';
      const k = rows.findIndex(r => bot(r) > pgBot(pg) + 0.5);
      if (k < 0) return 'done';
      const headerOnly = k === 1 && [...rows[0].cells].every(c => c.tagName === 'TH');
      if ((k === first || headerOnly) && first === 0 && top(tbl) > pgTop(pg) + 0.5) return 'push';   // nothing (or only the header row) fits here
      if (k === first) return 'done';                           // a single row taller than a page can't be split
      const tr = document.createElement('tr');
      tr.setAttribute('data-pgsp', ''); tr.setAttribute('contenteditable', 'false'); tr.setAttribute('aria-hidden', 'true'); tr.className = 'pgsp-row';
      const td = document.createElement('td'); td.colSpan = cols; tr.appendChild(td);
      rows[k].before(tr);
      for (let i = 0; i < 3; i++) { const d = pgTop(pg + 1) - top(rows[k]); if (Math.abs(d) < 0.5) break; td.style.height = Math.max(0, (parseFloat(td.style.height) || 0) + d) + 'px'; }
      pg++;
    }
    return true;
  };
  const splittable = el => /^(P|LI|BLOCKQUOTE)$/.test(el.tagName) && !el.closest('.toc,.endnotes');
  const isHeading = el => /^H[1-6]$/.test(el.tagName);
  let forcePage = -1, lastBottom = m.t, prev = null;
  const list = units();
  for (let i = 0; i < list.length; i++) {
    const u = list[i], el = u.el;
    if (el.classList.contains('pgbreak')) { forcePage = Math.max(0, Math.floor(top(el) / stride)); prev = null; continue; }
    const t = top(el), b = u.until ? headBot(u) : bot(el), h = b - t;
    const pg = Math.max(0, Math.floor(t / stride));
    const cTop = pgTop(pg), cBot = pgBot(pg);
    let target = null;
    if (forcePage >= 0) { const ft = pgTop(forcePage + 1); if (t < ft - 0.5) target = ft; forcePage = -1; }
    else if (t >= cBot - 1) target = pgTop(pg + 1);
    else if (pg > 0 && t < cTop - 0.5) target = cTop;
    else if (b > cBot + 0.5) {
      // runs past the bottom of the page: paragraphs and tables continue on the next page, anything else moves
      const r = splittable(el) ? flowLines(u, pg) : el.tagName === 'TABLE' ? flowRows(el, pg) : 'push';
      if (r === 'push' && t > cTop + 0.5 && (h <= avail || splittable(el) || el.tagName === 'TABLE')) target = pgTop(pg + 1);
    }
    // Like Word, a heading is kept with the paragraph after it: if that paragraph starts on the next page, so does the heading
    if (target != null && target === pgTop(pg + 1) && prev && isHeading(prev.el) && !prev.moved) {
      const ht = top(prev.el), hp = Math.floor(ht / stride);
      if (hp === pg && ht > cTop + 0.5) { prev.moved = true; pushTo(prev.el, target); i--; continue; }
    }
    if (target != null) {
      pushTo(el, target);
      // moved to the next page and still too long for it: continue it on the pages after
      const npg = Math.floor(target / stride);
      if ((u.until ? headBot(u) : bot(el)) > pgBot(npg) + 0.5) { if (splittable(el)) flowLines(u, npg); else if (el.tagName === 'TABLE') flowRows(el, npg); }
    }
    lastBottom = Math.max(lastBottom, bot(el));
    prev = u;
  }
  let n = Math.max(1, Math.floor((lastBottom - 1) / stride) + 1);
  if (forcePage >= 0) n = Math.max(n, forcePage + 2);
  E.pages = n;
  const total = n * stride - GAP;
  pagesEl.style.height = total + 'px';
  docEl.style.minHeight = total + 'px';
  zoomerEl.style.height = (total * zf) + 'px';
  if (canvasEl.scrollTop !== scrollTop) canvasEl.scrollTop = scrollTop;
  renderSheets(n, W, Hh, m, s);
  // table of contents page numbers follow the layout
  for (const row of docEl.querySelectorAll('.toc-row')) {
    const h = docEl.querySelector(`:is(h1,h2,h3,h4,h5,h6)[data-hid="${CSS.escape(row.dataset.hid || '')}"]`);
    const num = row.querySelector('.toc-n');
    if (num) num.textContent = h ? String(Math.floor(top(h) / stride) + 1) : '–';
  }
  afterPaginate();
}
function afterPaginate() { updateStats(); if (!$('#navPane').hidden) renderNav(); if (E.img) positionImgPop(); }
function pageNumText(i, n, s) {
  if (s.pageNum === 'none') return '';
  return s.pageNumFmt === 'num' ? String(i) : s.pageNumFmt === 'of' ? `Page ${i} of ${n}` : `Page ${i}`;
}
function renderSheets(n, W, Hh, m, s) {
  const stride = Hh + GAP; let html = '';
  for (let i = 0; i < n; i++) {
    let hf = '';
    const show = !(s.diffFirst && i === 0);
    const num = show ? pageNumText(i + 1, n, s) : '';
    const hdrTop = Math.max(16, m.t / 2 - 8), ftrBot = Math.max(16, m.b / 2 - 8);
    const topNum = s.pageNum === 'top-right' ? num : '';
    if (show && (s.header || topNum)) hf += `<div class="hf ftr" style="top:${hdrTop}px;left:${m.l}px;right:${m.r}px"><span class="f-l">${esc(s.header)}</span><span class="f-c"></span><span class="f-r">${esc(topNum)}</span></div>`;
    const pos = s.pageNum;
    const fl = pos === 'left' ? num : (pos === 'center' ? s.footer : (s.footer && pos !== 'left' ? s.footer : ''));
    const fc = pos === 'center' ? num : '';
    const fr = pos === 'right' ? num : (pos === 'left' && s.footer ? s.footer : '');
    if (show && (fl || fc || fr)) hf += `<div class="hf ftr" style="bottom:${ftrBot}px;left:${m.l}px;right:${m.r}px"><span class="f-l">${esc(fl)}</span><span class="f-c">${esc(fc)}</span><span class="f-r">${esc(fr)}</span></div>`;
    html += `<div class="sheet" style="top:${i * stride}px;height:${Hh}px">${hf}</div>`;
  }
  sheetsEl.innerHTML = html;
}

/* ---------- zoom & views ---------- */
function fitWidth() { const [W] = pageDims(E.body.settings); return (canvasEl.clientWidth - (innerWidth < 760 ? 16 : 56)) / W; }
function fitPage() { const [, Hh] = pageDims(E.body.settings); return Math.min(fitWidth(), (canvasEl.clientHeight - 60) / Hh); }
function applyZoom() {
  const z = Math.round(E.zoom * 100);
  $('#zoomRange').value = z; $('#zoomPct').textContent = z + '%';
  schedulePaginate();
}
function setZoom(z, mode = null) { E.zoomMode = mode; E.zoom = clamp(Math.round(z * 100) / 100, 0.25, 3); if (!mode) { prefs.zoom = E.zoom; savePrefs(); } applyZoom(); }
function autoZoom() { const fw = fitWidth(); if (fw > 0 && fw < (prefs.zoom || 1)) { E.zoom = clamp(fw, 0.25, 3); E.zoomMode = 'width'; } else { E.zoom = prefs.zoom || 1; E.zoomMode = null; } applyZoom(); }
function setViewMode(v, quiet) {
  E.view = v;
  $$('[data-cmd="view-print"]').forEach(b => b.classList.toggle('on', v === 'print'));
  $$('[data-cmd="view-web"]').forEach(b => b.classList.toggle('on', v === 'web'));
  if (!quiet) schedulePaginate();
}
function toggleFocus(on) {
  const isOn = on ?? !editorEl.classList.contains('focus-mode');
  editorEl.classList.toggle('focus-mode', isOn);
  if (isOn) toast('Focus mode. Press Esc to leave.');
  requestAnimationFrame(() => { if (E.zoomMode === 'width') setZoom(fitWidth(), 'width'); schedulePaginate(); });
  restoreSel();
}
addEventListener('resize', () => {
  if (!E.id) return;
  if (E.zoomMode === 'width') setZoom(fitWidth(), 'width');
  else if (E.zoomMode === 'page') setZoom(fitPage(), 'page');
  else if (fitWidth() < E.zoom) setZoom(fitWidth(), 'width');
  schedulePaginate(); hideImgPop();
});

/* ---------- ribbon UI state ---------- */
function setOn(cmd, on) { $$(`[data-cmd="${cmd}"]`).forEach(b => { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', String(!!on)); }); }
function qState(c) { try { return document.queryCommandState(c); } catch (e) { return false; } }
const cleanFont = f => (f || '').split(',')[0].replace(/["']/g, '').trim();
const fmtPt = v => { const r = Math.round(v * 2) / 2; return String(r % 1 ? r : Math.round(r)); };
let uiRAF = 0;
function scheduleUI() { if (!uiRAF) uiRAF = requestAnimationFrame(() => { uiRAF = 0; updateUI(); }); }
function updateUI() {
  if (!E.id || editorEl.hidden || !selInDoc()) return;
  for (const [c, q] of [['bold', 'bold'], ['italic', 'italic'], ['underline', 'underline'], ['strike', 'strikeThrough'], ['sub', 'subscript'], ['sup', 'superscript'], ['ul', 'insertUnorderedList'], ['ol', 'insertOrderedList'], ['align-left', 'justifyLeft'], ['align-center', 'justifyCenter'], ['align-right', 'justifyRight'], ['align-justify', 'justifyFull']]) setOn(c, qState(q));
  const el = selStartEl();
  if (el) {
    const cs = getComputedStyle(el);
    $('#fontLabel').textContent = cleanFont(cs.fontFamily);
    if (document.activeElement !== $('#sizeInput')) $('#sizeInput').value = fmtPt(parseFloat(cs.fontSize) * 0.75);
    const b = closestIn(el, 'p,h1,h2,h3');
    let key = 'normal';
    if (b) { if (/^H[123]$/.test(b.tagName)) key = b.tagName.toLowerCase(); else for (const k of ['title', 'subtitle', 'quote', 'nospace']) if (b.classList.contains(k)) key = k; }
    $$('.sty').forEach(s => s.classList.toggle('on', !!b && s.dataset.style === key));
    const blk = closestIn(el, BLOCK_SEL);
    if (blk && E.tab === 'layout') {
      const bcs = getComputedStyle(blk);
      const mt = blk.dataset.push ? (parseFloat(blk.dataset.omt) || 0) : parseFloat(bcs.marginTop);
      if (document.activeElement.dataset.para == null) {
        $('#indL').value = +(parseFloat(bcs.marginLeft) / 96).toFixed(2); $('#indR').value = +(parseFloat(bcs.marginRight) / 96).toFixed(2);
        $('#spB').value = Math.round(mt * 0.75); $('#spA').value = Math.round(parseFloat(bcs.marginBottom) * 0.75);
      }
    }
    const inTable = !!closestIn(el, 'td,th');
    $('#tableTab').hidden = !inTable;
    if (!inTable && E.tab === 'table') setTab('home');
  }
  updateStatsPage();
}
function setTab(t) {
  E.tab = t;
  $$('.tab[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
  $$('.rb-panel').forEach(p => { p.hidden = p.dataset.panel !== t; });
  if (t === 'draw') renderDrawControls();
  if (t === 'layout') updateUI();
}

/* ---------- status bar ---------- */
const countWords = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
let statsTimer = null;
function scheduleStats() { clearTimeout(statsTimer); statsTimer = setTimeout(updateStats, 250); }
function updateStats() {
  if (!E.id) return;
  const total = countWords(docEl.innerText || '');
  const sel = selInDoc() && !getRange().collapsed ? countWords(String(getSelection())) : 0;
  $('#sbWords').textContent = sel ? `${sel} of ${total} words` : `${total} ${total === 1 ? 'word' : 'words'}`;
  updateStatsPage();
}
function caretPage() {
  if (E.view === 'web') return 1;
  const r = getRange(); if (!r || !docEl.contains(r.startContainer)) return 1;
  let rect = r.getClientRects()[0];
  if (!rect) { const el = selStartEl(); rect = el && el.getBoundingClientRect(); }
  if (!rect) return 1;
  const [W, Hh] = pageDims(E.body.settings), pr = pagesEl.getBoundingClientRect(), z = pr.width / W;
  return clamp(Math.floor(((rect.top - pr.top) / z) / (Hh + GAP)) + 1, 1, E.pages);
}
function updateStatsPage() { $('#sbPage').textContent = `Page ${caretPage()} of ${E.pages}`; }
function goToPage(n) {
  const [W, Hh] = pageDims(E.body.settings), z = pagesEl.getBoundingClientRect().width / W;
  canvasEl.scrollTo({ top: zoomerEl.offsetTop + (n - 1) * (Hh + GAP) * z - 12, behavior: 'smooth' });
}

/* ---------- block styles ---------- */
function setStyle(name) {
  const st = STYLES[name]; if (!st) return;
  let blocks = selBlocks();
  if (blocks.some(b => b.tagName === 'LI') && name !== 'normal') {
    blocks = blocks.map(b => b.tagName === 'LI' && listCtx(b) && isTopItem(b) && !b.querySelector('ul,ol') ? liToParagraph(b) : b);
    tidyLists();
  }
  const b0 = boundary(), map = new Map();
  for (const b of blocks) {
    if (b.tagName === 'LI' || b.closest('.endnotes')) continue;
    let el = b;
    if (b.tagName !== st[0]) {
      el = document.createElement(st[0]);
      for (const a of b.attributes) if (a.name !== 'class' && a.name !== 'data-hid') el.setAttribute(a.name, a.value);
      el.append(...b.childNodes); b.replaceWith(el); map.set(b, el);
    }
    el.removeAttribute('class');
    if (st[1]) el.className = st[1];
    el.style.marginTop = ''; el.style.marginBottom = ''; el.style.lineHeight = '';
    if (!el.getAttribute('style')) el.removeAttribute('style');
  }
  setBoundary(b0, map);
}
function indent(dir) {
  if (closestIn(selStartEl(), 'li') && indentItems(dir)) return;
  for (const b of selBlocks()) {
    if (b.closest('td,th')) continue;
    const v = Math.max(0, (parseFloat(b.style.marginLeft) || 0) + dir * 48);
    b.style.marginLeft = v ? v + 'px' : '';
    if (!b.getAttribute('style')) b.removeAttribute('style');
  }
}
function applyFontSize(pt) {
  pt = clamp(Math.round(pt * 2) / 2, 1, 1638); E.lastSize = pt;
  exec('styleWithCSS', true);
  exec('fontSize', '7'); fixSizes();
  $('#sizeInput').value = fmtPt(pt);
}
function stepSize(dir) {
  const el = selStartEl(); const cur = el ? parseFloat(getComputedStyle(el).fontSize) * 0.75 : 12;
  let next;
  if (dir > 0) next = FONT_SIZES.find(s => s > cur + 0.01) || cur + 10;
  else next = [...FONT_SIZES].reverse().find(s => s < cur - 0.01) || Math.max(1, cur - 1);
  applyFontSize(next);
}
function changeCase(mode) {
  const r = getRange(); if (!r || r.collapsed) { toast('Select some text first'); return; }
  const b0 = boundary(); const segs = textSegs(r);
  const full = segs.map(s => s.n.data.slice(s.s, s.e)).join('');
  let out = full;
  if (mode === 'upper') out = full.toUpperCase();
  else if (mode === 'lower') out = full.toLowerCase();
  else if (mode === 'title') out = full.toLowerCase().replace(/(^|[\s\-"“(])(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
  else if (mode === 'sentence') out = full.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
  else if (mode === 'toggle') out = [...full].map(ch => ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()).join('');
  if (out.length !== full.length) out = full;
  let k = 0;
  for (const s of segs) { const len = s.e - s.s; s.n.replaceData(s.s, len, out.slice(k, k + len)); k += len; }
  setBoundary(b0);
}
/* Line spacing works in Word's terms: "Single" (1.0) is the font's natural line, about 1.15 times its size */
const blockFactor = b => lineFactor(getComputedStyle(b).fontFamily);
function readLine(b) {
  const lh = b.style.lineHeight || '';
  if (/^max\(/.test(lh)) { const m = lh.match(/([\d.]+)pt/); return { kind: 'least', pt: m ? +m[1] : 12 }; }
  if (/pt$/.test(lh)) return { kind: 'exact', pt: parseFloat(lh) };
  if (/px$/.test(lh)) return { kind: 'exact', pt: +(parseFloat(lh) * 0.75).toFixed(1) };
  const cs = getComputedStyle(b), px = parseFloat(cs.lineHeight), fs = parseFloat(cs.fontSize);
  return { kind: 'mult', v: px && fs ? +(px / fs / blockFactor(b)).toFixed(2) : 1 };
}
function setLine(b, L) {
  if (L.kind === 'mult') b.style.lineHeight = String(+(L.v * blockFactor(b)).toFixed(3));
  else if (L.kind === 'exact') b.style.lineHeight = L.pt + 'pt';
  else b.style.lineHeight = `max(${L.pt}pt, ${blockFactor(b)}em)`;
}
const marginPt = (b, side) => { const cs = getComputedStyle(b); const px = side === 'top' && b.dataset.push ? (parseFloat(b.dataset.omt) || 0) : parseFloat(side === 'top' ? cs.marginTop : cs.marginBottom); return +((px || 0) * 0.75).toFixed(1); };
const curBlock = () => { const el = selStartEl(); return el && closestIn(el, BLOCK_SEL); };
function lineSpacing(v) { for (const b of selBlocks()) setLine(b, { kind: 'mult', v }); }
function spacingMenu(anchor) {
  const b = curBlock(), L = b ? readLine(b) : { kind: 'mult', v: 1 };
  const before = b ? marginPt(b, 'top') : 0, after = b ? marginPt(b, 'bottom') : 8;
  openMenu(anchor, [
    { head: 'Line spacing' },
    ...[1, 1.15, 1.5, 2, 2.5, 3].map(v => ({ label: v % 1 ? String(v) : v.toFixed(1), check: L.kind === 'mult' && Math.abs(L.v - v) < 0.03, act: docCmd(() => lineSpacing(v)) })),
    { label: 'Line Spacing Options…', icon: 'sliders-horizontal', act: paragraphDialog },
    { sep: true },
    { label: before > 0 ? 'Remove Space Before Paragraph' : 'Add Space Before Paragraph', icon: 'arrow-up-to-line', act: docCmd(() => { for (const x of selBlocks()) x.style.marginTop = before > 0 ? '0pt' : '12pt'; }) },
    { label: after > 0 ? 'Remove Space After Paragraph' : 'Add Space After Paragraph', icon: 'arrow-down-to-line', act: docCmd(() => { for (const x of selBlocks()) x.style.marginBottom = after > 0 ? '0pt' : '8pt'; }) },
  ]);
}
function paragraphDialog() {
  const blocks = selBlocks(); if (!blocks.length) { toast('Put the cursor in a paragraph first'); return; }
  const b = blocks[0], L = readLine(b), before = marginPt(b, 'top'), after = marginPt(b, 'bottom');
  const preset = L.kind === 'mult' ? ([1, 1.15, 1.5, 2].find(v => Math.abs(L.v - v) < 0.03) ?? 'mult') : L.kind;
  const saved = getRange() && getRange().cloneRange();
  const box = openModal(`<h3>Paragraph spacing</h3><p class="sub">${blocks.length > 1 ? `Changes the ${blocks.length} selected paragraphs.` : 'Changes this paragraph.'} Word uses the same settings.</p>
    <div class="pd-grid">
      <div class="field"><label for="pdB">Space before</label><div class="unit-in"><input id="pdB" type="number" min="0" max="400" step="1" value="${before}"><span>pt</span></div></div>
      <div class="field"><label for="pdA">Space after</label><div class="unit-in"><input id="pdA" type="number" min="0" max="400" step="1" value="${after}"><span>pt</span></div></div>
      <div class="field"><label for="pdL">Line spacing</label><select id="pdL"><option value="1">Single</option><option value="1.15">1.15</option><option value="1.5">1.5 lines</option><option value="2">Double</option><option value="least">At least</option><option value="exact">Exactly</option><option value="mult">Multiple</option></select></div>
      <div class="field"><label for="pdV">At</label><div class="unit-in"><input id="pdV" type="number" min="0.5" max="400" step="0.05"><span id="pdU"></span></div></div>
    </div>
    <div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">OK</button></div>`, {
    ok: bx => {
      const kind = bx.querySelector('#pdL').value, val = parseFloat(bx.querySelector('#pdV').value);
      const sb = Math.max(0, parseFloat(bx.querySelector('#pdB').value) || 0), sa = Math.max(0, parseFloat(bx.querySelector('#pdA').value) || 0);
      const line = /^[\d.]+$/.test(kind) ? { kind: 'mult', v: +kind } : kind === 'mult' ? { kind: 'mult', v: clamp(val || 1, 0.5, 10) } : { kind, pt: clamp(val || 12, 1, 400) };
      setTimeout(docCmd(() => { for (const x of blocks) { if (!x.isConnected) continue; x.style.marginTop = sb + 'pt'; x.style.marginBottom = sa + 'pt'; setLine(x, line); } }), 0);
    },
    onClose: () => { docEl.focus({ preventScroll: true }); if (saved && docEl.contains(saved.startContainer)) setRange(saved); },
  });
  const sel = box.querySelector('#pdL'), vin = box.querySelector('#pdV'), unit = box.querySelector('#pdU');
  sel.value = String(preset);
  const sync = first => {
    const k = sel.value, fixed = /^[\d.]+$/.test(k);
    vin.disabled = fixed; unit.textContent = k === 'least' || k === 'exact' ? 'pt' : '';
    vin.step = k === 'least' || k === 'exact' ? '0.5' : '0.05';
    if (fixed) vin.value = k;
    else if (k === 'mult') vin.value = first && L.kind === 'mult' ? L.v : (parseFloat(vin.value) > 0 && parseFloat(vin.value) < 10 ? vin.value : 1.15);
    else vin.value = first && L.kind !== 'mult' ? L.pt : Math.round(parseFloat(getComputedStyle(b).fontSize) * 0.75 * 1.15 * 2) / 2;
  };
  sel.addEventListener('change', () => sync(false)); sync(true);
}
function applyPara(kind, val) {
  const v = parseFloat(val); if (isNaN(v)) return;
  for (const b of selBlocks()) {
    if (kind === 'indL') b.style.marginLeft = v ? (v * 96).toFixed(1) + 'px' : '';
    if (kind === 'indR') b.style.marginRight = v ? (v * 96).toFixed(1) + 'px' : '';
    if (kind === 'spB') b.style.marginTop = v + 'pt';
    if (kind === 'spA') b.style.marginBottom = v + 'pt';
    if (!b.getAttribute('style')) b.removeAttribute('style');
  }
}
/* ---------- lists ---------- */
function listKind(list) {
  const v = (list.style.listStyleType || '').trim();
  const k = Object.keys(LIST_CSS).find(x => LIST_CSS[x] === v || LIST_CSS[x].replace(/\s+/g, ' ') === v.replace(/\s+/g, ' '));
  if (k) return k;
  const depth = (() => { let d = 0, n = list.parentElement; while (n && n !== docEl) { if (n.tagName === list.tagName) d++; n = n.parentElement; } return d; })();
  return list.tagName === 'OL' ? ['decimal', 'lower-alpha', 'lower-roman'][depth % 3] : ['disc', 'circle', 'square'][depth % 3];
}
const listStart = list => Math.max(1, parseInt(list.getAttribute('start'), 10) || 1);
const listItems = list => [...list.children].filter(c => c.tagName === 'LI');
function setKind(list, kind) { list.style.listStyleType = LIST_CSS[kind]; }
function retag(el, tag) { if (el.tagName === tag.toUpperCase()) return el; const n = document.createElement(tag); for (const a of el.attributes) n.setAttribute(a.name, a.value); n.append(...el.childNodes); el.replaceWith(n); return n; }

/* ---------- lists that behave like Word ----------
   Bullets and numbering are built here, not by the browser (which put each list inside a paragraph, made a
   separate list for every line, and split numbered lists so the numbers started over). Like Word:
   - the Bullets and Numbering buttons change only the paragraphs you're in, and turn them off again;
   - numbers carry on past bullets or paragraphs put between the points, and renumber as you edit
     (a list marked data-cont "continues" the numbered list above it);
   - Backspace at the start of a point removes its number but keeps it in line with the text (data-nonum);
     pressing it again moves it out to the margin;
   - Enter on an empty point ends the list there, or moves a sub-point out a level;
   - Tab and Shift+Tab move a point in and out a level, numbered I. → A. → 1. → a. → i. */
const OUTLINE_NEXT = { 'upper-roman': 'upper-alpha', 'upper-alpha': 'decimal', decimal: 'lower-alpha', 'decimal-paren': 'lower-alpha', 'lower-alpha': 'lower-roman', 'lower-roman': 'decimal', disc: 'circle', circle: 'square', square: 'disc', dash: 'circle', check: 'circle', arrow: 'circle' };
const LAST_KIND = { OL: null, UL: null };
const isGapLi = li => { const sub = [...li.children].find(isList); return !!sub && !liOwnContent(li, sub); };
const liSkipped = li => li.hasAttribute('data-nonum') || isGapLi(li);
const numberedCount = list => listItems(list).filter(li => !liSkipped(li)).length;
const nextNum = list => listStart(list) + numberedCount(list);
const listCtx = el => !el.closest('.endnotes,.toc');
const isTopItem = li => { const list = li.parentElement; return !!list && !(list.parentElement && (list.parentElement.tagName === 'LI' || isList(list.parentElement))); };
// the numbered list above this one at the same level, that a list of this kind would carry on from
function prevOl(list, kind) {
  for (let x = list.previousElementSibling; x; x = x.previousElementSibling) {
    if (x.tagName !== 'OL') continue;
    return !kind || listKind(x) === kind ? x : null;
  }
  return null;
}
function nearestOlKind(el) { for (let x = el.previousElementSibling; x; x = x.previousElementSibling) if (x.tagName === 'OL') return listKind(x); return null; }
function startOrContinue(ol, kind, start) {
  const pv = prevOl(ol, kind);
  if (pv && (start == null || nextNum(pv) === start)) { ol.setAttribute('data-cont', ''); ol.removeAttribute('start'); }
  else { ol.removeAttribute('data-cont'); ol.setAttribute('start', start || 1); }
}
// Take one item out into a list of its own, right where it is; the items after it keep counting on
function isolate(li) {
  const list = li.parentElement, tail = [];
  for (let x = li.nextElementSibling; x && isList(x); x = x.nextElementSibling) tail.push(x);
  const rest = []; for (let x = (tail[tail.length - 1] || li).nextSibling; x; x = x.nextSibling) rest.push(x);
  const before = listItems(list).slice(0, listItems(list).indexOf(li)).filter(x => !liSkipped(x)).length;
  const mid = list.cloneNode(false); mid.removeAttribute('start'); mid.removeAttribute('data-cont');
  let after = null;
  if (rest.some(x => x.nodeType === 1)) {
    after = list.cloneNode(false);
    if (list.tagName === 'OL') {
      if (before || list.hasAttribute('data-cont')) { after.setAttribute('data-cont', ''); after.removeAttribute('start'); }
      else after.setAttribute('start', listStart(list));
    }
    after.append(...rest);
  }
  list.after(mid); mid.append(li, ...tail); if (after) mid.after(after);
  if (!listItems(list).length && !list.querySelector('li')) list.remove();
  return mid;
}
// A list item back to an ordinary paragraph, at the margin (deeper items under it come out with it)
function liToParagraph(li) {
  const mid = isolate(li);
  const p = document.createElement('p');
  if (li.getAttribute('style')) p.setAttribute('style', li.getAttribute('style'));
  const subs = [...li.children].filter(isList), tails = [...mid.children].filter(isList);
  p.append(...[...li.childNodes].filter(n => !(n.nodeType === 1 && isList(n))));
  if (!p.textContent && !p.querySelector('img,br')) p.innerHTML = '<br>';
  mid.replaceWith(p, ...subs, ...tails);
  return p;
}
function bulletKindFor(list) { const outer = list.parentElement && list.parentElement.closest('ul,ol'); return outer && outer.tagName === 'UL' ? OUTLINE_NEXT[listKind(outer)] || 'circle' : outer ? 'circle' : (LAST_KIND.UL || 'disc'); }
function numberKindFor(list) { const outer = list.parentElement && list.parentElement.closest('ol'); return outer && list.parentElement.closest('li') ? OUTLINE_NEXT[listKind(outer)] || 'decimal' : (nearestOlKind(list) || LAST_KIND.OL || 'decimal'); }
// One item to bullets or numbers (only that item, like Word)
function convertItem(li, T, kind, start) {
  li.removeAttribute('data-nonum');
  if (li.parentElement.tagName === T) { if (kind) setKind(li.parentElement, kind); return li.parentElement; }
  const mid = retag(isolate(li), T.toLowerCase());
  mid.style.listStyleType = '';
  const k = kind || (T === 'OL' ? numberKindFor(mid) : bulletKindFor(mid));
  setKind(mid, k);
  if (T === 'OL') startOrContinue(mid, k, start); else { mid.removeAttribute('start'); mid.removeAttribute('data-cont'); }
  return mid;
}
function paragraphToList(b, T, kind, start) {
  const list = document.createElement(T.toLowerCase()), li = document.createElement('li');
  if (b.getAttribute('style')) li.setAttribute('style', b.getAttribute('style'));
  li.style.marginLeft = ''; li.style.textIndent = ''; if (!li.getAttribute('style')) li.removeAttribute('style');
  li.append(...b.childNodes); if (!li.textContent && !li.querySelector('img,br')) li.innerHTML = '<br>';
  list.appendChild(li); b.replaceWith(list);
  const k = kind || (T === 'OL' ? numberKindFor(list) : bulletKindFor(list));
  setKind(list, k);
  if (T === 'OL') startOrContinue(list, k, start);
  return list;
}
// the paragraphs and list items the selection touches (a point with sub-points counts when its own line is selected)
function selListBlocks() {
  const r = getRange(); if (!r || !docEl.contains(r.commonAncestorContainer)) return [];
  const out = [];
  for (const b of docEl.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li')) {
    if (!listCtx(b) || !r.intersectsNode(b)) continue;
    if (b.tagName === 'LI') { const sub = [...b.children].find(isList); if (sub && r.comparePoint(b, [...b.childNodes].indexOf(sub)) === -1) continue; out.push(b); continue; }
    if (b.closest('li')) continue;
    out.push(b);
  }
  if (!out.length) { const b = closestIn(r.startContainer, 'li,p,h1,h2,h3,h4,h5,h6'); if (b && listCtx(b)) out.push(b); }
  return out;
}
// The Bullets / Numbering buttons and the list styles
function toggleList(tag, kind) {
  const T = tag.toUpperCase(), blocks = selListBlocks(); if (!blocks.length) return;
  const b0 = boundary(), lis = blocks.filter(b => b.tagName === 'LI');
  if (kind) LAST_KIND[T] = kind;
  if (lis.length === blocks.length && lis.every(li => li.parentElement.tagName === T)) {
    if (!kind && lis.every(li => !li.hasAttribute('data-nonum'))) { removeItems(lis); setBoundary(b0); return; }   // turn it off
    for (const l of new Set(lis.map(li => li.parentElement))) if (kind) setKind(l, kind);                           // a new style for the list
    for (const li of lis) li.removeAttribute('data-nonum');
    setBoundary(b0); return;
  }
  const map = new Map();
  for (const b of blocks) { if (!b.isConnected) continue; if (b.tagName === 'LI') convertItem(b, T, kind); else map.set(b, paragraphToList(b, T, kind).firstElementChild); }
  tidyLists(); setBoundary(b0, map);
}
// numbers or bullets off: a top-level point becomes an ordinary paragraph, a sub-point keeps its place without a mark
function removeItems(lis) {
  for (const li of lis) { if (!li.isConnected) continue; if (isTopItem(li)) liToParagraph(li); else li.setAttribute('data-nonum', ''); }
  tidyLists();
}
function subListFor(parentLi, type, fromList) {
  const subs = [...parentLi.children].filter(isList), last = subs[subs.length - 1];
  if (last && last.tagName === type) return last;
  const l = document.createElement(type.toLowerCase());
  setKind(l, OUTLINE_NEXT[listKind(fromList)] || (type === 'OL' ? 'lower-alpha' : 'circle'));
  if (type === 'OL') l.setAttribute('start', 1);
  parentLi.appendChild(l);
  return l;
}
// Tab: one level in
function demote(li) {
  const list = li.parentElement, T = list.tagName, tail = [];
  for (let x = li.nextElementSibling; x && isList(x); x = x.nextElementSibling) tail.push(x);
  const prevEl = li.previousElementSibling;
  let target;
  if (prevEl && isList(prevEl) && prevEl.tagName === T) target = prevEl;                  // a deeper list just above (made by an older version)
  else {
    let prev = prevEl; while (prev && prev.tagName !== 'LI') prev = prev.previousElementSibling;
    if (prev) target = subListFor(prev, T, list);
    else { const gap = document.createElement('li'); li.before(gap); target = subListFor(gap, T, list); }   // the first point: Word lets it sit a level deeper
  }
  target.append(li, ...tail);
}
// Shift+Tab: one level out (the points after it at its old level stay under it)
function promote(li) {
  const list = li.parentElement, holder = list.parentElement;
  if (!holder || !(holder.tagName === 'LI' || isList(holder))) return false;
  const after = []; for (let x = li.nextSibling; x; x = x.nextSibling) after.push(x);
  if (after.some(x => x.nodeType === 1)) { const sub = list.cloneNode(false); sub.removeAttribute('data-cont'); if (sub.tagName === 'OL') sub.setAttribute('start', 1); sub.append(...after); li.appendChild(sub); }
  if (holder.tagName === 'LI') holder.after(li); else list.after(li);
  if (!list.querySelector('li')) list.remove();
  if (holder.tagName === 'LI' && !holder.querySelector('li') && !holder.textContent.trim() && !holder.querySelector('img,br')) holder.remove();
  return true;
}
function indentItems(dir) {
  const r = getRange(), b0 = boundary();
  let lis = selListBlocks().filter(b => b.tagName === 'LI');
  if (!lis.length) return false;
  if (dir > 0) lis.forEach(demote); else [...lis].reverse().forEach(promote);
  tidyLists(); setBoundary(b0);
  return true;
}
// Lists side by side that are really one list become one (bullets of the same style, or numbers that carry on)
function tidyLists() {
  let moved = false; const b0 = boundary();
  for (const a of [...docEl.querySelectorAll('ul,ol')]) {
    if (!a.isConnected || !listCtx(a)) continue;
    let n = a.nextElementSibling;
    while (n && n.tagName === a.tagName && listKind(n) === listKind(a) && !n.hasAttribute('data-push') && (a.tagName === 'UL' || n.hasAttribute('data-cont') || !n.hasAttribute('start'))) {
      a.append(...n.childNodes); const nx = n.nextElementSibling; n.remove(); n = nx; moved = true;
    }
  }
  if (moved) setBoundary(b0);
  renumberLists();
}
// Work out the numbers: lists that carry on start where the one above ended, and items without a number are skipped
function renumberLists() {
  for (const ol of docEl.querySelectorAll('ol')) {
    if (!listCtx(ol)) continue;
    if (ol.hasAttribute('data-cont')) { const pv = prevOl(ol, listKind(ol)); const n = pv ? nextNum(pv) : 1; if (ol.getAttribute('start') !== String(n)) ol.setAttribute('start', n); }
    let n = listStart(ol), skipped = false;
    for (const li of listItems(ol)) {
      if (liSkipped(li)) { skipped = true; if (li.hasAttribute('value')) li.removeAttribute('value'); continue; }
      if (skipped) { if (li.getAttribute('value') !== String(n)) li.setAttribute('value', n); skipped = false; }
      else if (li.hasAttribute('value')) li.removeAttribute('value');
      n++;
    }
  }
}
// Documents made before this version could have a list inside a paragraph (and, once reopened, empty paragraphs around it)
function fixOldLists() {
  let changed = false;
  for (const p of [...docEl.querySelectorAll(':scope > p')]) {
    if (!p.childNodes.length) { p.remove(); changed = true; continue; }
    if (![...p.children].some(isList)) continue;
    const parts = []; let run = null;
    for (const c of [...p.childNodes]) {
      if (c.nodeType === 1 && isList(c)) { run = null; parts.push(c); continue; }
      if (!run) { run = p.cloneNode(false); parts.push(run); }
      run.appendChild(c);
    }
    p.replaceWith(...parts.filter(x => isList(x) || x.textContent.trim() || x.querySelector('img,br')));
    changed = true;
  }
  return changed;
}
function applyListStyle(kind) { toggleList(ORDERED_LS.has(kind) ? 'ol' : 'ul', kind); }
function removeList() { const lis = selListBlocks().filter(b => b.tagName === 'LI'); if (lis.length) { const b0 = boundary(); removeItems(lis); setBoundary(b0); } }
function setNumberingValue() {
  const el = selStartEl(), list = el && closestIn(el, 'ol');
  if (!list) { toast('Put the cursor in a numbered list first'); return; }
  const saved = getRange() && getRange().cloneRange();
  openModal(`<h3>Set numbering value</h3><p class="sub">The first item in this list gets this number.</p><div class="field"><label for="nvIn">Start at</label><input id="nvIn" type="number" min="1" max="9999" value="${listStart(list)}"></div><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Apply</button></div>`, {
    ok: box => { const n = clamp(parseInt(box.querySelector('#nvIn').value, 10) || 1, 1, 9999); setTimeout(docCmd(() => { list.removeAttribute('data-cont'); list.setAttribute('start', n); }), 0); },
    onClose: () => { docEl.focus({ preventScroll: true }); if (saved && docEl.contains(saved.startContainer)) setRange(saved); },
  });
}
function continueNumbering() {
  const el = selStartEl(), list = el && closestIn(el, 'ol'); if (!list) return;
  let prev = list.previousElementSibling; while (prev && prev.tagName !== 'OL') prev = prev.previousElementSibling;
  if (!prev) { toast('There is no numbered list above this one to continue'); return; }
  setKind(list, listKind(prev)); list.setAttribute('data-cont', ''); renumberLists();
}
/* what you typed before the space, as a list (the same rules as Oholio Design) */
function autoListFor(typed) {
  if (/^[-*•+]$/.test(typed)) return { kind: 'disc' };
  if (typed === '–' || typed === '—' || typed === '--') return { kind: 'dash' };
  if (typed === '>' || typed === '->' || typed === '→') return { kind: 'arrow' };
  if (typed === '[]' || typed === '[ ]' || typed === '✓' || typed === '✔') return { kind: 'check' };
  let m;
  if ((m = typed.match(/^(\d{1,4})([.)])$/))) return { kind: m[2] === ')' ? 'decimal-paren' : 'decimal', start: +m[1] };
  const roman = r => { const v = { i: 1, v: 5, x: 10, l: 50, c: 100 }; let n = 0; const a = r.toLowerCase(); for (let k = 0; k < a.length; k++) { const x = v[a[k]], y = v[a[k + 1]] || 0; n += x < y ? -x : x; } return n; };
  if ((m = typed.match(/^(i|[ivx]{2,})\.$/))) return { kind: 'lower-roman', start: roman(m[1]) };
  if ((m = typed.match(/^(I|[IVX]{2,})\.$/))) return { kind: 'upper-roman', start: roman(m[1]) };
  if ((m = typed.match(/^([a-z])[.)]$/))) return { kind: 'lower-alpha', start: m[1].charCodeAt(0) - 96 };
  if ((m = typed.match(/^([A-Z])[.)]$/))) return { kind: 'upper-alpha', start: m[1].charCodeAt(0) - 64 };
  return null;
}
function tryAutoList() {
  const r = getRange(); if (!r || !r.collapsed) return false;
  const item = closestIn(r.startContainer, 'li');
  if (item && item.hasAttribute('data-nonum') && listCtx(item)) {   // a point whose number was taken off: "- " makes it a bullet there
    const pre = document.createRange(); pre.setStart(item, 0); pre.setEnd(r.startContainer, r.startOffset);
    const typed = pre.toString(), auto = typed && typed.length <= 5 && !pre.cloneContents().querySelector('img,sup') && autoListFor(typed);
    if (!auto) return false;
    hist.flush(); resetPushes(); pre.deleteContents();
    if (!item.textContent && !item.querySelector('img,br,ul,ol')) item.insertBefore(document.createElement('br'), item.firstChild);
    LAST_KIND[ORDERED_LS.has(auto.kind) ? 'OL' : 'UL'] = auto.kind;
    convertItem(item, ORDERED_LS.has(auto.kind) ? 'OL' : 'UL', auto.kind, auto.start);
    tidyLists(); placeCaret(item, 0);
    afterChange({ noHist: true }); hist.commit(); updateUI();
    return true;
  }
  const blk = closestIn(r.startContainer, 'p');
  if (!blk || blk.parentElement !== docEl || blk.matches('.title,.subtitle')) return false;
  const pre = document.createRange(); pre.setStart(blk, 0); pre.setEnd(r.startContainer, r.startOffset);
  const typed = pre.toString();
  if (!typed || typed.length > 5 || pre.cloneContents().querySelector('img,sup')) return false;
  const auto = autoListFor(typed); if (!auto) return false;
  hist.flush(); resetPushes();
  pre.deleteContents();
  const ordered = ORDERED_LS.has(auto.kind), tag = ordered ? 'OL' : 'UL', start = auto.start || 1;
  const prev = blk.previousElementSibling;
  let list = null;
  if (prev && prev.tagName === tag && listKind(prev) === auto.kind && (!ordered || listStart(prev) + listItems(prev).length === start)) list = prev;
  if (!list) { list = document.createElement(tag.toLowerCase()); setKind(list, auto.kind); blk.before(list); if (ordered) startOrContinue(list, auto.kind, start); }
  LAST_KIND[tag] = auto.kind;
  const li = document.createElement('li');
  if (blk.style.textAlign) li.style.textAlign = blk.style.textAlign;
  li.append(...blk.childNodes);
  if (!li.textContent && !li.querySelector('img,br')) li.innerHTML = '<br>';
  list.appendChild(li); blk.remove();
  placeCaret(li, 0);
  afterChange({ noHist: true }); hist.commit(); updateUI();
  return true;
}
function caretAtStartOf(el) {
  const r = getRange(); if (!r || !r.collapsed) return false;
  const pre = document.createRange(); pre.setStart(el, 0); pre.setEnd(r.startContainer, r.startOffset);
  return !pre.toString() && !pre.cloneContents().querySelector('img,sup');
}
/* Backspace at the very start of a point, like Word: the first press takes its number or bullet off and keeps
   it in line with the text; the next press moves it out a level, or back to the margin as a plain paragraph */
function listBackspace() {
  const li = closestIn(selStartEl(), 'li');
  if (!li || !listCtx(li) || !caretAtStartOf(li)) return false;
  const list = li.parentElement;
  if (!list || !isList(list)) return false;
  docCmd(() => {
    if (!li.hasAttribute('data-nonum')) { li.setAttribute('data-nonum', ''); placeCaret(li, 0); return; }
    if (!isTopItem(li)) { promote(li); tidyLists(); placeCaret(li, 0); return; }
    const p = liToParagraph(li); tidyLists(); placeCaret(p, 0);
  })();
  return true;
}
/* Enter on an empty point, like Word: a sub-point moves out a level; a top-level point ends the list there */
function listEnterEmpty() {
  const li = closestIn(selStartEl(), 'li');
  if (!li || !listCtx(li) || li.textContent.replace(/[\u200b\ufeff]/g, '').trim() || li.querySelector('img,ul,ol,table')) return false;
  docCmd(() => {
    if (!isTopItem(li)) { li.removeAttribute('data-nonum'); promote(li); tidyLists(); placeCaret(li, 0); return; }
    const p = liToParagraph(li); tidyLists(); placeCaret(p, 0);
  })();
  return true;
}
function listGalleryHTML(which) {
  const el = selStartEl(), list = el && closestIn(el, 'ul,ol'), cur = list ? listKind(list) : '';
  const tiles = LIST_GALLERY[which].map(([k, m, label]) => {
    const marks = Array.isArray(m) ? m : [m, m, m];
    return `<button class="lg ${cur === k ? 'on' : ''}" data-ls="${k}" title="${esc(label)}" aria-label="${esc(label)}"><span>${marks.map(x => `<i><b>${esc(x)}</b><s></s></i>`).join('')}</span></button>`;
  }).join('');
  const inOl = list && list.tagName === 'OL';
  return `<div class="mlabel">${which === 'numbers' ? 'Numbering' : 'Bullets'}</div><div class="lgal">${tiles}</div><div class="msep"></div>
    ${which === 'numbers' ? `<button class="mi" data-lsact="start">${ic('hash')}<span>Set numbering value…</span></button><button class="mi" data-lsact="continue" ${inOl ? '' : 'disabled'}>${ic('list-ordered')}<span>Continue from the list above</span></button>` : ''}
    ${list ? `<button class="mi" data-lsact="none">${ic('x')}<span>Remove ${list.tagName === 'OL' ? 'numbering' : 'bullets'}</span></button>` : ''}
    <div class="mtip">Tip: type ${which === 'numbers' ? '<b>1.</b>, <b>a.</b> or <b>i.</b>' : '<b>-</b> or <b>*</b>'} and a space at the start of a line. Tab moves an item in a level, Shift+Tab moves it out.</div>`;
}
function listMenu(anchor, which) {
  openMenu(anchor, listGalleryHTML(which), {
    onClick: e => {
      const t = e.target.closest('[data-ls],[data-lsact]'); if (!t || t.disabled) return;
      closeMenu();
      if (t.dataset.ls) { docCmd(() => applyListStyle(t.dataset.ls))(); return; }
      const a = t.dataset.lsact;
      if (a === 'start') setNumberingValue();
      else if (a === 'continue') docCmd(continueNumbering)();
      else if (a === 'none') docCmd(removeList)();
    },
  });
}

/* ---------- inserting things ---------- */
const newP = () => Object.assign(document.createElement('p'), { innerHTML: '<br>' });
const isEmptyBlock = b => b && !b.textContent.trim() && !b.querySelector('img,table,hr,sup');
function insertBlock(el) {
  const r = getRange();
  let top = r ? topBlock(r.startContainer) : null;
  if (r && r.startContainer === docEl) top = docEl.children[r.startOffset] || docEl.lastElementChild;
  if (!top) { docEl.append(el); }
  else if (isEmptyBlock(top) && top.tagName === 'P') { top.before(el); }
  else top.after(el);
  let next = el.nextElementSibling;
  if (!next || !/^(P|H\d)$/.test(next.tagName)) { next = newP(); el.after(next); }
  return next;
}
function insertPageBreak() {
  const r = getRange(); if (!r) return;
  if (!r.collapsed) r.deleteContents();
  const top = topBlock(r.startContainer);
  const pb = Object.assign(document.createElement('div'), { className: 'pgbreak', contentEditable: 'false' });
  if (!top) { docEl.append(pb); const p = newP(); docEl.append(p); placeCaret(p, 0); return; }
  if (/^(P|H[1-6]|BLOCKQUOTE)$/.test(top.tagName)) {
    const head = document.createRange(); head.setStart(top, 0); head.setEnd(r.startContainer, r.startOffset);
    if (!head.toString() && !head.cloneContents().querySelector('img')) { top.before(pb); placeCaret(top, 0); return; }
    const tail = document.createRange(); tail.setStart(r.startContainer, r.startOffset); tail.setEnd(top, top.childNodes.length);
    const frag = tail.extractContents();
    const after = top.cloneNode(false); after.removeAttribute('data-hid'); after.removeAttribute('data-push'); after.removeAttribute('data-omt');
    after.append(frag);
    if (!after.textContent && !after.querySelector('img')) after.innerHTML = '<br>';
    if (!top.textContent && !top.querySelector('img')) top.innerHTML = '<br>';
    top.after(pb); pb.after(after); placeCaret(after, 0);
  } else { top.after(pb); const p = newP(); pb.after(p); placeCaret(p, 0); }
  requestAnimationFrame(() => { const sel = getRange(); const el = sel && elOf(sel.startContainer); if (el) el.scrollIntoView({ block: 'nearest' }); });
}
function insertTable(rows, cols) {
  const t = document.createElement('table'); t.className = 'tbl';
  const tb = t.createTBody();
  for (let i = 0; i < rows; i++) { const tr = tb.insertRow(); for (let j = 0; j < cols; j++) tr.insertCell().innerHTML = '<br>'; }
  insertBlock(t); placeCaret(t.rows[0].cells[0], 0);
}
function insertHR() { const hr = document.createElement('hr'); const next = insertBlock(hr); placeCaret(next, 0); }
function tableOp(op) {
  const cell = closestIn(selStartEl(), 'td,th'); if (!cell) return;
  const tr = cell.parentElement, table = cell.closest('table'), idx = cell.cellIndex;
  const blankRow = like => { const r = document.createElement('tr'); for (const c of like.cells) { const n = document.createElement(c.tagName === 'TH' && op !== 'row-below' ? 'td' : 'td'); n.innerHTML = '<br>'; if (c.colSpan > 1) n.colSpan = c.colSpan; r.appendChild(n); } return r; };
  if (op === 'row-above') { const r = blankRow(tr); tr.before(r); placeCaret(r.cells[Math.min(idx, r.cells.length - 1)], 0); }
  else if (op === 'row-below') { const r = blankRow(tr); tr.after(r); placeCaret(r.cells[Math.min(idx, r.cells.length - 1)], 0); }
  else if (op === 'col-left' || op === 'col-right') {
    for (const row of table.rows) { const ref = row.cells[Math.min(idx, row.cells.length - 1)]; const n = document.createElement(ref && ref.tagName === 'TH' ? 'th' : 'td'); n.innerHTML = '<br>'; if (op === 'col-left') ref.before(n); else ref.after(n); }
    placeCaret(tr.cells[op === 'col-left' ? idx : idx + 1], 0);
  }
  else if (op === 'del-row') { const next = tr.nextElementSibling || tr.previousElementSibling; tr.remove(); if (!table.rows.length) { removeTable(table); return; } placeCaret(next.cells[Math.min(idx, next.cells.length - 1)], 0); }
  else if (op === 'del-col') { for (const row of [...table.rows]) { const c = row.cells[idx]; if (c) c.remove(); if (!row.cells.length) row.remove(); } if (!table.rows.length || !table.rows[0].cells.length) { removeTable(table); return; } const r0 = tr.isConnected ? tr : table.rows[0]; placeCaret(r0.cells[Math.max(0, idx - 1)] || r0.cells[0], 0); }
  else if (op === 'del-table') removeTable(table);
  else if (op === 'header-row') {
    const first = table.rows[0]; const toTh = [...first.cells].some(c => c.tagName === 'TD');
    for (const c of [...first.cells]) { const n = document.createElement(toTh ? 'th' : 'td'); n.append(...c.childNodes); if (c.colSpan > 1) n.colSpan = c.colSpan; c.replaceWith(n); }
    placeCaret(first.cells[0], 0);
  }
}
function removeTable(t) { const next = t.nextElementSibling || newP(); if (!next.isConnected) t.after(next); t.remove(); placeCaret(next, 0); $('#tableTab').hidden = true; setTab('home'); }
function moveCell(shift) {
  const cell = closestIn(selStartEl(), 'td,th'); if (!cell) return false;
  const table = cell.closest('table'); const realCells = () => [...table.querySelectorAll('td,th')].filter(c => !c.closest('[data-pgsp]')); let cells = realCells();
  let i = cells.indexOf(cell) + (shift ? -1 : 1);
  if (i >= cells.length) { docCmd(() => tableOp('row-below'))(); cells = realCells(); i = cells.indexOf(cell) + 1; }
  if (i < 0) return true;
  const target = cells[i]; const r = document.createRange(); r.selectNodeContents(target); setRange(r);
  return true;
}

/* links */
function normalizeUrl(u) {
  u = u.trim(); if (!u) return '';
  if (/^(javascript|data|vbscript):/i.test(u)) return '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u)) return 'mailto:' + u;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u) && !u.startsWith('#')) return 'https://' + u;
  return u;
}
function linkDialog() {
  if (!E.id) return;
  restoreSel();
  const r = getRange(); const saved = r && r.cloneRange();
  const a = r && closestIn(r.startContainer, 'a');
  const text = a ? a.textContent : String(getSelection());
  openModal(`<h3>${a ? 'Edit link' : 'Insert link'}</h3><p class="sub">Readers can ${isMac ? '⌘' : 'Ctrl'}-click the link to open it.</p>
    <div class="field"><label for="lkText">Text to show</label><input id="lkText" value="${esc(text)}"></div>
    <div class="field"><label for="lkUrl">Web address or email</label><input id="lkUrl" placeholder="https://" value="${esc(a ? a.getAttribute('href') : '')}"></div>
    <div class="modal-actions">${a ? '<button class="btn" data-m="remove">Remove link</button><span class="flex1"></span>' : ''}<button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">${a ? 'Update' : 'Insert'}</button></div>`, {
    ok: box => {
      const url = normalizeUrl(box.querySelector('#lkUrl').value); const t = box.querySelector('#lkText').value;
      if (!url) { box.querySelector('#lkUrl').focus(); return false; }
      setTimeout(docCmd(() => {
        if (a) { a.setAttribute('href', url); if (t && t !== a.textContent) a.textContent = t; return; }
        if (saved) setRange(saved);
        if (saved && !saved.collapsed && (!t || t === String(saved))) exec('createLink', url);
        else exec('insertHTML', `<a href="${esc(url)}">${esc(t || url)}</a>&#8203;`);
      }), 0);
    },
    remove: () => { setTimeout(docCmd(() => { if (saved) setRange(saved); const rr = document.createRange(); rr.selectNodeContents(a); setRange(rr); exec('unlink'); }), 0); },
    onClose: () => { docEl.focus({ preventScroll: true }); if (saved && docEl.contains(saved.startContainer)) setRange(saved); },
  });
}

/* header & footer */
function hfDialog() {
  if (!E.id) return;
  const s = E.body.settings;
  openModal(`<h3>Header &amp; footer</h3><p class="sub">Shown on every page.</p>
    <div class="field"><label for="hfH">Header</label><input id="hfH" value="${esc(s.header)}" placeholder="For example: Batavia Youth"></div>
    <div class="field"><label for="hfF">Footer</label><input id="hfF" value="${esc(s.footer)}" placeholder="For example: Silent Rebellion"></div>
    <div class="fields-2">
      <div class="field"><label for="hfN">Page numbers</label><select id="hfN">${[['none', 'None'], ['left', 'Bottom left'], ['center', 'Bottom center'], ['right', 'Bottom right'], ['top-right', 'Top right']].map(([v, l]) => `<option value="${v}" ${s.pageNum === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="hfFmt">Number style</label><select id="hfFmt">${[['page', 'Page 1'], ['num', '1'], ['of', 'Page 1 of 3']].map(([v, l]) => `<option value="${v}" ${s.pageNumFmt === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    </div>
    <label class="check"><input type="checkbox" id="hfFirst" ${s.diffFirst ? 'checked' : ''}> Leave them off the first page</label>
    <div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Apply</button></div>`, {
    ok: box => {
      s.header = box.querySelector('#hfH').value.trim(); s.footer = box.querySelector('#hfF').value.trim();
      s.pageNum = box.querySelector('#hfN').value; s.pageNumFmt = box.querySelector('#hfFmt').value; s.diffFirst = box.querySelector('#hfFirst').checked;
      paginate(); scheduleSave();
    },
    onClose: () => restoreSel(),
  });
}
function customFontSize() {
  const saved = getRange() && getRange().cloneRange();
  openModal(`<h3>Custom font size</h3><p class="sub">Any size from 1 to 1638 points, halves too (like 13.5).</p><div class="field"><label for="fsIn">Size in points</label><input id="fsIn" type="number" min="1" max="1638" step="0.5" value="${esc($('#sizeInput').value)}"></div><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Apply</button></div>`, {
    ok: box => { const v = parseFloat(box.querySelector('#fsIn').value); if (!(v > 0)) return false; setTimeout(() => { docEl.focus({ preventScroll: true }); if (saved) setRange(saved); docCmd(() => applyFontSize(v))(); }, 0); },
    onClose: () => { docEl.focus({ preventScroll: true }); if (saved && docEl.contains(saved.startContainer)) setRange(saved); },
  });
}
function customPageSize() {
  const s = E.body.settings, [W, Hh] = pageDims({ ...s, orient: 'portrait' }); const f = v => +(v / 96).toFixed(2);
  openModal(`<h3>Custom page size</h3><p class="sub">In inches, from 1 to 22. Orientation still flips it.</p><div class="fields-2">
    <div class="field"><label for="psW">Width</label><input id="psW" type="number" step="0.1" min="1" max="22" value="${f(W)}"></div>
    <div class="field"><label for="psH">Height</label><input id="psH" type="number" step="0.1" min="1" max="22" value="${f(Hh)}"></div></div>
    <div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Apply</button></div>`, {
    ok: box => { const g = id => clamp(parseFloat(box.querySelector(id).value) || 0, 1, 22) * 96; setPage({ size: 'custom', custom: { w: Math.round(g('#psW')), h: Math.round(g('#psH')) } }); },
    onClose: () => restoreSel(),
  });
}
function customMargins() {
  const m = marginsOf(E.body.settings); const f = v => +(v / 96).toFixed(2);
  openModal(`<h3>Custom margins</h3><p class="sub">In inches.</p><div class="fields-2">
    <div class="field"><label for="mT">Top</label><input id="mT" type="number" step="0.1" min="0" max="4" value="${f(m.t)}"></div>
    <div class="field"><label for="mB">Bottom</label><input id="mB" type="number" step="0.1" min="0" max="4" value="${f(m.b)}"></div>
    <div class="field"><label for="mL">Left</label><input id="mL" type="number" step="0.1" min="0" max="4" value="${f(m.l)}"></div>
    <div class="field"><label for="mR">Right</label><input id="mR" type="number" step="0.1" min="0" max="4" value="${f(m.r)}"></div></div>
    <div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Apply</button></div>`, {
    ok: box => { const g = id => clamp(parseFloat(box.querySelector(id).value) || 0, 0, 4) * 96; setPage({ margins: { t: g('#mT'), b: g('#mB'), l: g('#mL'), r: g('#mR') } }); },
    onClose: () => restoreSel(),
  });
}
function setPage(patch) { Object.assign(E.body.settings, patch); if (E.zoomMode === 'width') E.zoom = fitWidth(); autoZoomIfNeeded(); paginate(); scheduleSave(); }
function autoZoomIfNeeded() { if (fitWidth() < E.zoom) setZoom(fitWidth(), 'width'); }

/* table of contents & footnotes */
function buildTOC(toc) {
  const seen = new Set();
  const hs = [...docEl.querySelectorAll('h1,h2,h3')].filter(h => !h.closest('.toc'));
  hs.forEach(h => { if (!h.dataset.hid || seen.has(h.dataset.hid) || !/^[a-z0-9]+$/i.test(h.dataset.hid)) h.dataset.hid = uid(); seen.add(h.dataset.hid); });
  toc.innerHTML = '<div class="toc-title">Contents</div>' + (hs.length
    ? hs.map(h => `<a class="toc-row l${h.tagName[1]}" data-hid="${h.dataset.hid}"><span class="toc-t">${esc(h.textContent.trim() || 'Untitled heading')}</span><span class="dots"></span><span class="toc-n"></span></a>`).join('')
    : '<div class="toc-empty">Give some lines the Heading 1, 2 or 3 style, then choose Update Table.</div>');
}
function insertTOC() { const toc = Object.assign(document.createElement('div'), { className: 'toc', contentEditable: 'false' }); const next = insertBlock(toc); buildTOC(toc); placeCaret(next, 0); }
function updateTOC() { const tocs = docEl.querySelectorAll('.toc'); if (!tocs.length) { toast('There is no table of contents yet. Choose Table of Contents to add one.'); return; } tocs.forEach(buildTOC); toast('Table of contents updated'); }
function goToHeading(hid) {
  const h = docEl.querySelector(`:is(h1,h2,h3,h4,h5,h6)[data-hid="${CSS.escape(hid)}"]`); if (!h) return;
  h.scrollIntoView({ block: 'center', behavior: 'smooth' }); placeCaret(h, 0);
}
function insertFootnote() {
  const r = getRange(); if (!r) return;
  if (closestIn(r.startContainer, '.endnotes')) { toast('Put the cursor in the main text first'); return; }
  r.collapse(false);
  const id = uid();
  const sup = Object.assign(document.createElement('sup'), { className: 'fn', contentEditable: 'false', textContent: '•' }); sup.dataset.fn = id;
  r.insertNode(sup);
  let notes = docEl.querySelector('.endnotes');
  if (!notes) { notes = Object.assign(document.createElement('div'), { className: 'endnotes', innerHTML: '<ol></ol>' }); docEl.appendChild(notes); }
  const li = Object.assign(document.createElement('li'), { innerHTML: '<br>' }); li.dataset.fn = id;
  notes.querySelector('ol').appendChild(li);
  renumberNotes(); placeCaret(li, 0);
  requestAnimationFrame(() => li.scrollIntoView({ block: 'center' }));
}
function renumberNotes() {
  const refs = [...docEl.querySelectorAll('sup.fn')]; const notes = docEl.querySelector('.endnotes');
  if (!refs.length && !notes) return;
  refs.forEach((s, i) => { const t = String(i + 1); if (s.textContent !== t) s.textContent = t; });
  if (!notes) return;
  let ol = notes.querySelector('ol'); if (!ol) { ol = document.createElement('ol'); notes.appendChild(ol); }
  const ids = refs.map(s => s.dataset.fn);
  for (const li of [...ol.children]) if (!ids.includes(li.dataset.fn)) li.remove();
  for (const id of ids) if (![...ol.children].some(l => l.dataset.fn === id)) { const li = Object.assign(document.createElement('li'), { innerHTML: '<br>' }); li.dataset.fn = id; ol.appendChild(li); }
  const lis = [...ol.children]; const want = ids.map(id => lis.find(l => l.dataset.fn === id)).filter(Boolean);
  if (want.some((l, i) => lis[i] !== l)) { const b = boundary(); want.forEach(l => ol.appendChild(l)); setBoundary(b); }
  if (!ol.children.length) notes.remove();
}

/* pictures */
function downscale(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => {
      if (file.type === 'image/svg+xml' || file.type === 'image/gif') { res(fr.result); return; }
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const max = 1600;
        if (img.width <= max && file.size < 700000) { res(fr.result); return; }
        const s = Math.min(1, max / img.width), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.86));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
async function insertImageFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  let url; try { url = await downscale(file); } catch (e) { toast('That picture could not be opened'); return; }
  docCmd(() => { exec('insertImage', url); })();
}
function selectImg(img) {
  hideImgPop(); E.img = img; img.classList.add('sel');
  const r = document.createRange(); r.selectNode(img); setRange(r);
  $('#imgPop').hidden = false; positionImgPop();
}
function positionImgPop() {
  if (!E.img || !E.img.isConnected) { hideImgPop(); return; }
  const r = E.img.getBoundingClientRect(), p = $('#imgPop'), pr = p.getBoundingClientRect();
  let top = r.top - pr.height - 8; if (top < 60) top = r.bottom + 8;
  p.style.left = clamp(r.left + r.width / 2 - pr.width / 2, 8, innerWidth - pr.width - 8) + 'px'; p.style.top = clamp(top, 8, innerHeight - pr.height - 8) + 'px';
}
function hideImgPop() { if (E.img) E.img.classList.remove('sel'); E.img = null; $('#imgPop').hidden = true; }
$('#imgPop').addEventListener('mousedown', e => e.preventDefault());
$('#imgPop').addEventListener('click', e => {
  const b = e.target.closest('[data-img]'); if (!b || !E.img) return;
  const img = E.img, v = b.dataset.img;
  hist.flush(); resetPushes();
  if (v === 'delete') { hideImgPop(); img.remove(); afterChange({ noHist: true }); hist.commit(); return; }
  if (/^\d+$/.test(v)) img.style.width = v + '%';
  else { img.style.float = ''; img.style.display = ''; img.style.margin = ''; if (v === 'center') { img.style.display = 'block'; img.style.margin = '6pt auto'; } if (v === 'wrapl') { img.style.float = 'left'; img.style.margin = '2pt 12pt 6pt 0'; } if (v === 'wrapr') { img.style.float = 'right'; img.style.margin = '2pt 0 6pt 12pt'; } }
  afterChange({ noHist: true }); hist.commit(); requestAnimationFrame(positionImgPop);
});
canvasEl.addEventListener('scroll', () => { if (E.img) positionImgPop(); closeMenu(); }, { passive: true });

/* clipboard */
const STYLE_KEEP = ['font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'color', 'background-color', 'text-align', 'font-size', 'font-family', 'margin-left', 'margin-right', 'margin-top', 'margin-bottom', 'line-height', 'text-indent', 'padding-left', 'width', 'float', 'display', 'margin', 'list-style-type', 'vertical-align'];
const TAG_RULES = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, DEL: 's', INS: 'u', SUB: 1, SUP: 1, A: 1, H1: 1, H2: 1, H3: 1, H4: 'h3', H5: 'h3', H6: 'h3', UL: 1, OL: 1, LI: 1, TABLE: 1, THEAD: 1, TBODY: 1, TFOOT: 1, TR: 1, TD: 1, TH: 1, BLOCKQUOTE: 1, HR: 1, IMG: 1, SPAN: 1, DIV: 1, FONT: 'span', CODE: 1, PRE: 'p', MARK: 'span', SMALL: 'span', BIG: 'span', CENTER: 'p', FIGURE: 'div', FIGCAPTION: 'p', CAPTION: 'p', COLGROUP: 0, COL: 0 };
const KEEP_CLASS = { P: ['title', 'subtitle', 'quote', 'nospace'], DIV: ['pgbreak', 'toc', 'endnotes', 'toc-title', 'toc-empty'], SPAN: ['cmt', 'resolved', 'toc-t', 'dots', 'toc-n'], SUP: ['fn'], A: ['toc-row', 'l1', 'l2', 'l3'], TABLE: ['tbl'] };
const DROP_TAGS = /^(SCRIPT|STYLE|META|LINK|TITLE|HEAD|IFRAME|OBJECT|EMBED|SVG|MATH|NOSCRIPT|TEMPLATE|XML|BUTTON|INPUT|SELECT|TEXTAREA|FORM|CANVAS|VIDEO|AUDIO)$/;
function sanitize(html, ours = false) {
  const t = document.createElement('template'); t.innerHTML = html;
  const walk = node => {
    for (const c of [...node.childNodes]) {
      if (c.nodeType === 8) { c.remove(); continue; }
      if (c.nodeType === 3) {
        if (/[\r\n]/.test(c.data)) c.data = c.data.replace(/\s*[\r\n]+\s*/g, ' ');
        const p = c.parentNode;
        if (!c.data.trim() && (p === t.content || /^(TABLE|TBODY|THEAD|TFOOT|TR|UL|OL)$/.test(p.nodeName))) c.remove();
        continue;
      }
      if (c.nodeType !== 1) { c.remove(); continue; }
      if (c.hasAttribute('data-pgsp')) { c.remove(); continue; }
      const tag = c.tagName, rule = TAG_RULES[tag];
      if (DROP_TAGS.test(tag) || tag.includes(':') || rule === 0) { c.remove(); continue; }
      if (!rule) { walk(c); c.replaceWith(...c.childNodes); continue; }
      let el = c;
      if (typeof rule === 'string') { el = document.createElement(rule); el.append(...c.childNodes); c.replaceWith(el); }
      const keep = {};
      if (el.tagName === 'A') { const h = (c.getAttribute('href') || '').trim(); if (/^(https?:|mailto:|tel:|#)/i.test(h)) keep.href = h; }
      if (el.tagName === 'IMG') { const s = c.getAttribute('src') || ''; if (/^(data:image\/|https?:|blob:)/i.test(s)) keep.src = s; else { el.remove(); continue; } }
      if (/^(TD|TH)$/.test(el.tagName)) for (const a of ['colspan', 'rowspan']) if (/^\d+$/.test(c.getAttribute(a) || '')) keep[a] = c.getAttribute(a);
      if (el.tagName === 'OL' && /^\d{1,5}$/.test(c.getAttribute('start') || '')) keep.start = c.getAttribute('start');   // numbering that carries on
      if (el.tagName === 'OL' && c.hasAttribute('data-cont')) keep['data-cont'] = '';
      if (el.tagName === 'LI' && c.hasAttribute('data-nonum')) keep['data-nonum'] = '';
      if (el.tagName === 'LI' && /^\d{1,5}$/.test(c.getAttribute('value') || '')) keep.value = c.getAttribute('value');
      const cls = (c.getAttribute('class') || '').split(/\s+/).filter(x => (KEEP_CLASS[el.tagName] || []).includes(x));
      if (cls.length && (ours || el.tagName === 'P' || el.tagName === 'TABLE')) keep.class = cls.join(' ');
      if (ours) {
        for (const a of ['data-hid', 'data-fn', 'data-cid']) { const v = c.getAttribute(a); if (v && /^[a-z0-9]+$/i.test(v)) keep[a] = v; }
        if (el.tagName === 'SPAN') for (const a of ['data-ac', 'data-acw']) { const v = c.getAttribute(a); if (v && /^[A-Za-z'’ ]{1,40}$/.test(v)) keep[a] = v; }
        if ((el.matches('div.pgbreak,div.toc,sup.fn') || c.matches?.('div.pgbreak,div.toc,sup.fn'))) keep.contenteditable = 'false';
      }
      let css = '';
      const st = c.getAttribute('style');
      if (st) {
        const d = document.createElement('div'); d.style.cssText = st;
        for (const p of STYLE_KEEP) {
          const v = d.style.getPropertyValue(p); if (!v || /expression|url\(/i.test(v)) continue;
          if (!ours && p === 'color' && /^(rgb\(0, 0, 0\)|rgb\(255, 255, 255\)|black|white|windowtext)$/i.test(v)) continue;
          if (!ours && p === 'background-color' && /^(transparent|rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\)|white)$/i.test(v)) continue;
          if (!ours && /^(margin|margin-top|margin-bottom|display|width|line-height)$/.test(p) && el.tagName !== 'IMG') continue;
          css += `${p}:${v};`;
        }
      }
      if (c.tagName === 'CENTER') css += 'text-align:center;';
      for (const a of [...el.attributes]) el.removeAttribute(a.name);
      for (const k in keep) el.setAttribute(k, keep[k]);
      if (css) el.setAttribute('style', css);
      walk(el);
      if (el.tagName === 'SPAN' && !el.attributes.length) el.replaceWith(...el.childNodes);
    }
  };
  walk(t.content);
  return t.innerHTML;
}
const textToHtml = txt => txt.replace(/\r\n?/g, '\n').split('\n').map(l => `<p>${l ? esc(l) : '<br>'}</p>`).join('');
function mdToHtml(md) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
  const out = []; let list = null;
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of md.replace(/\r\n?/g, '\n').split('\n')) {
    const l = raw.trimEnd(); let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) { closeList(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); }
    else if ((m = l.match(/^\s*[-*+]\s+(.*)/))) { if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { closeList(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = l.match(/^>\s?(.*)/))) { closeList(); out.push(`<p class="quote">${inline(m[1])}</p>`); }
    else if (/^(-{3,}|\*{3,})$/.test(l)) { closeList(); out.push('<hr>'); }
    else if (!l.trim()) closeList();
    else { closeList(); out.push(`<p>${inline(l)}</p>`); }
  }
  closeList();
  return out.join('') || '<p><br></p>';
}
async function pasteFromClipboard() {
  restoreSel();
  try {
    if (navigator.clipboard && navigator.clipboard.read) {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        const img = it.types.find(t => t.startsWith('image/'));
        if (img) { const blob = await it.getType(img); insertImageFile(new File([blob], 'pasted', { type: img })); return; }
        if (it.types.includes('text/html')) { const h = await (await it.getType('text/html')).text(); restoreSel(); docCmd(() => exec('insertHTML', sanitize(h)))(); return; }
        if (it.types.includes('text/plain')) { const t = await (await it.getType('text/plain')).text(); restoreSel(); docCmd(() => insertPlain(t))(); return; }
      }
    }
    throw new Error('no clipboard');
  } catch (e) { toast(`Press ${MOD}V to paste`); }
}
function insertPlain(t) { if (/\n/.test(t)) exec('insertHTML', textToHtml(t)); else exec('insertText', t); }

/* ---------- format painter ---------- */
function painterPick() {
  if (E.painter) { E.painter = null; editorEl.classList.remove('painting'); setOn('painter', false); return; }
  restoreSel(); const el = selStartEl(); if (!el) return;
  const cs = getComputedStyle(el);
  let bg = ''; for (let n = el; n && n !== docEl; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') { bg = b; break; } }
  E.painter = { bold: qState('bold'), italic: qState('italic'), underline: qState('underline'), strike: qState('strikeThrough'), font: cleanFont(cs.fontFamily), size: parseFloat(cs.fontSize) * 0.75, color: cs.color, bg };
  editorEl.classList.add('painting'); setOn('painter', true);
  toast('Now select the text you want to format');
}
function painterApply() {
  const p = E.painter; E.painter = null; editorEl.classList.remove('painting'); setOn('painter', false);
  docCmd(() => {
    exec('styleWithCSS', true); exec('removeFormat');
    if (p.bold) exec('bold'); if (p.italic) exec('italic'); if (p.underline) exec('underline'); if (p.strike) exec('strikeThrough');
    exec('fontName', p.font); applyFontSize(p.size); exec('foreColor', p.color); if (p.bg) exec('hiliteColor', p.bg);
  })();
}

/* ---------- comments ---------- */
function addComment() {
  if (!E.id) return;
  restoreSel(); let r = getRange(); if (!r) return;
  if (r.collapsed) { const s = getSelection(); try { s.modify('move', 'backward', 'word'); s.modify('extend', 'forward', 'word'); } catch (e) { /* ignore */ } r = getRange(); }
  if (!r || r.collapsed || !String(r).trim()) { toast('Select the text you want to comment on'); return; }
  hist.flush(); resetPushes();
  const id = uid();
  const first = wrapRange(r, () => { const s = document.createElement('span'); s.className = 'cmt'; s.dataset.cid = id; return s; });
  if (!first) { toast('Select the text you want to comment on'); return; }
  E.body.comments.push({ id, text: '', author: userName(), ts: Date.now(), resolved: false });
  showCmtPane(true); renderComments(id);
  afterChange({ noHist: true }); hist.commit();
  setTimeout(() => { const ta = $(`.cmt-card[data-cid="${id}"] .cmt-text`); if (ta) ta.focus(); }, 30);
}
function cmtSpans(id) { return [...docEl.querySelectorAll(`span.cmt[data-cid="${CSS.escape(id)}"]`)]; }
let activeCmt = null;
function renderComments(focusId) {
  if (!E.id) return;
  const list = $('#cmtList'); const order = [...docEl.querySelectorAll('span.cmt')].map(s => s.dataset.cid);
  const pos = id => { const i = order.indexOf(id); return i < 0 ? 1e9 : i; };
  const cs = [...E.body.comments].sort((a, b) => pos(a.id) - pos(b.id));
  if (focusId) activeCmt = focusId;
  list.innerHTML = cs.length ? cs.map(c => {
    const quote = cmtSpans(c.id).map(s => s.textContent).join('').trim();
    return `<div class="cmt-card ${c.id === activeCmt ? 'active' : ''} ${c.resolved ? 'resolved' : ''}" data-cid="${esc(c.id)}">
      <div class="cmt-meta"><span class="avatar sm">${esc(initials(c.author))}</span>${esc(c.author)}<small>${esc(relTime(c.ts))}</small></div>
      <div class="cmt-quote" title="Show in document">${quote ? esc(quote.slice(0, 160)) : '<i>The text for this comment was removed</i>'}</div>
      <textarea class="cmt-text" placeholder="Type your comment" aria-label="Comment">${esc(c.text)}</textarea>
      <div class="cmt-actions"><button class="rb lbl" data-c="resolve">${ic(c.resolved ? 'refresh-cw' : 'check')}${c.resolved ? 'Reopen' : 'Resolve'}</button><button class="rb lbl" data-c="delete">${ic('trash-2')}Delete</button></div></div>`;
  }).join('') : '<div class="side-empty">No comments yet. Select some text and choose New Comment.</div>';
  docEl.querySelectorAll('span.cmt').forEach(s => { const c = E.body.comments.find(x => x.id === s.dataset.cid); s.classList.toggle('resolved', !!(c && c.resolved)); s.classList.toggle('active', s.dataset.cid === activeCmt); });
}
let cmtRenderTimer = null;
function scheduleCmtRender() { clearTimeout(cmtRenderTimer); cmtRenderTimer = setTimeout(() => { if (document.activeElement && document.activeElement.classList.contains('cmt-text')) return; renderComments(); }, 400); }
function showCmtPane(on) { const p = $('#cmtPane'); p.hidden = !(on ?? p.hidden); setOn('cmt-pane', !p.hidden); if (!p.hidden) renderComments(); }
function deleteComment(id) {
  if (!id) { toast('Click a comment first'); return; }
  hist.flush();
  cmtSpans(id).forEach(s => s.replaceWith(...s.childNodes));
  E.body.comments = E.body.comments.filter(c => c.id !== id);
  if (activeCmt === id) activeCmt = null;
  renderComments(); afterChange({ noHist: true }); hist.commit();
}
function focusComment(id, scroll = true) {
  activeCmt = id; renderComments();
  const s = cmtSpans(id)[0];
  if (s && scroll) { s.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
function stepComment(dir) {
  const order = [...new Set([...docEl.querySelectorAll('span.cmt')].map(s => s.dataset.cid))];
  if (!order.length) { toast('There are no comments in this document'); return; }
  showCmtPane(true);
  let i = order.indexOf(activeCmt); i = i < 0 ? (dir > 0 ? 0 : order.length - 1) : (i + dir + order.length) % order.length;
  focusComment(order[i]);
}
$('#cmtList').addEventListener('input', e => {
  const ta = e.target.closest('.cmt-text'); if (!ta) return;
  const c = E.body.comments.find(x => x.id === ta.closest('.cmt-card').dataset.cid); if (c) { c.text = ta.value; scheduleSave(); }
});
$('#cmtList').addEventListener('click', e => {
  const card = e.target.closest('.cmt-card'); if (!card) return;
  const id = card.dataset.cid, b = e.target.closest('[data-c]');
  if (b && b.dataset.c === 'delete') { deleteComment(id); return; }
  if (b && b.dataset.c === 'resolve') { const c = E.body.comments.find(x => x.id === id); if (c) { c.resolved = !c.resolved; renderComments(); scheduleSave(); } return; }
  if (e.target.closest('.cmt-quote')) { focusComment(id); return; }
  if (activeCmt !== id) { activeCmt = id; $$('.cmt-card').forEach(x => x.classList.toggle('active', x.dataset.cid === id)); docEl.querySelectorAll('span.cmt').forEach(s => s.classList.toggle('active', s.dataset.cid === id)); }
});

/* ---------- navigation pane ---------- */
function renderNav() {
  if (!E.id) return;
  const hs = [...docEl.querySelectorAll('h1,h2,h3')].filter(h => !h.closest('.toc'));
  const seen = new Set();
  hs.forEach(h => { if (!h.dataset.hid || seen.has(h.dataset.hid)) h.dataset.hid = uid(); seen.add(h.dataset.hid); });
  $('#navList').innerHTML = hs.length ? hs.map(h => `<button class="nav-item l${h.tagName[1]}" data-hid="${h.dataset.hid}">${esc(h.textContent.trim() || 'Untitled heading')}</button>`).join('')
    : '<div class="side-empty">Your headings will show up here. Give a line the Heading 1, 2 or 3 style on the Home tab.</div>';
}
function toggleNav() { const p = $('#navPane'); p.hidden = !p.hidden; setOn('nav', !p.hidden); if (!p.hidden) renderNav(); requestAnimationFrame(() => { if (E.zoomMode === 'width') setZoom(fitWidth(), 'width'); else autoZoomIfNeeded(); schedulePaginate(); }); }
$('#navList').addEventListener('mousedown', e => e.preventDefault());
$('#navList').addEventListener('click', e => { const b = e.target.closest('.nav-item'); if (b) goToHeading(b.dataset.hid); });

/* ---------- find & replace ---------- */
const F = { open: false, matches: [], cur: -1, timer: null };
const findBar = $('#findBar'), findInput = $('#findInput'), replaceInput = $('#replaceInput');
function openFind(replace) {
  if (!E.id) return;
  F.open = true; findBar.hidden = false; $('#replaceRow').hidden = !replace; setOn('find', true);
  const sel = selInDoc() ? String(getSelection()) : '';
  if (sel && sel.length < 80 && !/\n/.test(sel)) findInput.value = sel;
  (replace && findInput.value ? replaceInput : findInput).focus(); findInput.select();
  runFind();
}
function closeFind() {
  if (!F.open) return;
  F.open = false; findBar.hidden = true; setOn('find', false);
  if (window.CSS && CSS.highlights) { CSS.highlights.delete('find'); CSS.highlights.delete('findcur'); }
  const r = F.matches[F.cur]; F.matches = []; F.cur = -1;
  if (r && docEl.contains(r.startContainer)) { docEl.focus({ preventScroll: true }); setRange(r); } else restoreSel();
}
function textMap() {
  const map = []; let str = '', lastB = null;
  const w = document.createTreeWalker(docEl, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    if (n.parentElement.closest('.toc')) continue;
    const b = closestBlock(n) || n.parentElement;
    if (lastB && b !== lastB) str += '\n';
    lastB = b; map.push({ n, s: str.length }); str += n.data;
  }
  return { str, map };
}
function locate(map, idx, isEnd) {
  for (let k = map.length - 1; k >= 0; k--) { const m = map[k], len = m.n.data.length; if (isEnd ? (idx > m.s && idx <= m.s + len) : (idx >= m.s && idx < m.s + len)) return [m.n, idx - m.s]; }
  return null;
}
function runFind(keep) {
  const q = findInput.value; F.matches = [];
  if (q) {
    const { str, map } = textMap(); const cs = $('#findCase').checked;
    const hay = cs ? str : str.toLowerCase(), needle = cs ? q : q.toLowerCase();
    let i = 0;
    while ((i = hay.indexOf(needle, i)) > -1) {
      const a = locate(map, i, false), b = locate(map, i + needle.length, true);
      if (a && b) { const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]); F.matches.push(r); }
      i += needle.length;
    }
  }
  if (!F.matches.length) F.cur = -1;
  else if (keep) F.cur = clamp(F.cur, 0, F.matches.length - 1);
  else {
    const sr = E.savedRange; F.cur = 0;
    if (sr) { const k = F.matches.findIndex(m => m.compareBoundaryPoints(Range.START_TO_START, sr) >= 0); F.cur = k < 0 ? 0 : k; }
  }
  paintFind(!keep);
}
function paintFind(scroll = true) {
  $('#findCount').textContent = findInput.value ? (F.matches.length ? `${F.cur + 1} of ${F.matches.length}` : 'No results') : '';
  if (window.CSS && CSS.highlights && window.Highlight) {
    CSS.highlights.set('find', new Highlight(...F.matches));
    if (F.cur >= 0) CSS.highlights.set('findcur', new Highlight(F.matches[F.cur])); else CSS.highlights.delete('findcur');
  }
  const r = F.matches[F.cur];
  if (r && scroll) {
    const rect = r.getBoundingClientRect(), cr = canvasEl.getBoundingClientRect();
    if (rect.top < cr.top + 60 || rect.bottom > cr.bottom - 30) canvasEl.scrollBy({ top: rect.top - cr.top - cr.height / 3, behavior: 'smooth' });
  }
}
function scheduleFind() { clearTimeout(F.timer); F.timer = setTimeout(() => runFind(true), 200); }
function findStep(d) { if (!F.matches.length) return; F.cur = (F.cur + d + F.matches.length) % F.matches.length; paintFind(); }
function replaceRange(r, text) {
  if (r.startContainer === r.endContainer && r.startContainer.nodeType === 3) r.startContainer.replaceData(r.startOffset, r.endOffset - r.startOffset, text);
  else { r.deleteContents(); if (text) r.insertNode(document.createTextNode(text)); }
}
function replaceOne() {
  if (F.cur < 0) return;
  hist.flush(); replaceRange(F.matches[F.cur], replaceInput.value);
  afterChange({ noHist: true }); hist.commit(); runFind(true);
}
function replaceAll() {
  if (!F.matches.length) return;
  hist.flush(); const n = F.matches.length;
  for (let k = n - 1; k >= 0; k--) replaceRange(F.matches[k], replaceInput.value);
  afterChange({ noHist: true }); hist.commit(); runFind(true);
  toast(`Replaced ${n} ${n === 1 ? 'match' : 'matches'}`);
}
findInput.addEventListener('input', () => runFind(false));
findInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') { e.preventDefault(); closeFind(); } });
replaceInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); replaceOne(); } if (e.key === 'Escape') { e.preventDefault(); closeFind(); } });
$('#findCase').addEventListener('change', () => runFind(false));
$('#findPrev').addEventListener('click', () => findStep(-1));
$('#findNext').addEventListener('click', () => findStep(1));
$('#findClose').addEventListener('click', closeFind);
$('#findToggle').addEventListener('click', () => { const rr = $('#replaceRow'); rr.hidden = !rr.hidden; (rr.hidden ? findInput : replaceInput).focus(); });
$('#replaceOne').addEventListener('click', replaceOne);
$('#replaceAll').addEventListener('click', replaceAll);

/* ---------- drawing ---------- */
const SVGNS = 'http://www.w3.org/2000/svg';
function strokeEl(s, i) {
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', s.d); p.setAttribute('stroke', s.c); p.setAttribute('stroke-width', s.w); p.setAttribute('fill', 'none');
  p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  if (s.t === 'hl') { p.setAttribute('stroke-opacity', '0.4'); p.setAttribute('class', 'hl'); p.setAttribute('stroke-linecap', 'butt'); }
  if (i != null) p.dataset.i = i;
  return p;
}
function renderInk() { inkEl.replaceChildren(...(E.body ? E.body.ink : []).map((s, i) => strokeEl(s, i))); }
function setTool(t) {
  E.tool = t;
  editorEl.classList.toggle('drawing', t !== 'select'); editorEl.classList.toggle('erasing', t === 'eraser');
  $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  renderDrawControls();
}
function renderDrawControls() {
  const color = E.tool === 'hl' ? E.hlColor : E.inkColor;
  $('#swatches').innerHTML = INK_COLORS.map(c => `<button class="swatch ${c === color ? 'on' : ''}" data-ink="${c}" style="background:${c}" title="${c}" aria-label="Color ${c}"></button>`).join('');
  $('#thicks').innerHTML = THICKS.map(w => `<button class="thick ${w === E.inkW ? 'on' : ''}" data-thick="${w}" title="${w === 2 ? 'Thin' : w === 4 ? 'Medium' : 'Thick'}" aria-label="${w === 2 ? 'Thin' : w === 4 ? 'Medium' : 'Thick'}"><i style="width:${w + 3}px;height:${w + 3}px"></i></button>`).join('');
}
const r1 = v => Math.round(v * 10) / 10;
function inkPoint(e) { const r = pagesEl.getBoundingClientRect(); const z = r.width / parseFloat(pagesEl.style.width); return [r1((e.clientX - r.left) / z), r1((e.clientY - r.top) / z)]; }
function smoothPath(p) {
  if (p.length < 3) { const a = p[0], b = p[p.length - 1]; return `M${a[0]} ${a[1]} L${b[0] + (p.length === 1 ? 0.1 : 0)} ${b[1]}`; }
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) d += ` Q${p[i][0]} ${p[i][1]} ${r1((p[i][0] + p[i + 1][0]) / 2)} ${r1((p[i][1] + p[i + 1][1]) / 2)}`;
  const l = p[p.length - 1]; return d + ` L${l[0]} ${l[1]}`;
}
let stroke = null, strokeNode = null, erasing = false;
function eraseAt(e) {
  const hits = new Set();
  for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) for (const el of document.elementsFromPoint(e.clientX + dx, e.clientY + dy)) if (el.tagName === 'path' && inkEl.contains(el)) hits.add(+el.dataset.i);
  if (!hits.size) return;
  E.body.ink = E.body.ink.filter((s, i) => !hits.has(i)); renderInk(); E.inkDirty = true;
}
inkEl.addEventListener('pointerdown', e => {
  if (E.tool === 'select' || !E.id) return;
  e.preventDefault(); inkEl.setPointerCapture(e.pointerId); hist.flush();
  if (E.tool === 'eraser') { erasing = true; eraseAt(e); return; }
  const hl = E.tool === 'hl';
  stroke = { t: hl ? 'hl' : 'pen', c: hl ? E.hlColor : E.inkColor, w: hl ? E.inkW * 3 + 8 : E.inkW, pts: [inkPoint(e)] };
  strokeNode = strokeEl({ t: stroke.t, c: stroke.c, w: stroke.w, d: smoothPath(stroke.pts) });
  inkEl.appendChild(strokeNode);
});
inkEl.addEventListener('pointermove', e => {
  if (stroke) { const p = inkPoint(e), l = stroke.pts[stroke.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.2) { stroke.pts.push(p); strokeNode.setAttribute('d', smoothPath(stroke.pts)); } }
  else if (erasing) eraseAt(e);
});
function endStroke() {
  if (stroke) { E.body.ink.push({ t: stroke.t, c: stroke.c, w: stroke.w, d: smoothPath(stroke.pts) }); stroke = null; strokeNode = null; renderInk(); hist.commit(); scheduleSave(); }
  if (erasing) { erasing = false; if (E.inkDirty) { E.inkDirty = false; hist.commit(); scheduleSave(); } }
}
inkEl.addEventListener('pointerup', endStroke);
inkEl.addEventListener('pointercancel', endStroke);
const validInk = arr => (Array.isArray(arr) ? arr : []).filter(s => s && /^#[0-9a-f]{3,8}$/i.test(s.c) && /^[MLQ0-9.\s-]+$/.test(s.d) && +s.w > 0 && +s.w < 80).map(s => ({ t: s.t === 'hl' ? 'hl' : 'pen', c: s.c, w: +s.w, d: s.d }));

/* ---------- read aloud, spelling, word count ---------- */
function stopRead() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ } setOn('read', false); }
function toggleRead() {
  if (!('speechSynthesis' in window)) { toast('Read Aloud isn’t available here'); return; }
  if (speechSynthesis.speaking) { stopRead(); return; }
  const sel = selInDoc() ? String(getSelection()).trim() : '';
  const text = (sel || docEl.innerText || '').trim(); if (!text) return;
  const u = new SpeechSynthesisUtterance(text); u.onend = u.onerror = () => setOn('read', false);
  speechSynthesis.speak(u); setOn('read', true);
  toast(sel ? 'Reading your selection' : 'Reading the document. Click Read Aloud again to stop.');
}
function toggleSpell() { E.spell = !E.spell; docEl.spellcheck = E.spell; setOn('spell', E.spell); docEl.blur(); restoreSel(); toast(E.spell ? 'Spelling check is on' : 'Spelling check is off'); }
/* ---------- AutoCorrect ----------
   When you finish a word (space, punctuation, Tab or Enter) and it isn't a word, autocorrect.js picks the one you most
   likely meant, the way a phone keyboard does. The new word gets a green wavy line so you can check it. Right-click it
   to see what you typed (choosing that puts it back and AutoCorrect leaves that word alone from then on), other words
   it could be, or Accept, which takes the line away. Undo right after puts back what you typed. The line is only on
   screen: Word files, PDFs, pictures and printing never show it. */
const acOn = () => prefs.autocorrect !== false;
const AC_SKIP_IN = 'a, code, pre, .toc, [contenteditable="false"], span[data-ac], sup.fn';
let acNative = null;   // the desktop app's own spelling check, when it works: words you added to its dictionary stay
function acNativeKnows(w) {
  const sp = DESK && DESK.spell; if (!sp) return false;
  try {
    if (acNative === null) acNative = sp.misspelled('qzxwvtk') === true && sp.misspelled('house') === false;
    return acNative && sp.misspelled(w) === false;
  } catch (e) { return false; }
}
function acStart() { if (acOn() && !AutoCorrect.ready) AutoCorrect.load(); }
const acMarks = () => [...docEl.querySelectorAll('span[data-ac]')];
/* A marked word you changed yourself is yours: it loses the line. (Enter at the end of one can leave an empty copy.) */
function acTidy() {
  for (const s of acMarks()) {
    if (!s.textContent) s.remove();
    else if (s.textContent !== s.dataset.acw) s.replaceWith(...s.childNodes);
  }
}
// the character before a text node, in the same paragraph
function acCharBefore(node) {
  const b = closestBlock(node); if (!b) return '';
  const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); w.currentNode = node;
  let t; while ((t = w.previousNode())) if (t.data.length) return t.data[t.data.length - 1];
  return '';
}
// the word that ends at `end` in a text node
function acWordAt(node, end) {
  const d = node.data; let s = end;
  while (s > 0 && /[A-Za-z'’]/.test(d[s - 1])) s--;
  while (s < end && /['’‘]/.test(d[s])) s++;
  if (s >= end) return null;
  const prev = s > 0 ? d[s - 1] : acCharBefore(node);
  if (prev && /[A-Za-z0-9_@#\/\\.:&=+%$*~^|<>]/.test(prev)) return null;   // part of a web address, email, number, or another piece of formatting
  return { s, e: end, word: d.slice(s, end) };
}
function acFix(node, w) {
  const el = node.parentElement;
  if (!el || !docEl.contains(el) || el.closest(AC_SKIP_IN)) return null;
  const word = w.word, low = word.toLowerCase().replace(/’/g, "'");
  if ((prefs.acSkip || []).includes(low)) return null;
  const block = closestBlock(node) || el, pre = document.createRange();
  pre.setStart(block, 0); pre.setEnd(node, w.s);
  const before = pre.toString().replace(/[\s "“”‘’'(\[]+$/, '');
  const all = docEl.textContent;
  const curly = (all.match(/’/g) || []).length, straight = (all.match(/'/g) || []).length;
  const res = AutoCorrect.correct(word, { sentenceStart: !before || /[.!?…]$/.test(before), apos: curly > straight ? '’' : "'" });
  if (!res || res.word === word) return null;
  if (res.kind === 'guess') {
    if (acNativeKnows(word)) return null;
    // a word you've used a few times in this document is one you mean
    const re = new RegExp(`(^|[^A-Za-z'’])${word.replace(/[’']/g, "['’]")}(?![A-Za-z'’])`, 'g');
    if ((all.match(re) || []).length >= 3) return null;
  }
  hist.commit();   // Undo goes back to what you typed
  const after = node.splitText(w.e), mid = node.splitText(w.s);
  const span = document.createElement('span');
  span.dataset.ac = word; span.dataset.acw = res.word; span.textContent = res.word;
  mid.replaceWith(span);
  if (!node.data) node.remove();
  return { span, after };
}
const AC_END = /[\s ,.;:!?)\]}"”]$/;
/* Runs after each change you type. True when a word was changed. */
function acAfterInput(e) {
  if (docEl.querySelector('span[data-ac]')) acTidy();
  if (!acOn() || !AutoCorrect.ready || E.composing || e.isComposing) return false;
  if (clearPageSpacers()) schedulePaginate();
  const r = getRange(); if (!r || !r.collapsed || !docEl.contains(r.startContainer)) return false;
  if (e.inputType === 'insertText' && e.data && AC_END.test(e.data)) {
    const n = r.startContainer, off = r.startOffset, k = off - e.data.length;
    if (n.nodeType !== 3 || k < 1) return false;
    const w = acWordAt(n, k); if (!w) return false;
    if (/^[.:]$/.test(e.data) && w.word.length < 2) return false;   // initials and "i.e."
    const done = acFix(n, w); if (!done) return false;
    placeCaret(done.after, off - w.e);
    return true;
  }
  if (e.inputType === 'insertParagraph') {
    // the word you finished before pressing Enter, now at the end of the paragraph above
    const nb = closestBlock(r.startContainer), pb = nb && nb.previousElementSibling;
    if (!pb || !pb.matches(BLOCK_SEL) || /^[A-Za-z'’]/.test(nb.textContent)) return false;   // not when Enter split a word
    const tw = document.createTreeWalker(pb, NodeFilter.SHOW_TEXT); let last = null, t;
    while ((t = tw.nextNode())) if (t.data.length && !t.parentElement.closest('[data-pgsp]')) last = t;
    if (!last || closestBlock(last) !== pb) return false;
    const w = acWordAt(last, last.data.length); if (!w) return false;
    return !!acFix(last, w);
  }
  return false;
}
function acAccept(list) {
  docCmd(() => { for (const s of list) if (s.isConnected) s.replaceWith(...s.childNodes); })();
}
function acReplace(s, word, learn) {
  if (!s.isConnected) return;
  docCmd(() => {
    const t = document.createTextNode(word);
    s.replaceWith(t); placeCaret(t, word.length);
  })();
  if (learn) {
    const low = word.toLowerCase().replace(/’/g, "'");
    prefs.acSkip = [...new Set([...(prefs.acSkip || []), low])].slice(-500); savePrefs();
    toast(`AutoCorrect won’t change “${word}” again.`);
  }
}
function acMenu(s) {
  const typed = s.dataset.ac || '', now = s.textContent;
  const alts = AutoCorrect.ready ? AutoCorrect.suggest(typed, now, 4, now.includes('’') ? '’' : "'") : [];
  const n = acMarks().length;
  const items = [
    { head: 'AutoCorrect changed this word' },
    { label: 'Accept', icon: 'check', note: `Keep “${now}”`, act: () => acAccept([s]) },
    { label: typed, icon: 'undo-2', note: 'What you typed', act: () => acReplace(s, typed, true) },
  ];
  if (alts.length) { items.push({ sep: true }, { head: 'Other words it could be' }); for (const a of alts) items.push({ label: a, act: () => acReplace(s, a, false) }); }
  if (n > 1) items.push({ sep: true }, { label: `Accept All Changes (${n})`, icon: 'check-check', act: () => acAccept(acMarks()) });
  items.push({ sep: true }, { label: 'AutoCorrect Settings…', icon: 'settings', act: () => settingsDialog() });
  // the menu opens under the word (or above it near the bottom of the window)
  const anchor = { classList: { add() {}, remove() {} }, contains: () => false, getBoundingClientRect: () => s.getBoundingClientRect() };
  openMenu(anchor, items, { force: true });
}
docEl.addEventListener('contextmenu', e => {
  const s = e.target.closest && e.target.closest('span[data-ac]');
  if (!s || !docEl.contains(s)) return;
  e.preventDefault();
  acMenu(s);
});
function toggleAutoCorrect(on = !acOn()) {
  prefs.autocorrect = !!on; savePrefs(); setOn('autocorrect', on);
  if (on) acStart();
  toast(on ? 'AutoCorrect is on. Words it fixes get a green line; right-click one to see what you typed.' : 'AutoCorrect is off', on ? 4500 : 2600);
}

function wordCountDialog() {
  if (!E.id) return;
  const t = docEl.innerText || '';
  const paras = [...docEl.querySelectorAll('p,h1,h2,h3,h4,li')].filter(p => p.textContent.trim() && !p.closest('.toc')).length;
  const nf = n => n.toLocaleString();
  openModal(`<h3>Word count</h3><p class="sub">${esc(E.meta.title)}</p><div class="stats">
    <span>Pages</span><b>${nf(E.pages)}</b><span>Words</span><b>${nf(countWords(t))}</b>
    <span>Characters (no spaces)</span><b>${nf(t.replace(/\s/g, '').length)}</b><span>Characters (with spaces)</span><b>${nf(t.replace(/\n/g, '').length)}</b>
    <span>Paragraphs</span><b>${nf(paras)}</b></div>
    <div class="modal-actions"><button class="btn btn-primary" data-m="cancel">Close</button></div>`, { onClose: () => restoreSel() });
}

/* ---------- import & export ---------- */
let mammothP = null;
function loadMammoth() {
  if (window.mammoth) return Promise.resolve(window.mammoth);
  if (!mammothP) mammothP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = DESK ? 'vendor/mammoth.browser.min.js' : 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js'; s.onload = () => window.mammoth ? res(window.mammoth) : rej(new Error('missing')); s.onerror = () => { mammothP = null; rej(new Error('load')); }; document.head.appendChild(s); });
  return mammothP;
}
async function importFiles(files) {
  let lastId = null;
  for (const f of files) { const id = await importFile(f); if (id) lastId = id; }
  if (lastId) openDoc(lastId);
}
async function importFile(file) {
  const name = file.name.replace(/\.[^.]+$/, '') || 'Untitled';
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  let html = '', extra = {}, loc = 'Opened from ' + file.name;
  try {
    if (ext === 'docx') {
      toast('Opening ' + file.name + '…', 6000);
      const d = await docxToDoc(await file.arrayBuffer());
      html = d.html; extra = { ink: d.ink, comments: d.comments, settings: d.settings };
    } else if (ext === 'html' || ext === 'htm') {
      const d = new DOMParser().parseFromString(await file.text(), 'text/html'); html = sanitize(d.body ? d.body.innerHTML : '');
    } else if (ext === 'md' || ext === 'markdown') html = mdToHtml(await file.text());
    else if (ext === 'txt') html = textToHtml(await file.text());
    else if (ext === 'ohdoc') {
      const j = JSON.parse(await file.text());
      html = sanitize(String(j.html || ''), true);
      extra = { ink: validInk(j.ink), comments: validComments(j.comments), settings: validSettings(j.settings || {}) };
      if (j.title) loc = 'Opened from ' + file.name;
    } else if (ext === 'doc') { toast('Old .doc files can’t be opened yet. Save it as .docx in Word first.', 4500); return null; }
    else { toast('Oholio Docs opens .docx, .html, .txt, .md and .ohdoc files', 4000); return null; }
  } catch (err) {
    toast(ext === 'docx' && /load|missing/.test(err.message) ? (DESK ? 'Couldn’t start the Word reader. Try again.' : 'Couldn’t load the Word reader. Check your internet connection.') : 'Couldn’t open ' + file.name, 4000);
    return null;
  }
  return createDoc(name, html || '<p><br></p>', loc, extra);
}
const safeName = t => (String(t).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() || 'Document');
let downloadsNS = null;
(async () => { try { if (window.claude && typeof window.claude.use === 'function') downloadsNS = await window.claude.use('downloads'); } catch (e) { downloadsNS = null; } })();
async function download(name, mime, data) {
  if (DESK) {
    const ext = (name.split('.').pop() || 'txt').toLowerCase();
    const p = await askSavePath(stripExt(name), ext, 'Save As'); if (!p) return;
    const bytes = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(String(data));
    const r = await DESK.writeFile(p, bytes);
    toast(r && r.ok ? 'Saved ' + baseName(p) : 'Couldn’t save the file. ' + (r && r.error || ''), 5000);
    return;
  }
  if (downloadsNS) {
    try { await downloadsNS.save({ filename: name, data: data instanceof Blob ? data : new Blob([data], { type: mime }) }); toast('Saved ' + name); }
    catch (e) { const c = e && e.code; if (c === 'declined') return; toast(c === 'rate_limited' ? 'One moment, then try again' : c === 'rejected_extension' ? 'That file type can’t be saved here' : 'Couldn’t save the file', 3500); }
    return;
  }
  if (inFrame) toast('Downloads are blocked in this preview. They work in the desktop app.', 4000);
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: mime })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    if (!inFrame && !DESK) toast('Saved ' + name);
  } catch (e) { toast('Couldn’t save the file'); }
}
const DOC_CSS = `@counter-style decimal-paren{system:extends decimal;suffix:") "}ol ol{list-style-type:lower-alpha}ol ol ol{list-style-type:lower-roman}body{font-family:'Times New Roman',serif;font-size:12pt;line-height:1.15;color:#1b1c22}p{margin:0 0 8pt}h1,h2,h3{color:#2b37b8;font-weight:bold}h1{font-size:18pt;margin:16pt 0 6pt}h2{font-size:14pt;margin:12pt 0 4pt}h3{font-size:12pt;margin:10pt 0 4pt}p.title{font-size:28pt;margin:0 0 4pt}p.subtitle{font-size:14pt;color:#5d6070;margin:0 0 14pt}p.nospace{margin:0}p.quote{font-style:italic;color:#5d6070;border-left:3px solid #9bb1ff;padding-left:14px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #c9ccd6;padding:5px 8px;vertical-align:top;text-align:left}th{background:#f1f3ff}a{color:#3f4ff0}.toc-row{display:block;color:#1b1c22;text-decoration:none}.toc-n{float:right}.toc-title{font-size:16pt;color:#2b37b8}.endnotes{font-size:10pt;border-top:1px solid #ccc;margin-top:18pt;padding-top:8pt}`;
let jszipP = null;
function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  if (!jszipP) jszipP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = DESK ? 'vendor/jszip.min.js' : 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = () => window.JSZip ? res(window.JSZip) : rej(new Error('missing')); s.onerror = () => { jszipP = null; rej(new Error('load')); }; document.head.appendChild(s); });
  return jszipP;
}
/* ---------- Word (.docx) writer: turns the page into real WordprocessingML ---------- */
const XE = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const colorCx = document.createElement('canvas').getContext('2d');
function hexColor(v) {
  if (!v || /transparent/i.test(v)) return null;
  colorCx.fillStyle = '#010203'; colorCx.fillStyle = v; const f = colorCx.fillStyle;
  if (f === '#010203') return null;
  if (f[0] === '#') return f.slice(1).toUpperCase();
  const m = f.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
  if (!m || (m[4] != null && +m[4] < 0.1)) return null;
  return [m[1], m[2], m[3]].map(x => (Math.round(+x)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
const toPt = v => { const n = parseFloat(v); if (isNaN(n)) return null; if (/pt$/.test(v)) return n; if (/px$/.test(v)) return n * 0.75; if (/in$/.test(v)) return n * 72; return null; };
const pxOf = v => { const n = parseFloat(v); if (isNaN(n)) return 0; if (/pt$/.test(v)) return n / 0.75; if (/in$/.test(v)) return n * 96; return /px$/.test(v) ? n : 0; };
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const BRNODE = document.createElement('br');
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W_NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
  + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="2B37B8"/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="2B37B8"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="2B37B8"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="80" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="56"/><w:szCs w:val="56"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="280"/></w:pPr><w:rPr><w:color w:val="5D6070"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="9BB1FF"/></w:pBdr><w:spacing w:before="200" w:after="200"/><w:ind w:left="200"/></w:pPr><w:rPr><w:i/><w:iCs/><w:color w:val="5D6070"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="NoSpacing"><w:name w:val="No Spacing"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="40"/><w:contextualSpacing/></w:pPr></w:style>'
  + '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="3F4FF0"/><w:u w:val="single"/></w:rPr></w:style>'
  + '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="C9CCD6"/><w:left w:val="single" w:sz="4" w:space="0" w:color="C9CCD6"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="C9CCD6"/><w:right w:val="single" w:sz="4" w:space="0" w:color="C9CCD6"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="C9CCD6"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="C9CCD6"/></w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="115" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="115" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
function docxParts(root, imgSizes, contentPx) {
  const rels = [], media = [], nums = [], absKeys = [];
  const contentTw = Math.round(contentPx * 15);
  let docPr = 0;
  const addRel = (type, target, ext) => { const id = 'rId' + (100 + rels.length + 1); rels.push({ id, type, target, ext }); return id; };
  const newNum = (ordered, fmt, lvl, start) => { const key = (ordered ? 'o:' : 'u:') + fmt; let a = absKeys.indexOf(key); if (a < 0) { absKeys.push(key); a = absKeys.length - 1; } nums.push({ id: nums.length + 1, abs: a, ordered, lvl, start: start || 1 }); return nums.length; };
  const fmtFrom = (el, f) => {
    const g = { ...f }, t = el.tagName;
    if (t === 'B' || t === 'STRONG') g.b = true; if (t === 'I' || t === 'EM') g.i = true; if (t === 'U' || t === 'INS') g.u = true;
    if (t === 'S' || t === 'STRIKE' || t === 'DEL') g.s = true; if (t === 'SUB') g.va = 'subscript'; if (t === 'SUP') g.va = 'superscript'; if (t === 'CODE') g.font = 'Courier New';
    const st = el.style; if (!st) return g;
    const fw = st.fontWeight; if (fw === 'bold' || +fw >= 600) g.b = true; else if (fw === 'normal' || (+fw && +fw < 600)) g.b = false;
    if (st.fontStyle === 'italic') g.i = true; else if (st.fontStyle === 'normal') g.i = false;
    const td = st.textDecorationLine || st.textDecoration; if (td) { if (/underline/.test(td)) g.u = true; if (/line-through/.test(td)) g.s = true; if (td === 'none') { g.u = false; g.s = false; } }
    if (st.color) { const c = hexColor(st.color); if (c) g.color = c; }
    if (st.backgroundColor) g.shd = hexColor(st.backgroundColor);
    const pt = toPt(st.fontSize); if (pt) g.sz = pt;
    if (st.fontFamily) g.font = cleanFont(st.fontFamily);
    if (st.verticalAlign === 'super') g.va = 'superscript'; if (st.verticalAlign === 'sub') g.va = 'subscript';
    return g;
  };
  const rPr = f => {
    let x = '';
    if (f.link) x += '<w:rStyle w:val="Hyperlink"/>';
    if (f.font) x += `<w:rFonts w:ascii="${XE(f.font)}" w:hAnsi="${XE(f.font)}" w:cs="${XE(f.font)}"/>`;
    if (f.b) x += '<w:b/><w:bCs/>'; if (f.i) x += '<w:i/><w:iCs/>'; if (f.s) x += '<w:strike/>';
    if (f.color) x += `<w:color w:val="${f.color}"/>`;
    if (f.sz) x += `<w:sz w:val="${Math.round(f.sz * 2)}"/><w:szCs w:val="${Math.round(f.sz * 2)}"/>`;
    if (f.u) x += '<w:u w:val="single"/>';
    if (f.shd) x += `<w:shd w:val="clear" w:color="auto" w:fill="${f.shd}"/>`;
    if (f.va) x += `<w:vertAlign w:val="${f.va}"/>`;
    return x ? `<w:rPr>${x}</w:rPr>` : '';
  };
  const textRuns = (text, f) => { if (!text) return ''; const pr = rPr(f); return text.replace(/​/g, '').split(/(\t|\n)/).map(p => p === '\t' ? `<w:r>${pr}<w:tab/></w:r>` : p === '\n' ? `<w:r>${pr}<w:br/></w:r>` : p ? `<w:r>${pr}<w:t xml:space="preserve">${XE(p)}</w:t></w:r>` : '').join(''); };
  const trailingBr = c => { let n = c.nextSibling; while (n && n.nodeType === 3 && !n.data) n = n.nextSibling; return !n; };
  const mediaBySrc = new Map();
  const imageRun = img => {
    const src = img.getAttribute('src') || '';
    const m = src.match(/^data:image\/(png|jpe?g|gif);base64,(.+)$/i); if (!m) return '';
    let known = mediaBySrc.get(src);
    if (!known) {
      const ext = m[1].toLowerCase().replace('jpeg', 'jpg'), nm = `image${media.length + 1}.${ext}`;
      media.push({ name: nm, b64: m[2], src });
      known = { name: nm, id: addRel('image', 'media/' + nm) }; mediaBySrc.set(src, known);
    }
    const { name, id } = known;
    let [w, h] = imgSizes.get(img) || [300, 200]; if (w > contentPx) { h = h * contentPx / w; w = contentPx; }
    const cx = Math.round(w * 9525), cy = Math.round(h * 9525), n = ++docPr;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  };
  const inl = (node, f) => {
    let out = '';
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { out += textRuns(c.data, f); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.tagName;
      if (t === 'BR') { if (c === BRNODE || !trailingBr(c)) out += '<w:r><w:br/></w:r>'; continue; }
      if (t === 'IMG') { out += imageRun(c); continue; }
      if (t === 'UL' || t === 'OL' || t === 'TABLE') continue;
      if (t === 'A') {
        const href = (c.getAttribute('href') || '').trim(), g = fmtFrom(c, f);
        if (/^(https?:|mailto:|tel:)/i.test(href) && !f.link) out += `<w:hyperlink r:id="${addRel('hyperlink', href, true)}" w:history="1">${inl(c, { ...g, link: true })}</w:hyperlink>`;
        else out += inl(c, g);
        continue;
      }
      out += inl(c, fmtFrom(c, f));
    }
    return out;
  };
  const pPr = (el, o = {}) => {
    let x = '';
    if (o.style) x += `<w:pStyle w:val="${o.style}"/>`;
    if (o.num) x += `<w:numPr><w:ilvl w:val="${o.num.lvl}"/><w:numId w:val="${o.num.id}"/></w:numPr>`;
    if (o.bdr) x += o.bdr;
    if (o.tabs) x += o.tabs;
    const st = el && el.style; let sp = '';
    if (st) {
      const b = toPt(st.marginTop), a = toPt(st.marginBottom); if (b != null) sp += ` w:before="${Math.round(b * 20)}"`; if (a != null) sp += ` w:after="${Math.round(a * 20)}"`;
      const lh = st.lineHeight || '';
      // on the page, Word's "single" spacing is about 1.15 times the font size (it depends on the font)
      if (/^[\d.]+$/.test(lh)) sp += ` w:line="${Math.max(60, Math.round(parseFloat(lh) / lineFactor(st.fontFamily || 'Times New Roman') * 240))}" w:lineRule="auto"`;
      else if (/^max\(/.test(lh)) { const m = lh.match(/([\d.]+)pt/); if (m) sp += ` w:line="${Math.round(+m[1] * 20)}" w:lineRule="atLeast"`; }
      else { const v = toPt(lh); if (v) sp += ` w:line="${Math.round(v * 20)}" w:lineRule="exact"`; }
    }
    if (o.cell && !/w:after/.test(sp)) sp += ' w:after="0"';
    if (sp) x += `<w:spacing${sp}/>`;
    let ind = '';
    if (st) { const l = pxOf(st.marginLeft), r = pxOf(st.marginRight), ti = pxOf(st.textIndent); if (l) ind += ` w:left="${Math.round(l * 15)}"`; if (r) ind += ` w:right="${Math.round(r * 15)}"`; if (ti > 0) ind += ` w:firstLine="${Math.round(ti * 15)}"`; else if (ti < 0) ind += ` w:hanging="${Math.round(-ti * 15)}"`; }
    if (o.indLeft && !ind) ind = ` w:left="${o.indLeft}"`;
    if (o.listInd && !ind) ind = ` w:left="${o.listInd}" w:hanging="360"`;
    if (ind) x += `<w:ind${ind}/>`;
    // list items with their own spacing keep it between items too
    if (o.style === 'ListParagraph' && st && (st.marginTop || st.marginBottom)) x += '<w:contextualSpacing w:val="0"/>';
    const jc = { center: 'center', right: 'right', end: 'right', justify: 'both' }[(st && st.textAlign) || o.align];
    if (jc) x += `<w:jc w:val="${jc}"/>`;
    return x ? `<w:pPr>${x}</w:pPr>` : '';
  };
  const para = (el, o, ctx) => { const opts = { ...(ctx.p || {}), ...o }; if (!opts.style) delete opts.style; return `<w:p>${pPr(el, opts)}${inl(el, fmtFrom(el, ctx.f || {}))}</w:p>`; };
  const BLOCK = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'HR', 'BLOCKQUOTE', 'PRE', 'FIGURE', 'SECTION', 'ARTICLE', 'DIV']);
  const blocks = (container, ctx = {}) => {
    let out = '', pend = null;
    const flush = () => { if (pend && pend.some(n => n.nodeType === 1 || n.data.trim())) out += `<w:p>${pPr(null, ctx.p || {})}${inl({ childNodes: pend }, ctx.f || {})}</w:p>`; pend = null; };
    for (const c of [...container.childNodes]) {
      if (c.nodeType === 1 && BLOCK.has(c.tagName)) { flush(); out += block(c, ctx); }
      else if (c.nodeType === 1 || c.nodeType === 3) (pend = pend || []).push(c);
    }
    flush();
    return out;
  };
  const listNumIds = new Map();
  const listXml = (list, lvl, ctx) => {
    const ordered = list.tagName === 'OL';
    const own = Object.keys(LIST_CSS).find(k => LIST_CSS[k].replace(/\s+/g, ' ') === (list.style.listStyleType || '').trim().replace(/\s+/g, ' '));
    const kind = own || (ordered ? ['decimal', 'lower-alpha', 'lower-roman'][lvl % 3] : ['disc', 'circle', 'square'][lvl % 3]);
    let id = null;
    if (ordered && list.hasAttribute('data-cont')) { const pv = prevOl(list, kind); if (pv && listNumIds.has(pv)) id = listNumIds.get(pv); }
    if (!id) id = newNum(ordered, kind, lvl, Math.max(1, parseInt(list.getAttribute('start'), 10) || 1));
    listNumIds.set(list, id);
    // a list with its own indent (from a Word file) keeps it in Word
    const padPx = list.style.paddingLeft ? pxOf(list.style.paddingLeft) : 48, left = (ctx.listLeft || 0) + padPx, custom = ctx.listInd || !!list.style.paddingLeft;
    const lctx = { ...ctx, listLeft: left, listInd: custom };
    let out = '';
    for (const li of list.children) {
      if (li.tagName === 'UL' || li.tagName === 'OL') { out += listXml(li, Math.min(lvl + 1, 8), lctx); continue; }
      if (li.tagName !== 'LI') { out += block(li, ctx); continue; }
      const flat = [], subs = [];
      for (const c of li.childNodes) {
        if (c.nodeType === 1 && (c.tagName === 'UL' || c.tagName === 'OL')) subs.push(c);
        else if (c.nodeType === 1 && /^(P|H[1-6]|DIV)$/.test(c.tagName)) { if (flat.length) flat.push(BRNODE); flat.push(...c.childNodes); }
        else flat.push(c);
      }
      const empty = subs.length && !flat.some(n => n.nodeType === 1 ? n !== BRNODE && n.tagName !== 'BR' : n.data.replace(/[\s\u200b\ufeff]+/g, ''));
      if (!empty && li.hasAttribute('data-nonum')) out += `<w:p>${pPr(li, { style: 'ListParagraph', indLeft: Math.round(left * 15) })}${inl({ childNodes: flat }, fmtFrom(li, ctx.f || {}))}</w:p>`;
      else if (!empty) out += `<w:p>${pPr(li, { style: 'ListParagraph', num: { id, lvl }, listInd: custom ? Math.round(left * 15) : 0 })}${inl({ childNodes: flat }, fmtFrom(li, ctx.f || {}))}</w:p>`;
      for (const sub of subs) out += listXml(sub, Math.min(lvl + 1, 8), lctx);
    }
    return out;
  };
  const tableXml = (tbl, ctx) => {
    const rows = [...tbl.rows]; if (!rows.length) return '';
    const cols = Math.max(1, ...rows.map(r => [...r.cells].reduce((a, c) => a + (c.colSpan || 1), 0)));
    const cw = Math.floor(contentTw / cols);
    let x = `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="${cw * cols}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${cw}"/>`.repeat(cols)}</w:tblGrid>`;
    rows.forEach((r, ri) => {
      const head = ri === 0 && [...r.cells].every(c => c.tagName === 'TH');
      x += `<w:tr>${head ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}`;
      for (const c of r.cells) {
        const span = c.colSpan || 1, th = c.tagName === 'TH';
        let inner = blocks(c, { ...ctx, f: th ? { ...(ctx.f || {}), b: true } : (ctx.f || {}), p: { ...(ctx.p || {}), cell: true } });
        if (!inner || /<\/w:tbl>$/.test(inner)) inner += '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p>';
        x += `<w:tc><w:tcPr><w:tcW w:w="${cw * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${th ? '<w:shd w:val="clear" w:color="auto" w:fill="F1F3FF"/>' : ''}</w:tcPr>${inner}</w:tc>`;
      }
      x += '</w:tr>';
    });
    return x + '</w:tbl>';
  };
  const tocXml = toc => {
    let x = `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>${textRuns('Contents', { color: '2B37B8', sz: 16 })}</w:p>`;
    for (const row of toc.querySelectorAll('.toc-row')) {
      const lvl = +((row.className.match(/l(\d)/) || [])[1] || 1);
      const t = (row.querySelector('.toc-t') || {}).textContent || '', n = (row.querySelector('.toc-n') || {}).textContent || '';
      x += `<w:p><w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${contentTw}"/></w:tabs><w:spacing w:after="40"/>${lvl > 1 ? `<w:ind w:left="${(lvl - 1) * 432}"/>` : ''}</w:pPr>${textRuns(t, {})}<w:r><w:tab/></w:r>${textRuns(n, {})}</w:p>`;
    }
    return x;
  };
  const block = (el, ctx) => {
    const t = el.tagName, cl = el.classList;
    if (cl.contains('pgbreak')) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if (cl.contains('toc')) return tocXml(el);
    if (cl.contains('endnotes')) return '<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="1" w:color="C9CCD6"/></w:pBdr><w:spacing w:before="360" w:after="0"/></w:pPr></w:p>' + blocks(el, { ...ctx, f: { ...(ctx.f || {}), sz: 10 } });
    if (/^H[1-6]$/.test(t)) return para(el, { style: 'Heading' + Math.min(3, +t[1]) }, ctx);
    if (t === 'P' || t === 'PRE') { const k = ['title', 'subtitle', 'quote', 'nospace'].find(c => cl.contains(c)); return para(el, { style: k ? { title: 'Title', subtitle: 'Subtitle', quote: 'Quote', nospace: 'NoSpacing' }[k] : undefined }, ctx); }
    if (t === 'BLOCKQUOTE') return blocks(el, { ...ctx, p: { ...(ctx.p || {}), indLeft: 720 } });
    if (t === 'UL' || t === 'OL') return listXml(el, 0, ctx);
    if (t === 'TABLE') return tableXml(el, ctx);
    if (t === 'HR') return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="C9CCD6"/></w:pBdr></w:pPr></w:p>';
    return blocks(el, ctx);
  };
  let body = blocks(root);
  if (!/<\/w:p>$/.test(body)) body += '<w:p/>';
  const BULLETS = { disc: '•', circle: '◦', square: '▪', dash: '–', check: '✓', arrow: '➤' };
  const ORD = { 'lower-alpha': 'lowerLetter', 'upper-alpha': 'upperLetter', 'lower-roman': 'lowerRoman', 'upper-roman': 'upperRoman', 'decimal-paren': 'decimal' };
  const absXml = (key, id) => {
    const ordered = key[0] === 'o', fmt = key.slice(2); let lv = '';
    for (let i = 0; i < 9; i++) {
      const nf = ordered ? (ORD[fmt] || 'decimal') : 'bullet';
      const text = ordered ? `%${i + 1}${fmt === 'decimal-paren' ? ')' : '.'}` : (BULLETS[fmt] || '•');
      lv += `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${nf}"/><w:lvlText w:val="${XE(text)}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr>${ordered ? '' : '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/></w:rPr>'}</w:lvl>`;
    }
    return `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="hybridMultilevel"/>${lv}</w:abstractNum>`;
  };
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${W_NS}>${absKeys.map(absXml).join('')}${nums.map(n => `<w:num w:numId="${n.id}"><w:abstractNumId w:val="${n.abs}"/>${n.ordered ? `<w:lvlOverride w:ilvl="${n.lvl}"><w:startOverride w:val="${n.start}"/></w:lvlOverride>` : ''}</w:num>`).join('')}</w:numbering>`;
  return { body, rels, media, numbering, textRuns };
}
async function buildDocx(snap) {
  const JSZip = await loadJSZip();
  const { title, W, Hh, m, s } = snap;
  const t = document.createElement('template'); t.innerHTML = snap.exportHtml;
  const sizes = new Map();
  [...t.content.querySelectorAll('img')].forEach((img, i) => { if (snap.sizes[i]) sizes.set(img, snap.sizes[i]); });
  const P = docxParts(t.content, sizes, W - m.l - m.r);
  // no folder entries in the zip: some cloud services (like OneDrive) can't open files that have them
  const zfile = (name, data, o) => zip.file(name, data, { createFolders: false, ...o });
  const tw = v => Math.round(v * 15);
  const fld = instr => `<w:fldSimple w:instr=" ${instr} "><w:r><w:rPr><w:color w:val="5D6070"/><w:sz w:val="20"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`;
  const small = { sz: 10, color: '5D6070' };
  const numRuns = s.pageNum === 'none' ? '' : s.pageNumFmt === 'num' ? fld('PAGE') : s.pageNumFmt === 'of' ? P.textRuns('Page ', small) + fld('PAGE') + P.textRuns(' of ', small) + fld('NUMPAGES') : P.textRuns('Page ', small) + fld('PAGE');
  const hp = (runs, jc) => `<w:p><w:pPr><w:spacing w:after="0"/>${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${runs}</w:p>`;
  let hdr = '', ftr = '';
  if (s.header) hdr += hp(P.textRuns(s.header, small));
  if (s.pageNum === 'top-right') hdr += hp(numRuns, 'right');
  if (s.footer) ftr += hp(P.textRuns(s.footer, small), s.pageNum === 'left' ? 'right' : '');
  if (/^(left|center|right)$/.test(s.pageNum)) ftr += hp(numRuns, s.pageNum === 'left' ? '' : s.pageNum);
  const zip = new JSZip();
  const exts = new Set(P.media.map(x => x.name.split('.').pop()));
  zfile('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${snap.payload ? '<Override PartName="/customXml/itemProps1.xml" ContentType="application/vnd.openxmlformats-officedocument.customXmlProperties+xml"/>' : ''}${exts.has('png') ? '<Default Extension="png" ContentType="image/png"/>' : ''}${exts.has('jpg') ? '<Default Extension="jpg" ContentType="image/jpeg"/>' : ''}${exts.has('gif') ? '<Default Extension="gif" ContentType="image/gif"/>' : ''}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${hdr ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : ''}${ftr ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ''}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  zfile('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
  zfile('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${XE(title)}</dc:title></cp:coreProperties>`);
  let docRels = `<Relationship Id="rId1" Type="${REL}styles" Target="styles.xml"/><Relationship Id="rId2" Type="${REL}numbering" Target="numbering.xml"/>`;
  if (hdr) docRels += `<Relationship Id="rId3" Type="${REL}header" Target="header1.xml"/>`;
  if (ftr) docRels += `<Relationship Id="rId4" Type="${REL}footer" Target="footer1.xml"/>`;
  for (const r of P.rels) docRels += `<Relationship Id="${r.id}" Type="${REL}${r.type}" Target="${XE(r.target)}"${r.ext ? ' TargetMode="External"' : ''}/>`;
  if (snap.payload) docRels += `<Relationship Id="rId900" Type="${REL}customXml" Target="../customXml/item1.xml"/>`;
  zfile('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${docRels}</Relationships>`);
  const sect = `<w:sectPr>${hdr ? '<w:headerReference w:type="default" r:id="rId3"/>' : ''}${ftr ? '<w:footerReference w:type="default" r:id="rId4"/>' : ''}<w:pgSz w:w="${tw(W)}" w:h="${tw(Hh)}"${s.orient === 'landscape' ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${tw(m.t)}" w:right="${tw(m.r)}" w:bottom="${tw(m.b)}" w:left="${tw(m.l)}" w:header="${tw(Math.max(24, m.t / 2))}" w:footer="${tw(Math.max(24, m.b / 2))}" w:gutter="0"/>${s.diffFirst ? '<w:titlePg/>' : ''}</w:sectPr>`;
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W_NS} xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${P.body}${sect}</w:body></w:document>`;
  zfile('word/document.xml', docXml);
  if (snap.payload) {
    // Oholio's own exact copy, so every detail comes back when the file is reopened here (Word ignores it)
    let html = snap.payload.html;
    for (const x of P.media) html = html.split(x.src).join('oholio-media:' + x.name);
    const json = JSON.stringify({ ...snap.payload, html, app: 'Oholio Docs' });
    const guid = (crypto.randomUUID ? crypto.randomUUID() : uid()).toUpperCase();
    zfile('customXml/item1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><oholio xmlns="urn:mjdesigns:oholio-docs" version="1" hash="${await sha256hex(docXml)}">${XE(json)}</oholio>`);
    zfile('customXml/itemProps1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="no"?><ds:datastoreItem ds:itemID="{${guid}}" xmlns:ds="http://schemas.openxmlformats.org/officeDocument/2006/customXml"><ds:schemaRefs><ds:schemaRef ds:uri="urn:mjdesigns:oholio-docs"/></ds:schemaRefs></ds:datastoreItem>`);
    zfile('customXml/_rels/item1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}customXmlProps" Target="itemProps1.xml"/></Relationships>`);
  }
  zfile('word/styles.xml', STYLES_XML);
  zfile('word/numbering.xml', P.numbering);
  if (hdr) zfile('word/header1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W_NS}>${hdr}</w:hdr>`);
  if (ftr) zfile('word/footer1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W_NS}>${ftr}</w:ftr>`);
  for (const x of P.media) zfile('word/media/' + x.name, x.b64, { base64: true, compression: 'STORE' });
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
function exportBody(word) {
  const t = document.createElement('template'); t.innerHTML = cleanHTML(true);
  t.content.querySelectorAll('.pgbreak').forEach(p => { p.outerHTML = word ? '<br clear="all" style="page-break-before:always">' : '<div class="pgbreak" style="break-after:page"></div>'; });
  return t.innerHTML;
}
async function exportDoc(kind) {
  if (!E.id) return;
  saveNow();
  const title = E.meta.title || 'Document', fname = safeName(title), s = E.body.settings, [W, Hh] = pageDims(s), m = marginsOf(s);
  if (kind === 'pdf') { printDoc(); return; }
  if (kind === 'docx') {
    try { const blob = await buildDocx(snapshot()); download(fname + '.docx', blob.type, blob); }
    catch (e) { toast('Couldn’t build the Word file. Check your internet connection and try again.', 4000); }
  }
  if (kind === 'html') download(fname + '.html', 'text/html', `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${DOC_CSS}body{max-width:${W - m.l - m.r}px;margin:48px auto;padding:0 20px}img{max-width:100%}</style></head><body>${exportBody(false)}</body></html>`);
  if (kind === 'txt') { clearPageSpacers(); const txt = docEl.innerText; schedulePaginate(); download(fname + '.txt', 'text/plain', txt); }
}
/* The page's own document styles, for printing, PDFs and pictures */
let pageCssCache = null;
function pageCssText() {
  if (pageCssCache) return pageCssCache;
  let out = ':root,.pg-shot{--page:#fff;--page-ink:#1b1c22;--page-accent:#2b37b8;--page-muted:#5d6070;--page-line:#d3d6e0;--page-th:#f1f3ff;--primary:#0a8a96}';
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch (e) { continue; }
    for (const r of rules) {
      const t = r.cssText;
      if (t.startsWith('@counter-style')) { out += t; continue; }
      const sel = r.selectorText || '';
      if (sel && /\.(dc|sheet|hf|ftr|doc|ink)\b/.test(sel) && !/\.(marks|darkpage|drawing|erasing|painting|web|sel|cmt)\b|::highlight|toc-row:hover/.test(sel)) out += t;
    }
  }
  return (pageCssCache = out);
}
function printHTML() {
  const s = E.body.settings, [W, Hh] = pageDims(s), m = marginsOf(s);
  const inch = v => (v / 96).toFixed(3) + 'in';
  const cssStr = v => '"' + String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';
  const numExpr = s.pageNumFmt === 'num' ? 'counter(page)' : s.pageNumFmt === 'of' ? '"Page " counter(page) " of " counter(pages)' : '"Page " counter(page)';
  const font = "font:10pt 'Times New Roman',Times,serif;color:#5d6070";
  const boxes = [];
  if (s.header) boxes.push(`@top-left{content:${cssStr(s.header)};${font}}`);
  if (s.footer) boxes.push(`@bottom-${s.pageNum === 'left' ? 'right' : 'left'}{content:${cssStr(s.footer)};${font}}`);
  if (s.pageNum !== 'none') boxes.push(`@${s.pageNum === 'top-right' ? 'top-right' : 'bottom-' + s.pageNum}{content:${numExpr};${font}}`);
  const first = s.diffFirst ? '@page:first{@top-left{content:none}@top-right{content:none}@bottom-left{content:none}@bottom-center{content:none}@bottom-right{content:none}}' : '';
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(E.meta.title || 'Document')}</title><style>@page{size:${inch(W)} ${inch(Hh)};margin:${inch(m.t)} ${inch(m.r)} ${inch(m.b)} ${inch(m.l)};${boxes.join('')}}${first}${pageCssText()}html,body{margin:0;background:#fff}.dc .pgbreak{break-after:page;height:0}</style></head><body><div class="dc">${exportBody(false)}</div></body></html>`;
}
/* Pictures of each page, drawn from the page as it looks on screen */
async function renderPagePngs(scale = 2) {
  if (E.view !== 'print') setViewMode('print', true);
  paginate();
  const s = E.body.settings, [W, Hh] = pageDims(s), stride = Hh + GAP, n = E.pages;
  const clone = docEl.cloneNode(true);
  clone.removeAttribute('contenteditable'); clone.removeAttribute('spellcheck');
  clone.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
  clone.querySelectorAll('img.sel').forEach(x => x.classList.remove('sel'));
  clone.querySelectorAll('span.cmt, span[data-ac]').forEach(x => x.replaceWith(...x.childNodes));
  const xs = new XMLSerializer();
  const parts = xs.serializeToString(sheetsEl.cloneNode(true)) + xs.serializeToString(clone) + xs.serializeToString(inkEl.cloneNode(true));
  const css = pageCssText();
  const out = [];
  for (let i = 0; i < n; i++) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}"><foreignObject x="0" y="0" width="${W}" height="${Hh}"><div xmlns="http://www.w3.org/1999/xhtml" class="pg-shot" style="position:relative;width:${W}px;height:${Hh}px;overflow:hidden;background:#fff"><style><![CDATA[${css}]]></style><div style="position:absolute;left:0;top:${-i * stride}px;width:${W}px;height:${n * stride}px">${parts}</div></div></foreignObject></svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(Hh * scale);
    const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(img, 0, 0, c.width, c.height);
    out.push(await new Promise(res => c.toBlob(res, 'image/png')));
  }
  return out;
}
async function savePngs() {
  toast('Making pictures of your pages…', 4000);
  let blobs;
  try { blobs = await renderPagePngs(2); } catch (e) { toast('Couldn’t make the pictures.', 4000); return; }
  const title = safeName(E.meta.title || 'Document');
  if (DESK) {
    const p = await askSavePath(title, 'png', 'Save as Picture'); if (!p) return;
    const base = p.replace(/\.png$/i, '');
    for (let i = 0; i < blobs.length; i++) {
      const target = blobs.length === 1 ? p : `${base} - Page ${i + 1}.png`;
      const r = await DESK.writeFile(target, new Uint8Array(await blobs[i].arrayBuffer()));
      if (!r || !r.ok) { toast('Couldn’t save the pictures. ' + (r && r.error || ''), 5000); return; }
    }
    toast(blobs.length === 1 ? 'Saved ' + baseName(p) : `Saved ${blobs.length} pictures, one for each page`, 4000);
    return;
  }
  if (blobs.length === 1) { download(title + '.png', 'image/png', blobs[0]); return; }
  const JSZip = await loadJSZip(); const z = new JSZip();
  blobs.forEach((b, i) => z.file(`${title} - Page ${i + 1}.png`, b));
  download(title + ' pages.zip', 'application/zip', await z.generateAsync({ type: 'blob' }));
}
async function savePdf() {
  if (!DESK) { toast('Saving as PDF works in the desktop app. Download it from the Oholio Docs download page.', 5000); return; }
  const p = await askSavePath(E.meta.title || 'Document', 'pdf', 'Save as PDF'); if (!p) return;
  const m = marginsOf(E.body.settings), inch = v => v / 96;
  toast('Saving PDF…', 8000);
  const r = await DESK.savePdf(printHTML(), p, { top: inch(m.t), bottom: inch(m.b), left: inch(m.l), right: inch(m.r) });
  toast(r && r.ok ? 'Saved ' + baseName(p) : 'Couldn’t save the PDF. ' + (r && r.error || ''), 5000);
}
function saveAsDialog() {
  if (!E.id) return;
  saveNow();
  const opts = [
    ['docx', ic('file-text'), 'Word document', DESK ? 'Opens in Word and Oholio Docs. You keep working in the new file.' : 'Opens in Word and Oholio Docs.'],
    ['pdf', ic('printer'), 'PDF', DESK ? 'For printing and sharing. Looks the same everywhere.' : 'Use the desktop app to save a PDF.'],
    ['png', ic('image'), 'Picture (PNG)', 'One picture for each page.'],
    ['html', ic('globe'), 'Web page', 'Opens in any web browser.'],
    ['txt', ic('type'), 'Plain text', 'Just the words, no formatting.'],
  ];
  const run = k => () => { setTimeout(() => (k === 'docx' ? (DESK ? saveAsWord() : exportDoc('docx')) : k === 'pdf' ? savePdf() : k === 'png' ? savePngs() : exportDoc(k)), 0); };
  openModal(`<h3>Save As</h3><p class="sub">Choose the kind of file to make.</p><div class="saveas">${opts.map(([k, icon, label, note]) => `<button class="sa-opt" data-m="fmt-${k}" ${!DESK && k === 'pdf' ? 'disabled' : ''}>${icon}<span><b>${label}</b><small>${note}</small></span><em>.${k}</em></button>`).join('')}</div><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button></div>`,
    { 'fmt-docx': run('docx'), 'fmt-pdf': run('pdf'), 'fmt-png': run('png'), 'fmt-html': run('html'), 'fmt-txt': run('txt') });
}
function printDoc() {
  if (DESK) {
    // The desktop app prints from a small window of its own, so the print dialog opens right away.
    // If that can't print (for example when no printer is set up yet), it falls back to printing this page.
    saveNow();
    DESK.print(printHTML()).then(r => { if (r && !r.ok && !/cancel/i.test(r.reason || '')) printInPage(); }, () => printInPage());
    return;
  }
  printInPage();
}
function printInPage() {
  if (!E.id) return;
  const s = E.body.settings, [W, Hh] = pageDims(s), m = marginsOf(s);
  const inch = v => (v / 96).toFixed(2) + 'in';
  const cssStr = v => '"' + String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';
  const numExpr = s.pageNumFmt === 'num' ? 'counter(page)' : s.pageNumFmt === 'of' ? '"Page " counter(page) " of " counter(pages)' : '"Page " counter(page)';
  const boxes = [];
  if (s.header) boxes.push(`@top-left{content:${cssStr(s.header)};font:10pt 'Times New Roman',serif;color:#555}`);
  if (s.footer) boxes.push(`@bottom-${s.pageNum === 'left' ? 'right' : 'left'}{content:${cssStr(s.footer)};font:10pt 'Times New Roman',serif;color:#555}`);
  if (s.pageNum !== 'none') boxes.push(`@${s.pageNum === 'top-right' ? 'top-right' : 'bottom-' + s.pageNum}{content:${numExpr};font:10pt 'Times New Roman',serif;color:#555}`);
  $('#pageStyle').textContent = `@page{size:${inch(W)} ${inch(Hh)};margin:${inch(m.t)} ${inch(m.r)} ${inch(m.b)} ${inch(m.l)};${boxes.join('')}}${s.diffFirst ? '@page:first{@top-left{content:none}@bottom-left{content:none}@bottom-center{content:none}@bottom-right{content:none}@top-right{content:none}}' : ''}`;
  $('#printRoot').innerHTML = `<div class="dc">${exportBody(false)}</div>`;
  if (inFrame) toast('Printing and Save as PDF work in the desktop app. This preview blocks them.', 4500);
  setTimeout(() => { try { window.print(); } catch (e) { /* ignore */ } }, 60);
}

/* ---------- menus ---------- */
function paletteHTML(colors, kind) {
  return `<div class="mlabel">${kind === 'hilite' ? 'Highlight colors' : 'Colors'}</div><div class="pal">${colors.map(c => `<button data-color="${c}" style="background:${c}" title="${c}" aria-label="${c}"></button>`).join('')}</div><div class="msep"></div>
    <button class="mi" data-color="${kind === 'hilite' ? 'none' : 'auto'}">${ic(kind === 'hilite' ? 'x' : 'baseline')}<span>${kind === 'hilite' ? 'No highlight' : 'Automatic'}</span></button>
    <label class="mi">${ic('sparkles')}<span>More colors…</span><input type="color" data-color-input value="${kind === 'hilite' ? E.hilite : E.fore}"></label>`;
}
function applyColor(kind, c) {
  if (kind === 'fore') { if (c !== 'auto') { E.fore = c; $('#foreBar').style.background = c; } docCmd(() => { exec('styleWithCSS', true); exec('foreColor', c === 'auto' ? '#1b1c22' : c); })(); }
  else { if (c !== 'none') { E.hilite = c; $('#hiliteBar').style.background = c; } docCmd(() => { exec('styleWithCSS', true); exec('hiliteColor', c === 'none' ? 'transparent' : c); })(); }
}
function colorMenu(anchor, kind) {
  openMenu(anchor, paletteHTML(kind === 'hilite' ? HILITES : PALETTE, kind), {
    onClick: e => { const b = e.target.closest('[data-color]'); if (b) { closeMenu(); applyColor(kind, b.dataset.color); } },
    onOpen: m => { const inp = m.querySelector('[data-color-input]'); inp.addEventListener('change', () => { const v = inp.value; closeMenu(); applyColor(kind, v); }); },
  });
}
function tableMenu(anchor) {
  const N = 8;
  openMenu(anchor, `<div class="mlabel" id="tgLabel">Insert table</div><div class="tgrid">${Array.from({ length: N * N }, (_, i) => `<span data-r="${Math.floor(i / N) + 1}" data-c="${i % N + 1}"></span>`).join('')}</div>`, {
    onHover: e => { const s = e.target.closest('[data-r]'); if (!s) return; const R = +s.dataset.r, C = +s.dataset.c; $$('.tgrid span', menuEl).forEach(x => x.classList.toggle('hl', +x.dataset.r <= R && +x.dataset.c <= C)); $('#tgLabel', menuEl).textContent = `${C} × ${R} table`; },
    onClick: e => { const s = e.target.closest('[data-r]'); if (!s) return; closeMenu(); docCmd(() => insertTable(+s.dataset.r, +s.dataset.c))(); },
  });
}
function symbolMenu(anchor) {
  openMenu(anchor, `<div class="mlabel">Symbols</div><div class="sym">${SYMBOLS.map(s => `<button data-sym="${esc(s)}">${esc(s)}</button>`).join('')}</div>`, {
    onClick: e => { const b = e.target.closest('[data-sym]'); if (b) { closeMenu(); docCmd(() => exec('insertText', b.dataset.sym))(); } },
  });
}
function dateMenu(anchor) {
  const d = new Date();
  const fmts = [d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), d.toLocaleDateString('en-US'), d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), `${d.getMonth() + 1}.${d.getDate()}.${String(d.getFullYear()).slice(2)}`, d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })];
  openMenu(anchor, fmts.map(f => ({ label: f, act: docCmd(() => exec('insertText', f)) })));
}
function menuFor(name, anchor) {
  const ds = docCmd;
  switch (name) {
    case 'font': { const cur = $('#fontLabel').textContent; openMenu(anchor, [{ head: 'Fonts' }, ...FONTS.map(f => ({ label: f, cls: 'font-item', style: `font-family:'${f}'`, check: f === cur, act: ds(() => { exec('styleWithCSS', true); exec('fontName', f); $('#fontLabel').textContent = f; }) }))]); break; }
    case 'size': { const cur = parseFloat($('#sizeInput').value); openMenu(anchor, [...FONT_SIZES.map(s => ({ label: String(s), check: s === cur, act: ds(() => applyFontSize(s)) })), { sep: true }, { label: 'Custom size…', icon: 'pencil', act: customFontSize }]); break; }
    case 'case': openMenu(anchor, [{ label: 'Sentence case.', act: ds(() => changeCase('sentence')) }, { label: 'lowercase', act: ds(() => changeCase('lower')) }, { label: 'UPPERCASE', act: ds(() => changeCase('upper')) }, { label: 'Capitalize Each Word', act: ds(() => changeCase('title')) }, { label: 'tOGGLE cASE', act: ds(() => changeCase('toggle')) }]); break;
    case 'fore': colorMenu(anchor, 'fore'); break;
    case 'hilite': colorMenu(anchor, 'hilite'); break;
    case 'bullets': listMenu(anchor, 'bullets'); break;
    case 'numbers': listMenu(anchor, 'numbers'); break;
    case 'spacing': spacingMenu(anchor); break;
    case 'table': tableMenu(anchor); break;
    case 'symbol': symbolMenu(anchor); break;
    case 'date': dateMenu(anchor); break;
    case 'margins': { const cur = E.body.settings.margins; openMenu(anchor, [...Object.keys(MARGINS).map(k => ({ label: MARGIN_LABELS[k][0], note: MARGIN_LABELS[k][1], check: cur === k, act: () => setPage({ margins: k }) })), { sep: true }, { label: 'Custom margins…', icon: 'square-dashed', check: typeof cur === 'object', act: customMargins }]); break; }
    case 'orient': { const cur = E.body.settings.orient; openMenu(anchor, [{ label: 'Portrait', icon: 'rectangle-vertical', check: cur === 'portrait', act: () => setPage({ orient: 'portrait' }) }, { label: 'Landscape', icon: 'rectangle-horizontal', check: cur === 'landscape', act: () => setPage({ orient: 'landscape' }) }]); break; }
    case 'pagesize': { const cur = E.body.settings.size; openMenu(anchor, [...Object.entries(SIZES).map(([k, v]) => ({ label: v[2], note: v[3], check: cur === k, act: () => setPage({ size: k }) })), { sep: true }, { label: 'Custom size…', icon: 'pencil', check: cur === 'custom', note: cur === 'custom' && E.body.settings.custom ? `${+(E.body.settings.custom.w / 96).toFixed(2)} × ${+(E.body.settings.custom.h / 96).toFixed(2)} in` : '', act: customPageSize }]); break; }
    case 'zoom': openMenu(anchor, [...[50, 75, 100, 125, 150, 200].map(z => ({ label: z + '%', check: Math.round(E.zoom * 100) === z, act: () => setZoom(z / 100) })), { sep: true }, { label: 'Page width', icon: 'expand', act: () => setZoom(fitWidth(), 'width') }, { label: 'One page', icon: 'file', act: () => setZoom(fitPage(), 'page') }], { alignRight: true }); break;
  }
}
function fileMenu(anchor) {
  const onDisk = DESK && E.meta && E.meta.path;
  openMenu(anchor, [
    { label: 'New document…', icon: 'file-plus', kbd: DESK ? MOD + 'N' : '', act: () => newDoc() },
    { label: 'Open…', icon: 'folder-open', kbd: DESK ? MOD + 'O' : '', act: openFromDisk },
    { label: 'Home', icon: 'house', act: showHome },
    { sep: true },
    { label: 'Save', icon: 'save', kbd: MOD + 'S', act: saveCommand },
    { label: 'Save As…', icon: 'download', kbd: (isMac ? '⇧⌘' : 'Ctrl+Shift+') + 'S', act: saveAsDialog },
    { label: 'Print…', icon: 'printer', kbd: MOD + 'P', act: () => exportDoc('pdf') },
    { sep: true },
    ...(onDisk ? [{ label: DESK.platform === 'darwin' ? 'Show in Finder' : 'Show in File Explorer', icon: 'folder-open', act: () => DESK.reveal(E.meta.path) }] : []),
    { label: 'Rename…', icon: 'pencil', act: () => renameDoc(E.id) },
    { label: 'Make a copy…', icon: 'copy', act: () => duplicateDoc(E.id) },
    { sep: true },
    { label: onDisk ? 'Remove from list' : 'Delete document', icon: 'trash-2', danger: true, act: () => deleteDoc(E.id) },
    ...(DESK ? [{ sep: true }, { label: 'Check for updates', icon: 'refresh-cw', act: () => DESK.checkForUpdates(true) }, { head: `Oholio Docs ${DESK.version}` }] : []),
  ]);
}
function themeMenu(anchor) {
  openMenu(anchor, [{ label: 'Light', icon: 'sun', check: prefs.theme === 'light', act: () => setTheme('light') }, { label: 'Dark', icon: 'moon', check: prefs.theme === 'dark', act: () => setTheme('dark') }, { label: 'Match my computer', icon: 'monitor', check: prefs.theme === 'system', act: () => setTheme('system') }], { alignRight: true });
}

/* ---------- commands ---------- */
const fmt = q => docCmd(() => { exec('styleWithCSS', true); exec(q); });
const CMDS = {
  save: () => saveCommand(), 'save-as': () => saveAsDialog(),
  undo: () => hist.undo(), redo: () => hist.redo(),
  find: () => (F.open ? closeFind() : openFind(false)), replace: () => openFind(true),
  cut: docCmd(() => { if (!exec('cut')) toast(`Press ${MOD}X to cut`); }),
  copy: () => { restoreSel(); if (!exec('copy')) toast(`Press ${MOD}C to copy`); else toast('Copied'); },
  paste: () => pasteFromClipboard(),
  painter: () => painterPick(),
  bold: fmt('bold'), italic: fmt('italic'), underline: fmt('underline'), strike: fmt('strikeThrough'), sub: fmt('subscript'), sup: fmt('superscript'),
  grow: docCmd(() => stepSize(1)), shrink: docCmd(() => stepSize(-1)),
  clear: docCmd(() => { exec('removeFormat'); exec('unlink'); setStyle('normal'); for (const b of selBlocks()) { b.removeAttribute('style'); } }),
  fore: () => applyColor('fore', E.fore), hilite: () => applyColor('hilite', E.hilite),
  ul: docCmd(() => toggleList('ul')), ol: docCmd(() => toggleList('ol')),
  indent: docCmd(() => indent(1)), outdent: docCmd(() => indent(-1)),
  marks: () => { E.marks = !E.marks; editorEl.classList.toggle('marks', E.marks); setOn('marks', E.marks); schedulePaginate(); },
  'align-left': docCmd(() => exec('justifyLeft')), 'align-center': docCmd(() => exec('justifyCenter')), 'align-right': docCmd(() => exec('justifyRight')), 'align-justify': docCmd(() => exec('justifyFull')),
  pagebreak: docCmd(insertPageBreak), hr: docCmd(insertHR),
  picture: () => { restoreSel(); $('#fileImg').click(); },
  link: () => linkDialog(), comment: () => addComment(), hf: () => hfDialog(),
  toc: docCmd(insertTOC), 'toc-update': docCmd(updateTOC), footnote: docCmd(insertFootnote),
  spell: () => toggleSpell(), autocorrect: () => toggleAutoCorrect(), wordcount: () => wordCountDialog(), read: () => toggleRead(),
  'cmt-prev': () => stepComment(-1), 'cmt-next': () => stepComment(1), 'cmt-del': () => deleteComment(activeCmt), 'cmt-pane': () => showCmtPane(),
  'view-print': () => setViewMode('print'), 'view-web': () => setViewMode('web'), focus: () => toggleFocus(),
  nav: () => toggleNav(), 'nav-close': () => { if (!$('#navPane').hidden) toggleNav(); }, 'cmt-close': () => showCmtPane(false),
  darkpage: () => { E.darkpage = !E.darkpage; pagesEl.classList.toggle('darkpage', E.darkpage); setOn('darkpage', E.darkpage); },
  'zoom-in': () => setZoom(E.zoom + 0.1), 'zoom-out': () => setZoom(E.zoom - 0.1), 'zoom-100': () => setZoom(1), 'zoom-width': () => setZoom(fitWidth(), 'width'), 'zoom-page': () => setZoom(fitPage(), 'page'),
  'clear-ink': () => { if (!E.body.ink.length) { toast('There is no drawing to clear'); return; } hist.flush(); E.body.ink = []; renderInk(); hist.commit(); scheduleSave(); },
  'row-above': docCmd(() => tableOp('row-above')), 'row-below': docCmd(() => tableOp('row-below')), 'col-left': docCmd(() => tableOp('col-left')), 'col-right': docCmd(() => tableOp('col-right')),
  'del-row': docCmd(() => tableOp('del-row')), 'del-col': docCmd(() => tableOp('del-col')), 'del-table': docCmd(() => tableOp('del-table')), 'header-row': docCmd(() => tableOp('header-row')),
};
const ACTS = {
  new: () => newDoc(), open: () => openFromDisk(), home: () => showHome(),
  'file-menu': a => fileMenu(a), 'theme-menu': a => themeMenu(a),
  'upd-go': () => startUpdate(), 'upd-later': () => { UPD.hidden = true; renderUpd(); }, 'check-updates': () => DESK && DESK.checkForUpdates(true),
  'theme-toggle': () => setTheme(isDark() ? 'light' : 'dark'), settings: () => settingsDialog(),
};
const userName = () => (prefs.userName || '').trim() || 'Micah Still';
const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
function settingsDialog() {
  const ver = DESK ? 'Version ' + DESK.version : 'Preview in your browser';
  const box = openModal(`<h3>Settings</h3>
    <div class="set-sec"><div class="set-lbl">Appearance</div><div class="seg3" role="group" aria-label="Appearance">
      <button data-theme-set="light">${ic('sun')}Light</button><button data-theme-set="dark">${ic('moon')}Dark</button><button data-theme-set="system">${ic('monitor')}Automatic</button>
    </div></div>
    <div class="field"><label for="setName">Your name</label><input id="setName" maxlength="60" value="${esc(userName())}"><small>Shown on comments you add.</small></div>
    <label class="check"><input type="checkbox" id="setAuto" ${prefs.autosave ? 'checked' : ''}> Save changes automatically (AutoSave)</label>
    <label class="check"><input type="checkbox" id="setAC" ${acOn() ? 'checked' : ''}> Fix misspelled words as I type (AutoCorrect)</label>
    <small class="set-note">Each word it fixes gets a green line. Right-click it to see what you typed, pick another word, or Accept.${(prefs.acSkip || []).length ? ` AutoCorrect is leaving ${prefs.acSkip.length} word${prefs.acSkip.length === 1 ? '' : 's'} alone that you changed back. <button class="link-btn" data-m="acforget">Forget them</button>` : ''}</small>
    <div class="set-about"><img src="${LOGO}" alt=""><div><b>Oholio Docs</b><span>${esc(ver)}</span></div>${DESK ? '<button class="btn" data-m="updates">Check for Updates</button>' : ''}</div>
    <small class="set-credit">AutoCorrect uses word lists from SCOWL by Kevin Atkinson and word frequencies from wordfreq by Robyn Speer (CC BY-SA 4.0).</small>
    <div class="modal-actions"><button class="btn btn-primary" data-m="ok">Done</button></div>`, {
    ok: bx => {
      const n = bx.querySelector('#setName').value.trim(); prefs.userName = n; prefs.autosave = bx.querySelector('#setAuto').checked; savePrefs();
      const sw = $("#autosave"); if (sw) sw.checked = prefs.autosave;
      const ac = bx.querySelector('#setAC').checked; if (ac !== acOn()) toggleAutoCorrect(ac);
    },
    acforget: bx => { prefs.acSkip = []; savePrefs(); const b = bx.querySelector('[data-m="acforget"]'); if (b) b.parentElement.textContent = 'Each word it fixes gets a green line. Right-click it to see what you typed, pick another word, or Accept.'; toast('AutoCorrect will fix those words again.'); return false; },
    updates: () => { DESK.checkForUpdates(true); return false; },
  });
  themeIcons();
  return box;
}

/* keep the text selection when the ribbon is clicked */
document.addEventListener('mousedown', e => {
  const b = e.target.closest('.ribbon button, .tabs button, .titlebar .icon-btn, .titlebar .btn, .statusbar button, .find-bar button, .focus-exit, .side-head button');
  if (b) e.preventDefault();
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cmd],[data-act],[data-tab],[data-menu],[data-style],[data-view],[data-open],[data-fav],[data-more],[data-list],[data-theme-set],[data-tool],[data-ink],[data-thick]');
  if (!t || menuEl.contains(t) || modalEl.contains(t)) return;
  const d = t.dataset;
  if (d.fav) { e.stopPropagation(); toggleFav(d.fav); return; }
  if (d.more) { e.stopPropagation(); rowMenu(t, d.more); return; }
  if (d.open) { openEntry(d.open); return; }
  if (d.cmd) { const f = CMDS[d.cmd]; if (f) f(t); return; }
  if (d.act) { const f = ACTS[d.act]; if (f) f(t); return; }
  if (d.tab) { setTab(d.tab); return; }
  if (d.menu) { if (E.id) { restoreSel(); menuFor(d.menu, t); } return; }
  if (d.style) { docCmd(() => setStyle(d.style))(); return; }
  if (d.view) { H.view = d.view; H.showAll = false; if (!E.id) renderHome(); else { showHome(); } $('#homeSearch').value = H.q; return; }
  if (d.list) { H.list = d.list; H.showAll = false; renderHome(); return; }
  if (d.themeSet) { setTheme(d.themeSet); return; }
  if (d.tool) { setTool(d.tool); if (d.tool === 'select') restoreSel(); return; }
  if (d.ink) { if (E.tool === 'hl') E.hlColor = d.ink; else { E.inkColor = d.ink; if (E.tool === 'select' || E.tool === 'eraser') setTool('pen'); } renderDrawControls(); return; }
  if (d.thick) { E.inkW = +d.thick; if (E.tool === 'select' || E.tool === 'eraser') setTool('pen'); renderDrawControls(); }
});

/* inputs on the ribbon */
const sizeInput = $('#sizeInput');
sizeInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const v = parseFloat(String(sizeInput.value).replace(',', '.')); if (v > 0) docCmd(() => applyFontSize(v))(); else toast('Type a size in points, like 13 or 13.5'); } if (e.key === 'Escape') { restoreSel(); } });
sizeInput.addEventListener('focus', () => sizeInput.select());
$$('[data-para]').forEach(inp => {
  inp.addEventListener('change', () => docCmd(() => applyPara(inp.dataset.para, inp.value))());
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); restoreSel(); } });
});
$('#zoomRange').addEventListener('input', e => setZoom(+e.target.value / 100));
$('#sbPage').addEventListener('click', () => {
  if (E.view === 'web' || E.pages < 2) return;
  openModal(`<h3>Go to page</h3><div class="field"><label for="gpIn">Page number (1 to ${E.pages})</label><input id="gpIn" type="number" min="1" max="${E.pages}" value="${caretPage()}"></div><div class="modal-actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn btn-primary" data-m="ok">Go</button></div>`, {
    ok: box => { const n = clamp(parseInt(box.querySelector('#gpIn').value, 10) || 1, 1, E.pages); goToPage(n); },
  });
});
$('#autosave').checked = prefs.autosave !== false;
$('#autosave').addEventListener('change', e => { prefs.autosave = e.target.checked; savePrefs(); if (prefs.autosave) saveNow(); else setSaveState('unsaved'); toast(prefs.autosave ? 'AutoSave is on' : `AutoSave is off. Press ${MOD}S to save.`); });
const titleIn = $('#docTitle');
titleIn.addEventListener('input', () => { if (!E.meta || (DESK && E.meta.path)) return; E.meta.title = titleIn.value.trim() || 'Untitled'; document.title = E.meta.title + ' · Oholio Docs'; scheduleSave(); });
titleIn.addEventListener('change', async () => { if (!(DESK && E.meta && E.meta.path)) return; const v = titleIn.value.trim(); if (!v || !(await renameEntry(E.meta, v))) titleIn.value = E.meta.title; });
titleIn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); restoreSel(); } });
titleIn.addEventListener('blur', () => { if (E.meta && !titleIn.value.trim()) titleIn.value = E.meta.title; });
$('#fileOpen').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) { if (E.id) saveNow(); importFiles(f); } });
$('#fileImg').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) insertImageFile(f); });

/* ---------- document events ---------- */
document.addEventListener('selectionchange', () => {
  if (!E.id) return;
  if (selInDoc()) { E.savedRange = getRange().cloneRange(); scheduleUI(); scheduleStats(); }
});
docEl.addEventListener('input', e => {
  if (e.inputType === 'insertParagraph') {
    const b = closestIn(selStartEl(), 'p,h1,h2,h3');
    if (b && !b.textContent && b.matches('.title,.subtitle')) b.removeAttribute('class');
    if (b && b.dataset.hid && docEl.querySelectorAll(`:is(h1,h2,h3,h4,h5,h6)[data-hid="${CSS.escape(b.dataset.hid)}"]`).length > 1) b.removeAttribute('data-hid');
  }
  if (acAfterInput(e)) { afterChange({ noHist: true }); hist.commit(); return; }
  afterChange();
});
docEl.addEventListener('beforeinput', e => {
  if (!e.isComposing && clearPageSpacers()) schedulePaginate();
  if (e.inputType === 'historyUndo') { e.preventDefault(); hist.undo(); }
  else if (e.inputType === 'historyRedo') { e.preventDefault(); hist.redo(); }
  else if (e.inputType === 'insertParagraph' && closestIn(selStartEl(), '.endnotes li')) { e.preventDefault(); exec('insertLineBreak'); }
  else if (e.inputType === 'insertParagraph' && getRange() && getRange().collapsed && listEnterEmpty()) e.preventDefault();
  else if (e.inputType === 'insertText' && e.data === ' ' && tryAutoList()) e.preventDefault();
});
docEl.addEventListener('compositionstart', () => { E.composing = true; if (clearPageSpacers()) { /* laid out again when typing ends */ } });
docEl.addEventListener('compositionend', () => { E.composing = false; schedulePaginate(); });
for (const ev of ['copy', 'cut', 'dragstart']) document.addEventListener(ev, () => { if (E.id && clearPageSpacers()) schedulePaginate(); }, true);
docEl.addEventListener('paste', e => {
  const cd = e.clipboardData; if (!cd) return;
  e.preventDefault(); hist.flush();
  const img = [...cd.files].find(f => f.type.startsWith('image/'));
  if (img) { insertImageFile(img); return; }
  const html = cd.getData('text/html'), text = cd.getData('text/plain');
  if (html) exec('insertHTML', sanitize(html)); else if (text) insertPlain(text);
  hist.commit();
});
docEl.addEventListener('drop', e => {
  const f = [...(e.dataTransfer?.files || [])].find(x => x.type.startsWith('image/'));
  if (f) { e.preventDefault(); const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null; if (r) setRange(r); insertImageFile(f); }
});
docEl.addEventListener('click', e => {
  const img = e.target.closest('img'); if (img && docEl.contains(img)) { selectImg(img); return; }
  if (E.img) hideImgPop();
  const row = e.target.closest('.toc-row'); if (row) { e.preventDefault(); goToHeading(row.dataset.hid); return; }
  const a = e.target.closest('a[href]');
  if (a && (e.metaKey || e.ctrlKey)) { e.preventDefault(); const l = document.createElement('a'); l.href = a.getAttribute('href'); l.target = '_blank'; l.rel = 'noopener'; l.click(); return; }
  const c = e.target.closest('span.cmt'); if (c) { if ($('#cmtPane').hidden) showCmtPane(true); focusComment(c.dataset.cid, false); }
});
docEl.addEventListener('mouseup', () => { if (E.painter) setTimeout(() => { const r = getRange(); if (r && !r.collapsed && selInDoc()) painterApply(); }, 0); });
docEl.addEventListener('keydown', e => {
  const mod = isMac ? e.metaKey : e.ctrlKey, k = e.key.toLowerCase();
  if (E.img && (e.key === 'Backspace' || e.key === 'Delete')) { e.preventDefault(); const img = E.img; hideImgPop(); hist.flush(); img.remove(); afterChange({ noHist: true }); hist.commit(); return; }
  if (mod && e.altKey && /^Digit[0-3]$/.test(e.code)) { e.preventDefault(); const n = e.code.slice(-1); docCmd(() => setStyle(n === '0' ? 'normal' : 'h' + n))(); return; }
  if (mod && !e.altKey) {
    const map = { b: 'bold', i: 'italic', u: 'underline', e: 'align-center', l: 'align-left', j: 'align-justify', ']': 'grow', '[': 'shrink' };
    if (k === 'z') { e.preventDefault(); if (e.shiftKey) hist.redo(); else hist.undo(); return; }
    if (k === 'y' && !isMac) { e.preventDefault(); hist.redo(); return; }
    if (k === 's') { e.preventDefault(); if (e.shiftKey) saveAsDialog(); else CMDS.save(); return; }
    if (k === 'f') { e.preventDefault(); openFind(false); return; }
    if (k === 'h' && !isMac) { e.preventDefault(); openFind(true); return; }
    if (k === 'k') { e.preventDefault(); linkDialog(); return; }
    if (k === 'p') { e.preventDefault(); exportDoc('pdf'); return; }
    if (e.key === 'Enter') { e.preventDefault(); CMDS.pagebreak(); return; }
    if (map[k] && !e.shiftKey) { e.preventDefault(); CMDS[map[k]](); return; }
  }
  if (e.key === 'Backspace' && !mod && !e.altKey && !e.shiftKey && listBackspace()) { e.preventDefault(); return; }
  if (e.key === 'Tab') {
    e.preventDefault();
    if (moveCell(e.shiftKey)) return;
    const li = closestIn(selStartEl(), 'li');
    if (li && !li.closest('.endnotes') && (e.shiftKey || !getRange().collapsed || caretAtStartOf(li))) { docCmd(() => indentItems(e.shiftKey ? -1 : 1))(); return; }
    if (!e.shiftKey) exec('insertText', '\t');
  }
});

/* global keys */
document.addEventListener('keydown', e => {
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (e.key === 'Escape') {
    if (e.defaultPrevented) return;
    if (menuState) { closeMenu(); return; }
    if (modalState) return;
    if (E.painter) { painterPick(); return; }
    if (F.open) { closeFind(); return; }
    if (editorEl.classList.contains('focus-mode')) { toggleFocus(false); return; }
    if (E.tool !== 'select') { setTool('select'); restoreSel(); return; }
    if (E.img) hideImgPop();
  }
  if (!E.id && mod && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#homeSearch').focus(); }
  // Save, Save As and Print work wherever the cursor is (the page handles them itself when you're typing)
  if (E.id && mod && !e.altKey && !e.defaultPrevented && !modalState) {
    const k = e.key.toLowerCase();
    if (k === 's') { e.preventDefault(); if (e.shiftKey) saveAsDialog(); else CMDS.save(); return; }
    if (k === 'p' && !e.shiftKey) { e.preventDefault(); exportDoc('pdf'); return; }
  }
  if (E.id && mod && !e.altKey && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y') && document.activeElement && document.activeElement.closest('.ribbon, .tabs, .titlebar') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); if (e.key.toLowerCase() === 'y' || e.shiftKey) hist.redo(); else hist.undo(); }
});
addEventListener('beforeunload', () => { if (E.id) saveNow(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && E.id) saveNow(true); });

/* ---------- desktop: updates (bottom right), menu bar ----------
   main.js checks GitHub when the app opens and every hour. A notice appears at the bottom right; Update
   downloads with a progress bar, installs, and reopens Oholio Docs on the new version. */
const UPD = { info: null, busy: null, err: '', hidden: false };
const mb = n => (n / 1048576).toFixed(n >= 104857600 ? 0 : 1) + ' MB';
function updWhy(why) {
  if (why === 'not-installed') return 'To update with one click, Oholio Docs needs to be in your Applications folder. Download it once and drag it into Applications.';
  if (why === 'permission') return 'Oholio Docs can’t replace itself where it’s installed. Download the new version from the download page.';
  if (why === 'no-package') return 'This version can’t install itself. Download it from the download page.';
  return 'Updates install in the downloaded app.';
}
function renderUpd() {
  const el = $('#updCard'); if (!el) return;
  const logo = ($('.brand .logo') || {}).src || '';
  let html = '';
  if (UPD.busy) {
    const b = UPD.busy, pct = b.total ? Math.min(100, b.got / b.total * 100) : 0;
    const words = b.phase === 'install' ? 'Installing…' : b.phase === 'restart' ? 'Reopening Oholio Docs…' : b.total ? `Downloading… ${mb(b.got)} of ${mb(b.total)}` : 'Downloading…';
    html = `<img src="${logo}" alt=""><div class="upd-body"><b>Updating to version ${esc(UPD.info ? UPD.info.version : '')}</b><small>${esc(words)}</small><div class="upd-bar ${b.phase === 'download' && b.total ? '' : 'indet'}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><u style="width:${pct.toFixed(1)}%"></u></div></div>`;
  } else if (UPD.info && UPD.err && !UPD.hidden) {
    html = `<img src="${logo}" alt=""><div class="upd-body"><b>The update didn’t finish</b><small>${esc(UPD.err)}</small><div class="upd-actions"><button class="btn" data-act="upd-later">Later</button><button class="btn btn-primary" data-act="upd-go">${ic('refresh-cw')}Try again</button></div></div>`;
  } else if (UPD.info && !UPD.hidden) {
    const u = UPD.info;
    html = `<img src="${logo}" alt=""><div class="upd-body"><b>Version ${esc(u.version)} is available</b><small>${u.canInstall ? `Click Update. It downloads, installs and reopens by itself${u.size ? ` (${mb(u.size)})` : ''}. Your documents stay.` : esc(updWhy(u.why))}</small><div class="upd-actions"><button class="btn" data-act="upd-later">Later</button><button class="btn btn-primary" data-act="upd-go">${ic('download')}${u.canInstall ? 'Update' : 'Download'}</button></div></div>`;
  }
  el.innerHTML = html; el.hidden = !html;
}
function onUpd(u) {
  if (u.state === 'available') {
    const same = UPD.info && UPD.info.version === u.version;
    UPD.info = { version: String(u.version), size: u.size || 0, canInstall: !!u.canInstall, why: u.why || '', url: u.url || DESK.downloadPage };
    UPD.err = '';
    if (!same || u.manual) UPD.hidden = false;
  } else if (u.state === 'none') {
    if (u.manual) toast(`You have the newest version (${DESK.version}).`);
  } else if (u.state === 'progress') {
    UPD.busy = { phase: u.phase, got: u.got || 0, total: u.total || 0 }; UPD.hidden = false;
    if (u.phase === 'restart' && E.id) saveNow(true);
  } else if (u.state === 'error') {
    if (u.failed) { UPD.busy = null; UPD.err = u.error || 'Something went wrong.'; UPD.hidden = false; }
    else if (u.manual) toast(u.error || 'Couldn’t check for updates.', 4000);
  }
  renderUpd();
}
function startUpdate() {
  if (!UPD.info || UPD.busy) return;
  if (!UPD.info.canInstall) { DESK.openExternal(UPD.info.url || DESK.downloadPage); return; }
  if (E.id) saveNow(true);
  UPD.err = ''; UPD.busy = { phase: 'download', got: 0, total: UPD.info.size || 0 }; renderUpd();
  DESK.installUpdate();
}
function onMenu(cmd) {
  closeMenu();
  if (cmd === 'new') { if (E.id) saveNow(true); newDoc(); }
  else if (cmd === 'open') openFromDisk();
  else if (cmd === 'home') showHome();
  else if (cmd === 'save') { if (E.id) CMDS.save(); }
  else if (cmd === 'print') { if (E.id) exportDoc('pdf'); else toast('Open a document to print it'); }
  else if (cmd === 'save-as') { if (E.id) saveAsDialog(); else toast('Open a document first'); }
  else if (cmd === 'reveal') { if (E.id && E.meta.path) DESK.reveal(E.meta.path); else toast(E.id ? 'This document isn’t saved to a file yet' : 'Open a document first'); }
  else if (cmd === 'find') { if (E.id) openFind(false); else $('#homeSearch').focus(); }
}
if (DESK) {
  root.classList.add('desk', 'desk-' + DESK.platform);
  DESK.onUpdate(onUpd);
  DESK.onMenu(onMenu);
  DESK.onStoreError(msg => toast('Couldn’t save to disk: ' + msg, 5000));
  DESK.onOpenPaths(async list => {
    let last = null;
    for (const p of list) { const id = await openPath(p); if (id) last = id; }
    if (last && last !== E.id) openDoc(last);
  });
  DESK.onClosing(async () => {
    try { if (E.id) { saveNow(true); await flushFile(); } } catch (e) { /* closing anyway */ }
    DESK.closeOk();
  });
}

/* ---------- boot ---------- */
function hydrateIcons() { $$('i[data-ic]').forEach(el => { el.outerHTML = ic(el.dataset.ic); }); }
function boot() {
  hydrateIcons();
  applyTheme();
  if (!Array.isArray(index) || !index.length && !sget(K_INDEX)) seed();
  $('#foreBar').style.background = E.fore; $('#hiliteBar').style.background = E.hilite;
  setOn('spell', true); setOn('autocorrect', acOn());
  setTimeout(acStart, 800);   // AutoCorrect's word list unpacks in the background
  renderHome();
  if (DESK) { if (DESK.onFullscreen) DESK.onFullscreen(on => root.classList.toggle('fullscreen', !!on)); DESK.ready(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (E.id) schedulePaginate(); });
  const hk = (location.hash || '').slice(1);
  if (hk === 'new') newDoc();
}
boot();
}
