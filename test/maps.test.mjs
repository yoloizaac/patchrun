import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import game from '../engine.js';

const original=readFileSync(new URL('../examples/freight.txt',import.meta.url),'utf8');
test('a designer can export a one-tile repair and verify it as a fresh input',()=>{
  const map=game.parseLevel(original);
  const repaired=game.applyEdit(map,'G6');
  const updated=game.parseLevel(repaired.replaceAll('\n','\r\n'));
  assert.equal(game.probe(map).before.won,false);
  const result=game.probe(updated);
  assert.equal(result.before.won,true);
  assert.equal(result.before.path.length,19);
  assert.equal(result.tested,0);
  assert.equal(updated.map.join('').split('').filter((v,i)=>v!==map.map.join('')[i]).length,1);
  assert.throws(()=>game.applyEdit(map,'A1'));
});
test('bad input and an unfixable corner produce different results',()=>{
  for(const bad of [original.replace('R','.'),original.replace('R','C'),original.replace('G','?'),original.slice(5)])
    assert.throws(()=>game.parseLevel(bad));
  const stranded=game.parseLevel(original.replace('C','.').replace('#','C'));
  const result=game.probe(stranded);
  assert.equal(result.before.won,false);
  assert.equal(result.candidates.length,0);
});
