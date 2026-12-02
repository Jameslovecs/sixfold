import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanEntry, loadJournal, writeJournal, mergeBackup, backupJSON, STORAGE_KEY } from '../dist/storage.js';
const entry={id:'test-entry',createdAt:'2026-12-02T12:00:00.000Z',question:'What should I consider?',topic:'work',lines:[6,7,8,9,7,8],method:'manual',notes:'A private reflection',action:'Ask someone',outcome:'',reviewDate:'2026-12-09',reviewed:false};
const memory=()=>{const values=new Map();return{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};};
test('journal round trips preserve question, dates, lines and notes',()=>{const s=memory();writeJournal([entry],s);assert.deepEqual(loadJournal(s),[entry]);});
test('export/import preserves data across devices',()=>{assert.deepEqual(mergeBackup([],backupJSON([entry])),[entry]);});
test('reimport is idempotent and never overwrites local notes',()=>{
  const local={...entry,notes:'My newer note'};
  assert.deepEqual(mergeBackup([local],backupJSON([entry])),[local]);
  assert.equal(mergeBackup([local],backupJSON([{...entry,id:'second'}])).length,2);
});
test('malformed backup is rejected atomically',()=>{
  for(const value of ['bad','{}',JSON.stringify({format:'sixfold-journal',version:2,entries:[entry]}),JSON.stringify({format:'sixfold-journal',version:1,entries:[entry,{...entry,id:'bad',lines:[1]}]})])assert.throws(()=>mergeBackup([entry],value));
  assert.equal(entry.notes,'A private reflection');
});
test('untrusted backup entries are normalized and prototype keys rejected as topics',()=>{
  const clean=cleanEntry({...entry,topic:'__proto__',question:'x'.repeat(700),extra:'unexpected'});
  assert.equal(clean.topic,'general');assert.equal(clean.question.length,600);assert.equal(clean.extra,undefined);
  assert.throws(()=>cleanEntry({...entry,id:'<img onerror=alert(1)>'}));
  assert.throws(()=>cleanEntry({...entry,createdAt:'nonsense'}));
  assert.throws(()=>cleanEntry({...entry,reviewDate:'nonsense'}));
});
test('corrupt journal data is not silently erased',()=>{
  const s=memory();s.setItem(STORAGE_KEY,'broken json');assert.throws(()=>loadJournal(s));assert.equal(s.getItem(STORAGE_KEY),'broken json');
});
test('storage failures propagate so UI cannot claim a successful save',()=>{assert.throws(()=>writeJournal([entry],{setItem(){throw new Error('Quota exceeded');}}));});
test('maximum journal size is enforced',()=>{const all=Array.from({length:1001},(_,i)=>({...entry,id:`id-${i}`}));assert.throws(()=>writeJournal(all,memory()));assert.throws(()=>mergeBackup([],JSON.stringify({format:'sixfold-journal',version:1,entries:all})));});
