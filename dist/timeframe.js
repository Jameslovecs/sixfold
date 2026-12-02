// Calendar windows are anchored to the cast, never to the day it is reopened.
export const HORIZON_OPTIONS={auto:['Recognize from question · otherwise 3 months','根据问题识别 · 未注明时为 3 个月'],d1:['1 day','1 天'],w1:['1 week','1 周'],m1:['1 month','1 个月'],m3:['3 months','3 个月'],m6:['6 months','6 个月'],y1:['1 year','1 年'],custom:['Choose an end date','指定截止日期']};
export function validDay(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
export const castDay=entry=>new Date(entry.createdAt).toISOString().slice(0,10);
export function addDays(day,count){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+count);return d.toISOString().slice(0,10);}
export function addMonths(day,count){const d=new Date(day+'T00:00:00Z'),original=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+count);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(original,last));return d.toISOString().slice(0,10);}
const dayCount=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
const number=s=>({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10,十二:12})[s.toLowerCase()]||Number(s);
function detect(question,start){
  const q=String(question||'').slice(0,600).replace(/[’‘]/g,"'");
  const candidates=[];
  const add=(match,unit,count,end)=>{
    const prefix=q.slice(0,match.index).split(/[，。！？;；]|\bbut\b|而是|但/i).at(-1);
    const clause=prefix.toLowerCase();
    const suffix=q.slice(match.index+match[0].length,match.index+match[0].length+80);
    if(/(?:过去|之前|以前|已经|曾经|不是|并非|不看|不问)\s*$|\b(?:past|last|not|previous)\s*$/i.test(prefix)||/^\s*(?:ago|前|以前|(?:of )?(?:savings|living costs|runway)|生活费|的生活费)/i.test(suffix))return;
    if(/(?:已经|过去|曾经).*(?:工作|生活|学习|等候)|\b(?:worked|saved|lived|waited|studied) (?:for )?\s*$/i.test(clause))return;
    const future=/(?:未来|接下来|今后|之后)|\b(?:next|within|coming|over the next)\b/i.test(prefix)||/^\s*(?:内|以内|后)/.test(suffix);
    if(end||Number.isInteger(count)&&count>0&&count<=730)candidates.push({unit,count,end,match:match[0],future});
  };
  for(const m of q.matchAll(/(?:by|before|until|截至|截止(?:到)?|到)\s*(\d{4}-\d{2}-\d{2})/gi))if(validDay(m[1]))add(m,'custom',null,m[1]);
  for(const m of q.matchAll(/半(?:年|a year)|half\s+(?:a\s+)?year/gi))add(m,'month',6);
  for(const m of q.matchAll(/(\d{1,3}|十二|十|[一二两三四五六七八九]|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s*(?:个\s*)?(months?|weeks?|days?|years?|月|周|星期|天|年)/gi)){
    const unit=/month|月/i.test(m[2])?'month':/week|周|星期/i.test(m[2])?'week':/year|年/i.test(m[2])?'year':'day';add(m,unit,number(m[1]));
  }
  for(const m of q.matchAll(/next (month|week|year)|下个?月|下周|明年|tomorrow|明天|tonight|今晚|今年(?:内|年底)?|this year|this quarter|本季度/gi)){
    if(/tonight|今晚/i.test(m[0]))add(m,'custom',null,start);
    else if(/this year|今年/i.test(m[0]))add(m,'custom',null,start.slice(0,4)+'-12-31');
    else if(/this quarter|本季度/i.test(m[0])){const month=Number(start.slice(5,7)),endMonth=Math.ceil(month/3)*3;add(m,'custom',null,addDays(`${start.slice(0,4)}-${String(endMonth).padStart(2,'0')}-01`,new Date(Date.UTC(Number(start.slice(0,4)),endMonth,0)).getUTCDate()-1));}
    else add(m,/month|月/i.test(m[0])?'month':/week|周/i.test(m[0])?'week':/year|年/i.test(m[0])?'year':'day',1);
  }
  // Explicit dated deadlines outrank durations. Multiple different durations are ambiguous.
  const dates=candidates.filter(x=>x.end),future=candidates.filter(x=>x.future),list=dates.length?dates:future.length?future:candidates;
  const unique=[...new Map(list.map(x=>[x.end||`${x.unit}:${x.count}`,x])).values()];
  return {value:unique.length===1?unique[0]:null,ambiguous:unique.length>1};
}
export function resolveTimeframe(entry,locale='en',today=new Date().toISOString().slice(0,10)){
  const zh=locale==='zh-CN',L=(en,cn)=>zh?cn:en,start=castDay(entry),raw=entry.context||{};
  const selected=Object.hasOwn(HORIZON_OPTIONS,raw.timeframe)?raw.timeframe:'auto';
  const inferred=detect(entry.question,start);
  const presets={d1:{unit:'day',count:1},w1:{unit:'week',count:1},m1:{unit:'month',count:1},m3:{unit:'month',count:3},m6:{unit:'month',count:6},y1:{unit:'year',count:1}};
  const value=selected==='custom'?{unit:'custom',end:raw.deadline}:presets[selected]||inferred.value||{unit:'month',count:3};
  const origin=selected!=='auto'?'selected':inferred.value?'question':'default';
  let end=value.end;
  if(value.unit==='month'||value.unit==='year')end=addMonths(start,value.count*(value.unit==='year'?12:1));
  else if(value.unit==='day'||value.unit==='week')end=addDays(start,value.count*(value.unit==='week'?7:1));
  const valid=validDay(end)&&end>=start&&end<='9998-12-31';
  const days=valid?dayCount(start,end):0;
  const unitNames={day:['day','天'],week:['week','周'],month:['month','个月'],year:['year','年']};
  const label=value.unit==='custom'?L(`Until ${end||'an end date is chosen'}`,end?`截至 ${end}`:'请选择截止日期'):zh?`${value.count} ${unitNames[value.unit][1]}`:`${value.count} ${unitNames[value.unit][0]}${value.count===1?'':'s'}`;
  const months=value.unit==='month'?value.count:value.unit==='year'?value.count*12:days/30.4375;
  const reviewDays=Math.min(days,days<=7?Math.max(1,Math.floor(days/2)):days<=31?7:30);
  return {start,end:valid?end:null,label,days,months,origin,ambiguous:origin==='default'&&inferred.ambiguous,valid,expired:valid&&end<today,review:valid?addDays(start,reviewDays):null,
    note:origin==='selected'?L('You selected this window. It overrides time wording in the question.','使用你选择的期限，优先于问题中提到的时间。'):origin==='question'?L('Recognized from your question; dates start at the original cast.','从问题识别期限，日期从原起卦日计算。'):inferred.ambiguous?L('Several durations appear in the question. Using a provisional 3-month window; choose the intended one.','问题中有多个期限，暂用 3 个月；请选定你要看的时间范围。'):L('No clear future window was supplied. Using a provisional 3 months; you can change it.','未提供明确的未来期限，暂用 3 个月，可自行修改。'),
    error:valid?'':L('Choose a real end date on or after the cast date.','请选择一个真实的截止日期，且不早于起卦日。')};
}
