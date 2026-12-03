import test from 'node:test';
import assert from 'node:assert/strict';
import { readLanguage, setLanguage, getLanguage, tr, LANGUAGE_KEY, localeData, localizeReading, hexagramSearchText } from '../dist/i18n.js';
import { HEXAGRAMS_ZH } from '../dist/data-zh.js';
import { ZH_MESSAGES } from '../dist/messages-zh.js';
import { readLines, linesForNumber } from '../dist/engine.js';
import { readingText } from '../dist/reading-export.js';
import { cleanEntry, backupJSON, mergeBackup } from '../dist/storage.js';
import { readFile } from 'node:fs/promises';

const memory = () => { const data = new Map(); return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}; };
test('language choice persists independently of journal data', () => {
  const storage=memory();
  assert.equal(readLanguage(storage),'en');
  assert.equal(setLanguage('zh-CN',storage),true);
  assert.equal(storage.getItem(LANGUAGE_KEY),'zh-CN');
  assert.equal(readLanguage(storage),'zh-CN');
  assert.equal(getLanguage(),'zh-CN');
  setLanguage('en',storage);
  assert.equal(readLanguage(storage),'en');
  assert.throws(()=>setLanguage('unsupported',storage));
});
test('blocked or invalid preferences still allow choosing a language for this visit', () => {
  const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
  assert.equal(readLanguage(blocked),'en');
  assert.equal(readLanguage({getItem:()=>'<script>'}),'en');
  assert.equal(setLanguage('zh-CN',blocked),false);
  assert.equal(getLanguage(),'zh-CN');
  assert.equal(tr('Save to journal'),'存入日记');
  setLanguage('en',memory());
});
test('Chinese content is complete for all 64 hexagrams and does not mutate the engine', () => {
  assert.equal(HEXAGRAMS_ZH.length,64);
  assert.equal(new Set(HEXAGRAMS_ZH.map(h=>h.name)).size,64);
  for(let number=1;number<=64;number++){
    const base=readLines(linesForNumber(number));
    const before=JSON.stringify(base);const localized=localizeReading(base,'zh-CN');
    assert.equal(localized.primary.number,number);
    for(const key of ['name','theme','reflection','question','action'])assert.match(localized.primary[key],/[\u3400-\u9fff]/,`${number}: ${key}`);
    assert.deepEqual(localized.primary.bits,base.primary.bits);
    assert.equal(JSON.stringify(base),before);
    assert.equal(localizeReading(base,'en').primary.name,base.primary.name);
  }
  const changed=localizeReading(readLines([9,7,7,7,7,7]),'zh-CN');
  assert.equal(changed.primary.name,'乾为天');assert.equal(changed.relating.name,'天风姤');assert.deepEqual(changed.changing,[1]);
});
test('topics, line types and line lenses are translated with stable machine keys', () => {
  const en=localeData('en'),zh=localeData('zh-CN');
  assert.deepEqual(Object.keys(zh.topics),Object.keys(en.topics));
  for(const [key,topic]of Object.entries(zh.topics)){
    for(const prop of ['name','question','prompt','action'])assert.match(topic[prop],/[\u3400-\u9fff]/);
    assert.equal(topic.icon,en.topics[key].icon);
  }
  for(const [key,line]of Object.entries(zh.lineTypes)){assert.match(line.name,/[\u3400-\u9fff]/);assert.equal(line.changing,en.lineTypes[key].changing);}
  assert.equal(zh.lineLenses.length,6);zh.lineLenses.forEach(line=>assert.match(line.text,/[\u3400-\u9fff]/));
});
test('every parameterized message preserves its interpolation fields in Chinese',()=>{
  const fields=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  for(const [en,zh] of Object.entries(ZH_MESSAGES)){assert.ok(zh.length);assert.deepEqual(fields(en),fields(zh),en);}
  assert.equal(tr('Cast line {number} of 6',{number:3},'zh-CN'),'第 3 次投币，共 6 次');
});
test('library search includes Chinese, English, joined pinyin and numbers regardless of selected language',()=>{
  assert.ok(hexagramSearchText(1).includes('乾为天'));
  assert.ok(hexagramSearchText(1).includes('the creative'));
  assert.ok(hexagramSearchText(3).includes('水雷屯'));
  assert.ok(hexagramSearchText(13).includes('tongren'));
  assert.ok(hexagramSearchText(30).includes('clarity'));
});
test('Chinese and English exports preserve user text verbatim and retain backup compatibility',()=>{
  const storage=memory();const entry=cleanEntry({id:'legacy-entry',createdAt:'2026-12-02T12:00:00.000Z',lines:[9,7,7,7,7,7],topic:'work',method:'manual',question:'Save to journal',notes:'My reflection — 我的原始笔记 <b>unchanged</b>',action:'Do not translate my words.',outcome:'Still thinking.',reviewDate:'2026-12-09'});
  const original=backupJSON([entry]);
  setLanguage('zh-CN',storage);const chinese=readingText(entry);
  assert.match(chinese,/本卦： 1\. 乾为天/);assert.match(chinese,/变卦： 44\. 天风姤/);assert.match(chinese,/我的思考/);
  for(const key of ['question','notes','action','outcome'])assert.ok(chinese.includes(entry[key]));
  setLanguage('en',storage);const english=readingText(entry);
  assert.match(english,/PRIMARY: 1\. The Creative/);assert.match(english,/MY REFLECTION/);
  for(const key of ['question','notes','action','outcome'])assert.ok(english.includes(entry[key]));
  assert.deepEqual(mergeBackup([],original),[entry]);
});
test('all static UI message calls and shell labels have Chinese translations',async()=>{
  for(const file of ['app.js','reading-export.js','guidance-view.js','timeframe-view.js']){
    const src=await readFile(new URL(`../dist/${file}`,import.meta.url),'utf8');
    for(const match of src.matchAll(/\btr\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g)){
      const raw=match[1];const key=raw.startsWith('"')?JSON.parse(raw):raw.slice(1,-1);
      assert.ok(Object.hasOwn(ZH_MESSAGES,key),`${file}: ${key}`);
    }
  }
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  for(const match of html.matchAll(/data-i18n="([^"]+)"/g))assert.ok(Object.hasOwn(ZH_MESSAGES,match[1]));
  assert.match(html,/option value="zh-CN"/);
});
