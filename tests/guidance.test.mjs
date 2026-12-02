import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretQuestion } from '../dist/guidance.js';
import { guidanceView, guidanceText } from '../dist/guidance-view.js';
import { readLines, linesForNumber } from '../dist/engine.js';
import { localizeReading, setLanguage } from '../dist/i18n.js';
import { HEX_LENSES } from '../dist/hex-lenses.js';
import { cleanEntry, backupJSON, mergeBackup } from '../dist/storage.js';
const reading=readLines([8,8,6,7,6,8]);
const base={id:'context-test',createdAt:'2026-12-02T12:00:00.000Z',question:'How to get offer from OAI?',topic:'growth',lines:[8,8,6,7,6,8],method:'manual',notes:'My private note',action:'My own action',outcome:'',reviewDate:'',reviewed:false};
const en=(question,context)=>interpretQuestion({...base,question,context},reading,'en');

test('screenshot case answers the job question despite the growth topic, with real next steps and sources',()=>{
  assert.equal(reading.primary.number,16);assert.equal(reading.relating.number,31);assert.deepEqual(reading.changing,[3,5]);
  const g=en(base.question);
  assert.equal(g.context.intent,'job');assert.equal(g.context.target,'OpenAI');assert.equal(g.context.role,'auto');
  assert.match(g.answer,/specific role/);assert.match(g.steps[0].body,/requirements/);assert.match(g.steps[0].done,/evidence/);
  assert.ok(g.assumptions.some(s=>s.includes('role is not specified')));
  assert.ok(g.sources.some(s=>s.url==='https://openai.com/interview-guide/'));
  assert.deepEqual(g.lenses.map(l=>l.number),[16,31]);
  assert.match(g.lenses[0].application,/requirement-to-evidence/);assert.match(g.lenses[1].application,/feedback/);
});
test('same cast produces different actions for stages and roles, without inventing an outcome',()=>{
  const preparing=en(base.question,{intent:'job',stage:'preparing',role:'engineering'});
  const interview=en(base.question,{intent:'job',stage:'interview',role:'product'});
  const waiting=en(base.question,{intent:'job',stage:'waiting'});
  assert.match(preparing.steps[0].body,/runnable demo/);
  assert.match(interview.steps[1].body,/product case/);assert.doesNotMatch(interview.steps[1].body,/runnable demo/);
  assert.match(waiting.answer,/remaining decision belongs to the employer/);
  assert.notDeepEqual(preparing.steps,interview.steps);assert.notDeepEqual(waiting.steps,preparing.steps);
  assert.match(en('Will I get an offer from OpenAI next week?').assumptions.join(' '),/not enough evidence.*probability or date/);
});
test('different casts change symbolic application while the real-world stage stays stable',()=>{
  const a=interpretQuestion(base,readLines(linesForNumber(1)),'en');
  const b=interpretQuestion(base,readLines(linesForNumber(39)),'en');
  assert.deepEqual(a.steps,b.steps);assert.notEqual(a.lenses[0].meaning,b.lenses[0].meaning);assert.notEqual(a.lenses[0].application,b.lenses[0].application);
  assert.equal(a.lenses.length,1);
});
test('unknown and blank questions ask for facts instead of claiming a tailored verdict',()=>{
  for(const q of ['', '紫色的伞与明天', 'What does this mean?']){
    const g=en(q);assert.equal(g.context.intent,'general');assert.equal(g.lenses.length,0);assert.match(g.followup,/next decision/);
  }
});
test('every hexagram has an explicit bilingual lens, with useful bilingual plans for each scenario',()=>{
  assert.equal(HEX_LENSES.length,64);
  for(let n=1;n<=64;n++){
    for(const locale of ['en','zh-CN']){
      const r=localizeReading(readLines(linesForNumber(n)),locale),g=interpretQuestion(base,r,locale);
      assert.equal(g.lenses[0].number,n);assert.ok(g.lenses[0].meaning.length>20);assert.ok(g.lenses[0].application.length>15);
    }
  }
  for(const question of ['How to get offer from OAI?','My product has launched but users do not return','My partner and I had an argument','Should I quit my job?','How should I study for an exam?']){
    const g=interpretQuestion({...base,question},localizeReading(reading,'zh-CN'),'zh-CN');
    for(const key of ['headline','answer','risk','checkpoint','followup'])assert.match(g[key],/[\u3400-\u9fff]/);
    assert.equal(g.steps.length,3);for(const s of g.steps)for(const key of ['when','title','body','done'])assert.ok(s[key].length>1);
  }
});
test('context survives journal backups without changing legacy entries, personal text, or casts',()=>{
  const clean=cleanEntry({...base,context:{intent:'job',stage:'interview',role:'research',target:'OpenAI',constraint:'time',extra:'drop'}});
  assert.deepEqual(mergeBackup([],backupJSON([clean])),[clean]);assert.equal(clean.context.extra,undefined);
  assert.deepEqual(cleanEntry(base),base);assert.deepEqual(clean.lines,base.lines);assert.equal(clean.notes,base.notes);
  const malicious=cleanEntry({...base,context:{intent:'__proto__',stage:'toString',role:'constructor',target:'x'.repeat(101),constraint:'__proto__'}});
  assert.equal(malicious.context.intent,'auto');assert.equal(malicious.context.role,'auto');assert.equal(malicious.context.target.length,100);
});
test('context and user target are escaped in rendered HTML, and exports contain the actual plan',()=>{
  setLanguage('en',{setItem(){}});
  const e={...base,context:{intent:'job',stage:'interview',role:'product',target:'<img src=x onerror=alert(1)>',constraint:'none'}};
  const html=guidanceView(e,reading);
  assert.doesNotMatch(html,/<img/);assert.match(html,/&lt;img/);assert.match(html,/id="context-form"/);
  const txt=guidanceText(e,reading);assert.match(txt,/product case/);assert.match(txt,/Done when:/);
});
test('symbolic advice respects interview stages and an explicit no-contact boundary',()=>{
  const interview=interpretQuestion({...base,question:'My OpenAI PM interview is tomorrow.'},readLines(linesForNumber(1)),'en');
  assert.match(interview.lenses[0].application,/timed rehearsal/);assert.doesNotMatch(interview.lenses[0].application,/Send.*application/);
  const boundary=en('My ex told me not to contact them, but I want to reconnect.',{intent:'launch',stage:'idea'});
  assert.equal(boundary.context.stage,'boundary');assert.match(boundary.checkpoint,/respecting the stated boundary/);assert.doesNotMatch(boundary.checkpoint,/mutually agreed next step/);
  assert.ok(boundary.steps.every(s=>!s.body.includes('Ask once')));
  const workplace=en('I want to improve my relationship with my manager.');
  assert.doesNotMatch(workplace.steps.map(s=>s.body).join(' '),/coffee/);
});
test('medical subject matter in a research job does not become a claim about the user’s health',()=>{
  assert.equal(en('How do I get a research job at OpenAI working on medical diagnosis?').context.intent,'job');
  assert.equal(en('Should I stop my medication before a job interview?',{intent:'job'}).context.intent,'sensitive');
});
