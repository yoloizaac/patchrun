import assert from 'node:assert/strict';
import {test} from 'node:test';
import game from '../engine.js';
import evidence from '../evidence.js';
import {pickModel} from '../live.mjs';

test('undoing the losing push at move 10 restores a verified winning path',()=>{
  const {level,after}=evidence.proof;
  const b=game.board(level,after.tile);
  const t=game.findTrap(b,after.path);
  const checkpoint=[...t.lead].reduce((s,d)=>b.move(s,d),b.start);
  const dead=b.search(b.move(checkpoint,t.wrong));
  assert.equal(t.move,10);
  assert.equal(t.to,'F7');
  assert.equal(dead.won,false);
  assert.equal(dead.states,54);
  assert.equal(t.safe,'L');
  assert.equal(b.replay(t.lead+t.rescue).won,true);
});

test('recorded repair honors the design brief and beats the push count of the shortest fix',()=>{
  const {level,before,after}=game.checkReceipt(evidence);
  const {candidates}=game.probe(level);
  assert.equal(before.won,false);
  assert.equal(after.pushes,Math.max(...candidates.map(c=>c.pushes)));
  assert.ok(after.pushes>candidates[0].pushes);
  assert.ok(after.path.length>candidates[0].path.length);
  assert.equal(game.board(level,after.tile).replay(after.path).won,true);
  assert.throws(()=>game.board(level).replay(after.path));
  assert.throws(()=>game.verify(level,'A1'));
});
test('changing the recorded pick, original count or reviewer verdict cannot silently pass',()=>{
  for(const tamper of [r=>r.qwen.cell='G3',r=>r.proof.before.states++,r=>r.review.verdict='??',r=>r.alook.end='']){
    const r=structuredClone(evidence);
    tamper(r);
    assert.throws(()=>game.checkReceipt(r));
  }
});
test('model discovery skips embedding-only endpoints and caps completion tokens',()=>{
  const rates={prompt:'0.0000002',completion:'0.000002'};
  const chat={id:'chat',context_length:131072,max_output_tokens:16384,pricing:rates};
  const choice=pickModel([{...chat,id:'embed',max_output_tokens:1},chat]);
  assert.equal(choice.id,'chat');
  assert.equal(choice.limit,2048);
  assert.ok(choice.cost<0.05);
});
