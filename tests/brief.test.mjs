import test from 'node:test';
import assert from 'node:assert/strict';
import { briefReading } from '../dist/brief.js';
import { interpretQuestion } from '../dist/guidance.js';
import { readLines } from '../dist/engine.js';
import { readingText } from '../dist/reading-export.js';
import { actionPlanText } from '../dist/guidance-view.js';
import { setLanguage } from '../dist/i18n.js';
const base={id:'plain-test',createdAt:'2026-12-02T12:00:00Z',question:'最近可以发财吗',topic:'projects',lines:[8,8,6,7,6,8],notes:'My original note 原始笔记',action:'Keep my action',outcome:'',reviewDate:'',reviewed:false};
const reading=readLines(base.lines);
const brief=(e,locale='zh-CN')=>briefReading(e,interpretQuestion(e,reading,locale),locale);

test('the screenshot question gets a short honest answer without an invented environment',()=>{
  const b=brief(base);assert.match(b.answer,/还看不出来/);assert.match(b.reason,/每月能存多少/);assert.match(b.next,/补充情况/);
  assert.ok(Object.values(b).join('').length<130);assert.doesNotMatch(Object.values(b).join(''),/环境不好|行业下行|必定|一定发财/);
  const partial=brief({...base,context:{monthlyAvailable:'1000'}});assert.match(partial.reason,/目标金额、已存金额/);assert.doesNotMatch(partial.reason,/每月能存的钱/);
  const zero=brief({...base,context:{goalAmount:'0',currentSaved:'0',monthlyAvailable:'1000'}});assert.match(zero.answer,/大于零/);
});
test('short money answers preserve the calculation and do not turn a current balance into a future guarantee',()=>{
  for(const locale of ['en','zh-CN']){
    const e={...base,context:{timeframe:'m6',goalAmount:'12000',currentSaved:'0',monthlyAvailable:'1000'}};
    const b=brief(e,locale);assert.match(b.answer,/6,000/);assert.match(b.next,/2,000/);assert.match(b.reason,/12,000/);
    const drain=brief({...e,context:{...e.context,currentSaved:'12000',monthlyAvailable:'-1000'}},locale);assert.match(drain.answer,/6,000/);assert.doesNotMatch(drain.answer,/already|存够了/);
    const day=brief({...e,question:'今晚能发财吗',context:{...e.context,timeframe:'auto'}},locale);assert.match(day.reason,locale==='en'?/monthly savings average/:/每月平均/);
  }
});
test('short job answers change with the actual hiring stage and role',()=>{
  const e={...base,question:'How to get offer from OAI?'};
  assert.match(brief(e).answer,/OpenAI.*具体岗位/);
  const interview=brief({...e,question:'明天是 OpenAI 产品经理终面，我该准备什么？'});assert.match(interview.answer,/面试/);assert.match(interview.next,/产品案例/);assert.doesNotMatch(interview.next,/找一个正在招/);
  const received=brief({...e,question:'I received an offer from OpenAI. What next?'},'en');assert.match(received.answer,/have the offer/);assert.match(received.next,/reply deadline/);
  const hypothetical=brief({...e,question:'What if I received an offer from OpenAI?'},'en');assert.doesNotMatch(hypothetical.answer,/have the offer/);
});
test('brevity preserves no-contact boundaries and does not turn a health question into fortune advice',()=>{
  const boundary=brief({...base,question:'My ex told me not to contact them. Will they return next month?'},'en');assert.match(boundary.answer,/Do not contact/);assert.match(boundary.next,/Do not send/);assert.doesNotMatch(boundary.next,/ask whether/);
  const health=brief({...base,question:'Should I stop my medication?'},'en');assert.match(health.next,/qualified professional/);
});
test('compact downloads and saved next steps keep the dates and personal text without the long essays',()=>{
  setLanguage('zh-CN',{setItem(){}});
  const e={...base,context:{timeframe:'m6',goalAmount:'12000',currentSaved:'0',monthlyAvailable:'1000'}};
  const text=readingText(e);assert.match(text,/2026-12-02 – 2027-06-02/);assert.match(text,/6,000/);assert.ok(text.includes(base.notes));assert.ok(text.includes(base.action));assert.doesNotMatch(text,/完成标准|可衡量的结果/);
  const action=actionPlanText(e,reading);assert.match(action,/2,000/);assert.match(action,/2027-06-02/);assert.ok(action.length<200);assert.equal(e.action,base.action);
  setLanguage('en',{setItem(){}});
});
