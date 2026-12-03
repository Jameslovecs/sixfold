import { briefReading } from './brief.js';
import { timeframeFields, outlookView, outlookText } from './outlook-view.js';
import { castDay } from './timeframe.js';
import { getLanguage, tr } from './i18n.js';
import { CONTEXT_OPTIONS, contextLabel, inferContext } from './context.js';
import { interpretQuestion, GUIDANCE_VERSION } from './guidance.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const options=(values,selected)=>Object.entries(values).map(([key,pair])=>`<option value="${key}" ${key===selected?'selected':''}>${esc(pair[getLanguage()==='zh-CN'?1:0])}</option>`).join('');
export function contextFields(entry,context=inferContext(entry.question,entry.context)) {
  const c=context,stages=CONTEXT_OPTIONS.stage[c.intent];
  return `${timeframeFields(entry.context,entry.createdAt?castDay(entry):'','context')}<div class="context-fields"><div><label for="context-stage">${tr('Current stage')}</label><select id="context-stage" name="stage">${options(stages,c.stage)}</select></div>${c.intent==='job'?`<div><label for="context-role">${tr('Target role')}</label><select id="context-role" name="role">${options(CONTEXT_OPTIONS.role,c.role)}</select></div>`:''}<div><label for="context-target">${c.intent==='job'?tr('Company or team'):tr('Name the target (optional)')}</label><input id="context-target" name="target" maxlength="100" value="${esc(c.target)}" placeholder="${c.intent==='job'?'OpenAI':tr('A project, person, or option')}"></div><div><label for="context-constraint">${tr('Main constraint')}</label><select id="context-constraint" name="constraint">${options(CONTEXT_OPTIONS.constraint,c.constraint)}</select></div><div><label for="context-environment">${tr('External conditions')}</label><select id="context-environment" name="environment">${options(CONTEXT_OPTIONS.environment,entry.context?.environment||'auto')}</select></div><div><label for="context-progress">${tr('Actual progress')}</label><select id="context-progress" name="progress">${options(CONTEXT_OPTIONS.progress,entry.context?.progress||'auto')}</select></div></div><label for="context-goal">${tr('Concrete target (optional)')}</label><input id="context-goal" name="goal" maxlength="160" value="${esc(entry.context?.goal||'')}" placeholder="${tr('An amount, a result, or a milestone')}"><label for="context-conditions">${tr('Known conditions (optional)')}</label><textarea id="context-conditions" name="conditions" maxlength="400" placeholder="${tr('What is actually helping or blocking you?')}">${esc(entry.context?.conditions||'')}</textarea>${c.intent==='wealth'?`<fieldset class="money-inputs"><legend>${tr('Optional: check a savings target')}</legend><p class="small-copy">${tr('Use the same currency for all three amounts. Leave them blank if your goal is not saving a fixed amount.')}</p>${[['goalAmount','Savings target'],['currentSaved','Already set aside for this goal'],['monthlyAvailable','Available each month after expenses']].map(([key,label])=>`<div><label for="money-${key}">${tr(label)}</label><input id="money-${key}" type="number" name="${key}" ${key==='monthlyAvailable'?'':'min="0"'} max="1000000000000" step="0.01" value="${esc(entry.context?.[key]??'')}"></div>`).join('')}</fieldset>`:''}`;
}
export function guidanceView(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage()),b=briefReading(entry,g,getLanguage()),s=g.outlook.scope;
  return `<section id="question-answer" class="panel question-answer answer-brief" aria-labelledby="answer-title">
  <div class="brief-scope"><span>${tr('Time scope')}: ${esc(s.label)}${s.origin==='default'?` · ${tr('For now')}`:''}</span><button class="text-button" data-action="edit-context">${tr('Change')}</button></div>
  ${s.valid?`<span class="brief-date">${s.start} – ${s.end}</span>`:''}
  ${s.expired?`<p class="brief-expired">${tr('This period has ended. Keep the dates and record what happened.')}</p>`:''}
  <h2 id="answer-title">${esc(b.answer)}</h2>
  <dl class="brief-points"><div><dt>${tr('Why')}</dt><dd>${esc(b.reason)}</dd></div><div><dt>${tr('Do this next')}</dt><dd>${esc(b.next)}</dd></div></dl>
  ${s.valid?`<div class="brief-review"><span>${tr('Review on')} <time datetime="${s.review}">${s.review}</time></span><button class="text-button" data-action="use-review">${tr('Add to journal')}</button></div>`:''}
  <p class="brief-limit">${tr('For reflection. No outcome is guaranteed.')}</p>
  <details class="context-refiner" ${!s.valid?'open':''}><summary>${tr('Edit details')}</summary><form id="context-form"><p class="small-copy">${tr('No need to cast again.')}</p><label for="context-question">${tr('Your question')}</label><textarea id="context-question" name="question" maxlength="600">${esc(entry.question)}</textarea><label for="context-intent">${tr('What is this question about?')}</label><select id="context-intent" name="intent">${options(CONTEXT_OPTIONS.intent,entry.context?.intent||'auto')}</select><div id="context-fields">${contextFields(entry,g.context)}</div><p class="small-copy">${tr('These details stay on this device.')}</p><button type="submit" class="btn primary">${tr('Update my answer')}</button></form></details>
  <details class="details-block full-guidance"><summary>${tr('Full explanation')}</summary><div class="details-content">
  ${outlookView(g.outlook)}
  <div class="context-summary"><span>${tr('Based on:')}</span>${g.context.target?`<span>${esc(g.context.target)}</span>`:''}${g.context.intent==='job'?`<span>${esc(g.roleLabel)}</span>`:''}<span>${esc(g.stageLabel)}</span></div>
  ${g.assumptions.length?`<ul class="assumptions">${g.assumptions.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
  <div class="action-header"><h3>${tr('What to do next')}</h3><span>${tr('Suggested plan · adjust to your deadline')}</span></div><ol class="action-plan">${g.steps.map((s,index)=>`<li><div class="plan-step-heading"><span class="plan-index" aria-hidden="true">${index+1}</span><div><span class="plan-when">${esc(s.when)}</span><h4>${esc(s.title)}</h4></div></div><p>${esc(s.body)}</p><p class="done-check"><strong>${tr('Done when:')}</strong> ${esc(s.done)}</p></li>`).join('')}</ol>
  <div class="reality-checks"><div><h3>${tr('The main trap')}</h3><p>${esc(g.risk)}</p></div><div><h3>${tr('How to judge progress')}</h3><p>${esc(g.checkpoint)}</p></div></div>
  <details class="details-block answer-sources"><summary>${tr('Why this advice · sources & limits')}</summary><div class="details-content"><p>${tr('The question and your selected details choose the practical plan. Hexagrams add a separate symbolic lens. These are locally prepared recommendations, not a live AI reading or a live web search.')}</p>${g.sources.length?`<ul class="source-list">${g.sources.map(s=>`<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><p>${esc(s.note)}</p></li>`).join('')}</ul>`:''}<p>${tr('Research reviewed:')} ${GUIDANCE_VERSION}. ${tr('The suggested steps and timeboxes are Sixfold’s editorial advice, not requirements from the sources. Check the original source for updates.')}</p><p>${tr('Traditional Liu Yao also uses specific methods such as Na Jia, Six Relatives, and calendrical relationships. Those layers are not calculated here.')}</p></div></details>
  </div></details></section>`;
}
export function lensView(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage());
  if(!g.lenses.length)return '';
  return `<section class="panel question-lenses"><span class="eyebrow">${tr('HOW THE CAST RELATES TO YOUR QUESTION')}</span><h2>${tr('A symbolic lens on your next step')}</h2>${g.lenses.map(l=>`<div class="question-lens"><h3>${tr(l.position==='primary'?'Primary:':'Relating:')} ${l.number} · ${esc(l.name)}</h3><p>${esc(l.meaning)}</p><div class="lens-application"><span>${tr('Applied to your question:')}</span><p>${esc(l.application)}</p></div></div>`).join('')}<p class="small-copy">${esc(g.lensMethod)}</p>${[reading.primary.number,reading.relating?.number].some(n=>n===16||n===31)?`<p class="small-copy">${tr('Historical text:')} ${[reading.primary,reading.relating].filter(h=>h&&[16,31].includes(h.number)).map(h=>`<a class="text-button" href="https://zh.wikisource.org/wiki/周易/${h.number===16?'豫':'咸'}" target="_blank" rel="noopener noreferrer">${esc(h.name)}</a>`).join(' · ')}</p>`:''}</section>`;
}
export function actionPlanText(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage()),b=briefReading(entry,g,getLanguage()),s=g.outlook.scope;
  if(!s.valid)return s.error;
  return `${tr('Time scope')}: ${s.start} – ${s.end}\n${b.next}\n${tr('First review:')} ${s.review}`;
}
export function briefText(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage()),b=briefReading(entry,g,getLanguage()),s=g.outlook.scope;
  return [s.valid?`${tr('Time scope')}: ${s.label} · ${s.start} – ${s.end} (UTC)`:s.error,s.origin==='default'?tr('For now'):'',s.expired?tr('This period has ended. Keep the dates and record what happened.'):'','',b.answer,`${tr('Why')}: ${b.reason}`,`${tr('Do this next')}: ${b.next}`,s.valid?`${tr('First review:')} ${s.review}`:'','',tr('For reflection. No outcome is guaranteed.'),'',...g.sources.map(source=>`${source.title}: ${source.url}`)].filter(Boolean).join('\n');
}
export function guidanceText(entry,reading){
  const g=interpretQuestion(entry,reading,getLanguage());
  return [tr('ANSWERING YOUR QUESTION'),g.headline,g.answer,'',outlookText(g.outlook),'',...g.assumptions,'',tr('What to do next'),...g.steps.flatMap((s,i)=>[`${i+1}. ${s.when} · ${s.title}`,s.body,`${tr('Done when:')} ${s.done}`,'']),tr('The main trap'),g.risk,'',tr('How to judge progress'),g.checkpoint,'',tr('HOW THE CAST RELATES TO YOUR QUESTION'),...g.lenses.flatMap(l=>[`${l.number} · ${l.name}`,l.meaning,l.application]),g.lensMethod,'',g.limit,'',...g.sources.flatMap(s=>[s.title,s.note,s.url]),`${tr('Research reviewed:')} ${g.version}`].join('\n');
}
