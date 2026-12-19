import {test} from 'node:test';
import assert from 'node:assert/strict';
import game from '../engine.js';

// Verify paths again with a coordinate-based implementation independent of the solver.
function play(map,path,cell) {
  let walls=new Set(), robot, box, goal;
  map.forEach((row,y)=>[...row].forEach((tile,x)=>{
    let xy=[x,y];
    if(tile==='#' && String.fromCharCode(65+x)+(y+1)!==cell) walls.add(String(xy));
    if(tile==='R') robot=xy;
    if(tile==='C') box=xy;
    if(tile==='G') goal=xy;
  }));
  const free=([x,y])=>Boolean(map[y]?.[x]) && !walls.has(String([x,y]));
  for(const dir of path) {
    const delta={L:[-1,0],U:[0,-1],R:[1,0],D:[0,1]}[dir];
    const step=p=>p.map((v,i)=>v+delta[i]);
    const target=step(robot);
    if(!free(target)) return false;
    if(String(target)===String(box)) {
      if(!free(step(box))) return false;
      box=step(box);
    }
    robot=target;
  }
  return String(box)===String(goal);
}

for(const [i,level] of game.levels.entries()) {
  test(level.name+' has no winning route and a reproducible minimum edit',()=>{
    const {before,candidates}=game.probe(i);
    assert.equal(before.won,false);
    assert.ok(candidates.length);
    for(const {cell,path} of candidates) {
      assert.equal(play(level.map,path,null),false);
      assert.equal(play(level.map,path,cell),true);
      for(let n=0;n<path.length;n++) assert.equal(play(level.map,path.slice(0,n),cell),false);
    }
  });
}
test('grid edges never wrap and invalid patch targets fail',()=>{
  const b=game.board(0);
  assert.equal(b.move({r:11,c:5},'L'),null);
  assert.equal(b.move({r:21,c:5},'R'),null);
  assert.throws(()=>game.board(0,b.start.c));
  assert.throws(()=>game.verify(0,'Z99'));
  assert.throws(()=>b.replay('X'));
});
test('a player can strand a box even on a repaired board',()=>{
  const b=game.board(0,game.probe(0).candidates[0].tile);
  assert.ok(b.search().won);
  assert.equal(b.search({r:1,c:0}).won,false);
});
