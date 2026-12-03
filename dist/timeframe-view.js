import { getLanguage,tr } from './i18n.js';
import { HORIZON_OPTIONS } from './timeframe.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function timeframeFields(context={},start='',prefix='context'){
  const selected=context.timeframe||'auto';
  return `<div class="timeframe-fields"><div><label for="${prefix}-timeframe">${tr('Time scope')}</label><select id="${prefix}-timeframe" name="timeframe">${Object.entries(HORIZON_OPTIONS).map(([key,text])=>`<option value="${key}" ${selected===key?'selected':''}>${esc(text[getLanguage()==='zh-CN'?1:0])}</option>`).join('')}</select></div><div id="${prefix}-deadline-field" ${selected==='custom'?'':'hidden'}><label for="${prefix}-deadline">${tr('End date')}</label><input id="${prefix}-deadline" name="deadline" type="date" min="${esc(start)}" max="9998-12-31" value="${esc(context.deadline||'')}" ${selected==='custom'?'required':'disabled'}></div></div>`;
}
