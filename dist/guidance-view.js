import { timeframeFields } from './timeframe-view.js';
import { castDay } from './timeframe.js';
import { getLanguage,tr } from './i18n.js';
import { interpretQuestion } from './guidance.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function contextFields(entry){return timeframeFields(entry.context,castDay(entry),'context');}
function explanation(g){
  return `<div class="cast-reasons"><h3>${tr('Primary hexagram')}</h3><p><strong>${esc(g.primary.name)}</strong> · ${esc(g.primary.meaning)}</p><h3>${esc(g.movingLabel)}</h3>${g.moving.map(m=>`<div class="moving-reason"><h4>${esc(m.label)}</h4><p>${esc(m.meaning)}</p><span>${esc(m.basisLabel)}</span></div>`).join('')}<p class="small-copy">${esc(g.changingNote)}</p>${g.relating?`<h3>${tr('Relating hexagram')}</h3><p><strong>${esc(g.relating.name)}</strong> · ${esc(g.relating.meaning)}</p>`:''}<p class="small-copy">${esc(g.method)}</p><p class="small-copy">${esc(g.scope.note)}</p><div class="cast-source-links">${g.sources.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`).join(' · ')}</div></div>`;
}
export function guidanceView(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage()),b=g.brief,s=g.scope;
  return `<section id="question-answer" class="panel question-answer answer-brief" aria-labelledby="answer-title"><div class="brief-scope"><span>${tr('Time scope')}: ${esc(s.label)}${s.origin==='default'?` · ${tr('For now')}`:''}</span><button class="text-button" data-action="edit-context">${tr('Change')}</button></div>${s.valid?`<span class="brief-date">${s.start} – ${s.end}</span>`:`<p class="notice" role="alert">${esc(s.error)}</p>`}${s.expired?`<p class="brief-expired">${tr('This period has ended. Keep the dates and record what happened.')}</p>`:''}
  <p class="cast-reading-label">${tr('SYMBOLIC READING')} · ${esc(g.primary.name)}${g.relating?' / '+esc(g.relating.name):''}</p><h2 id="answer-title">${esc(b.answer)}</h2><dl class="brief-points"><div><dt>${tr('Why this cast')}</dt><dd>${esc(b.reason)}</dd></div><div><dt>${tr('What the cast suggests')}</dt><dd>${esc(b.next)}</dd></div></dl>
  ${s.valid?`<div class="brief-review"><span>${tr('Review on')} <time datetime="${s.review}">${s.review}</time></span><button class="text-button" data-action="use-review">${tr('Add to journal')}</button></div>`:''}<p class="brief-limit">${tr('Symbolic guidance, not a promised outcome.')}</p>
  <details class="context-refiner" ${!s.valid?'open':''}><summary>${tr('Edit question or period')}</summary><form id="context-form"><label for="context-question">${tr('Your question')}</label><textarea id="context-question" name="question" maxlength="600">${esc(entry.question)}</textarea><div id="context-fields">${contextFields(entry)}</div><button type="submit" class="btn primary">${tr('Update my answer')}</button></form></details>
  <details class="details-block full-guidance"><summary>${tr('Full explanation')}</summary><div class="details-content">${explanation(g)}</div></details></section>`;
}
export function actionPlanText(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage()),s=g.scope;
  return [s.valid?`${tr('Time scope')}: ${s.start} – ${s.end}`:s.error,g.brief.next,s.valid?`${tr('First review:')} ${s.review}`:''].filter(Boolean).join('\n');
}
export function briefText(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage()),b=g.brief,s=g.scope;
  return [tr('SYMBOLIC READING'),s.valid?`${tr('Time scope')}: ${s.label} · ${s.start} – ${s.end} (UTC)`:s.error,s.origin==='default'?tr('For now'):'',s.expired?tr('This period has ended. Keep the dates and record what happened.'):'',b.answer,`${tr('Why this cast')}: ${b.reason}`,`${tr('What the cast suggests')}: ${b.next}`,s.valid?`${tr('First review:')} ${s.review}`:'',tr('Symbolic guidance, not a promised outcome.'),...g.sources.map(s=>`${s.title}: ${s.url}`)].filter(Boolean).join('\n');
}
export function guidanceText(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage());
  return [briefText(entry,reading),`${tr('Primary hexagram')}: ${g.primary.name}`,g.primary.meaning,g.movingLabel,...g.moving.map(m=>`${m.label} · ${m.basisLabel}: ${m.meaning}`),g.relating?`${tr('Relating hexagram')}: ${g.relating.name} · ${g.relating.meaning}`:'',g.changingNote,g.method].filter(Boolean).join('\n');
}
