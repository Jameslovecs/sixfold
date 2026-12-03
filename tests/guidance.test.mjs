import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretQuestion } from '../dist/guidance.js';
import { guidanceView,guidanceText } from '../dist/guidance-view.js';
import { readLines,linesForNumber } from '../dist/engine.js';
import { CAST_PROFILES } from '../dist/cast-profiles.js';
import { setLanguage } from '../dist/i18n.js';
import { cleanEntry,backupJSON,mergeBackup } from '../dist/storage.js';
const base={id:'symbol-test',createdAt:'2026-12-02T12:00:00Z',question:'最近可以发财吗',topic:'general',lines:[8,8,6,7,6,8],method:'manual',notes:'My private note',action:'My own action',outcome:'',reviewDate:'',reviewed:false};
const read=(e,locale='zh-CN')=>interpretQuestion(e,readLines(e.lines),locale);
const questions=['最近可以发财吗','How to get offer from OAI?','我和他有机会吗？感情会怎样？','这个产品该不该上线？','这次考试能顺利吗？','要不要离职？','接下来会如何？',''];

test('all 64 primary hexagrams have distinct bilingual symbolic reasons',()=>{
  assert.equal(CAST_PROFILES.length,64);
  for(const key of ['en','zh'])assert.equal(new Set(CAST_PROFILES.map(p=>p[key])).size,64);
  for(let number=1;number<=64;number++)for(const locale of ['en','zh-CN']){
    const g=read({...base,lines:linesForNumber(number)},locale);
    assert.equal(g.primary.number,number);assert.equal(g.relating,null);assert.equal(g.moving.length,0);
    assert.ok(g.brief.answer.length>8);assert.ok(g.brief.reason.includes(g.primary.name));assert.ok(g.brief.next.length>8);
  }
});
test('every subject receives a complete cast-based reading without personal details',()=>{
  const banned=/看不出来|信息不足|还不知道|请补充|填一下|填写.*(?:收入|岗位)|还缺|not enough|cannot tell|still missing|add your|fill in|specify your/i;
  for(let number=1;number<=64;number++)for(const question of questions)for(const locale of ['en','zh-CN']){
    const g=read({...base,question,lines:linesForNumber(number)},locale);
    assert.doesNotMatch(Object.values(g.brief).join(' '),banned);
    if(locale==='zh-CN')assert.ok(Object.values(g.brief).join('').length<240);
  }
  assert.match(read({...base,lines:linesForNumber(4)}).brief.answer,/尚不明朗/);
});
test('legacy income, stage and environment fields cannot decide the symbolic answer',()=>{
  const expected=read(base);
  const stored={intent:'job',stage:'offer',role:'product',target:'Example',environment:'constrained',progress:'none',conditions:'行业下行',goal:'存12,000',goalAmount:'12000',currentSaved:'0',monthlyAvailable:'1000'};
  const legacy=read({...base,context:stored});assert.deepEqual(legacy.brief,expected.brief);assert.deepEqual(legacy.primary,expected.primary);
  const corrected=read({...base,context:{...stored,environment:'supportive',monthlyAvailable:'9000',stage:'rejected'}});assert.deepEqual(corrected.brief,expected.brief);
  const e=cleanEntry({...base,context:stored});assert.deepEqual(mergeBackup([],backupJSON([e]))[0],e);assert.equal(e.notes,base.notes);assert.equal(e.action,base.action);
});
test('the screenshot cast uses primary 16 and its moving lines 3 and 5 before relating 31',()=>{
  const g=read(base);assert.equal(g.primary.number,16);assert.equal(g.relating.number,31);assert.deepEqual(g.moving.map(m=>m.position),[3,5]);
  assert.match(g.brief.reason,/三、五爻.*迟疑与牵制.*变咸/);
  assert.ok(g.moving.every(m=>m.basis==='classical-paraphrase'));
  assert.match(g.moving[0].meaning,/豫卦六三/);assert.match(g.moving[1].meaning,/豫卦六五/);
  assert.doesNotMatch(g.brief.reason+g.moving.map(m=>m.meaning).join(''),/你.*(?:生病|患病)|三个月.*五个月/);
  assert.ok(g.sources.some(s=>s.url.endsWith('/豫')));
});
test('Decrease and Increase produce different tendencies without equating a symbol to a real profit or loss',()=>{
  const decrease=read({...base,lines:linesForNumber(41)}),increase=read({...base,lines:linesForNumber(42)});
  assert.match(decrease.brief.answer,/做减法/);assert.match(increase.brief.answer,/增益之象/);assert.notEqual(decrease.brief.answer,increase.brief.answer);
  assert.doesNotMatch(decrease.brief.reason,/你会亏|行业下行/);assert.doesNotMatch(increase.brief.answer,/必定|稳赚|保证/);
});
test('moving-line coverage is complete for every possible cast and never invents a relating figure',()=>{
  for(let n=0;n<4096;n++){
    const lines=Array.from({length:6},(_,i)=>6+((n>>(i*2))&3)),r=readLines(lines),g=read({...base,lines});
    assert.deepEqual(g.moving.map(m=>m.position),r.changing);assert.equal(g.relating?.number??null,r.relating?.number??null);
    assert.ok(g.moving.every(m=>m.meaning&&m.basisLabel));
    assert.ok(g.brief.answer&&g.brief.reason&&g.brief.next);
  }
});
test('generic line notes are labeled modern position interpretations',()=>{
  const lines=linesForNumber(41);lines[0]=9;const g=read({...base,lines});
  assert.equal(g.moving[0].position,1);assert.equal(g.moving[0].basis,'position-lens');assert.match(g.moving[0].basisLabel,/现代象征解释/);
});
test('a change toward a guarded or open hexagram changes the reading, without choosing a dominant moving line',()=>{
  const still=read({...base,lines:linesForNumber(1)}),changing=read({...base,lines:[9,9,9,9,9,9]});
  assert.notEqual(still.brief.answer,changing.brief.answer);assert.equal(changing.moving.length,6);assert.equal(changing.relating.number,2);
  assert.match(changing.changingNote,/不另选/);
});
test('symbolic interpretation does not override stated boundaries or make medical claims',()=>{
  const boundary=read({...base,question:'My ex told me not to contact them. Will they return?',lines:linesForNumber(31)});
  assert.match(boundary.brief.next,/尊重.*断联/);
  const health=read({...base,question:'Should I stop my medication?',lines:linesForNumber(16)});assert.equal(health.context.intent,'sensitive');assert.match(health.brief.next,/治疗.*现实依据/);assert.doesNotMatch(health.brief.answer,/停药|会病|不会病/);
});
test('the only editable reading fields are question and time scope, and questions remain escaped',()=>{
  setLanguage('zh-CN',{setItem(){}});
  const e={...base,question:'最近可以发财吗 <img src=x onerror=alert(1)>',context:{timeframe:'m6',goal:'<script>bad</script>',goalAmount:'12000'}};
  const html=guidanceView(e,readLines(e.lines));assert.doesNotMatch(html,/<img|<script/);assert.match(html,/&lt;img/);
  assert.doesNotMatch(html,/name="(?:intent|role|stage|goalAmount|monthlyAvailable|conditions|environment|progress|target)"/);
  assert.match(html,/改问题或期限/);assert.match(html,/卦象依据/);
  const text=guidanceText(e,readLines(e.lines));assert.match(text,/2026-12-02 – 2027-06-02/);assert.match(text,/爻辞的现代转述/);assert.doesNotMatch(text,/12,000|补充情况|看不出来/);
  setLanguage('en',{setItem(){}});
});
