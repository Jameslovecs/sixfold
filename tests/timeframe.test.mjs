import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTimeframe,addMonths,validDay } from '../dist/timeframe.js';
import { knownConditions,savingsProjection } from '../dist/outlook.js';
import { interpretQuestion } from '../dist/guidance.js';
import { guidanceText,guidanceView } from '../dist/guidance-view.js';
import { cleanEntry,backupJSON,mergeBackup } from '../dist/storage.js';
import { readLines } from '../dist/engine.js';
import { setLanguage } from '../dist/i18n.js';
import { readingText } from '../dist/reading-export.js';
const entry={id:'scope-test',createdAt:'2026-12-02T12:00:00Z',question:'我未来半年能发财吗？',topic:'general',lines:[8,8,6,7,6,8],method:'manual',notes:'Keep this note',action:'My own action',outcome:'',reviewed:false,reviewDate:''};
const reading=readLines(entry.lines);

test('half-year bilingual scope is anchored to the original cast and survives reopening',()=>{
  for(const question of ['我未来半年能发财吗？','Can I increase my income in the next six months?']){
    for(const locale of ['en','zh-CN']){
      const scope=resolveTimeframe({...entry,question},locale,'2027-07-02');
      assert.equal(scope.start,'2026-12-02');assert.equal(scope.end,'2027-06-02');assert.equal(scope.months,6);assert.equal(scope.expired,true);assert.equal(scope.origin,'question');
    }
  }
});
test('explicit scope wins over the question, with calendar-month and leap-year arithmetic',()=>{
  const scope=resolveTimeframe({...entry,context:{timeframe:'m3'}});
  assert.equal(scope.end,'2027-03-02');assert.equal(scope.origin,'selected');
  assert.equal(addMonths('2027-01-31',1),'2027-02-28');assert.equal(addMonths('2028-01-31',1),'2028-02-29');assert.equal(addMonths('2028-02-29',12),'2029-02-28');
  assert.equal(resolveTimeframe({...entry,question:'今年能找到工作吗？'}).end,'2026-12-31');
});
test('ambiguous, historical, negated and resource durations do not become hidden forecasts',()=>{
  assert.equal(resolveTimeframe({...entry,question:'I have six months of savings. Can I find a job?'}).origin,'default');
  assert.equal(resolveTimeframe({...entry,question:'过去半年没有新客户，下一步怎么办？'}).origin,'default');
  assert.equal(resolveTimeframe({...entry,question:'不是半年，而是未来三个月能增收吗？'}).months,3);
  const ambiguous=resolveTimeframe({...entry,question:'Should I review this in three months or six months?'});assert.equal(ambiguous.ambiguous,true);assert.equal(ambiguous.origin,'default');
});
test('custom deadlines must be real dates at or after the cast; near-term reviews stay in scope',()=>{
  for(const deadline of ['','2026-02-30','2026-11-30','not a date'])assert.equal(resolveTimeframe({...entry,context:{timeframe:'custom',deadline}}).valid,false);
  assert.equal(validDay('2028-02-29'),true);assert.equal(validDay('2027-02-29'),false);
  const custom=resolveTimeframe({...entry,context:{timeframe:'custom',deadline:'2026-12-09'}});assert.equal(custom.valid,true);assert.ok(custom.review>=custom.start&&custom.review<=custom.end);
  const short=resolveTimeframe({...entry,question:'My interview is tomorrow.'});assert.equal(short.end,'2026-12-03');assert.ok(short.review<=short.end);
});
test('unknown wealth facts remain unknown; an environment is not invented by a hexagram',()=>{
  const g=interpretQuestion(entry,reading,'zh-CN');assert.equal(g.context.intent,'wealth');assert.equal(g.outlook.status,'unknown');assert.match(g.outlook.verdict,/信息不足/);
  assert.equal(knownConditions(entry).environment,'auto');assert.equal(g.outlook.reasons[0].basis,'尚未提供');
  const neutral=knownConditions({...entry,question:'环境不差，但暂时没有新客户；如果行业下行怎么办？'});assert.equal(neutral.environment,'auto');
  const conditional=knownConditions({...entry,question:'如果环境不好，没有其他收入渠道，我能怎么办？'});assert.equal(conditional.environment,'auto');assert.equal(conditional.progress,'auto');
});
test('stated obstacles have visible provenance and measurable conditions for revision',()=>{
  const g=interpretQuestion({...entry,question:'未来半年能发财吗？行业下行，我只有固定工资，没有其他收入渠道。'},reading,'zh-CN');
  assert.equal(g.outlook.status,'blocked');assert.ok(g.outlook.reasons.some(r=>r.detail.includes('行业下行')));assert.ok(g.outlook.reasons.some(r=>r.detail.includes('只有固定工资')));assert.match(g.outlook.change,/限制缓解/);
  const edited=interpretQuestion({...entry,context:{environment:'supportive',progress:'working'}},reading,'zh-CN');assert.equal(edited.outlook.status,'progress');
});
test('savings gap uses entered amounts, changes with the scope, and never assumes investment gains',()=>{
  const context={timeframe:'m6',goalAmount:'12000',currentSaved:'0',monthlyAvailable:'1000'};
  const g=interpretQuestion({...entry,context},reading,'zh-CN');
  assert.equal(g.outlook.money.required,2000);assert.equal(g.outlook.money.projected,6000);assert.equal(g.outlook.money.gap,6000);assert.match(g.outlook.verdict,/6,000/);
  assert.ok(g.outlook.reasons.some(r=>r.title.includes('不假定意外收入')));
  const year=interpretQuestion({...entry,context:{...context,timeframe:'y1'}},reading,'zh-CN');assert.equal(year.outlook.money.covered,true);assert.equal(year.outlook.money.gap,0);
  assert.equal(savingsProjection({...entry,context:{...context,monthlyAvailable:''}},g.outlook.scope),null);
});
test('income controls and fixed dates persist through backups without rewriting notes',()=>{
  const context={timeframe:'m6',environment:'constrained',progress:'none',goal:'存下12,000',conditions:'行业下行',goalAmount:'12000',currentSaved:'0',monthlyAvailable:'1000'};
  const e=cleanEntry({...entry,context}),restored=mergeBackup([],backupJSON([e]))[0];
  assert.deepEqual(restored,e);assert.equal(restored.notes,entry.notes);assert.deepEqual(resolveTimeframe(restored),resolveTimeframe(e));
  assert.equal(cleanEntry({...entry,context:{timeframe:'__proto__',goalAmount:'Infinity',conditions:'x'.repeat(900)}}).context.goalAmount,'');
});
test('exports include the selected window, reasons, review date and escaped user conditions',()=>{
  setLanguage('zh-CN',{setItem(){}});
  const e={...entry,context:{timeframe:'m3',goal:'<img src=x onerror=alert(1)>',conditions:'<script>bad</script>',environment:'constrained',progress:'none'}};
  const text=guidanceText(e,reading);assert.match(text,/2026-12-02 – 2027-03-02/);assert.match(text,/为什么这样判断/);assert.match(text,/首次复盘/);assert.doesNotMatch(text,/2027-06-02/);
  const html=guidanceView(e,reading);assert.doesNotMatch(html,/<script>|<img/);assert.match(html,/&lt;img/);
  setLanguage('en',{setItem(){}});
});
test('case, tonight, future wording and resolved conditions do not distort the window or reasons',()=>{
  for(const question of ['This year, can I get rich?','THIS YEAR can I get rich?'])assert.equal(resolveTimeframe({...entry,question}).end,'2026-12-31');
  assert.equal(resolveTimeframe({...entry,question:'Next Month can I earn more?'}).end,'2027-01-02');
  assert.equal(resolveTimeframe({...entry,question:'NEXT WEEK can I earn more?'}).end,'2026-12-09');
  assert.equal(resolveTimeframe({...entry,question:'This Quarter can I earn more?'}).end,'2026-12-31');
  for(const question of ['tonight','今晚'])assert.equal(resolveTimeframe({...entry,question}).end,'2026-12-02');
  assert.equal(resolveTimeframe({...entry,question:'I will save for six months.'}).months,6);
  assert.equal(resolveTimeframe({...entry,question:'我已经工作六个月了，未来一个月能加薪吗？'}).end,'2027-01-02');
  for(const question of ['如果我们行业下行，能发财吗？','There is not a hiring freeze.','Our industry downturn ended last year.'])assert.equal(knownConditions({...entry,question}).environment,'auto');
  assert.equal(knownConditions({...entry,question:'I no longer have only a fixed salary.'}).progress,'auto');
  const fixed=knownConditions({...entry,question:'我只有固定工资。'});assert.equal(fixed.progress,'auto');assert.equal(fixed.singleIncome,'只有固定工资');
});
test('a currently met amount does not hide a projected shortfall, and invalid exports do not assert a scoped result',()=>{
  const e={...entry,context:{timeframe:'m6',goalAmount:'12000',currentSaved:'12000',monthlyAvailable:'-1000'}};
  const g=interpretQuestion(e,reading,'en');assert.equal(g.outlook.status,'gap');assert.equal(g.outlook.money.gap,6000);assert.doesNotMatch(g.outlook.verdict,/already meet/);
  const invalid=guidanceText({...e,context:{...e.context,timeframe:'custom',deadline:''}},reading);assert.match(invalid,/Choose a real end date/);assert.doesNotMatch(invalid,/At the stated pace/);
});
test('received offers and existing salary remain distinct from unverified future milestones',()=>{
  const offer=interpretQuestion({...entry,question:'I received an offer from OpenAI. What next within one month?'},reading,'en');
  assert.equal(offer.context.stage,'offer');assert.equal(offer.outlook.status,'decision');assert.match(offer.outlook.verdict,/already reported as received/);assert.match(offer.outlook.verdict,/actual reply deadline/);
  const salary=interpretQuestion({...entry,question:'未来半年能发财吗？行业下行，我只有固定工资，没有其他收入渠道。'},reading,'zh-CN');
  assert.match(salary.outlook.verdict,/验证增收路径/);assert.ok(salary.outlook.reasons.some(r=>r.detail.includes('现有收入仍可能支持储蓄目标')));
});
test('export date and scope keep the same UTC cast day even around local midnight',()=>{
  setLanguage('en',{setItem(){}});
  const e={...entry,createdAt:'2026-12-02T00:30:00Z'};
  assert.match(readingText(e),/Dec 2, 2026 \(UTC\)/);assert.equal(resolveTimeframe(e).start,'2026-12-02');
});
