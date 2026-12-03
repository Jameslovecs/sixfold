import { inferContext } from './context.js';
import { resolveTimeframe } from './timeframe.js';
import { localizeReading } from './i18n.js';
import { CAST_PROFILES, SUBJECTS, NEXT, MOVING_POSITIONS } from './cast-profiles.js';

export const GUIDANCE_VERSION='2026-12-03';
const reviewedTexts={16:['豫','https://zh.wikisource.org/wiki/周易/豫'],31:['咸','https://zh.wikisource.org/wiki/周易/咸'],41:['損','https://zh.wikisource.org/wiki/周易/損'],42:['益','https://zh.wikisource.org/wiki/周易/益']};
const positionNames=['初','二','三','四','五','上'];
export function interpretQuestion(entry,reading,locale='en'){
  const zh=locale==='zh-CN',index=zh?1:0,L=(en,cn)=>zh?cn:en;
  // Legacy context remains in backups, but never determines a symbolic reading.
  const context=inferContext(entry.question||'');
  const fallback={work:'job',relationships:'relationship',projects:'launch',growth:'general',general:'general'};
  const subject=context.intent==='general'?(fallback[entry.topic]||'general'):context.intent;
  const r=localizeReading(reading,locale),p=CAST_PROFILES[r.primary.number-1],q=r.relating?CAST_PROFILES[r.relating.number-1]:null;
  const scope=resolveTimeframe(entry,locale),copy=SUBJECTS[subject]||SUBJECTS.general;
  const primary={number:p.number,name:r.primary.name,tone:p.tone,meaning:p[zh?'zh':'en']};
  const relating=q?{number:q.number,name:r.relating.name,tone:q.tone,meaning:q[zh?'zh':'en']}:null;
  const moving=r.changing.map(position=>{
    // Only these two classical passages have a curated line-specific paraphrase.
    // Other lines explicitly use a modern position lens, never a fabricated text.
    const specific=p.number===16&&[3,5].includes(position);
    const meaning=specific?(position===3?L('The third line warns that hesitation and delay can bring regret.','豫卦六三提醒迟疑与拖延，不宜一直悬着不决。'):L('The fifth line depicts continuing constraint while the central foundation remains.','豫卦六五有持续受牵制之象，但根基仍在，宜稳住中心。')):MOVING_POSITIONS[position-1][index];
    return {position,label:zh?`${positionNames[position-1]}爻`:`Line ${position}`,value:entry.lines?.[position-1],meaning,basis:specific?'classical-paraphrase':'position-lens',basisLabel:specific?L('Original paraphrase of this hexagram’s line','对应爻辞的现代转述'):L('Modern interpretation of line position','按爻位作出的现代象征解释')};
  });
  let answer=copy[p.tone][index],next=NEXT[q?.tone||p.tone][index];
  const topic=copy.label[index];
  if(subject!=='sensitive'&&q){
    if(p.tone==='go'&&q.tone==='wait')answer=L(`${topic}: an opening now, followed by a more guarded tendency.`,`${topic}先有动势，后宜收稳，不宜一路冒进。`);
    else if(p.tone==='wait'&&['go','grow'].includes(q.tone))answer=L(`${topic}: guarded at first, with room for a gradual opening.`,`${topic}眼下宜守，后势有逐步打开的空间。`);
    else if(p.tone!=='connect'&&q.tone==='connect')answer=p.tone==='go'?L(`${topic}: an active opening shifts toward support and cooperation.`,`${topic}先见动势，后势重在配合与回应。`):L(`${topic}: steady the pace first; the later emphasis is mutual response.`,`${topic}先稳住节奏，后势重在交流与回应。`);
    else if(q.tone==='unclear')answer=L(`${topic}: movement is indicated, but the direction remains unsettled.`,`${topic}有变动之象，后势尚不明朗。`);
  }
  if(subject==='wealth'&&p.number===41&&!q)answer=L('The cast favors reducing excess first, making room for later benefit.','财运宜先做减法，守住已有，再求增加。');
  const positions=moving.map(m=>zh?positionNames[m.position-1]:m.position).join(zh?'、':', ');
  const movingLabel=moving.length?L(`Moving lines: ${positions}`,`${positions}爻动`):L('No moving lines','无动爻');
  let reason=zh?`${primary.name}：${primary.meaning}。`:`${primary.name}: ${primary.meaning}.`;
  reason+=relating?L(` ${movingLabel}. Changing to ${relating.name} adds: ${relating.meaning}.`,` ${movingLabel}，变${relating.name}：${relating.meaning}。`):L(' With no moving lines, this reading stays with that theme.',' 无动爻，本期重在这一主题。');
  if(p.number===16&&q?.number===31&&r.changing.join(',')==='3,5')reason=L('Enthusiasm begins the movement; lines 3 and 5 add hesitation and constraint. Influence turns the emphasis toward mutual response.','豫卦有发动之意，三、五爻又带迟疑与牵制；变咸，重在相互回应。');
  const tone=q?.tone||p.tone;
  const nextBySubject={
    wealth:{go:L('Build on the increase gradually, leaving some room in reserve.','顺着增益之象慢慢积累，见好时也留有余地。'),wait:L('Preserve what is already gathered and reduce unhelpful drains.','先守住已有积累，减少无益消耗。'),repair:L('Follow the theme of repair: ease an old drain before seeking more.','顺着修整之意，先收住旧消耗，再求增加。'),connect:L('Favor mutual benefit and measured cooperation; avoid forcing a quick gain.','求财宜互利配合，不急着催出一笔快钱。')},
    job:{go:L('Make one clear approach; avoid pressing for an immediate result.','宜主动争取一次机会，不急着逼出结果。'),connect:L('Favor conversation or an introduction; leave room for a willing response.','宜沟通、寻求引荐，回应未到时不急着催。'),grow:L('Keep a steady pace instead of alternating a rush with withdrawal.','宜持续而有节奏地推进，少忽进忽退。')},
    relationship:{connect:L('Leave room for an unforced exchange and respect the other person’s answer.','给彼此自然回应的空间，尊重对方的答复。'),go:L('Make a gentle approach only where contact is welcome.','在双方愿意联系的前提下，温和靠近一步。'),wait:L('Allow some space; do not force a response.','先留一点空间，不追着要回应。')},
    study:{grow:L('Keep one small practice steady until it becomes familiar.','守住一个小练习，慢慢练到熟。'),repair:L('Return to one recurring difficulty before moving on.','先回头理顺一个反复卡住的地方。')},
    launch:{go:L('Advance one small part before extending the whole project.','先推进一个小部分，不一下铺开。'),connect:L('Let shared effort gather around one clear task.','围绕一件事配合用力，少各自分散。')}
  };
  next=nextBySubject[subject]?.[tone]||next;
  // Symbolism never overrides an explicitly stated refusal or specialist facts.
  if(subject==='relationship'&&context.stage==='boundary')next=L('Let the symbol’s pause be space: respect the stated no-contact boundary.','把卦中的留白化为实际空间，尊重对方已说出的断联要求。');
  if(subject==='sensitive')next=L('Use the symbol as a reflection only; treatment, legal action, and trades need their own factual basis.','卦意只作静心参考，治疗、法律和交易决定另按现实依据处理。');
  const sources=[{title:L('Book of Changes · historical text','《周易》历史原文'),url:'https://ctext.org/book-of-changes'}];
  for(const n of [...new Set([p.number,q?.number])])if(reviewedTexts[n])sources.push({title:L(`Book of Changes · ${reviewedTexts[n][0]}`,`《周易·${reviewedTexts[n][0]}》`),url:reviewedTexts[n][1]});
  return {version:GUIDANCE_VERSION,context:{intent:subject},scenario:topic,scope,primary,relating,moving,movingLabel,brief:{answer,reason,next},sources,
    changingNote:moving.length?L('All moving positions are read together; no single line is selected as dominant.','所有动爻一起看，不另选一条“主导动爻”。'):L('There are no moving lines, so this reading has no relating hexagram.','本次无动爻，只读本卦，不另造变卦。'),
    method:L('Original symbolic interpretation. Line-position notes are labeled separately from the few reviewed classical paraphrases. The selected window is not an event date calculated from the cast; full Na Jia analysis is not included.','这是原创象意解读。爻位提示与已核对的具体爻辞转述分别标明。所选期限不是卦象算出的应期，未包含完整纳甲分析。')};
}
