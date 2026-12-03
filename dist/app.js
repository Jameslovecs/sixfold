import { timeframeFields } from './outlook-view.js';
import { resolveTimeframe } from './timeframe.js';
import { guidanceView, lensView, contextFields, actionPlanText } from './guidance-view.js';
import { cleanContext, inferContext } from './context.js';
import { readingText } from './reading-export.js';
import { castCoins, readLines as calculateReading, linesForNumber, validateLines, parseSharedCast, sharedPath } from './engine.js';
import { loadJournal, writeJournal, mergeBackup, backupJSON, cleanEntry, STORAGE_KEY } from './storage.js';
import { tr, getLanguage, setLanguage, localeData, localizeReading, hexagramSearchText } from './i18n.js';

let HEXAGRAMS, TOPICS, LINE_TYPES, LINE_LENSES;
function refreshLocaleData() {
  ({hexagrams:HEXAGRAMS, topics:TOPICS, lineTypes:LINE_TYPES, lineLenses:LINE_LENSES} = localeData());
}
refreshLocaleData();
const readLines = lines => localizeReading(calculateReading(lines));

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
const dateLabel = iso => new Intl.DateTimeFormat(getLanguage(), { month: 'short', day: 'numeric', year: 'numeric', timeZone:'UTC' }).format(new Date(iso))+' (UTC)';
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uuid = () => crypto.randomUUID?.() || `r${Date.now()}${crypto.getRandomValues(new Uint32Array(1))[0]}`;
let journal = [], storageError = '';
try { journal = loadJournal(); } catch { storageError = "Your journal could not be read. Your existing data has not been changed. Open Privacy & your data to download it before resetting storage."; }
const state = { view: 'home', question: '', timeframe: 'auto', deadline: '', topic: 'general', method: 'digital', lines: [], coins: null, current: null, rolling: false, filter: 'all', search: '', librarySearch: '' };
let toastTimer;
function toast(message) { $('#toast').textContent = tr(message); $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4200); }
function persistDraft() { try { sessionStorage.setItem('sixfold.draft.v1', JSON.stringify({ question: state.question, timeframe:state.timeframe, deadline:state.deadline, topic: state.topic, method: state.method, lines: state.lines, current: state.current })); } catch { /* Reading still works when session storage is disabled. */ } }
function restoreDraft() {
  try {
    const d = JSON.parse(sessionStorage.getItem('sixfold.draft.v1'));
    if (!d || !Array.isArray(d.lines) || d.lines.length > 6 || !d.lines.every(n => [6,7,8,9].includes(n))) return;
    const prefs=cleanContext(d);state.timeframe=prefs?.timeframe||'auto';state.deadline=prefs?.deadline||'';
    state.question = typeof d.question === 'string' ? d.question.slice(0,600) : '';
    state.topic = Object.hasOwn(TOPICS, d.topic) ? d.topic : 'general'; state.method = d.method === 'manual' ? 'manual' : 'digital'; state.lines = d.lines;
    if (d.current) state.current = cleanEntry(d.current);
  } catch { /* Ignore incomplete drafts, never journal data. */ }
}
restoreDraft();
function commit(entries) {
  if (storageError) { toast(tr("Please recover or reset your journal in Privacy & your data first.")); return false; }
  try { journal = writeJournal(entries); updateCount(); return true; }
  catch { toast(tr("Could not save on this device. Storage may be full or blocked. Download this reading to keep a copy.")); return false; }
}
function updateCount() { const el = $('#journal-count'); el.textContent = journal.length; el.hidden = !journal.length; }
function hexFigure(lines, extra = '') {
  const description = tr('Six lines, top to bottom: {lines}', {lines:[...lines].reverse().map(n => `${tr(n % 2 ? 'yang' : 'yin')}${n === 6 || n === 9 ? tr(', changing') : ''}`).join('; ')});
  return `<div class="hex-figure ${extra}" role="img" aria-label="${esc(description)}">${[...lines].reverse().map(n => `<span class="hex-line ${n % 2 ? '' : 'yin'} ${n === 6 || n === 9 ? 'changing' : ''}"></span>`).join('')}</div>`;
}

function makeEntry(method = state.method) {
  return cleanEntry({ id: uuid(), createdAt: new Date().toISOString(), question: state.question.trim(), context:{timeframe:state.timeframe,deadline:state.deadline}, topic: state.topic, method, lines: [...state.lines], notes: '', action: '', outcome: '', reviewDate: '', reviewed: false });
}
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
function render() {
  refreshLocaleData();
  document.documentElement.lang = getLanguage();
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  document.querySelector('[aria-label="Main navigation"], nav').setAttribute('aria-label', tr('Main navigation'));
  $('.site-header .brand').setAttribute('aria-label', tr('Sixfold home'));
  $('#language').value = getLanguage();
  $('#language').disabled = state.rolling;
  const views = { home: homeView, casting: castingView, reading: readingView, journal: journalView, explore: exploreView, guide: guideView, privacy: privacyView };
  $('#main').innerHTML = `${storageError ? `<div class="notice" style="margin-top:24px">${esc(tr(storageError))} <a href="#privacy">${tr("Manage data")}</a></div>` : ''}${(views[state.view] || homeView)()}`;
  document.querySelectorAll('[data-nav]').forEach(a => { const active = a.dataset.nav === state.view || a.dataset.nav === 'home' && ['casting','reading'].includes(state.view); a.classList.toggle('active', active); if (active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  const titles = { home: 'The six-line oracle', casting: 'Cast your reading', reading: 'Your reading', journal: 'Your reflection journal', explore: 'Explore the 64 hexagrams', guide: 'How it works', privacy: 'Privacy & your data' };
  document.title = `Sixfold — ${tr(titles[state.view])}`; updateCount();
}
function route() {
  const hash = location.hash || '#home';
  if (hash === '#main') return;
  const shared = parseSharedCast(hash);
  if (shared) { state.lines = shared; state.question = ''; state.timeframe='auto';state.deadline='';state.topic = 'general'; state.current = makeEntry('shared'); state.view = 'reading'; persistDraft(); history.replaceState(null, '', '#reading'); }
  else if (/^#entry=/.test(hash)) { const entry = journal.find(e => e.id === hash.slice(7)); if (entry) { state.current = { ...entry, lines: [...entry.lines] }; state.view = 'reading'; } else { state.view = 'journal'; toast(tr("That reading is not in this device’s journal.")); } }
  else { state.view = ['home','casting','reading','journal','explore','guide','privacy'].includes(hash.slice(1)) ? hash.slice(1) : 'home'; if (state.view === 'reading' && !state.current) state.view = 'home'; if (state.view === 'casting' && state.lines.length === 6 && state.current) state.view = 'reading'; }
  render(); window.scrollTo(0,0); $('#main').focus({ preventScroll: true });
}

function homeView() {
  return `${state.lines.length || state.current ? `<div class="resume-banner"><p>${state.current ? tr("Your latest reading is still here.") : tr('Your reading is in progress · {count} of 6 lines', {count:state.lines.length})}</p><button class="text-button" data-action="resume">${state.current ? tr("Return to reading") : tr("Continue casting")}</button></div>` : ''}
  <section class="hero" aria-labelledby="home-title"><div><span class="eyebrow">${tr("THE SIX-LINE ORACLE")}</span><h1 id="home-title">${tr("A little perspective.")}<br><em>${tr("A new possibility.")}</em></h1><p>${tr("For the questions that stay on your mind.")}<br>${tr("Take a breath, cast six lines, and find a different")}<br class="desktop-break"> ${tr("way to look at what comes next.")}</p><div class="quiet-proof"><span>${icon('check')} ${tr("Free to use")}</span><span>${icon('lock')} ${tr("Private by design")}</span><span>${icon('circle')} ${tr("A few quiet minutes")}</span></div></div>
  <div class="oracle-art" aria-hidden="true"><div class="orbit"></div><div class="orbit two"></div><div class="orbit three"></div><span class="art-star">✧</span><span class="art-star second">✧</span><div class="art-hex"><span class="hex-line"></span><span class="hex-line yin"></span><span class="hex-line yin"></span><span class="hex-line"></span><span class="hex-line yin"></span><span class="hex-line"></span></div><div class="art-caption">${tr("SIX LINES. A SPACE TO SEE DIFFERENTLY.")}</div></div></section>
  <div class="section-label"><span>${tr("A MOMENT OF CLARITY STARTS HERE")}</span></div>
  <div class="home-workspace"><section class="panel question-panel"><span class="eyebrow">${tr("YOUR NEXT CHAPTER")}</span><h2>${tr("What’s on your mind?")}</h2><p class="subtext">${tr("Name your goal, current stage, and what you need to decide.")}</p>
  <div class="topic-chips" role="group" aria-label="${tr("Reading topic")}">${Object.entries(TOPICS).map(([key,t]) => `<button type="button" class="chip ${state.topic === key ? 'selected' : ''}" aria-pressed="${state.topic === key}" data-topic="${key}">${icon(t.icon)}${t.name}</button>`).join('')}</div>
  <form id="question-form"><div class="label-row"><label for="question">${tr("Your question")}</label><span class="optional">${tr("Enter a question for a practical plan")}</span></div><textarea id="question" name="question" maxlength="600" placeholder="${esc(TOPICS[state.topic].question)}">${esc(state.question)}</textarea><div class="input-meta"><button type="button" class="text-button" data-action="prompt">${tr("Try a suggested question")}</button><span id="question-length">${state.question.length}/600</span></div>
  ${timeframeFields({timeframe:state.timeframe,deadline:state.deadline},new Date().toISOString().slice(0,10),'reading')}<p class="small-copy scope-hint">${tr("Choose the period you want this answer to cover. Saved readings keep their original dates.")}</p>
  <p class="method-label">${tr("How would you like to cast?")}</p><div class="method-options" role="group" aria-label="${tr("Casting method")}"><button type="button" data-method="digital" class="method-option ${state.method === 'digital' ? 'selected' : ''}" aria-pressed="${state.method === 'digital'}">${icon('coins')}<div><span>${tr("Digital coins")}</span><small>${tr("Take it one toss at a time")}</small></div></button><button type="button" data-method="manual" class="method-option ${state.method === 'manual' ? 'selected' : ''}" aria-pressed="${state.method === 'manual'}">${icon('hand')}<div><span>${tr("My own coins")}</span><small>${tr("Enter your six results")}</small></div></button></div>
  <div class="form-foot"><button class="btn primary" type="submit">${icon('sparkles')}${tr("Begin my reading")}</button><p>${tr("No account. No payment.")}<br>${tr("Just a moment for you.")}</p></div></form></section>
  <aside class="panel aside-panel"><div><span class="eyebrow" style="color:var(--peach);margin-bottom:14px">${tr("AN OLD PRACTICE, A FRESH PERSPECTIVE")}</span><h2>${tr("A small ritual.")}<br>${tr("A little room to think.")}</h2><div class="steps"><div class="mini-step"><div class="step-icon">${icon('pen')}</div><div><h3>${tr("Bring your question")}</h3><p>${tr("A decision, a relationship, an idea.")}<br>${tr("Start with what matters to you.")}</p></div></div><div class="mini-step"><div class="step-icon">${icon('coins')}</div><div><h3>${tr("Let six lines take shape")}</h3><p>${tr("Three coins, six tosses. An ancient pattern becomes a lens for your question.")}</p></div></div><div class="mini-step"><div class="step-icon">${icon('book')}</div><div><h3>${tr("Make the meaning your own")}</h3><p>${tr("Reflect, choose a small next step, and return to it in your private journal.")}</p></div></div></div></div><div class="sample-link"><p>${tr("Curious before you begin?")}</p><button class="text-button" data-action="sample">${tr("Explore a sample")}</button></div></aside></div>
  <p class="bottom-note">${icon('info')}${tr("Rooted in the I Ching’s six-line tradition. Made for reflection, not certainty about the future.")}</p>`;
}

function castingView() {
  const count = state.lines.length;
  return `<div class="narrow"><div class="breadcrumb"><span><i>${iconPaths.check ? '✓' : '1'}</i>${tr("Your question")}</span><span class="current"><i>2</i>${tr("Six lines")}</span><span><i>3</i>${tr("Your reading")}</span></div><div class="casting-header"><h1>${count === 6 ? tr("Your six lines are complete.") : tr("A breath. A toss. A new line.")}</h1><p class="question-quote">${esc(state.question || tr("Hold your question gently in mind."))}</p></div>
  <div class="casting-grid"><section class="panel cast-stage"><span class="eyebrow" style="margin-bottom:10px">${state.method === 'manual' ? tr("YOUR OWN COINS") : tr("THE THREE-COIN METHOD")}</span><h2>${count === 6 ? tr("Ready when you are.") : tr('Cast line {number} of 6', {number:count+1})}</h2>
  ${state.method === 'digital' ? `<div class="coins" aria-label="${state.coins ? state.coins.map(n=>n===3?tr("Heads"):tr("Tails")).join(', ') : tr("Three coins ready to toss")}">${[0,1,2].map(i => `<div class="coin ${state.coins ? '' : 'idle'} ${state.rolling ? 'flipping' : ''}">${state.coins ? state.coins[i] === 3 ? tr("H") : tr("T") : ''}</div>`).join('')}</div>` : count < 6 ? `<p class="cast-help">${tr("Toss three coins together. Heads = 3, tails = 2.")}<br>${tr("Add their values and select the total.")}</p><div class="manual-options">${[6,7,8,9].map(n => `<button data-line="${n}" class="manual-value" aria-label="${tr("Enter {value}: {name}", {value:n, name:LINE_TYPES[n].name})}"><strong>${n}</strong><span>${LINE_TYPES[n].name}</span></button>`).join('')}</div>` : `<div class="coins"><div class="coin">✓</div></div>`}
  <div class="cast-result-label" role="status" aria-live="polite">${count && !state.rolling ? `${tr("Line {number}", {number:count})} · ${state.lines.at(-1)} · ${LINE_TYPES[state.lines.at(-1)].name}` : tr("Your first toss becomes the bottom line.")}</div>
  ${count === 6 ? `<button class="btn primary" data-action="reveal">${icon('sparkles')}${tr("Reveal my reading")}</button>` : state.method === 'digital' ? `<button class="btn primary" data-action="toss" ${state.rolling ? 'disabled' : ''}>${icon('coins')}${state.rolling ? tr("The coins are turning…") : tr('Toss for line {number}', {number:count+1})}</button>` : ''}
  <p class="cast-help">${count === 6 ? tr("Take a moment. The meaning is yours to explore.") : tr("Heads = 3 · Tails = 2<br>6 and 9 are changing lines. 7 and 8 stay steady.")}</p></section>
  <section class="panel cast-preview" aria-label="${tr("Your hexagram")}"><header><h3>${tr("Your emerging hexagram")}</h3><span>${tr("{count} / 6 lines", {count})}</span></header><div class="line-stack">${[5,4,3,2,1,0].map(i => { const n = state.lines[i]; return `<div class="cast-line ${i === count ? 'next' : ''}"><span class="line-number">${i + 1}</span><span class="hex-line ${n ? n % 2 ? '' : 'yin' : 'empty'} ${n === 6 || n === 9 ? 'changing' : ''}"></span><span class="line-meta ${n === 6 || n === 9 ? 'changing' : ''}">${n ? `${n} · ${tr(n===6 || n===9 ? 'changing' : 'steady')}` : i === count ? tr("Next line") : tr("Waiting")}</span></div>`; }).join('')}</div><p class="help-bottom">${tr("Built from the bottom up.")}<br><span style="color:var(--peach)">${tr("Warm lines")}</span> ${tr("change into their opposite.")}</p></section></div>
  <div class="cast-actions"><button class="text-button" data-action="undo" ${!count || state.rolling ? 'disabled' : ''}>${tr("Undo last line")}</button><button class="text-button" data-action="edit-question" ${state.rolling ? 'disabled' : ''}>${tr("Edit question")}</button></div><p class="bottom-note">${icon('lock')}${tr("Your question and cast stay in this browser.")}</p></div>`;
}

function readingView() {
  const e=state.current;if(!e)return homeView();
  const r=readLines(e.lines),saved=journal.some(x=>x.id===e.id),t=TOPICS[e.topic];
  return `<div class="narrow reading-page"><header class="reading-top reading-top-brief"><div>${e.method==='shared'?`<span class="eyebrow">${tr('A SHARED CAST · QUESTION NOT INCLUDED')}</span>`:''}<h1>${esc(e.question||tr('Your reading'))}</h1><p class="meta-line">${dateLabel(e.createdAt)}</p></div></header>
  ${guidanceView(e,r)}
  <div class="reading-tools button-row"><button class="btn ${saved?'secondary':'primary'}" data-action="save">${icon(saved?'check':'book')}${saved?tr('Saved to journal'):tr('Save to journal')}</button><button class="btn secondary" data-action="share" aria-label="${tr('Copy anonymous cast link')}">${icon('share')}${tr('Share cast')}</button><button class="text-button" data-action="use-plan">${tr('Save this next step')}</button></div>
  <details class="details-block cast-details"><summary>${tr('See the hexagrams')} <span class="cast-summary">${esc(r.primary.name)}${r.relating?' / '+esc(r.relating.name):''}</span></summary><div class="details-content">
  <div class="reading-layout"><aside class="reading-symbols"><div class="panel hex-card ${r.relating ? '' : 'single'}"><div><span class="eyebrow">${tr("THE PRESENT LENS")}</span>${hexFigure(e.lines)}<span class="hex-number">${tr("Hexagram {number}", {number:r.primary.number})}</span><h2>${r.primary.name}</h2><p class="pinyin">${r.primary.pinyin}</p><p class="hex-caption">${tr("{upper} above {lower}", {upper:r.primary.upper.name,lower:r.primary.lower.name})}</p></div>${r.relating ? `<div class="relating-card"><span class="eyebrow" style="color:var(--peach)">${tr("A RELATED PERSPECTIVE")}</span>${hexFigure(r.relating.bits.map(b=>b?7:8))}<span class="hex-number">${tr("Hexagram {number}", {number:r.relating.number})}</span><h3>${r.relating.name}</h3><p>${tr("{upper} above {lower}", {upper:r.relating.upper.name,lower:r.relating.lower.name})}</p></div>` : ''}</div><p class="reading-disclaimer">${r.relating ? tr("The relating hexagram is formed by flipping the changing lines. It is another lens to explore, not a guaranteed future.") : tr("There are no changing lines in this cast. Stay with the primary hexagram’s reflection.")}</p></aside>
  <div class="reading-content">${lensView(e,r)}<details class="details-block original-reflections"><summary>${tr("Explore the original hexagram reflections")}</summary><div class="details-content"><section class="meaning-block"><span class="eyebrow">${tr("THE HEART OF YOUR READING")}</span><h2>${r.primary.theme}${getLanguage() === "en" ? "." : ""}</h2><p>${r.primary.reflection}</p><div class="reflection-callout"><span class="eyebrow">${tr("A QUESTION TO SIT WITH")}</span><p>${r.primary.question}</p></div></section>
  ${r.relating ? `<section class="panel"><div class="section-title">${icon('compass')}<h2>${tr("A different angle")}</h2></div><p class="small-copy">${r.relating.reflection}</p><p class="small-copy" style="color:var(--accent);margin-top:14px">${tr("Consider:")} ${r.relating.question}</p></section>` : ''}
  <section class="panel"><div class="section-title">${icon('sparkles')}<h2>${r.changing.length ? tr("Where to pay attention") : tr("Room to stay with it")}</h2></div><p class="small-copy">${r.changing.length ? tr("Original prompts for each changing line’s position. These are reflection cues, not translations of classical line texts.") : tr("A steady cast offers a single pattern to consider. There is no need to invent a change or cast again to get a different answer.")}</p>${r.changing.map(n => `<div class="changing-item"><h3><span class="line-badge">${tr("Line {number}", {number:n})}</span>${LINE_LENSES[n-1].title}</h3><p>${LINE_LENSES[n-1].text}</p></div>`).join('')}</section>
  <section class="panel"><div class="section-title">${icon(t.icon)}<h2>${tr("Bring it back to {topic}", {topic:e.topic === "general" ? tr("your life") : t.name.toLowerCase()})}</h2></div><p>${t.prompt}</p><div class="reflection-callout"><span class="eyebrow">${tr("ONE SMALL NEXT STEP")}</span><p>${r.primary.action}</p></div><p class="small-copy">${t.action}</p></section>
  </div></details>
</div></div>
  <details class="details-block"><summary>${tr("See the calculation & method")}</summary><div class="details-content"><p>${tr("Three coins per line. Heads = 3, tails = 2. The first cast is the bottom line. Six and nine change; seven and eight do not.")}</p><div class="table-wrap"><table class="data-table"><thead><tr><th>${tr("Position")}</th><th>${tr("Value")}</th><th>${tr("Line")}</th><th>${tr("Transformation")}</th></tr></thead><tbody>${[5,4,3,2,1,0].map(i => `<tr><td>${i+1}${i===5?tr(" · top"):i===0?tr(" · bottom"):''}</td><td>${e.lines[i]}</td><td>${LINE_TYPES[e.lines[i]].name}</td><td>${LINE_TYPES[e.lines[i]].detail}</td></tr>`).join('')}</tbody></table></div><p>${tr("Primary:")} ${r.primary.number}, ${r.primary.name}. ${r.relating ? `${tr("Relating:")} ${r.relating.number}, ${r.relating.name}.` : tr("No separate relating hexagram.")} ${tr("Inner (nuclear):")} ${r.nuclear.number}, ${r.nuclear.name}${tr("; formed from positions 2–3–4 and 3–4–5.")}</p><p>${tr("Sixfold uses the King Wen sequence. It does not calculate Na Jia, Six Relatives, Six Spirits, calendrical strengths, or event timing.")} <a class="text-button" href="#guide">${tr("Read about the method")}</a>.</p></div></details>
</div></details>
  <details class="details-block journal-details" ${e.notes||e.action||e.outcome?'open':''}><summary>${tr('My notes')}</summary><div class="details-content">
  <section class="panel journal-form"><div class="section-title">${icon('pen')}<h2>${tr("Make the meaning your own")}</h2></div><p class="small-copy">${tr("What resonates? What doesn’t? Your perspective matters more than any interpretation.")}</p><label for="notes">${tr("My reflection")}</label><textarea id="notes" data-entry-field="notes" maxlength="10000" placeholder="${tr("What does this bring up for you?")}">${esc(e.notes)}</textarea><label for="action">${tr("The next step I choose")}</label><textarea id="action" data-entry-field="action" maxlength="2000" placeholder="${tr("One small, specific thing I can do…")}" style="min-height:85px">${esc(e.action)}</textarea><div class="two-fields"><div><label for="reviewDate">${tr("Revisit on")} <span class="optional">${tr("(optional)")}</span></label><input id="reviewDate" type="date" data-entry-field="reviewDate" value="${esc(e.reviewDate)}"><p class="review-note">${tr("Shown in your journal. No notifications are sent.")}</p></div><div><label class="checkbox-label" style="margin-top:49px"><input type="checkbox" data-entry-field="reviewed" ${e.reviewed ? 'checked' : ''}>${tr("I’ve revisited this reading")}</label></div></div><label for="outcome">${tr("When I look back")}</label><textarea id="outcome" data-entry-field="outcome" maxlength="10000" placeholder="${tr("What happened? What did you learn?")}">${esc(e.outcome)}</textarea><p id="save-state" class="save-state">${saved ? tr("Saved on this device. Changes save automatically.") : tr("Not saved yet. Add this reading to your journal to keep it.")}</p><div class="button-row"><button class="btn ${saved ? 'secondary' : 'primary'}" data-action="save">${icon(saved?'check':'book')}<span>${saved ? tr("Saved to journal") : tr("Save to journal")}</span></button><button class="btn secondary" data-action="download-reading">${icon('download')}${tr("Download reading")}</button>${saved ? `<button class="text-button" style="margin-left:auto" data-action="delete-entry">${tr("Delete reading")}</button>` : ''}</div></section>
</div></details>
  <p class="reading-again"><a class="text-button" href="#home">${tr('Start a new reading')}</a></p></div>`;
}

function isDue(e) { return !e.reviewed && e.reviewDate && e.reviewDate <= localDay(); }
function filteredEntries() { const q = state.search.trim().toLowerCase(); return journal.filter(e => (state.filter === 'all' || state.filter === 'reviewed' && e.reviewed || state.filter === 'due' && isDue(e)) && (!q || `${e.question} ${e.notes} ${e.action} ${e.outcome} ${hexagramSearchText(calculateReading(e.lines).primary.number)} ${TOPICS[e.topic].name}`.toLowerCase().includes(q))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); }
function journalResults() {
  const list = filteredEntries();
  if (!list.length) return `<div class="empty-state">${icon('book')}<h2>${journal.length ? tr("No readings found.") : tr("A place to return to yourself.")}</h2><p>${journal.length ? tr("Try a different search or filter. Your other readings are still here.") : tr("Save a reading, record a small next step, and return later to see what changed. Your journal lives only in this browser.")}</p>${journal.length ? `<button class="btn secondary" data-action="clear-filters">${tr("Clear filters")}</button>` : `<a class="btn primary" href="#home">${tr("Begin my first reading")}</a>`}</div>`;
  return `<div class="journal-list">${list.map(e => { const r=readLines(e.lines); return `<button class="journal-entry" data-open-entry="${esc(e.id)}">${hexFigure(e.lines)}<div class="entry-info"><span class="entry-date">${dateLabel(e.createdAt)} · ${TOPICS[e.topic].name}</span><h3>${esc(e.question || tr("A question held in mind"))}</h3><p>${r.primary.number} · ${r.primary.name}${r.relating ? ` / ${r.relating.number} · ${r.relating.name}` : ''}</p></div><span class="status-pill ${e.reviewed ? 'reviewed' : isDue(e) ? 'due' : ''}">${e.reviewed ? tr("Revisited") : isDue(e) ? tr("Ready to revisit") : e.reviewDate ? tr("Revisit {date}", {date:e.reviewDate}) : tr("Open reflection")}</span></button>`; }).join('')}</div>`;
}
function journalView() { return `<section><header class="page-head with-actions"><div><span class="eyebrow">${tr("A CONVERSATION WITH YOURSELF")}</span><h1>${tr("Your reflection journal.")}</h1><p>${tr("Keep the questions. Notice the patterns. See how far you’ve come.")}</p></div><div class="button-row"><button class="btn secondary small-btn" data-action="import">${icon('upload')}${tr("Import")}</button><button class="btn secondary small-btn" data-action="export" ${journal.length ? '' : 'disabled'}>${icon('download')}${tr("Back up journal")}</button></div></header><div class="stats"><div class="stat"><strong>${journal.length}</strong><span>${tr("saved readings")}</span></div><div class="stat"><strong>${journal.filter(isDue).length}</strong><span>${tr("ready to revisit")}</span></div><div class="stat"><strong>${journal.filter(e=>e.reviewed).length}</strong><span>${tr("revisited")}</span></div></div><div class="toolbar"><div class="search-wrap">${icon('search')}<input type="search" id="journal-search" aria-label="${tr("Search your journal")}" placeholder="${tr("Search questions, notes, or hexagrams")}" value="${esc(state.search)}"></div><div class="filters" role="group" aria-label="${tr("Journal filter")}">${[['all',tr("All readings")],['due',tr("Ready to revisit")],['reviewed',tr("Revisited")]].map(([key,label])=>`<button class="filter ${state.filter===key?'selected':''}" aria-pressed="${state.filter===key}" data-filter="${key}">${label}</button>`).join('')}</div></div><div id="journal-results" aria-live="polite">${journalResults()}</div><p class="bottom-note">${icon('lock')}${tr("Stored on this device, in this browser. Export a backup before clearing browser data or switching devices.")}</p></section>`; }

function libraryResults() {
  const q = state.librarySearch.trim().toLowerCase();
  const list = HEXAGRAMS.filter(h => !q || hexagramSearchText(h.number).includes(q));
  return `${list.length ? `<div class="library-grid">${list.map(h=>`<button class="library-card" data-hexagram="${h.number}">${hexFigure(linesForNumber(h.number))}<div><span class="number">${String(h.number).padStart(2,'0')} · ${h.pinyin}</span><h3>${h.name}</h3><p>${h.theme}</p></div></button>`).join('')}</div>` : `<div class="empty-state"><h2>${tr("No matching hexagrams.")}</h2><p>${tr("Try a number from 1 to 64, a name, or a theme such as “clarity”.")}</p></div>`}`;
}
function exploreView() { return `<section><header class="page-head"><span class="eyebrow">${tr("THE BOOK OF CHANGES")}</span><h1>${tr("64 patterns. Many perspectives.")}</h1><p>${tr("A library of human moments: beginnings, pauses, connection, change. Explore each hexagram in the traditional King Wen order.")}</p></header><div class="toolbar"><div class="search-wrap">${icon('search')}<input id="library-search" type="search" aria-label="${tr("Search the hexagram library")}" placeholder="${tr("Search by name, number, or theme")}" value="${esc(state.librarySearch)}"></div><p class="small-copy">${tr("Original reflections · All 64 hexagrams")}</p></div><div id="library-results" aria-live="polite">${libraryResults()}</div></section>`; }

function guideView() { return `<div class="wide"><header class="page-head"><span class="eyebrow">${tr("A LITTLE CONTEXT")}</span><h1>${tr("Ancient patterns.")}<br>${tr("Your own perspective.")}</h1><p>${tr("You don’t need to know the I Ching to begin. Here’s what you’re doing when you cast six lines.")}</p></header><div class="guide-layout"><aside class="guide-menu"><span>${tr("The practice")}</span><span>${tr("The three coins")}</span><span>${tr("Reading the pattern")}</span><span>${tr("Make it your own")}</span><a class="btn primary" href="#home">${tr("Begin a reading")}</a></aside><article class="prose"><h2>${tr("A space to think")}</h2><p>${tr("Sixfold is a beginner-friendly six-line oracle inspired by the I Ching, or Book of Changes. Its 64 hexagrams combine solid and broken lines into patterns traditionally used for divination and reflection.")}</p><p>${tr("Here, the pattern is an invitation to consider your question from another angle. It does not know your future, another person’s thoughts, or the right answer to a decision. You remain the person who chooses what to do.")}</p><h2>${tr("Three coins, six times")}</h2><p>${tr("Choose a question about something that matters to you. Open questions such as “What should I consider?” leave more room to reflect than demands for a certain outcome. You can type your question or keep it in mind.")}</p><p>${tr("Each toss uses three coins. In Sixfold,")} <strong>${tr("heads = 3 and tails = 2")}</strong>${tr(". Add the three values to get one line. Repeat six times. Your first toss is the bottom line; the sixth is the top.")}</p><div class="table-wrap"><table class="data-table"><thead><tr><th>${tr("Total")}</th><th>${tr("Line")}</th><th>${tr("What happens")}</th><th>${tr("Chance")}</th></tr></thead><tbody><tr><td>6</td><td>${tr("Changing yin")}</td><td>${tr("Broken becomes solid")}</td><td>${tr("1 in 8")}</td></tr><tr><td>7</td><td>${tr("Steady yang")}</td><td>${tr("Solid stays solid")}</td><td>${tr("3 in 8")}</td></tr><tr><td>8</td><td>${tr("Steady yin")}</td><td>${tr("Broken stays broken")}</td><td>${tr("3 in 8")}</td></tr><tr><td>9</td><td>${tr("Changing yang")}</td><td>${tr("Solid becomes broken")}</td><td>${tr("1 in 8")}</td></tr></tbody></table></div><p>${tr("Coin-face conventions differ among traditions. Choose a convention before casting and use it consistently. Digital coins use your browser’s secure random generator with the same probabilities as three fair coins. Your question does not influence the random result.")}</p><h2>${tr("One pattern, sometimes two")}</h2><p>${tr("The six lines form your primary hexagram. The bottom three lines make the lower trigram, and the top three make the upper trigram. Sixfold identifies the combination using the King Wen sequence.")}</p><p>${tr("If any lines are 6 or 9, they flip to form a relating hexagram. Explore it as an additional perspective, not a promised destination. When no lines change, the reading stays with the primary hexagram. We do not single out one “dominant” changing line.")}</p><div class="panel"><h3>${tr("What this first edition includes")}</h3><p>${tr("Traditional three-coin probabilities, correct line transformations, all 64 hexagrams, and original reflections in English and Simplified Chinese. Changing-line prompts are about a line’s position; they are not the classical texts for that hexagram’s individual lines.")}</p><p><strong>${tr("About Liu Yao:")}</strong> ${tr("full traditional Na Jia / Wen Wang Gua analysis also uses calendrical data, Six Relatives, Six Spirits, and other relationships. Sixfold does not calculate those layers or predict event timing. This is an approachable six-line I Ching product, not a professional Liu Yao charting system.")}</p></div><h2>${tr("Question-led guidance")}</h2><p>${tr("Your question and optional details select a practical plan for job applications, income or savings goals, products, relationships, decisions, or study. Choose a time window, then read the assessment, its reasons, what would change it, and a review date. You can refine these details without casting again. Unrecognized questions ask for context instead of inventing an answer.")}</p><p>${tr("The question and your selected details choose the practical plan. Hexagrams add a separate symbolic lens. These are locally prepared recommendations, not a live AI reading or a live web search.")}</p><p>${tr("Source links and a research date appear with each relevant plan. The numbered steps and timeboxes are our recommendations; they are not employer requirements or predictions of event timing.")}</p><h2>${tr("Turn a reading into something useful")}</h2><ol><li>${tr("Notice what resonates and what does not. You do not need to agree with the reading.")}</li><li>${tr("Separate real-world facts from your assumptions.")}</li><li>${tr("Choose a small, reversible next step.")}</li><li>${tr("Save the reading and set a date to revisit it. Record what happened without trying to make it fit the interpretation.")}</li></ol><p>${tr("For decisions involving health, legal matters, money, or personal safety, use qualified guidance and real-world evidence. An oracle is not a substitute for either.")}</p><h2>${tr("Method references & editorial approach")}</h2><p>${tr("The factual structure can be checked against the")} <a href="https://en.wikipedia.org/wiki/Hexagram_(I_Ching)#Lookup_table" target="_blank" rel="noopener noreferrer">${tr("King Wen lookup table")}</a>${tr(". For historical context, explore the")} <a href="https://ctext.org/book-of-changes" target="_blank" rel="noopener noreferrer">${tr("Book of Changes at the Chinese Text Project")}</a>. <a href="https://people.willamette.edu/~rloftus/Asia%20201/AS%20201%203CoinCasting.pdf" target="_blank" rel="noopener noreferrer">${tr("Hilary Barrett’s three-coin guide")}</a> ${tr("explains the method with an alternative heads/tails convention.")}</p><p>${tr("Sixfold’s prose is original modern reflection writing. It does not reproduce a copyrighted translation, generate live AI readings, or claim classical authority. The deterministic calculation and tests are")} <a href="https://github.com/Jameslovecs/sixfold" target="_blank" rel="noopener noreferrer">${tr("open source")}</a>.</p><p><a class="btn primary" href="#home">${tr("Try your first reading")}</a></p></article></div></div>`; }

function privacyView() { return `<div class="narrow"><header class="page-head"><span class="eyebrow">${tr("YOUR QUESTIONS BELONG TO YOU")}</span><h1>${tr("Private by design.")}</h1><p>${tr("No account. No ads. No analytics added by Sixfold.")}</p></header><article class="prose"><p>${tr("Your language choice is remembered on this device. Questions and notes are never translated or sent elsewhere.")}</p><h2>${tr("What stays on your device")}</h2><p>${tr("Your question, casts, and notes are processed in your browser. Saved readings live in this browser’s local storage. Your in-progress reading lives in session storage so you can refresh without losing your place. Sixfold does not send this content to an AI service or application database.")}</p><p>${tr("Local storage is not encrypted. Anyone with access to this browser profile may be able to see your journal. Private browsing, clearing website data, or switching browsers can remove or separate your readings.")}</p><h2>${tr("What the hosting service receives")}</h2><p>${tr("As with any website, the hosting provider receives ordinary web requests and may process information such as your IP address and browser details. Sixfold loads its fonts and application files from this site and includes no third-party analytics scripts.")}</p><h2>${tr("Sharing means sharing only the cast")}</h2><p>${tr("“Share cast” copies a link with the six line values. It does not include your question, topic, notes, journal identifier, or original date. Someone opening that link sees the same hexagrams with a general reflection. Downloads and backups include your private text, so share those files thoughtfully.")}</p><h2>${tr("Keep a backup")}</h2><p>${tr("Export your journal as a JSON file to move it to another device or keep a copy. Import merges new readings and preserves your existing version of a reading when identifiers match. The app supports up to 1,000 saved readings.")}</p><div class="button-row"><button class="btn secondary" data-action="export" ${journal.length ? '' : 'disabled'}>${icon('download')}${tr("Back up journal")}</button><button class="btn secondary" data-action="import">${icon('upload')}${tr("Import a backup")}</button>${storageError ? `<button class="btn secondary" data-action="raw-backup">${tr("Download unreadable data")}</button>` : ''}</div><h2>${tr("Offline use")}</h2><p>${tr("After a successful first visit, supported browsers cache the app so you can cast and read offline. Your journal remains local. Offline availability depends on your browser keeping the cached files; export your journal for a durable backup.")}</p><h2>${tr("Start fresh")}</h2><p>${tr("Remove your Sixfold journal and draft from this browser. This cannot be undone without a backup. It does not remove backups you have downloaded.")}</p><button class="btn danger" data-action="clear-data">${icon('trash')}${tr("Delete local journal & draft")}</button></article></div>`; }

function showDialog(title, body) {
  $('#dialog').innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2><button class="close-dialog" data-action="close-dialog" aria-label="${tr("Close dialog")}">${icon('close')}</button></div><div class="dialog-body">${body}</div>`;
  $('#dialog').showModal();
}
function closeDialog() { $('#dialog').close(); }
function openHexagram(number) {
  const h = readLines(linesForNumber(number)).primary;
  showDialog(`${number}. ${h.name}`, `<span class="eyebrow">${h.pinyin} · ${tr("{upper} above {lower}", {upper:h.upper.name,lower:h.lower.name})}</span>${hexFigure(linesForNumber(number))}<h3>${h.theme}${getLanguage() === "en" ? "." : ""}</h3><p>${h.reflection}</p><div class="reflection-callout"><span class="eyebrow">${tr("ASK YOURSELF")}</span><p>${h.question}</p></div><p><strong>${tr("A small next step:")}</strong> ${h.action}</p><p class="small-copy">${tr("An original Sixfold reflection, not a classical translation.")}</p><div class="button-row"><button class="btn secondary" data-hexagram="${number === 1 ? 64 : number-1}">${tr("Previous")}</button><button class="btn secondary" data-hexagram="${number === 64 ? 1 : number+1}">${tr("Next hexagram")}</button></div>`);
}
function download(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 10000);
}

function saveCurrent(quiet = false) {
  if (!state.current) return false;
  const next = journal.some(e => e.id === state.current.id) ? journal.map(e => e.id === state.current.id ? state.current : e) : [state.current, ...journal];
  if (!commit(next)) { if ($('#save-state')) $('#save-state').textContent = tr("Not saved. Download this reading to keep your changes."); return false; }
  if ($('#save-state')) $('#save-state').textContent = tr("Saved on this device. Changes save automatically.");
  document.querySelectorAll('[data-action="save"]').forEach(b => { b.innerHTML = `${icon('check')}<span>${tr("Saved to journal")}</span>`; b.classList.remove('primary'); b.classList.add('secondary'); });
  if (!quiet) { toast(tr("Saved to your private journal.")); render(); }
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
  try { await navigator.clipboard.writeText(url); toast(tr("Link copied. Only the six lines are shared—not your question or notes.")); }
  catch { showDialog(tr("Your anonymous cast link"), `<p>${tr("Only the six lines are included. Your question and notes stay private.")}</p><input type="text" id="share-url" readonly aria-label="${tr("Anonymous cast link")}" value="${esc(url)}"><p class="small-copy">${tr("Select the link and copy it to share.")}</p>`); $('#share-url').select(); }
}

document.addEventListener('submit', event => {
  if (event.target.id === 'context-form') {
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.target));
    const updated=cleanEntry({...state.current,question:data.question.trim(),context:cleanContext(data)});
    const scope=resolveTimeframe(updated,getLanguage());if(!scope.valid){toast(scope.error);return;}
    state.current=updated;
    state.question=state.current.question;
    persistDraft();
    if(journal.some(e=>e.id===state.current.id))saveCurrent(true);
    render();
    $('#answer-title').setAttribute('tabindex','-1');$('#answer-title').focus({preventScroll:true});
    $('#question-answer').scrollIntoView({block:'start',behavior:'instant'});
    toast('Your answer has been updated. Your six lines are unchanged.');
    return;
  }
  if (event.target.id !== 'question-form') return;
  event.preventDefault();
  const begin = () => { state.question = $('#question').value.trim(); state.lines=[]; state.coins=null; state.current=null; state.rolling=false; persistDraft(); go('#casting'); };
  if (state.lines.length && state.lines.length < 6 || state.current && !journal.some(e => e.id === state.current.id)) {
    showDialog(tr("Begin a new reading?"), `<p>${tr("This will replace your current unsaved draft. Save or download your current reading first if you want to keep it.")}</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">${tr("Keep my draft")}</button><button class="btn primary" id="confirm-new">${tr("Begin new reading")}</button></div>`);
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
  if (el.id === 'reading-timeframe' || el.id === 'context-timeframe') {
    const prefix=el.id.startsWith('reading')?'reading':'context',custom=el.value==='custom';
    $('#'+prefix+'-deadline-field').hidden=!custom;$('#'+prefix+'-deadline').disabled=!custom;$('#'+prefix+'-deadline').required=custom;
    if(prefix==='reading'){state.timeframe=el.value;persistDraft();}return;
  }
  if(el.id==='reading-deadline'){state.deadline=el.value;persistDraft();return;}
  if (el.id === 'context-intent' || el.id === 'context-question') {
    const data=Object.fromEntries(new FormData($('#context-form')));
    const context=cleanContext({...data,...((el.id==='context-intent'||data.intent==='auto')?{stage:'auto',role:'auto',target:''}:{})});
    const draft={question:data.question,context,createdAt:state.current.createdAt};
    $('#context-fields').innerHTML=contextFields(draft);
    return;
  }
  if (el.id === 'language') {
    const scrollY = window.scrollY;
    const refinement=$('#context-form')?Object.fromEntries(new FormData($('#context-form'))):null;
    const openDetails = [...document.querySelectorAll('details')].map(d => d.open);
    persistDraft();
    const remembered = setLanguage(el.value);
    render();
    document.querySelectorAll('details').forEach((d, i) => { d.open = !!openDetails[i]; });
    if(refinement && $('#context-form')){
      $('#context-question').value=refinement.question;$('#context-intent').value=refinement.intent;
      $('#context-fields').innerHTML=contextFields({question:refinement.question,context:cleanContext(refinement),createdAt:state.current.createdAt});
    }
    window.scrollTo(0, scrollY);
    $('#language').focus({preventScroll:true});
    toast(remembered ? 'Language updated. Your readings and notes are unchanged.' : 'Language changed for this visit. Your browser could not save the preference.');
    return;
  }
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
    showDialog(tr("A little more clarity"), `<label class="field-label" for="edit-question">${tr("Your question (optional)")}</label><textarea id="edit-question" maxlength="600">${esc(state.question)}</textarea><p class="small-copy">${tr("Your existing lines will stay the same.")}</p><button class="btn primary" id="save-question">${tr("Continue casting")}</button>`);
    $('#save-question').addEventListener('click',()=>{state.question=$('#edit-question').value.trim();persistDraft();closeDialog();render();});
  }
  if(action==='sample') {
    const openSample=()=>{state.lines=[8,7,9,8,7,7];state.question=tr("What should I consider as I start a new creative project?");state.topic='projects';state.timeframe='auto';state.deadline='';state.current=makeEntry('sample');persistDraft();go('#reading');};
    if(state.lines.length || state.current) {showDialog(tr("Open the sample?"), `<p>${tr("This replaces your current draft. Saved journal entries will stay in your journal.")}</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">${tr("Keep my draft")}</button><button class="btn primary" id="confirm-sample">${tr("Open sample")}</button></div>`);$('#confirm-sample').addEventListener('click',()=>{closeDialog();openSample();});}else openSample();
  }
  if(action==='edit-context') {const details=$('.context-refiner');details.open=true;$('#context-timeframe').focus();return;}
  if(action==='use-review'){
    const scope=resolveTimeframe(state.current,getLanguage());
    if(scope.valid){state.current.reviewDate=scope.review;persistDraft();if(journal.some(e=>e.id===state.current.id))saveCurrent(true);render();toast('Review date added. Save the reading to keep it.');}
  }
  if(action==='use-plan') {
    const plan=actionPlanText(state.current,readLines(state.current.lines));
    const usePlan=()=>{state.current.action=plan;persistDraft();if(journal.some(e=>e.id===state.current.id))saveCurrent(true);render();$('#action').focus();toast('Plan added to your chosen action. Save the reading to keep it.');};
    if(state.current.action.trim() && state.current.action!==plan){
      showDialog(tr('Replace your chosen action?'),`<p>${tr('You already wrote an action. Keep it, or replace it with the suggested plan.')}</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">${tr('Keep my action')}</button><button class="btn primary" id="confirm-plan">${tr('Use suggested plan')}</button></div>`);
      $('#confirm-plan').addEventListener('click',()=>{closeDialog();usePlan();});
    } else usePlan();
  }
  if(action==='save')saveCurrent();
  if(action==='share')await share();
  if(action==='download-reading') {download(readingText(state.current),`sixfold-reading-${state.current.createdAt.slice(0,10)}.txt`,'text/plain;charset=utf-8');toast(tr("Your reading download includes your question and notes."));}
  if(action==='export') {download(backupJSON(journal),`sixfold-journal-${localDay()}.json`,'application/json');toast(tr("Backup downloaded. Keep it somewhere private."));}
  if(action==='import')$('#import-file').click();
  if(action==='clear-filters') {state.filter='all';state.search='';render();}
  if(action==='close-dialog')closeDialog();
  if(action==='delete-entry') { showDialog(tr("Delete this reading?"), `<p>${tr("This removes the reading and its notes from this browser. You can restore it only if you have a backup.")}</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">${tr("Keep reading")}</button><button class="btn danger" data-action="confirm-delete">${tr("Delete reading")}</button></div>`); }
  if(action==='confirm-delete') { if(commit(journal.filter(e=>e.id!==state.current.id))) {state.current=null;state.lines=[];persistDraft();closeDialog();go('#journal');toast(tr("Reading removed from this device."));} }
  if(action==='clear-data') {showDialog(tr("Delete all local data?"), `<p>${tr("This permanently removes your journal and current draft from this browser. Download a backup first if you want to keep your readings.")}</p><div class="button-row"><button class="btn secondary" data-action="close-dialog">${tr("Keep my data")}</button><button class="btn danger" data-action="confirm-clear">${tr("Delete local data")}</button></div>`);}
  if(action==='confirm-clear') {try {localStorage.removeItem(STORAGE_KEY);sessionStorage.removeItem('sixfold.draft.v1');journal=[];storageError='';state.current=null;state.lines=[];state.question='';state.timeframe='auto';state.deadline='';state.coins=null;closeDialog();render();toast(tr("Your local Sixfold journal and draft have been deleted."));}catch{toast(tr("Browser storage is blocked. Please manage this site’s data in your browser settings."));}}
  if(action==='raw-backup') {try {download(localStorage.getItem(STORAGE_KEY)||'','sixfold-recovery.txt','text/plain');}catch{toast(tr("This browser is blocking access to local storage."));}}
});

$('#import-file').addEventListener('change', async event => {
  const file=event.target.files[0]; if(!file)return;
  try {
    if(file.size>10_000_000)throw new Error(tr("Please choose a backup smaller than 10 MB."));
    const merged=mergeBackup(journal,await file.text());const count=merged.length-journal.length;
    if(commit(merged)){render();toast(tr(count === 1 ? tr("{count} new reading imported. Existing entries were kept.") : tr("{count} new readings imported. Existing entries were kept."), {count}));}
  }catch(err){toast(err instanceof SyntaxError?tr("This file is not valid JSON. Please select a Sixfold journal backup."):err.message);}
  event.target.value='';
});
$('#dialog').addEventListener('click', event => {if(event.target===$('#dialog')){const r=$('#dialog').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();}});
window.addEventListener('hashchange',route);
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){try{journal=loadJournal();storageError='';updateCount();if(state.view==='journal')render();}catch{storageError="Your journal could not be read. Open Privacy & your data to recover it.";toast(storageError);}}});
window.addEventListener('error',()=>toast(tr("Something interrupted this action. Refresh to restore your draft; saved readings remain in your journal.")));
route();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{/* Offline support is optional. */}));
