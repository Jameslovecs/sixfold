import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretQuestion } from '../dist/guidance.js';
import { readLines } from '../dist/engine.js';
import { readingText } from '../dist/reading-export.js';
import { actionPlanText } from '../dist/guidance-view.js';
import { setLanguage } from '../dist/i18n.js';
const entry={id:'symbol-export',createdAt:'2026-12-02T12:00:00Z',question:'最近可以发财吗',topic:'projects',lines:[8,8,6,7,6,8],notes:'Original note 原始笔记 <keep>',action:'My own action',outcome:'',reviewDate:'',reviewed:false,context:{timeframe:'m6',monthlyAvailable:'1000',currentSaved:'0',goalAmount:'12000'}};
const reading=readLines(entry.lines);
test('compact downloads and saved actions use the cast while retaining personal text and fixed dates',()=>{
  for(const locale of ['en','zh-CN']){
    setLanguage(locale,{setItem(){}});
    const g=interpretQuestion(entry,reading,locale),text=readingText(entry),action=actionPlanText(entry,reading);
    assert.ok(text.includes(g.brief.answer));assert.ok(text.includes(g.brief.reason));assert.ok(text.includes(entry.notes));assert.ok(text.includes(entry.action));assert.match(text,/2026-12-02 – 2027-06-02/);
    assert.doesNotMatch(text,/6,000|12,000|看不出来|still missing|Edit details/);assert.ok(action.includes(g.brief.next));assert.ok(action.length<320);
    assert.equal(entry.action,'My own action');
  }
  setLanguage('en',{setItem(){}});
});
