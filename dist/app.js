import { HEXAGRAMS } from './data.js';
import { castCoins, readLines, linesForNumber, validateLines, LINE_TYPES, LINE_LENSES, TOPICS, parseSharedCast, sharedPath } from './engine.js';
import { loadJournal, writeJournal, mergeBackup, backupJSON, cleanEntry, STORAGE_KEY } from './storage.js';

const $ = s => document.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const iconPaths = {
  sparkles: '<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Z"/><path d="m20 2 .7 2.3L23 5l-2.3.7L20 8l-.7-2.3L17 5l2.3-.7L20 2Z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12a20 20 0 0 0 18 0M10 12v3h4v-3"/>',
  sprout: '<path d="M12 21v-9M12 16C3 16 3 7 3 7c9 0 9 9 9 9ZM12 12c0-9 9-9 9-9s0 9-9 9Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  coins: '<circle cx="9" cy="9" r="6"/><path d="M15 8a6 6 0 1 1-7 7"/><path d="M7 7h4v4H7zM16 13h2v4h-4v-2"/>',
  hand: '<path d="M7 12V7a2 2 0 0 1 4 0v5-8a2 2 0 0 1 4 0v8-6a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v6c0 4-3 7-7 7h-3c-2 0-4-2-5-4l-4-6a2 2 0 0 1 3-2l3 3" transform="translate(-2 0)"/>',
  book: '<path d="M12 5c-3-2-6-2-10-1v16c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v16"/>',
  pen: '<path d="m15 5 4 4M4 20l4-1L21 6a2.8 2.8 0 0 0-4-4L4 15l-1 6Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4M9 14l6 3"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  circle: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.sparkles}</svg>`;
const dateLabel = iso => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso));
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uuid = () => crypto.randomUUID?.() || `r${Date.now()}${crypto.getRandomValues(new Uint32Array(1))[0]}`;
let journal = [], storageError = '';
try { journal = loadJournal(); } catch { storageError = 'Your journal could not be read. Your existing data has not been changed. Open Privacy & your data to download it before resetting storage.'; }
const state = { view: 'home', question: '', topic: 'general', method: 'digital', lines: [], coins: null, current: null, rolling: false, filter: 'all', search: '', librarySearch: '' };
let toastTimer;
function toast(message) { $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4200); }
function persistDraft() { try { sessionStorage.setItem('sixfold.draft.v1', JSON.stringify({ question: state.question, topic: state.topic, method: state.method, lines: state.lines, current: state.current })); } catch { /* Reading still works when session storage is disabled. */ } }
function restoreDraft() {
  try {
    const d = JSON.parse(sessionStorage.getItem('sixfold.draft.v1'));
    if (!d || !Array.isArray(d.lines) || d.lines.length > 6 || !d.lines.every(n => [6,7,8,9].includes(n))) return;
    state.question = typeof d.question === 'string' ? d.question.slice(0,600) : '';
    state.topic = Object.hasOwn(TOPICS, d.topic) ? d.topic : 'general'; state.method = d.method === 'manual' ? 'manual' : 'digital'; state.lines = d.lines;
    if (d.current) state.current = cleanEntry(d.current);
  } catch { /* Ignore incomplete drafts, never journal data. */ }
}
restoreDraft();
function commit(entries) {
  if (storageError) { toast('Please recover or reset your journal in Privacy & your data first.'); return false; }
  try { journal = writeJournal(entries); updateCount(); return true; }
  catch { toast('Could not save on this device. Storage may be full or blocked. Download this reading to keep a copy.'); return false; }
}
function updateCount() { const el = $('#journal-count'); el.textContent = journal.length; el.hidden = !journal.length; }
function hexFigure(lines, extra = '') {
  return `<div class="hex-figure ${extra}" role="img" aria-label="Six lines, top to bottom: ${[...lines].reverse().map(n => `${n % 2 ? 'yang' : 'yin'}${n === 6 || n === 9 ? ', changing' : ''}`).join('; ')}">${[...lines].reverse().map(n => `<span class="hex-line ${n % 2 ? '' : 'yin'} ${n === 6 || n === 9 ? 'changing' : ''}"></span>`).join('')}</div>`;
}
function makeEntry(method = state.method) {
  return cleanEntry({ id: uuid(), createdAt: new Date().toISOString(), question: state.question.trim(), topic: state.topic, method, lines: [...state.lines], notes: '', action: '', outcome: '', reviewDate: '', reviewed: false });
}
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
function render() {
  const views = { home: homeView, casting: castingView, reading: readingView, journal: journalView, explore: exploreView, guide: guideView, privacy: privacyView };
  $('#main').innerHTML = `${storageError ? `<div class="notice" style="margin-top:24px">${esc(storageError)} <a href="#privacy">Manage data</a></div>` : ''}${(views[state.view] || homeView)()}`;
  document.querySelectorAll('[data-nav]').forEach(a => { const active = a.dataset.nav === state.view || a.dataset.nav === 'home' && ['casting','reading'].includes(state.view); a.classList.toggle('active', active); if (active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  const titles = { home: 'The six-line oracle', casting: 'Cast your reading', reading: 'Your reading', journal: 'Your reflection journal', explore: 'Explore the 64 hexagrams', guide: 'How it works', privacy: 'Privacy & your data' };
  document.title = `Sixfold — ${titles[state.view]}`; updateCount();
}
function route() {
  const hash = location.hash || '#home';
  if (hash === '#main') return;
  const shared = parseSharedCast(hash);
  if (shared) { state.lines = shared; state.question = ''; state.topic = 'general'; state.current = makeEntry('shared'); state.view = 'reading'; persistDraft(); history.replaceState(null, '', '#reading'); }
  else if (/^#entry=/.test(hash)) { const entry = journal.find(e => e.id === hash.slice(7)); if (entry) { state.current = { ...entry, lines: [...entry.lines] }; state.view = 'reading'; } else { state.view = 'journal'; toast('That reading is not in this device’s journal.'); } }
  else { state.view = ['home','casting','reading','journal','explore','guide','privacy'].includes(hash.slice(1)) ? hash.slice(1) : 'home'; if (state.view === 'reading' && !state.current) state.view = 'home'; if (state.view === 'casting' && state.lines.length === 6 && state.current) state.view = 'reading'; }
  render(); window.scrollTo(0,0); $('#main').focus({ preventScroll: true });
}

function homeView() {
  return `${state.lines.length || state.current ? `<div class="resume-banner"><p>${state.current ? 'Your latest reading is still here.' : `Your reading is in progress · ${state.lines.length} of 6 lines`}</p><button class="text-button" data-action="resume">${state.current ? 'Return to reading' : 'Continue casting'}</button></div>` : ''}
  <section class="hero" aria-labelledby="home-title"><div><span class="eyebrow">THE SIX-LINE ORACLE</span><h1 id="home-title">A little perspective.<br><em>A new possibility.</em></h1><p>For the questions that stay on your mind.<br>Take a breath, cast six lines, and find a different<br class="desktop-break"> way to look at what comes next.</p><div class="quiet-proof"><span>${icon('check')} Free to use</span><span>${icon('lock')} Private by design</span><span>${icon('circle')} A few quiet minutes</span></div></div>
  <div class="oracle-art" aria-hidden="true"><div class="orbit"></div><div class="orbit two"></div><div class="orbit three"></div><span class="art-star">✧</span><span class="art-star second">✧</span><div class="art-hex"><span class="hex-line"></span><span class="hex-line yin"></span><span class="hex-line yin"></span><span class="hex-line"></span><span class="hex-line yin"></span><span class="hex-line"></span></div><div class="art-caption">SIX LINES. A SPACE TO SEE DIFFERENTLY.</div></div></section>
  <div class="section-label"><span>A MOMENT OF CLARITY STARTS HERE</span></div>
  <div class="home-workspace"><section class="panel question-panel"><span class="eyebrow">YOUR NEXT CHAPTER</span><h2>What’s on your mind?</h2><p class="subtext">Bring one question. Leave room for a different perspective.</p>
  <div class="topic-chips" role="group" aria-label="Reading topic">${Object.entries(TOPICS).map(([key,t]) => `<button type="button" class="chip ${state.topic === key ? 'selected' : ''}" aria-pressed="${state.topic === key}" data-topic="${key}">${icon(t.icon)}${t.name}</button>`).join('')}</div>
  <form id="question-form"><div class="label-row"><label for="question">Your question</label><span class="optional">Optional · you can hold it in mind</span></div><textarea id="question" name="question" maxlength="600" placeholder="${esc(TOPICS[state.topic].question)}">${esc(state.question)}</textarea><div class="input-meta"><button type="button" class="text-button" data-action="prompt">Try a suggested question</button><span id="question-length">${state.question.length}/600</span></div>
  <p class="method-label">How would you like to cast?</p><div class="method-options" role="group" aria-label="Casting method"><button type="button" data-method="digital" class="method-option ${state.method === 'digital' ? 'selected' : ''}" aria-pressed="${state.method === 'digital'}">${icon('coins')}<div><span>Digital coins</span><small>Take it one toss at a time</small></div></button><button type="button" data-method="manual" class="method-option ${state.method === 'manual' ? 'selected' : ''}" aria-pressed="${state.method === 'manual'}">${icon('hand')}<div><span>My own coins</span><small>Enter your six results</small></div></button></div>
  <div class="form-foot"><button class="btn primary" type="submit">${icon('sparkles')}Begin my reading</button><p>No account. No payment.<br>Just a moment for you.</p></div></form></section>
  <aside class="panel aside-panel"><div><span class="eyebrow" style="color:var(--peach);margin-bottom:14px">AN OLD PRACTICE, A FRESH PERSPECTIVE</span><h2>A small ritual.<br>A little room to think.</h2><div class="steps"><div class="mini-step"><div class="step-icon">${icon('pen')}</div><div><h3>Bring your question</h3><p>A decision, a relationship, an idea.<br>Start with what matters to you.</p></div></div><div class="mini-step"><div class="step-icon">${icon('coins')}</div><div><h3>Let six lines take shape</h3><p>Three coins, six tosses. An ancient pattern becomes a lens for your question.</p></div></div><div class="mini-step"><div class="step-icon">${icon('book')}</div><div><h3>Make the meaning your own</h3><p>Reflect, choose a small next step, and return to it in your private journal.</p></div></div></div></div><div class="sample-link"><p>Curious before you begin?</p><button class="text-button" data-action="sample">Explore a sample</button></div></aside></div>
  <p class="bottom-note">${icon('info')}Rooted in the I Ching’s six-line tradition. Made for reflection, not certainty about the future.</p>`;
}

function castingView() {
  const count = state.lines.length;
  return `<div class="narrow"><div class="breadcrumb"><span><i>${iconPaths.check ? '✓' : '1'}</i>Your question</span><span class="current"><i>2</i>Six lines</span><span><i>3</i>Your reading</span></div><div class="casting-header"><h1>${count === 6 ? 'Your six lines are complete.' : 'A breath. A toss. A new line.'}</h1><p class="question-quote">${esc(state.question || 'Hold your question gently in mind.')}</p></div>
  <div class="casting-grid"><section class="panel cast-stage"><span class="eyebrow" style="margin-bottom:10px">${state.method === 'manual' ? 'YOUR OWN COINS' : 'THE THREE-COIN METHOD'}</span><h2>${count === 6 ? 'Ready when you are.' : `Cast line ${count + 1} of 6`}</h2>
  ${state.method === 'digital' ? `<div class="coins" aria-label="${state.coins ? state.coins.map(n=>n===3?'Heads':'Tails').join(', ') : 'Three coins ready to toss'}">${[0,1,2].map(i => `<div class="coin ${state.coins ? '' : 'idle'} ${state.rolling ? 'flipping' : ''}">${state.coins ? state.coins[i] === 3 ? 'H' : 'T' : ''}</div>`).join('')}</div>` : count < 6 ? `<p class="cast-help">Toss three coins together. Heads = 3, tails = 2.<br>Add their values and select the total.</p><div class="manual-options">${[6,7,8,9].map(n => `<button data-line="${n}" class="manual-value" aria-label="Enter ${n}: ${LINE_TYPES[n].name}"><strong>${n}</strong><span>${LINE_TYPES[n].name}</span></button>`).join('')}</div>` : `<div class="coins"><div class="coin">✓</div></div>`}
  <div class="cast-result-label" role="status" aria-live="polite">${count && !state.rolling ? `Line ${count} · ${state.lines.at(-1)} · ${LINE_TYPES[state.lines.at(-1)].name}` : 'Your first toss becomes the bottom line.'}</div>
  ${count === 6 ? `<button class="btn primary" data-action="reveal">${icon('sparkles')}Reveal my reading</button>` : state.method === 'digital' ? `<button class="btn primary" data-action="toss" ${state.rolling ? 'disabled' : ''}>${icon('coins')}${state.rolling ? 'The coins are turning…' : `Toss for line ${count + 1}`}</button>` : ''}
  <p class="cast-help">${count === 6 ? 'Take a moment. The meaning is yours to explore.' : 'Heads = 3 · Tails = 2<br>6 and 9 are changing lines. 7 and 8 stay steady.'}</p></section>
  <section class="panel cast-preview" aria-label="Your hexagram"><header><h3>Your emerging hexagram</h3><span>${count} / 6 lines</span></header><div class="line-stack">${[5,4,3,2,1,0].map(i => { const n = state.lines[i]; return `<div class="cast-line ${i === count ? 'next' : ''}"><span class="line-number">${i + 1}</span><span class="hex-line ${n ? n % 2 ? '' : 'yin' : 'empty'} ${n === 6 || n === 9 ? 'changing' : ''}"></span><span class="line-meta ${n === 6 || n === 9 ? 'changing' : ''}">${n ? `${n} · ${n===6 || n===9 ? 'changing' : 'steady'}` : i === count ? 'Next line' : 'Waiting'}</span></div>`; }).join('')}</div><p class="help-bottom">Built from the bottom up.<br><span style="color:var(--peach)">Warm lines</span> change into their opposite.</p></section></div>
  <div class="cast-actions"><button class="text-button" data-action="undo" ${!count || state.rolling ? 'disabled' : ''}>Undo last line</button><button class="text-button" data-action="edit-question" ${state.rolling ? 'disabled' : ''}>Edit question</button></div><p class="bottom-note">${icon('lock')}Your question and cast stay in this browser.</p></div>`;
}

function readingView() {
  const e = state.current; if (!e) return homeView();
  const r = readLines(e.lines); const saved = journal.some(x => x.id === e.id); const t = TOPICS[e.topic];
  return `<div class="wide"><header class="reading-top"><div><span class="eyebrow">${e.method === 'sample' ? 'A SAMPLE READING' : e.method === 'shared' ? 'A SHARED CAST · QUESTION NOT INCLUDED' : 'YOUR MOMENT OF PERSPECTIVE'}</span><h1>Let’s look at it differently.</h1><p class="question-quote">${esc(e.question || 'A question held quietly in mind.')}</p><p class="meta-line">${dateLabel(e.createdAt)} · ${esc(t.name)} · ${r.changing.length ? `${r.changing.length} changing ${r.changing.length === 1 ? 'line' : 'lines'}` : 'No changing lines'}</p></div><div class="button-row"><button class="btn ${saved ? 'secondary' : 'primary'}" data-action="save">${icon(saved ? 'check' : 'book')}<span>${saved ? 'Saved to journal' : 'Save to journal'}</span></button><button class="btn secondary" data-action="share" aria-label="Copy anonymous cast link">${icon('share')}Share cast</button></div></header>
  <div class="reading-layout"><aside class="reading-symbols"><div class="panel hex-card ${r.relating ? '' : 'single'}"><div><span class="eyebrow">THE PRESENT LENS</span>${hexFigure(e.lines)}<span class="hex-number">Hexagram ${r.primary.number}</span><h2>${r.primary.name}</h2><p class="pinyin">${r.primary.pinyin}</p><p class="hex-caption">${r.primary.upper.name} above ${r.primary.lower.name}</p></div>${r.relating ? `<div class="relating-card"><span class="eyebrow" style="color:var(--peach)">A RELATED PERSPECTIVE</span>${hexFigure(r.relating.bits.map(b=>b?7:8))}<span class="hex-number">Hexagram ${r.relating.number}</span><h3>${r.relating.name}</h3><p>${r.relating.upper.name} above ${r.relating.lower.name}</p></div>` : ''}</div><p class="reading-disclaimer">${r.relating ? 'The relating hexagram is formed by flipping the changing lines. It is another lens to explore, not a guaranteed future.' : 'There are no changing lines in this cast. Stay with the primary hexagram’s reflection.'}</p></aside>
  <div class="reading-content"><section class="meaning-block"><span class="eyebrow">THE HEART OF YOUR READING</span><h2>${r.primary.theme}.</h2><p>${r.primary.reflection}</p><div class="reflection-callout"><span class="eyebrow">A QUESTION TO SIT WITH</span><p>${r.primary.question}</p></div></section>
  ${r.relating ? `<section class="panel"><div class="section-title">${icon('compass')}<h2>A different angle</h2></div><p class="small-copy">${r.relating.reflection}</p><p class="small-copy" style="color:var(--accent);margin-top:14px">Consider: ${r.relating.question}</p></section>` : ''}
  <section class="panel"><div class="section-title">${icon('sparkles')}<h2>${r.changing.length ? 'Where to pay attention' : 'Room to stay with it'}</h2></div><p class="small-copy">${r.changing.length ? 'Original prompts for each changing line’s position. These are reflection cues, not translations of classical line texts.' : 'A steady cast offers a single pattern to consider. There is no need to invent a change or cast again to get a different answer.'}</p>${r.changing.map(n => `<div class="changing-item"><h3><span class="line-badge">Line ${n}</span>${LINE_LENSES[n-1].title}</h3><p>${LINE_LENSES[n-1].text}</p></div>`).join('')}</section>
  <section class="panel"><div class="section-title">${icon(t.icon)}<h2>Bring it back to ${e.topic === 'general' ? 'your life' : t.name.toLowerCase()}</h2></div><p>${t.prompt}</p><div class="reflection-callout"><span class="eyebrow">ONE SMALL NEXT STEP</span><p>${r.primary.action}</p></div><p class="small-copy">${t.action}</p></section>
  <section class="panel journal-form"><div class="section-title">${icon('pen')}<h2>Make the meaning your own</h2></div><p class="small-copy">What resonates? What doesn’t? Your perspective matters more than any interpretation.</p><label for="notes">My reflection</label><textarea id="notes" data-entry-field="notes" maxlength="10000" placeholder="What does this bring up for you?">${esc(e.notes)}</textarea><label for="action">The next step I choose</label><textarea id="action" data-entry-field="action" maxlength="2000" placeholder="One small, specific thing I can do…" style="min-height:85px">${esc(e.action)}</textarea><div class="two-fields"><div><label for="reviewDate">Revisit on <span class="optional">(optional)</span></label><input id="reviewDate" type="date" data-entry-field="reviewDate" value="${esc(e.reviewDate)}"><p class="review-note">Shown in your journal. No notifications are sent.</p></div><div><label class="checkbox-label" style="margin-top:49px"><input type="checkbox" data-entry-field="reviewed" ${e.reviewed ? 'checked' : ''}>I’ve revisited this reading</label></div></div><label for="outcome">When I look back</label><textarea id="outcome" data-entry-field="outcome" maxlength="10000" placeholder="What happened? What did you learn?">${esc(e.outcome)}</textarea><p id="save-state" class="save-state">${saved ? 'Saved on this device. Changes save automatically.' : 'Not saved yet. Add this reading to your journal to keep it.'}</p><div class="button-row"><button class="btn ${saved ? 'secondary' : 'primary'}" data-action="save">${icon(saved?'check':'book')}<span>${saved ? 'Saved to journal' : 'Save to journal'}</span></button><button class="btn secondary" data-action="download-reading">${icon('download')}Download reading</button>${saved ? `<button class="text-button" style="margin-left:auto" data-action="delete-entry">Delete reading</button>` : ''}</div></section>
  <details class="details-block"><summary>See the calculation & method</summary><div class="details-content"><p>Three coins per line. Heads = 3, tails = 2. The first cast is the bottom line. Six and nine change; seven and eight do not.</p><div class="table-wrap"><table class="data-table"><thead><tr><th>Position</th><th>Value</th><th>Line</th><th>Transformation</th></tr></thead><tbody>${[5,4,3,2,1,0].map(i => `<tr><td>${i+1}${i===5?' · top':i===0?' · bottom':''}</td><td>${e.lines[i]}</td><td>${LINE_TYPES[e.lines[i]].name}</td><td>${LINE_TYPES[e.lines[i]].detail}</td></tr>`).join('')}</tbody></table></div><p>Primary: ${r.primary.number}, ${r.primary.name}. ${r.relating ? `Relating: ${r.relating.number}, ${r.relating.name}.` : 'No separate relating hexagram.'} Inner (nuclear): ${r.nuclear.number}, ${r.nuclear.name}; formed from positions 2–3–4 and 3–4–5.</p><p>Sixfold uses the King Wen sequence. It does not calculate Na Jia, Six Relatives, Six Spirits, calendrical strengths, or event timing. <a class="text-button" href="#guide">Read about the method</a>.</p></div></details>
  <p class="reading-disclaimer">These are original, rule-based reflections, not an AI prediction or a classical text translation. Use them as prompts alongside real-world information and your own judgment. <a class="text-button" href="#home">Start a new reading</a></p></div></div></div>`;
}

function isDue(e) { return !e.reviewed && e.reviewDate && e.reviewDate <= localDay(); }
function filteredEntries() { const q = state.search.trim().toLowerCase(); return journal.filter(e => (state.filter === 'all' || state.filter === 'reviewed' && e.reviewed || state.filter === 'due' && isDue(e)) && (!q || `${e.question} ${e.notes} ${e.action} ${e.outcome} ${readLines(e.lines).primary.name} ${TOPICS[e.topic].name}`.toLowerCase().includes(q))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); }
function journalResults() {
  const list = filteredEntries();
  if (!list.length) return `<div class="empty-state">${icon('book')}<h2>${journal.length ? 'No readings found.' : 'A place to return to yourself.'}</h2><p>${journal.length ? 'Try a different search or filter. Your other readings are still here.' : 'Save a reading, record a small next step, and return later to see what changed. Your journal lives only in this browser.'}</p>${journal.length ? '<button class="btn secondary" data-action="clear-filters">Clear filters</button>' : '<a class="btn primary" href="#home">Begin my first reading</a>'}</div>`;
  return `<div class="journal-list">${list.map(e => { const r=readLines(e.lines); return `<button class="journal-entry" data-open-entry="${esc(e.id)}">${hexFigure(e.lines)}<div class="entry-info"><span class="entry-date">${dateLabel(e.createdAt)} · ${TOPICS[e.topic].name}</span><h3>${esc(e.question || 'A question held in mind')}</h3><p>${r.primary.number} · ${r.primary.name}${r.relating ? ` / ${r.relating.number} · ${r.relating.name}` : ''}</p></div><span class="status-pill ${e.reviewed ? 'reviewed' : isDue(e) ? 'due' : ''}">${e.reviewed ? 'Revisited' : isDue(e) ? 'Ready to revisit' : e.reviewDate ? `Revisit ${e.reviewDate}` : 'Open reflection'}</span></button>`; }).join('')}</div>`;
}
function journalView() { return `<section><header class="page-head with-actions"><div><span class="eyebrow">A CONVERSATION WITH YOURSELF</span><h1>Your reflection journal.</h1><p>Keep the questions. Notice the patterns. See how far you’ve come.</p></div><div class="button-row"><button class="btn secondary small-btn" data-action="import">${icon('upload')}Import</button><button class="btn secondary small-btn" data-action="export" ${journal.length ? '' : 'disabled'}>${icon('download')}Back up journal</button></div></header><div class="stats"><div class="stat"><strong>${journal.length}</strong><span>saved readings</span></div><div class="stat"><strong>${journal.filter(isDue).length}</strong><span>ready to revisit</span></div><div class="stat"><strong>${journal.filter(e=>e.reviewed).length}</strong><span>revisited</span></div></div><div class="toolbar"><div class="search-wrap">${icon('search')}<input type="search" id="journal-search" aria-label="Search your journal" placeholder="Search questions, notes, or hexagrams" value="${esc(state.search)}"></div><div class="filters" role="group" aria-label="Journal filter">${[['all','All readings'],['due','Ready to revisit'],['reviewed','Revisited']].map(([key,label])=>`<button class="filter ${state.filter===key?'selected':''}" aria-pressed="${state.filter===key}" data-filter="${key}">${label}</button>`).join('')}</div></div><div id="journal-results" aria-live="polite">${journalResults()}</div><p class="bottom-note">${icon('lock')}Stored on this device, in this browser. Export a backup before clearing browser data or switching devices.</p></section>`; }

function libraryResults() {
  const q = state.librarySearch.trim().toLowerCase();
  const list = HEXAGRAMS.filter(h => !q || `${h.number} ${h.name} ${h.pinyin} ${h.theme}`.toLowerCase().includes(q));
  return `${list.length ? `<div class="library-grid">${list.map(h=>`<button class="library-card" data-hexagram="${h.number}">${hexFigure(linesForNumber(h.number))}<div><span class="number">${String(h.number).padStart(2,'0')} · ${h.pinyin}</span><h3>${h.name}</h3><p>${h.theme}</p></div></button>`).join('')}</div>` : '<div class="empty-state"><h2>No matching hexagrams.</h2><p>Try a number from 1 to 64, a name, or a theme such as “clarity”.</p></div>'}`;
}
function exploreView() { return `<section><header class="page-head"><span class="eyebrow">THE BOOK OF CHANGES</span><h1>64 patterns. Many perspectives.</h1><p>A library of human moments: beginnings, pauses, connection, change. Explore each hexagram in the traditional King Wen order.</p></header><div class="toolbar"><div class="search-wrap">${icon('search')}<input id="library-search" type="search" aria-label="Search the hexagram library" placeholder="Search by name, number, or theme" value="${esc(state.librarySearch)}"></div><p class="small-copy">Original reflections · All 64 hexagrams</p></div><div id="library-results" aria-live="polite">${libraryResults()}</div></section>`; }

function guideView() { return `<div class="wide"><header class="page-head"><span class="eyebrow">A LITTLE CONTEXT</span><h1>Ancient patterns.<br>Your own perspective.</h1><p>You don’t need to know the I Ching to begin. Here’s what you’re doing when you cast six lines.</p></header><div class="guide-layout"><aside class="guide-menu"><span>The practice</span><span>The three coins</span><span>Reading the pattern</span><span>Make it your own</span><a class="btn primary" href="#home">Begin a reading</a></aside><article class="prose"><h2>A space to think</h2><p>Sixfold is a beginner-friendly six-line oracle inspired by the I Ching, or Book of Changes. Its 64 hexagrams combine solid and broken lines into patterns traditionally used for divination and reflection.</p><p>Here, the pattern is an invitation to consider your question from another angle. It does not know your future, another person’s thoughts, or the right answer to a decision. You remain the person who chooses what to do.</p><h2>Three coins, six times</h2><p>Choose a question about something that matters to you. Open questions such as “What should I consider?” leave more room to reflect than demands for a certain outcome. You can type your question or keep it in mind.</p><p>Each toss uses three coins. In Sixfold, <strong>heads = 3 and tails = 2</strong>. Add the three values to get one line. Repeat six times. Your first toss is the bottom line; the sixth is the top.</p><div class="table-wrap"><table class="data-table"><thead><tr><th>Total</th><th>Line</th><th>What happens</th><th>Chance</th></tr></thead><tbody><tr><td>6</td><td>Changing yin</td><td>Broken becomes solid</td><td>1 in 8</td></tr><tr><td>7</td><td>Steady yang</td><td>Solid stays solid</td><td>3 in 8</td></tr><tr><td>8</td><td>Steady yin</td><td>Broken stays broken</td><td>3 in 8</td></tr><tr><td>9</td><td>Changing yang</td><td>Solid becomes broken</td><td>1 in 8</td></tr></tbody></table></div><p>Coin-face conventions differ among traditions. Choose a convention before casting and use it consistently. Digital coins use your browser’s secure random generator with the same probabilities as three fair coins. Your question does not influence the random result.</p><h2>One pattern, sometimes two</h2><p>The six lines form your primary hexagram. The bottom three lines make the lower trigram, and the top three make the upper trigram. Sixfold identifies the combination using the King Wen sequence.</p><p>If any lines are 6 or 9, they flip to form a relating hexagram. Explore it as an additional perspective, not a promised destination. When no lines change, the reading stays with the primary hexagram. We do not single out one “dominant” changing line.</p><div class="panel"><h3>What this first edition includes</h3><p>Traditional three-coin probabilities, correct line transformations, all 64 hexagrams, and original English reflections. Changing-line prompts are about a line’s position; they are not the classical texts for that hexagram’s individual lines.</p><p><strong>About Liu Yao:</strong> full traditional Na Jia / Wen Wang Gua analysis also uses calendrical data, Six Relatives, Six Spirits, and other relationships. Sixfold does not calculate those layers or predict event timing. This is an approachable six-line I Ching product, not a professional Liu Yao charting system.</p></div><h2>Turn a reading into something useful</h2><ol><li>Notice what resonates and what does not. You do not need to agree with the reading.</li><li>Separate real-world facts from your assumptions.</li><li>Choose a small, reversible next step.</li><li>Save the reading and set a date to revisit it. Record what happened without trying to make it fit the interpretation.</li></ol><p>For decisions involving health, legal matters, money, or personal safety, use qualified guidance and real-world evidence. An oracle is not a substitute for either.</p><h2>Method references & editorial approach</h2><p>The factual structure can be checked against the <a href="https://en.wikipedia.org/wiki/Hexagram_(I_Ching)#Lookup_table" target="_blank" rel="noopener noreferrer">King Wen lookup table</a>. For historical context, explore the <a href="https://ctext.org/book-of-changes" target="_blank" rel="noopener noreferrer">Book of Changes at the Chinese Text Project</a>. <a href="https://people.willamette.edu/~rloftus/Asia%20201/AS%20201%203CoinCasting.pdf" target="_blank" rel="noopener noreferrer">Hilary Barrett’s three-coin guide</a> explains the method with an alternative heads/tails convention.</p><p>Sixfold’s prose is original modern reflection writing. It does not reproduce a copyrighted translation, generate live AI readings, or claim classical authority. The deterministic calculation and tests are <a href="https://github.com/Jameslovecs/sixfold" target="_blank" rel="noopener noreferrer">open source</a>.</p><p><a class="btn primary" href="#home">Try your first reading</a></p></article></div></div>`; }

function privacyView() { return `<div class="narrow"><header class="page-head"><span class="eyebrow">YOUR QUESTIONS BELONG TO YOU</span><h1>Private by design.</h1><p>No account. No ads. No analytics added by Sixfold.</p></header><article class="prose"><h2>What stays on your device</h2><p>Your question, casts, and notes are processed in your browser. Saved readings live in this browser’s local storage. Your in-progress reading lives in session storage so you can refresh without losing your place. Sixfold does not send this content to an AI service or application database.</p><p>Local storage is not encrypted. Anyone with access to this browser profile may be able to see your journal. Private browsing, clearing website data, or switching browsers can remove or separate your readings.</p><h2>What the hosting service receives</h2><p>As with any website, the hosting provider receives ordinary web requests and may process information such as your IP address and browser details. Sixfold loads its fonts and application files from this site and includes no third-party analytics scripts.</p><h2>Sharing means sharing only the cast</h2><p>“Share cast” copies a link with the six line values. It does not include your question, topic, notes, journal identifier, or original date. Someone opening that link sees the same hexagrams with a general reflection. Downloads and backups include your private text, so share those files thoughtfully.</p><h2>Keep a backup</h2><p>Export your journal as a JSON file to move it to another device or keep a copy. Import merges new readings and preserves your existing version of a reading when identifiers match. The app supports up to 1,000 saved readings.</p><div class="button-row"><button class="btn secondary" data-action="export" ${journal.length ? '' : 'disabled'}>${icon('download')}Back up journal</button><button class="btn secondary" data-action="import">${icon('upload')}Import a backup</button>${storageError ? '<button class="btn secondary" data-action="raw-backup">Download unreadable data</button>' : ''}</div><h2>Offline use</h2><p>After a successful first visit, supported browsers cache the app so you can cast and read offline. Your journal remains local. Offline availability depends on your browser keeping the cached files; export your journal for a durable backup.</p><h2>Start fresh</h2><p>Remove your Sixfold journal and draft from this browser. This cannot be undone without a backup. It does not remove backups you have downloaded.</p><button class="btn danger" data-action="clear-data">${icon('trash')}Delete local journal & draft</button></article></div>`; }

function showDialog(title, body) {
  $('#dialog').innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2><button class="close-dialog" data-action="close-dialog" aria-label="Close dialog">${icon('close')}</button></div><div class="dialog-body">${body}</div>`;
  $('#dialog').showModal();
}
function closeDialog() { $('#dialog').close(); }
function openHexagram(number) {
  const h = readLines(linesForNumber(number)).primary;
  showDialog(`${number}. ${h.name}`, `<span class="eyebrow">${h.pinyin} · ${h.upper.name} above ${h.lower.name}</span>${hexFigure(linesForNumber(number))}<h3>${h.theme}.</h3><p>${h.reflection}</p><div class="reflection-callout"><span class="eyebrow">ASK YOURSELF</span><p>${h.question}</p></div><p><strong>A small next step:</strong> ${h.action}</p><p class="small-copy">An original Sixfold reflection, not a classical translation.</p><div class="button-row"><button class="btn secondary" data-hexagram="${number === 1 ? 64 : number-1}">Previous</button><button class="btn secondary" data-hexagram="${number === 64 ? 1 : number+1}">Next hexagram</button></div>`);
}
function download(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 10000);
}
function readingText(e) {
  const r = readLines(e.lines);
  return `SIXFOLD — A moment of perspective\n${dateLabel(e.createdAt)} · ${TOPICS[e.topic].name}\n\nQUESTION\n${e.question || '(Held in mind)'}\n\nCAST (bottom to top)\n${e.lines.join(', ')}\n\nPRIMARY: ${r.primary.number}. ${r.primary.name}\n${r.primary.theme}\n${r.primary.reflection}\n\nA QUESTION TO SIT WITH\n${r.primary.question}\n${r.relating ? `\nRELATING: ${r.relating.number}. ${r.relating.name}\n${r.relating.reflection}\n` : '\nNo changing lines.\n'}\nCHANGING LINE POSITION PROMPTS\n${r.changing.length ? r.changing.map(n=>`Line ${n}: ${LINE_LENSES[n-1].title}\n${LINE_LENSES[n-1].text}`).join('\n\n') : 'None.'}\n\nSMALL NEXT STEP\n${r.primary.action}\n\nMY REFLECTION\n${e.notes || '(Not recorded)'}\n\nMY CHOSEN ACTION\n${e.action || '(Not recorded)'}\n\nREVISIT DATE\n${e.reviewDate || '(Not set)'}\n\nLOOKING BACK\n${e.outcome || '(Not recorded)'}\n\nRevisited: ${e.reviewed ? 'Yes' : 'No'}\n\nOriginal modern reflection prompts; not a prediction or classical translation.\nFull calendrical Liu Yao / Na Jia analysis is not included.\nhttps://sixfold-oracle.jamesbonds520.chatgpt.site\n`;
}
function saveCurrent(quiet = false) {
  if (!state.current) return false;
  const next = journal.some(e => e.id === state.current.id) ? journal.map(e => e.id === state.current.id ? state.current : e) : [state.current, ...journal];
  if (!commit(next)) { if ($('#save-state')) $('#save-state').textContent = 'Not saved. Download this reading to keep your changes.'; return false; }
  if ($('#save-state')) $('#save-state').textContent = 'Saved on this device. Changes save automatically.';
  document.querySelectorAll('[data-action="save"]').forEach(b => { b.innerHTML = `${icon('check')}<span>Saved to journal</span>`; b.classList.remove('primary'); b.classList.add('secondary'); });
  if (!quiet) { toast('Saved to your private journal.'); render(); }
  return true;
}
async function toss() {
  if (state.rolling || state.lines.length >= 6) return;
  let result;
  try { result = castCoins(); } catch (err) { toast(err.message); return; }
  state.rolling = true; render();
  await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 780));
  state.coins = result.coins; state.lines.push(result.value); state.rolling = false; persistDraft();
  if (state.view === 'casting') { render(); $('[data-action="toss"], [data-action="reveal"]')?.focus({preventScroll:true}); }
}
async function share() {
  const url = location.origin + location.pathname + sharedPath(state.current.lines);
  try { await navigator.clipboard.writeText(url); toast('Link copied. Only the six lines are shared—not your question or notes.'); }
  catch { showDialog('Your anonymous cast link', `<p>Only the six lines are included. Your question and notes stay private.</p><input type="text" id="share-url" readonly aria-label="Anonymous cast link" value="${esc(url)}"><p class="small-copy">Select the link and copy it to share.</p>`); $('#share-url').select(); }
}

document.addEventListener('submit', event => {
  if (event.target.id !== 'question-form') return;
  event.preventDefault();
  const begin = () => { state.question = $('#question').value.trim(); state.lines=[]; state.coins=null; state.current=null; state.rolling=false; persistDraft(); go('#casting'); };
  if (state.lines.length && state.lines.length < 6 || state.current && !journal.some(e => e.id === state.current.id)) {
    showDialog('Begin a new reading?', '<p>This will replace your current unsaved draft. Save or download your current reading first if you want to keep it.</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">Keep my draft</button><button class="btn primary" id="confirm-new">Begin new reading</button></div>');
    $('#confirm-new').addEventListener('click', ()=>{ closeDialog(); begin(); });
  } else begin();
});

document.addEventListener('input', event => {
  const el = event.target;
  if (el.id === 'question') { state.question=el.value; $('#question-length').textContent=`${el.value.length}/600`; persistDraft(); }
  if (el.id === 'journal-search') { state.search=el.value; $('#journal-results').innerHTML=journalResults(); }
  if (el.id === 'library-search') { state.librarySearch=el.value; $('#library-results').innerHTML=libraryResults(); }
  if (el.dataset.entryField && state.current && el.type !== 'date') {
    state.current[el.dataset.entryField] = el.type === 'checkbox' ? el.checked : el.value;
    persistDraft();
    if (journal.some(e=>e.id===state.current.id)) saveCurrent(true);
  }
});
document.addEventListener('change', event => {
  const el=event.target;
  if (el.dataset.entryField === 'reviewDate' && state.current) { state.current.reviewDate=el.value; persistDraft(); if(journal.some(e=>e.id===state.current.id))saveCurrent(true); }
});

document.addEventListener('click', async event => {
  const button=event.target.closest('button'); if(!button || button.disabled)return;
  if(button.dataset.topic) { state.topic=button.dataset.topic; persistDraft(); render(); document.querySelector(`[data-topic="${state.topic}"]`)?.focus({preventScroll:true}); return; }
  if(button.dataset.method) { state.method=button.dataset.method; persistDraft(); render(); document.querySelector(`[data-method="${state.method}"]`)?.focus({preventScroll:true}); return; }
  if(button.dataset.line && state.lines.length < 6) { state.lines.push(Number(button.dataset.line)); persistDraft(); render(); (state.lines.length===6?$('[data-action="reveal"]'):$('[data-line="6"]'))?.focus({preventScroll:true}); return; }
  if(button.dataset.filter) { state.filter=button.dataset.filter; document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('selected',b.dataset.filter===state.filter);b.setAttribute('aria-pressed',String(b.dataset.filter===state.filter));}); $('#journal-results').innerHTML=journalResults(); return; }
  if(button.dataset.openEntry) {go(`#entry=${button.dataset.openEntry}`);return;}
  if(button.dataset.hexagram) {openHexagram(Number(button.dataset.hexagram));return;}
  const action=button.dataset.action;
  if(action==='prompt') { state.question=TOPICS[state.topic].question; $('#question').value=state.question; $('#question-length').textContent=`${state.question.length}/600`; $('#question').focus(); persistDraft(); }
  if(action==='resume')go(state.current?'#reading':'#casting');
  if(action==='toss')await toss();
  if(action==='undo'&&!state.rolling) {state.lines.pop();state.coins=null;state.current=null;persistDraft();render();}
  if(action==='reveal') {validateLines(state.lines);state.current=makeEntry();persistDraft();go('#reading');}
  if(action==='edit-question') {
    showDialog('A little more clarity', `<label class="field-label" for="edit-question">Your question (optional)</label><textarea id="edit-question" maxlength="600">${esc(state.question)}</textarea><p class="small-copy">Your existing lines will stay the same.</p><button class="btn primary" id="save-question">Continue casting</button>`);
    $('#save-question').addEventListener('click',()=>{state.question=$('#edit-question').value.trim();persistDraft();closeDialog();render();});
  }
  if(action==='sample') {
    const openSample=()=>{state.lines=[8,7,9,8,7,7];state.question='What should I consider as I start a new creative project?';state.topic='projects';state.current=makeEntry('sample');persistDraft();go('#reading');};
    if(state.lines.length || state.current) {showDialog('Open the sample?', '<p>This replaces your current draft. Saved journal entries will stay in your journal.</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">Keep my draft</button><button class="btn primary" id="confirm-sample">Open sample</button></div>');$('#confirm-sample').addEventListener('click',()=>{closeDialog();openSample();});}else openSample();
  }
  if(action==='save')saveCurrent();
  if(action==='share')await share();
  if(action==='download-reading') {download(readingText(state.current),`sixfold-reading-${state.current.createdAt.slice(0,10)}.txt`,'text/plain;charset=utf-8');toast('Your reading download includes your question and notes.');}
  if(action==='export') {download(backupJSON(journal),`sixfold-journal-${localDay()}.json`,'application/json');toast('Backup downloaded. Keep it somewhere private.');}
  if(action==='import')$('#import-file').click();
  if(action==='clear-filters') {state.filter='all';state.search='';render();}
  if(action==='close-dialog')closeDialog();
  if(action==='delete-entry') { showDialog('Delete this reading?', '<p>This removes the reading and its notes from this browser. You can restore it only if you have a backup.</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">Keep reading</button><button class="btn danger" data-action="confirm-delete">Delete reading</button></div>'); }
  if(action==='confirm-delete') { if(commit(journal.filter(e=>e.id!==state.current.id))) {state.current=null;state.lines=[];persistDraft();closeDialog();go('#journal');toast('Reading removed from this device.');} }
  if(action==='clear-data') {showDialog('Delete all local data?', '<p>This permanently removes your journal and current draft from this browser. Download a backup first if you want to keep your readings.</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">Keep my data</button><button class="btn danger" data-action="confirm-clear">Delete local data</button></div>');}
  if(action==='confirm-clear') {try {localStorage.removeItem(STORAGE_KEY);sessionStorage.removeItem('sixfold.draft.v1');journal=[];storageError='';state.current=null;state.lines=[];state.question='';state.coins=null;closeDialog();render();toast('Your local Sixfold journal and draft have been deleted.');}catch{toast('Browser storage is blocked. Please manage this site’s data in your browser settings.');}}
  if(action==='raw-backup') {try {download(localStorage.getItem(STORAGE_KEY)||'','sixfold-recovery.txt','text/plain');}catch{toast('This browser is blocking access to local storage.');}}
});

$('#import-file').addEventListener('change', async event => {
  const file=event.target.files[0]; if(!file)return;
  try {
    if(file.size>10_000_000)throw new Error('Please choose a backup smaller than 10 MB.');
    const merged=mergeBackup(journal,await file.text());const count=merged.length-journal.length;
    if(commit(merged)){render();toast(`${count} new ${count===1?'reading':'readings'} imported. Existing entries were kept.`);}
  }catch(err){toast(err instanceof SyntaxError?'This file is not valid JSON. Please select a Sixfold journal backup.':err.message);}
  event.target.value='';
});
$('#dialog').addEventListener('click', event => {if(event.target===$('#dialog')){const r=$('#dialog').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();}});
window.addEventListener('hashchange',route);
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){try{journal=loadJournal();storageError='';updateCount();if(state.view==='journal')render();}catch{storageError='Your journal could not be read. Open Privacy & your data to recover it.';toast(storageError);}}});
window.addEventListener('error',()=>toast('Something interrupted this action. Refresh to restore your draft; saved readings remain in your journal.'));
route();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{/* Offline support is optional. */}));
