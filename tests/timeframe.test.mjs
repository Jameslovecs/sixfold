import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTimeframe,addMonths,validDay } from '../dist/timeframe.js';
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
test('income controls and fixed dates persist through backups without rewriting notes',()=>{
  const context={timeframe:'m6',environment:'constrained',progress:'none',goal:'存下12,000',conditions:'行业下行',goalAmount:'12000',currentSaved:'0',monthlyAvailable:'1000'};
  const e=cleanEntry({...entry,context}),restored=mergeBackup([],backupJSON([e]))[0];
  assert.deepEqual(restored,e);assert.equal(restored.notes,entry.notes);assert.deepEqual(resolveTimeframe(restored),resolveTimeframe(e));
  assert.equal(cleanEntry({...entry,context:{timeframe:'__proto__',goalAmount:'Infinity',conditions:'x'.repeat(900)}}).context.goalAmount,'');
});
test('scope and cast reasons export together without reviving legacy context fields',()=>{
  setLanguage('zh-CN',{setItem(){}});
  const e={...entry,context:{timeframe:'m3',goal:'A legacy goal',conditions:'行业下行'}};
  const text=guidanceText(e,reading);assert.match(text,/2026-12-02 – 2027-03-02/);assert.match(text,/卦象依据/);assert.match(text,/首次复盘/);assert.doesNotMatch(text,/A legacy goal|行业下行|2027-06-02/);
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
});
test('export date and scope keep the same UTC cast day even around local midnight',()=>{
  setLanguage('en',{setItem(){}});
  const e={...entry,createdAt:'2026-12-02T00:30:00Z'};
  assert.match(readingText(e),/Dec 2, 2026 \(UTC\)/);assert.equal(resolveTimeframe(e).start,'2026-12-02');
});
