import game from './engine.js';
import run from './evidence.js';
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
const verified=game.checkReceipt(run);
console.log('\nRECORDED HACKSPRINT RUN · LOCAL RECHECK');
console.log('Alook brief:',run.intent,'| Qwen Cloud choice:',run.qwen.cell);
console.log('Daytona proof matches:',verified.after.path,'| Nosana:',run.review.verdict);
const trap=game.findTrap(game.board(verified.level,verified.after.tile),verified.after.path);
console.log('Move',trap.move,trap.from,'to',trap.to,'leaves',trap.states,'states and no win.');
console.log('Qwen recommendation:',run.analysis.recommendation);
console.log('Proposed test:',run.analysis.measure);
console.log('Open index.html to play. No new sponsor calls were made.');
