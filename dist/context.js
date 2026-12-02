import { HORIZON_OPTIONS, validDay } from './timeframe.js';
// Local, inspectable routing. These rules infer a scenario, not a person's facts or future.
export const CONTEXT_OPTIONS = {
  intent: {auto:['Recognize from my question','根据问题识别'],job:['Job application','求职 / 拿 offer'],wealth:['Income or savings','增收 / 财富目标'],launch:['Product or business','产品 / 创业'],relationship:['Relationship or conversation','关系 / 沟通'],choice:['Compare a decision','选择 / 去留'],study:['Learning or exam','学习 / 考试'],general:['Help clarify my question','帮我把问题说清楚']},
  role: {auto:['Role not specified','尚未说明岗位'],engineering:['Engineering','工程 / 开发'],research:['Research','研究'],product:['Product','产品'],design:['Design','设计'],operations:['Business / operations','业务 / 运营']},
  stage: {
    job:{auto:['Stage not specified','尚未说明阶段'],preparing:['Preparing to apply','准备投递'],applied:['Applied, no interview yet','已投递，尚未面试'],interview:['Interview scheduled','已安排面试'],waiting:['Waiting after interviews','面试后等待结果'],offer:['Offer received','已收到 offer'],rejected:['Rejected / trying again','被拒 / 准备再申请']},
    wealth:{auto:['Income path not specified','尚未说明收入来源'],salary:['Salary / employment','工资 / 职业收入'],sideincome:['A side income','副业收入'],business:['Business income','经营收入']},
    launch:{auto:['Stage not specified','尚未说明阶段'],idea:['Idea, no users yet','有想法，尚无用户'],prototype:['Prototype ready','已有原型'],launched:['Launched, looking for traction','已上线，寻找用户']},
    relationship:{auto:['Situation not specified','尚未说明情况'],contact:['Want to get closer','想进一步了解对方'],conflict:['A disagreement','有分歧或矛盾'],reconnect:['Considering reconnecting','考虑重新联系'],boundary:['A boundary was set','已有明确边界']},
    choice:{auto:['Options not specified','尚未说明选项'],compare:['Comparing options','比较不同选择'],leave:['Considering leaving a job','考虑离职'],commit:['Before a commitment','做出承诺前']},
    study:{auto:['Stage not specified','尚未说明阶段'],starting:['Choosing what to learn','确定学习目标'],practicing:['Learning / practicing','正在学习练习'],exam:['Exam approaching','临近考试']},
    general:{auto:['Add a concrete question','补充一个具体问题']},
    sensitive:{auto:['Use real-world evidence','需要现实信息']}
  },
  environment:{auto:['Environment not specified','尚未说明外部条件'],constrained:['External conditions are restrictive','外部条件受限'],supportive:['External conditions are supportive','外部条件有支持']},
  progress:{auto:['Progress not specified','尚未说明进展'],none:['No verified path yet','尚未验证可行路径'],early:['Some early evidence','已有初步进展'],working:['Sustained, verifiable progress','已有持续可验证进展']},
  constraint:{none:['No constraint specified','尚未说明限制'],time:['Very little time','时间紧'],budget:['Limited budget','预算有限'],experience:['Little relevant experience','相关经验不足']}
};
const valid = (map,v,fallback='auto') => typeof v==='string' && Object.hasOwn(map,v) ? v : fallback;
export function cleanContext(raw) {
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) return undefined;
  const intent=valid(CONTEXT_OPTIONS.intent,raw.intent);
  const allStages=Object.assign({},...Object.values(CONTEXT_OPTIONS.stage));
  const result={intent,stage:valid(allStages,raw.stage),role:valid(CONTEXT_OPTIONS.role,raw.role),target:typeof raw.target==='string'?raw.target.trim().slice(0,100):'',constraint:valid(CONTEXT_OPTIONS.constraint,raw.constraint,'none')};
  for(const field of ['environment','progress'])if(Object.hasOwn(raw,field))result[field]=valid(CONTEXT_OPTIONS[field],raw[field]);
  if(Object.hasOwn(raw,'timeframe'))result.timeframe=valid(HORIZON_OPTIONS,raw.timeframe);
  if(Object.hasOwn(raw,'deadline'))result.deadline=validDay(raw.deadline)?raw.deadline:'';
  for(const [key,max] of [['conditions',400],['goal',160]])if(Object.hasOwn(raw,key))result[key]=typeof raw[key]==='string'?raw[key].trim().slice(0,max):'';
  for(const key of ['goalAmount','currentSaved','monthlyAvailable'])if(Object.hasOwn(raw,key)){const value=typeof raw[key]==='string'?raw[key].trim():typeof raw[key]==='number'?String(raw[key]):'';const n=Number(value);result[key]=value&&/^-?\d+(?:\.\d{1,2})?$/.test(value)&&Number.isFinite(n)&&Math.abs(n)<=1e12&&(key==='monthlyAvailable'||n>=0)?String(n):'';}
  return result;
}
export const contextLabel=(group,key,locale='en') => group[key]?.[locale==='zh-CN'?1:0] || '';
const matches=(s,re)=>re.test(s);
// A nearby negation changes the asserted fact; a negation in another clause does
// not. This intentionally handles bounded phrasing rather than claiming NLP.
function hasFact(q, pattern, rejectInnerNegation=false) {
  const re=new RegExp(pattern.source,pattern.flags.replace(/[gy]/g,'')+'g');
  for(const m of q.matchAll(re)) {
    if(rejectInnerNegation && /\b(?:not|never|no|haven't|hasn't|hadn't|isn't|wasn't)\b|没有|尚未|还没|未曾/i.test(m[0]))continue;
    const prefix=q.slice(0,m.index).split(/[.!?。！？,，;；]|\b(?:but|however)\b|但是|不过|但/i).at(-1).slice(-80);
    const negated=/\b(?:not|never|no|haven't|hasn't|hadn't|didn't|don't|doesn't|isn't|aren't|wasn't|weren't|can't|cannot|won't)(?:\s+[\w'-]+){0,3}\s*$/i.test(prefix)
      || /(?:还没有|尚未|并未|没有|还没|未曾|不曾|没能|没|未)(?:被|再|已经|正式|确认|说|要求|收到|能|曾){0,3}\s*$/.test(prefix)
      || /(?:解除|取消)(?:了)?\s*$/.test(prefix);
    const hypothetical=/\b(?:if|unless|would|could|might|hope to|want to|trying to|plan to)(?:\s+[\w'-]+){0,5}\s*$/i.test(prefix)
      || /(?:想|希望|如果|假如|如何|怎么|怎样|能否|能不能|会不会|什么时候|准备|打算|计划)(?:[^，。！？；]{0,10})$/.test(prefix);
    if(!negated&&!hypothetical)return true;
  }
  return false;
}
const interviewWords=/(?:\binterviews?\b|面试|终面|一面|二面|三面)/i;
function hasBoundary(q) {
  return hasFact(q,/\bblocked me\b|\b(?:asked|told|said|requested)\b.{0,45}\b(?:not to|stop|don't|do not)\s+(?:contact|message|text|call|reach out)|\b(?:don't|do not|no longer)\s+(?:contact|message|text|call)\b|\bno[ -]contact\b|\b(?:doesn't|does not|don't|do not) want\b.{0,30}\b(?:contact|messages?|hear from|see me)\b|\b(?:asked|asking|requested)\b.{0,15}\b(?:space|leave (?:me|them|her|him) alone)\b|拉黑|(?:不要|别|不许)(?:再|继续)?(?:主动)?(?:联系|联络|发消息|发信息|发短信|找我|找他|找她)|(?:不想|不愿意|不希望)(?:再)?(?:联系|联络|见面)|不再联系|明确拒绝|拒绝(?:再)?联系/i);
}
export function inferContext(question='',raw={}) {
  const q=String(question).slice(0,600), text=q.replace(/[’‘]/g,"'"), c=cleanContext(raw)||{};
  let intent='general',stage='auto',role='auto',target='',targetInferred=false;
  const health=/(?:\b(?:cancer|diagnosis|medication|surgery|symptoms?|pregnan(?:t|cy)|suicid\w*)\b|癌症|诊断|停药|吃药|手术|怀孕|自杀|轻生)/i;
  const stakes=/(?:\b(?:stocks?|crypto|bitcoin|lawsuit|divorce settlement|investment|investing|visa)\b|股票|炒股|币价|比特币|官司|签证|移民|投资)/i;
  const namedOrgs=text.match(/\b(?:OpenAI|OAI|Anthropic|Google|Microsoft|Meta|Apple|Amazon|NVIDIA|DeepMind|ByteDance|TikTok)\b/gi)||[];
  // Unknown one-word employers are retained only in explicit grammatical slots.
  // Unclear/multi-company wording stays unspecified for the visitor to refine.
  const employerSlots=[...text.matchAll(/\b(?:[Aa]t|[Ff]rom|[Jj]oin)\s+([A-Z][A-Za-z0-9-]{1,30})\b/g),...text.matchAll(/\b([A-Z][A-Za-z0-9-]{1,30})(?:'s)?\s+(?:job\s+)?offer\b/g)]
    .map(m=>m[1]).filter(name=>!/^(?:My|The|This|That|Someone|Anyone|Home|College|School|University|Research|Engineering|Product|Design|An|Job|Our|Your|Their)$/i.test(name));
  const orgs=[...new Map([...namedOrgs,...employerSlots].map(name=>/^(?:openai|oai)$/i.test(name)?['openai','OpenAI']:[name.toLowerCase(),name])).values()];
  const boundary=hasBoundary(text);
  const offerDecision=/(?:\b(?:accept|accepting|decline|declining|negotiate|evaluate|consider|compare)\b[^.!?;]{0,50}\boffers?\b|\boffers?\b[^.!?;]{0,50}\b(?:accept|decline|negotiate|worth)\b|(?:接受|要不要接|该不该接|接不接|拒绝|比较).{0,30}offer|offer.{0,35}(?:接受|要不要接|该不该接|接不接|拒绝|值不值))/i.test(text);
  const leaveQuestion=/(?:\b(?:quit|resign|leave my job)\b|辞职|离职)/i.test(text);
  const jobQuestion=/(?:\b(?:job|career|hired|hiring|recruiter|interviews?|resume|résumé|internship|applied|applying|application|job offer|offer from|offer at|join openai|join oai)\b|求职|找工作|投递|简历|面试|终面|一面|二面|三面|内推|(?:拿|获得|收到).{0,20}offer|进.{0,12}公司|入职)/i.test(text)
    || (orgs.length>0 && /\b(?:offers?|rejected|rejection)\b|被拒|怎么进|如何进|想进|加入|入职|应聘/i.test(text));
  const personalSpecialistDecision=/\b(?:stop (?:my )?medication|start taking|my symptoms|my diagnosis|my treatment|my visa|buy stocks?|sell stocks?|invest (?:my|all)|sign (?:a |the )?contract)\b|我要停药|我该停药|我怀孕|我的病|我的症状|我的签证|买什么股票|该买|该卖|投资我的/i.test(q);
  if((matches(q,health)||matches(q,stakes))&&(!jobQuestion||personalSpecialistDecision)) intent='sensitive';
  else if(boundary)intent='relationship';
  else if(leaveQuestion||offerDecision||matches(q,/(?:\b(?:choose between|choosing between|which offer|job offers)\b|两个.*offer|选哪|选择.*还是|去.*还是)/i)){intent='choice';stage=leaveQuestion?'leave':'compare';}
  else if(jobQuestion) intent='job';
  else if(matches(q,/(?:发财|财运|增收|加薪|涨薪|收入|赚钱|存钱|存下|攒钱|财富|\b(?:get rich|wealthy|wealth|make more money|increase my income|earn more|saving|savings? goal|save money|save for|save \d)\b)/i)) intent='wealth';
  else if(matches(q,/(?:\b(?:relationship|partner|boyfriend|girlfriend|ex|crush|date|dating|reconnect|breakup|marry|marriage|love|apologize|argument)\b|感情|恋爱|分手|复合|前任|喜欢我|表白|对象|伴侣|结婚|吵架|沟通|道歉)/i)) intent='relationship';
  else if(matches(q,/(?:\b(?:exam|study|studying|learn|learning|course|university|school|ielts|toefl)\b|学习|考试|考研|备考|雅思|托福|大学|学校)/i)) intent='study';
  else if(matches(q,/(?:\b(?:startup|business|launch|launched|product|mvp|customers?|users?|creative project)\b|创业|产品|上线|客户|用户|项目|生意)/i)) intent='launch';
  else if(matches(q,/(?:\b(?:should i|decide|decision|choose|either)\b|要不要|是否应该|该不该|决定|选择)/i)) intent='choice';
  if(c.intent && c.intent!=='auto' && intent!=='sensitive' && !boundary) intent=c.intent;
  if(intent==='job'){
    const offer=hasFact(text,/\b(?:received|got|have|accepted)\s+(?:an?\s+|the\s+|my\s+)?(?:[\w'-]+\s+){0,3}offer\b|(?:拿到|收到|已有|获得了).{0,20}offer/i,true);
    const rejected=hasFact(text,/\b(?:was|been|got|am|were)\s+rejected\b|\brejected\s+(?:by|from|me|my application)\b|\b(?:got|received)\s+(?:a\s+)?rejection\b|\bturned\s+(?:me|my application)\s+down\b|被拒|拒信|未通过/i);
    const waiting=hasFact(text,/\bwaiting\b.{0,35}\b(?:after|final|interview results?)\b|\b(?:finished|completed|had)\b.{0,30}\binterviews?\b|\binterviews?\s+(?:is\s+|are\s+)?(?:over|done|completed)\b|(?:面试|终面)(?:已经|已)?(?:结束|完了|完成)|(?:面试|终面)后.{0,10}(?:等|等待)|等.{0,15}(?:面试|终面).{0,6}结果|等.{0,8}(?:录用|招聘)结果/i);
    const notScheduled=/\b(?:no|not|haven't|hasn't)\b[^.!?;,]{0,20}\binterview\b[^.!?;,]{0,15}\b(?:scheduled|arranged|yet)\b|(?:未|没|尚未|还没)(?:有|安排|进入){0,2}(?:面试|终面)|面试.{0,4}(?:没|未)(?:定|安排)/i.test(text);
    const upcoming=!notScheduled && (
      hasFact(text,/\binterviews?\s+(?:is\s+|are\s+)?(?:scheduled|tomorrow|tonight|next|in\s+\d)|\b(?:have|got|preparing for|prepare for)\b.{0,20}\binterviews?\b|(?:面试|终面|一面|二面|三面)在|(?:明天|后天|下周|今晚).{0,30}(?:面试|终面|一面|二面|三面)|(?:安排|准备|参加).{0,10}(?:面试|终面)/i,true)
      || (matches(text,interviewWords) && hasFact(text,/\btomorrow\b|\btonight\b|\bnext (?:week|monday|tuesday|wednesday|thursday|friday)\b|明天|后天|下周|今晚/i))
    );
    if(offer)stage='offer';
    else if(rejected)stage='rejected';
    else if(waiting)stage='waiting';
    else if(upcoming)stage='interview';
    else if(hasFact(text,/\bapplied\b|\bsubmitted\b.{0,25}\bapplication\b|已投(?:递)?|投了|投递了|投递后|投完/i))stage='applied';
    else if(matches(text,/before applying|not applied|haven't applied|(?:plan|want|preparing|prepare) to apply|准备投|没投|未投|没有投|尚未投/i))stage='preparing';
    if(matches(q,/\b(?:engineer|engineering|swe|sde|developer|frontend|backend|full.?stack)\b|工程师|开发|前端|后端/i))role='engineering';
    if(matches(q,/\b(?:research|researcher|scientist)\b|研究员|科研|研究岗/i))role='research';
    if(matches(q,/\b(?:product manager|pm)\b|产品经理/i))role='product';
    if(matches(q,/\b(?:design|designer|ux)\b|设计师|设计岗/i))role='design';
    if(matches(q,/\b(?:operations|sales|marketing|business development)\b|运营|销售|市场岗/i))role='operations';
  }
  if((intent==='job'||intent==='choice')&&orgs.length===1){
    target=orgs[0];
    targetInferred=target==='OpenAI'&&/\boai\b/i.test(text)&&!/\bopenai\b/i.test(text);
  }
  if(intent==='wealth')stage=/工资|薪水|salary|paycheck/i.test(q)?'salary':/副业|side (?:income|hustle)/i.test(q)?'sideincome':/生意|经营|business|客户|订单/i.test(q)?'business':'auto';
  if(intent==='launch'){
    if(hasFact(text,/\blaunched\b|\blive product\b|\b(?:product|app|site|website|service)\s+(?:is|has been)\s+(?:already\s+)?live\b|\b(?:have|with)\s+(?:\d+\s+)?paying users\b|已上线|上线了|(?:有|已有|获得).{0,5}付费用户/i))stage='launched';
    else if(hasFact(text,/\b(?:prototype|mvp|demo)\s+(?:is\s+)?(?:ready|working|built)\b|\b(?:have|built|finished)\s+(?:an?\s+)?(?:working\s+)?(?:prototype|mvp|demo)\b|已有原型|原型(?:做好|完成|已好)|已做出/i))stage='prototype';
    else if(matches(text,/\bidea\b|想法|点子|构思|想做|想开发|want to (?:build|launch|create)/i))stage='idea';
  }
  if(intent==='relationship'){
    if(boundary)stage='boundary';
    else if(matches(q,/reconnect|\bex\b|breakup|复合|前任|分手/i))stage='reconnect';
    else if(matches(q,/argument|conflict|apolog|disagree|吵架|矛盾|道歉|分歧/i))stage='conflict';
    else stage='contact';
  }
  if(intent==='study')stage=matches(q,/exam|ielts|toefl|考试|备考|考研|雅思|托福/i)?'exam':'practicing';
  // Explicit controls beat guesses; a stated interpersonal boundary remains binding.
  const stages=CONTEXT_OPTIONS.stage[intent];
  if(c.stage && c.stage!=='auto' && Object.hasOwn(stages,c.stage) && stage!=='boundary')stage=c.stage;
  if(c.role && c.role!=='auto')role=c.role;
  if(c.target){target=c.target;targetInferred=false;}
  if(!Object.hasOwn(stages,stage))stage='auto';
  const shortDeadline=hasFact(text,/\btomorrow\b|\btonight\b|\bin\s+(?:the next\s+)?(?:24|48)\s+hours?\b|今天|明天|今晚|后天|两天内/i);
  const limitedBudget=hasFact(text,/\blimited budget\b|\bonly\s+(?:one|two|three|[123])\s+months?(?:\s+of)?\s+(?:savings|living costs|runway)\b|预算有限|预算很少|只有(?:一|两|二|三|[123])个?月(?:的)?(?:生活费|积蓄|存款)/i);
  const limitedExperience=hasFact(text,/\bno relevant experience\b|\b(?:little|limited) relevant experience\b|没有相关经验|缺少相关经验/i);
  const inferredConstraint=shortDeadline?'time':limitedBudget?'budget':limitedExperience?'experience':'none';
  const constraint=c.constraint&&c.constraint!=='none'?c.constraint:inferredConstraint;
  return {intent,stage,role,target,targetInferred,constraint,explicitIntent:!!c.intent&&c.intent!=='auto',question:q,forecast:/\b(?:will i|will (?:he|she|they)|when will|chances?|probability)\b|能不能|能否|会不会|什么时候|几率|概率/i.test(q),shortDeadline};
}
