import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
test('every service worker precache resource exists',async()=>{
  const sw=await readFile(new URL('../dist/sw.js',import.meta.url),'utf8');
  const resources=[...sw.match(/const ASSETS=\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
  for(const resource of resources){const path=new URL('../dist/'+resource.replace(/^\.\//,''),import.meta.url);assert.ok(await stat(path),resource);}
});
test('no third-party runtime scripts or font requests',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const css=await readFile(new URL('../dist/assets/fonts.css',import.meta.url),'utf8');
  assert.doesNotMatch(html,/<script[^>]+src=["']https?:/);assert.doesNotMatch(css,/https?:/);
});
