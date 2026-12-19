import game from './engine.js';
import assert from 'node:assert/strict';

console.log('PATCHRUN    /    LOCAL VERIFICATION    /    no network calls');
for (const [i,level] of game.levels.entries()) {
  const {before, tested, candidates} = game.probe(i);
  assert.equal(before.won,false);
  assert.ok(candidates.length, 'No one-tile repair');
  const {after} = game.verify(i,candidates[0].cell);
  const replay = game.board(i,after.tile).replay(after.path);
  assert.ok(replay.won && replay.crossed);
  console.log('\n' + level.name, '·', before.states, 'reachable positions exhausted, no win');
  console.log(candidates.length, 'of', tested, 'single edits work. Remove',after.cell);
  console.log(after.path, '·', replay.pushes, 'pushes · DELIVERED');
}
console.log('\nOpen index.html to play and inspect the routes. Sponsor calls require a separate live run.');
