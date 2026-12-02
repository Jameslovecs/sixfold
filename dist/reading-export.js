import { guidanceText } from './guidance-view.js';
import { readLines as calculateReading } from './engine.js';
import { tr, getLanguage, localeData, localizeReading } from './i18n.js';
const readLines = lines => localizeReading(calculateReading(lines));
const dateLabel = iso => new Intl.DateTimeFormat(getLanguage(), {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(iso))+' (UTC)';

export function readingText(e) {
  const {topics:TOPICS,lineLenses:LINE_LENSES} = localeData();
  const r = readLines(e.lines);
  return [
    tr('SIXFOLD — A moment of perspective'), `${dateLabel(e.createdAt)} · ${TOPICS[e.topic].name}`, '',
    tr('QUESTION'), e.question || tr('(Held in mind)'), '',
    guidanceText(e,r), '',
    tr('CAST (bottom to top)'), e.lines.join(', '), '',
    `${tr('PRIMARY:')} ${r.primary.number}. ${r.primary.name}`, r.primary.theme, r.primary.reflection, '',
    tr('A QUESTION TO SIT WITH'), r.primary.question, '',
    ...(r.relating ? [`${tr('RELATING:')} ${r.relating.number}. ${r.relating.name}`, r.relating.reflection] : [tr('No changing lines.')]), '',
    tr('CHANGING LINE POSITION PROMPTS'),
    r.changing.length ? r.changing.map(n => `${tr('Line {number}', {number:n})}: ${LINE_LENSES[n-1].title}\n${LINE_LENSES[n-1].text}`).join('\n\n') : tr('None.'), '',
    tr('SMALL NEXT STEP'), r.primary.action, '',
    tr('MY REFLECTION'), e.notes || tr('(Not recorded)'), '',
    tr('MY CHOSEN ACTION'), e.action || tr('(Not recorded)'), '',
    tr('REVISIT DATE'), e.reviewDate || tr('(Not set)'), '',
    tr('LOOKING BACK'), e.outcome || tr('(Not recorded)'), '',
    `${tr('Revisited:')} ${tr(e.reviewed ? 'Yes' : 'No')}`, '',
    tr('Original modern reflection prompts; not a prediction or classical translation.'),
    tr('Full calendrical Liu Yao / Na Jia analysis is not included.'),
    'https://sixfold-oracle.jamesbonds520.chatgpt.site', ''
  ].join('\n');
}
