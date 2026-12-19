// One ruleset for the browser, the command-line verifier and the Daytona job.
(function (root) {
  'use strict';
  const levels = [
    { name: 'Relay Station', map: [
      '..##.....##',
      '....#..#...',
      '.#..##...G.',
      '.R.C.#..#..',
      '...#.#.....',
      '#....#.#..#',
      '##...#...##'
    ] },
    { name: 'Deep Freight', map: [
      '##....#..##',
      '#..R..#...#',
      '...#..#.G..',
      '.#.C..#..#.',
      '...#..##...',
      '#.....#..#.',
      '##..#.#....'
    ] },
    { name: 'Last Uplink', map: [
      '##....#.###',
      '...#....#G.',
      '.#...#..##.',
      '...R.C.#...',
      '.#...#...#.',
      '#..#...#...',
      '##....##..#'
    ] }
  ];
  const directions = {R:[1,0], D:[0,1], L:[-1,0], U:[0,-1]};
  function parseLevel(raw) {
    const map=raw.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
    if(map.length!==7 || map.some(row=>!/^([RCG.#]){11}$/.test(row)))
      throw Error('Use 7 rows of 11 tiles. Only R, C, G, # and . are valid.');
    for(const symbol of 'RCG') {
      if(map.join('').split(symbol).length!==2) throw Error('Include exactly one '+symbol+' tile.');
    }
    return {name:'Custom map',map};
  }
  function board(level, patch = null) {
    const {map} = typeof level==='object' ? level : levels[level];
    const width = map[0].length, tiles = map.join('');
    const start = {r: tiles.indexOf('R'), c: tiles.indexOf('C')};
    const goal = tiles.indexOf('G');
    const walls = [...tiles].flatMap((v,i) => v==='#' ? [i] : []);
    if (patch !== null && !walls.includes(patch)) throw Error('Patch must remove exactly one barrier.');
    const address = i => String.fromCharCode(65+i%width) + (Math.floor(i/width)+1);
    function next(i, dir) {
      const [dx,dy] = directions[dir], x=i%width+dx, j=i+dx+dy*width;
      if (x<0 || x>=width || j<0 || j>=tiles.length || (tiles[j]==='#' && j!==patch)) return -1;
      return j;
    }
    function move(s, dir) {
      const r = next(s.r,dir);
      if (r === -1) return null;
      const c = r===s.c ? next(s.c,dir) : s.c;
      return c===-1 ? null : {r,c};
    }
    function search(initial = start) {
      const queue=[{...initial,path:''}], seen=new Set([initial.r*tiles.length+initial.c]);
      let best=queue[0], bestDistance=Infinity;
      for (let j=0;j<queue.length;j++) {
        const s=queue[j];
        const d=Math.abs(s.c%width-goal%width)+Math.abs(Math.floor(s.c/width)-Math.floor(goal/width));
        if(d===0) return {won:true, states:j+1, path:s.path};
        if(d<bestDistance) {best=s;bestDistance=d;}
        for (const dir of Object.keys(directions)) {
          const t=move(s,dir);
          if(!t) continue;
          const id=t.r*tiles.length+t.c;
          if(seen.has(id)) continue;
          seen.add(id);
          queue.push({...t,path:s.path+dir});
        }
      }
      return {won:false, states:seen.size, path:best.path};
    }
    function replay(path) {
      let s=start, pushes=0, crossed=false;
      for(const dir of path) {
        if(!Object.hasOwn(directions,dir)) throw Error('Unknown direction');
        const t=move(s,dir);
        if(!t || s.c===goal) throw Error('Invalid move in replay');
        if(t.c!==s.c) pushes++;
        if(t.r===patch || t.c===patch) crossed=true;
        s=t;
      }
      return {won:s.c===goal,pushes,crossed};
    }
    return {width,tiles,start,goal,walls,address,move,search,replay};
  }
  function probe(level) {
    const original=board(level), before=original.search();
    const candidates=[];
    if(before.won)return {level,before,tested:0,candidates};
    for(const tile of original.walls) {
      const fixed=board(level,tile), solution=fixed.search();
      if(!solution.won) continue;
      const check=fixed.replay(solution.path);
      if(!check.won || !check.crossed) throw Error('Unproven change');
      candidates.push({tile,cell:fixed.address(tile),...solution,...check});
    }
    candidates.sort((a,b)=>a.path.length-b.path.length || a.tile-b.tile);
    return {level,before,tested:original.walls.length,candidates};
  }
  function verify(level,cell) {
    const result=probe(level), after=result.candidates.find(c=>c.cell===cell);
    if(result.before.won || !after) throw Error('No verified repair for '+cell);
    return {level,before:result.before,tested:result.tested,solutions:result.candidates.length,after};
  }
  function checkReceipt(r) {
    const validText=s=>typeof s==='string' && s.trim().length>0 && s.length<=650;
    const handoff=r.alook.method==='private-channel'
      ? r.alook.start==='Brief sent' && r.alook.end==='Verdict sent' && r.qwen.method==='interactive'
      : [r.alook.start,r.alook.end].every(v=>typeof v==='string' && /^#[1-9]\d*$/.test(v));
    if(r.schema!=='patchrun/1'||!Number.isSafeInteger(r.proof.level)||r.proof.level<0||r.proof.level>2||
      !handoff||r.qwen.cell!==r.proof.after.cell||
      r.alook.start===r.alook.end||r.daytona.cleanup!=='deleted'||
      !Number.isSafeInteger(r.daytona.ms)||r.daytona.ms<0||
      ![r.daytona.sandbox,r.intent,r.qwen.model,r.qwen.reason,r.review.model,r.review.reason].every(validText)||
      !['SHIP','HOLD'].includes(r.review.verdict)) throw Error('Invalid run record');
    const result=verify(r.proof.level,r.proof.after.cell);
    const keysEqual=(expected,actual)=>Object.keys(expected).every(k=>expected[k]===actual?.[k]);
    if(!keysEqual(result.before,r.proof.before)||!keysEqual(result.after,r.proof.after)||
       result.tested!==r.proof.tested||result.solutions!==r.proof.solutions) throw Error('Route does not match board');
    return result;
  }
  function applyEdit(level,cell){
    const {after}=verify(level,cell);
    const {map}=typeof level==='object'?level:levels[level];
    const rows=map.slice(),y=Math.floor(after.tile/11),x=after.tile%11;
    rows[y]=rows[y].slice(0,x)+'.'+rows[y].slice(x+1);
    return rows.join('\n')+'\n';
  }
  // Look for alternative pushes that turn a winning route into a dead end.
  function findTrap(b,path){
    if(!b.replay(path).won)throw Error('A winning reference route is required');
    let state=b.start;
    for(let i=0;i<path.length;i++){
      for(const d of Object.keys(directions)){
        if(d===path[i])continue;
        const branch=b.move(state,d);
        if(!branch||branch.c===state.c)continue;
        const search=b.search(branch);
        if(!search.won)return {
          move:i+1,wrong:d,safe:path[i],from:b.address(state.c),to:b.address(branch.c),
          states:search.states,lead:path.slice(0,i),rescue:path.slice(i)
        };
      }
      state=b.move(state,path[i]);
    }
    return null;
  }
  const api={levels,parseLevel,board,probe,verify,applyEdit,checkReceipt,findTrap};
  if(typeof module!=='undefined') module.exports=api;
  else root.Patchrun=api;
})(globalThis);
