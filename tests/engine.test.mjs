import test from 'node:test';
import assert from 'node:assert/strict';
import { readLines, linesForNumber, castCoins, parseSharedCast, sharedPath, validateLines } from '../dist/engine.js';
import { HEXAGRAMS, KING_WEN } from '../dist/data.js';

test('all 64 King Wen identities are distinct and complete',()=>{
  assert.equal(HEXAGRAMS.length,64);
  assert.deepEqual([...new Set(KING_WEN.flat())].sort((a,b)=>a-b),Array.from({length:64},(_,i)=>i+1));
  const casts=new Set();
  for(let n=1;n<=64;n++){const lines=linesForNumber(n);casts.add(lines.join(''));const r=readLines(lines);assert.equal(r.primary.number,n);assert.equal(r.relating,null);assert.ok(r.primary.reflection.length>100);}
  assert.equal(casts.size,64);
});

test('canonical bottom-to-top fixtures match independently known hexagrams',()=>{
  const fixtures=[
    [[7,7,7,7,7,7],1,null],[[8,8,8,8,8,8],2,null],
    [[7,8,8,7,7,8],17,null],[[9,7,7,7,7,7],1,44],
    [[6,8,8,8,8,8],2,24],[[6,6,6,6,6,6],2,1],
    [[9,9,9,9,9,9],1,2],[[7,9,8,8,6,7],41,42],
    [[7,8,7,8,7,8],63,null],[[8,7,8,7,8,7],64,null],
    [[8,8,7,8,7,7],53,null],[[7,7,8,7,8,8],54,null],
    [[7,7,7,8,8,8],11,null],[[8,8,8,7,7,7],12,null]
  ];
  for(const [lines,primary,relating] of fixtures){const r=readLines(lines);assert.equal(r.primary.number,primary,lines.join(''));assert.equal(r.relating?.number??null,relating,lines.join(''));}
});

test('all 4,096 possible casts flip exactly and only moving lines',()=>{
  const counts=new Map();let stable=0;
  for(let code=0;code<4096;code++){
    const lines=Array.from({length:6},(_,i)=>6+((code>>>(i*2))&3));
    const r=readLines(lines);counts.set(r.primary.number,(counts.get(r.primary.number)||0)+1);
    const expected=lines.flatMap((n,i)=>n===6||n===9?[i+1]:[]);
    assert.deepEqual(r.changing,expected);
    assert.deepEqual(r.primary.bits,lines.map(n=>n%2));
    if(!expected.length){stable++;assert.equal(r.relating,null);}
    else{assert.deepEqual(r.relating.bits,lines.map(n=>n===6?1:n===9?0:n%2));assert.notEqual(r.relating.number,r.primary.number);}
    assert.ok(r.nuclear.number>=1&&r.nuclear.number<=64);
  }
  assert.equal(stable,64);assert.equal(counts.size,64);assert.ok([...counts.values()].every(n=>n===64));
});

test('three fair coin bits have the exact 1:3:3:1 outcome distribution',()=>{
  const distribution={6:0,7:0,8:0,9:0};
  for(let code=0;code<8;code++){
    const rng={getRandomValues(arr){for(let i=0;i<3;i++)arr[i]=(code>>i)&1;return arr;}};
    const cast=castCoins(rng);assert.equal(cast.coins.length,3);assert.equal(cast.coins.reduce((a,b)=>a+b,0),cast.value);distribution[cast.value]++;
  }
  assert.deepEqual(distribution,{6:1,7:3,8:3,9:1});
});

test('invalid inputs are rejected without coercion',()=>{
  for(const value of [null,undefined,[],[6,7,8,9,7],['7',7,7,7,7,7],[5,7,7,7,7,7],[10,7,7,7,7,7],[7.5,7,7,7,7,7],Array(7).fill(7)])assert.throws(()=>validateLines(value));
  assert.throws(()=>castCoins({}));assert.throws(()=>linesForNumber(0));assert.throws(()=>linesForNumber(65));
});

test('share links contain only valid line values',()=>{
  assert.equal(sharedPath([6,7,8,9,7,8]),'#cast=678978');
  assert.deepEqual(parseSharedCast('#cast=678978'),[6,7,8,9,7,8]);
  for(const hash of ['#cast=67897','#cast=6789788','#cast=012345','#cast=678978&question=private','#home','#cast=<script>'])assert.equal(parseSharedCast(hash),null);
});
