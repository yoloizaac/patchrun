'use strict';
const $=id=>document.getElementById(id), world=makeWorld($('board'));
const game=window.Patchrun;
let level=1, board, state, old, lastMove=0, direction='R', trail=[], report=null, fix=null, patched=false;
let phase='ready', timer=0, receipt=null, animation=0, target=null, ghost=null;
const svg=name=>'<svg><use href="#'+name+'"/></svg>';
const busy=()=>['scan','blocked','repair','replay','trap','stranded'].includes(phase);
let trap=null;

function frame(t){
  world.draw(board,state,old,Math.min(1,Math.max(0,(t-lastMove)/105)),t,direction,phase,target,ghost);
  requestAnimationFrame(frame);
}
function showBoard(usePatch){
  $('trap').hidden=true;
  world.cue=null;
  patched=usePatch;
  target=patched ? fix.tile : null;
  board=game.board(level,target);
  state=old=board.start; direction='R'; trail=[]; ghost=null;
  $('original').setAttribute('aria-pressed',String(!patched));
  $('fixed').setAttribute('aria-pressed',String(patched));
  $('toast').hidden=true;
  moves();
}
function moves(){
  $('steps').textContent=String(trail.length).padStart(2,'0');
  $('undoMove').disabled=busy()||!trail.length;
}
function badge(text,color='#72f3cc'){
  $('state').textContent=text;
  $('lamp').style.backgroundColor=$('lamp').style.color=color;
}
function toast(msg){
  $('toast').textContent=msg;
  $('toast').hidden=!msg;
}
function announce(head,desc){
  $('headline').textContent=head;
  $('description').textContent=desc;
}
function act(label,caption,icon='play'){
  $('action').innerHTML=svg(icon);
  $('action').append(label);
  $('caption').textContent=caption;
  $('original').disabled=busy();
  $('fixed').disabled=busy()||!fix;
  $('save').disabled=busy()||!patched||!fix;
  $('lab').disabled=busy();
  for(const el of document.querySelectorAll('[data-dir]')) el.disabled=busy();
  moves();
}
function steps(n){
  const items=receipt ? [
    ['Alook',receipt.intent==='challenge'?'Brief · Keep the harder detour':'Team brief · '+receipt.intent],
    ['Qwen Cloud',n>=2?'Selected '+receipt.proof.after.cell+' · '+receipt.proof.after.pushes+' pushes':'Choose a repair for the brief'],
    ['Daytona',n>=3?report.tested+' edits tested · '+receipt.daytona.ms+' ms':'Verify the route in a sandbox'],
    ['Nosana',n===4?receipt.review.verdict+' · Verdict returned to Alook':'Review the proposed route']
  ]:[
    ['Trace the failure',report ? report.before.states+' reachable positions' : 'Explore every legal move'],
    ['Find a one-tile fix',fix ? report.candidates.length+' valid edits out of '+report.tested : 'Try removing each barrier'],
    ['Check the patch',fix&&n>=3 ? fix.cell+' · '+fix.path.length+' moves · '+fix.pushes+' pushes' : 'Keep the start and dock intact'],
    ['Replay the route',n===4?'Cargo delivered':'Verify in the playable level']
  ];
  $('pipeline').replaceChildren();
  items.forEach(([title,info],i)=>{
    const row=document.createElement('div');row.className='step '+(i<n?'done':i===n?'now':'');
    row.innerHTML='<div class="stepnum"></div><div><strong></strong><small></small></div>';
    row.firstChild.textContent=i<n?'✓':String(i+1).padStart(2,'0');
    row.querySelector('strong').textContent=title;
    row.querySelector('small').textContent=info;
    $('pipeline').append(row);
  });
}
function cancel(){
  clearTimeout(timer);animation++;toast('');
}
function choose(i,run=null){
  cancel();level=(i+game.levels.length)%game.levels.length;
  report=null;fix=null;phase='ready';receipt=run;
  $('choice').hidden=true;
  $('mode').textContent=run===hackSprintRun?'RECORDED':run?'IMPORTED':'LOCAL';
  $('mode').className='mode'+(run?' live':'');
  $('level').textContent=game.levels[level].name;
  $('number').textContent=level===3?'LOCAL / WORKSHOP':'LEVEL 0'+(level+1)+' / 03';
  showBoard(false);badge('Original','#ffc66b');
  announce(run?'Can one edit save it?':'Can the bot deliver?',run?'This level is impossible. Fix it without making it too easy. Tap a wall to test your idea, or replay the team’s run.':'Push the orange cargo onto the green dock. Think a wall is in the way? Tap it to test your fix.');
  steps(0);
  act(run?'Verify & replay':'Run playtest',run?'Rechecks the recorded route locally · No credits':'Runs locally · No sign-in or credits');
}
function walk(d,auto=false){
  if(!auto&&busy() || state.c===board.goal)return false;
  let next=board.move(state,d);
  if(!next)return false;
  old=state;trail.push(state);state=next;direction=d;lastMove=performance.now();
  moves();
  if(!auto){
    ghost=null;
    if(state.c===board.goal){badge('Delivered');toast('Delivery complete · '+trail.length+' moves');}
    else if(old.c!==state.c && patched && !board.search(state).won){toast('Box stranded · Undo with Z');badge('Stuck','#ff977c');}
    else{toast('');badge('Playing');}
  }
  return true;
}
function play(path,then){
  const id=animation;
  let i=0;
  function step(){
    if(id!==animation)return;
    if(i===path.length){then();return;}
    if(!walk(path[i++],true)){choose(level,receipt);return;}
    timer=setTimeout(step,205);
  }
  timer=setTimeout(step,270);
}
function showFixOptions(){
  const choices=$('choice');
  choices.hidden=report.candidates.length<=1;
  if(choices.hidden)return;
  choices.replaceChildren('Compare edits');
  let select=document.createElement('select');
  select.setAttribute('aria-label','Choose a verified patch');
  for(const c of report.candidates)select.add(new Option(c.cell+' · '+c.path.length+' moves',c.cell,false,c===fix));
  select.onchange=()=>{
    if(receipt){receipt=null;$('mode').textContent='LOCAL';$('mode').className='mode';}
    fix=report.candidates.find(c=>c.cell===select.value);replay();
  };
  choices.append(select);
}
function replay(){
  cancel();phase='replay';showBoard(true);ghost=fix.path;
  $('choice').hidden=true;steps(3);
  announce('Testing '+fix.cell,'One barrier removed. The solver found a route in '+fix.path.length+' moves. Watch the bot prove it.');
  badge('Replaying');act('Stop replay','One edit · Same start and goal','reset');
  play(fix.path,finish);
}
function finish(){
    if(state.c!==board.goal) throw Error('Replay diverged');
    ghost=null;phase='done';steps(4);badge('Delivered');toast('Delivery complete · '+fix.path.length+' moves');
    announce('Level repaired',receipt===hackSprintRun?'G6 keeps ten pushes. The shortest fix, G3, needs only six. Compare them or take over the bot.':'Removing '+fix.cell+' opens a path. Compare the original board or replay the route yourself.');
    showFixOptions();
    trap=game.findTrap(board,fix.path);
    $('trap').hidden=!trap;
    if(trap)$('trap').textContent='Trace the trap at move '+trap.move+' →';
    act('Replay solution','Restart to play the repaired level yourself','reset');
}
const directionName={L:'left',R:'right',D:'down',U:'up'};
$('trap').onclick=()=>{
  cancel();phase='trap';showBoard(true);$('choice').hidden=true;
  badge('Testing a mistake','#ffc66b');
  announce('Replaying the wrong turn','Watch the crate at '+trap.from+'. One push '+directionName[trap.wrong]+' takes away every winning route.');
  act('Stop replay','Testing an alternative move locally','reset');
  play(trap.lead+trap.wrong,()=>{
    phase='stranded';badge('Dead end','#ff8e84');toast('No escape from '+trap.to);
    announce('Move '+trap.move+' · No way back','Pushing '+directionName[trap.wrong]+' strands the crate on '+trap.to+'. Across '+trap.states+' reachable positions, none wins.');
    const recorded=receipt===hackSprintRun;
    const rows=[
      ['Player action','Undo and move '+directionName[trap.safe]+' instead.'],
      [recorded?'Qwen Cloud · Design change':'Design change',recorded?'Mark F7 with a grate to flag the trap without revealing the route.':'Mark '+trap.to+' as a risk before the push.'],
      ['What to measure',recorded?'Compare the rate of down pushes at F6 and average moves to win, with and without the grate.':'Compare wrong pushes with and without the cue.']
    ];
    $('pipeline').replaceChildren();
    for(const [i,[title,body]] of rows.entries()){
      const row=document.createElement('div');row.className='step';
      row.innerHTML='<div class="stepnum">0'+(i+1)+'</div><div><strong></strong><small></small></div>';
      row.querySelector('strong').textContent=title;row.querySelector('small').textContent=body;
      $('pipeline').append(row);
    }
    act('Undo & rescue','Simulated branch · No player drop-off data','undo');
  });
};
function rescue(){
  phase='replay';old=state;state=trail.pop();lastMove=performance.now();toast('');
  if(receipt===hackSprintRun)world.cue=old.c;
  badge('Rescuing');moves();act('Stop replay','The cue leaves the movement rules unchanged','reset');
  announce('Same puzzle, safer route','Step '+directionName[trap.safe]+' instead. The bot can still finish in '+fix.path.length+' moves.');
  timer=setTimeout(()=>play(trap.rescue,finish),800);
}
function scan(){
  cancel();phase='scan';showBoard(false);steps(0);
  badge('Scanning','#ffbf84');announce('Searching the level','Checking every reachable bot and cargo position for a winning route.');
  act('Stop playtest','Finding a failure that a quick test might miss','reset');
  report=game.probe(level);
  timer=setTimeout(()=>{
    phase='blocked';badge('No solution','#ff8e84');steps(1);
    announce('No winning route',report.before.states+' reachable positions checked. This is the closest the bot can get.');
    play(report.before.path,()=>{
      toast('Blocked · No route to the dock');
      timer=setTimeout(()=>{
        phase='repair';
        fix=receipt ? report.candidates.find(c=>c.cell===receipt.proof.after.cell):report.candidates[0];
        steps(2);badge('Patch found');announce('Remove barrier '+fix.cell,report.candidates.length+' of '+report.tested+' possible edits work. '+(receipt?'Replaying the selected edit.':'Testing the shortest route.'));
        toast('Opening '+fix.cell);
        timer=setTimeout(replay,1250);
      },1150);
    });
  },1050);
}
function switchView(usePatch){
  if(busy()||(!fix&&usePatch))return;
  showBoard(usePatch);phase=fix?'done':'ready';
  $('save').disabled=!patched||!fix;
  badge(usePatch?'Patched':'Original',usePatch?'#72f3cc':'#ffc66b');
  if(fix){
    announce(usePatch?'Your turn':'Unwinnable original',usePatch?'Use the arrow keys or swipe. Push the cargo to the green dock without getting stuck.':report.before.states+' positions lead to no win. Try the same moves with the patch applied.');
    act('Replay solution','One verified change at '+fix.cell,'play');
  }
}
$('action').onclick=()=>phase==='stranded'?rescue():busy()?choose(level,receipt):fix?replay():scan();
$('prev').onclick=()=>choose(level-1);
$('nextLevel').onclick=()=>choose(level+1);
$('original').onclick=()=>switchView(false);
$('fixed').onclick=()=>switchView(true);
$('restart').onclick=()=>busy()?choose(level,receipt):switchView(patched);
$('undoMove').onclick=()=>{
  if(busy()||!trail.length)return;
  old=state;state=trail.pop();lastMove=performance.now();toast('');moves();badge('Playing');
};
document.querySelectorAll('[data-dir]').forEach(el=>el.onclick=()=>walk(el.dataset.dir));
document.addEventListener('keydown',e=>{
  if($('modal').open||e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
  const d={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',w:'U',a:'L',s:'D',d:'R'}[e.key];
  if(d){e.preventDefault();walk(d);}
  if(e.key==='z')$('undoMove').click();
  if(e.key==='r')$('restart').click();
});
let down;
$('board').onpointerdown=e=>{down=[e.clientX,e.clientY];};
$('board').onpointerup=e=>{
  if(!down||busy())return;
  const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))>12)walk(Math.abs(dx)>Math.abs(dy)?dx>0?'R':'L':dy>0?'D':'U');
  else {
    const rect=$('board').getBoundingClientRect();
    const x=Math.floor(((e.clientX-rect.left)*640/rect.width-111)/38);
    const y=Math.floor(((e.clientY-rect.top)*400/rect.height-78)/38);
    if(x>=0&&x<11&&y>=0&&y<7&&board.walls.includes(x+11*y))challenge(x+11*y);
  }
};
function modal(title){
  const body=$('dialogBody');body.replaceChildren();
  const add=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;body.append(el);return el;};
  add('h2',title);
  if(!$('modal').open)$('modal').showModal();
  return add;
}
function challenge(tile){
  const cell=board.address(tile),result=game.board(level,tile).search();
  const add=modal('What if we remove '+cell+'?');
  if(!result.won){
    add('h3','Rejected · Still impossible');
    add('p','The solver exhausted '+result.states+' positions after this edit. The cargo cannot reach the dock. No change applied.');
    add('button','Try another barrier').onclick=()=>$('modal').close();
  }else{
    add('h3','Verified · '+result.path.length+' moves');
    add('p','The robot can deliver with only this change. This is a local experiment.');
    add('pre',result.path);
    add('button','Play this route').onclick=()=>{
      $('modal').close();choose(level);report=game.probe(level);
      fix=report.candidates.find(c=>c.tile===tile);replay();
    };
  }
}
$('about').onclick=()=>{
  const add=modal('How Patchrun works');
  add('p','A puzzle can load perfectly and still be impossible. Patchrun checks whether a player can actually finish it.');
  add('h3','1 · Drive the robot');
  add('p','Move with arrows, WASD or a swipe. The bot pushes one crate and cannot pull it. Deliver it to the green dock. Z undoes a move. R restarts.');
  add('h3','2 · Challenge a wall');
  add('p','Click a raised barrier to test your own fix. Or run the playtest to search every legal position and try every one-wall change.');
  add('h3','3 · Compare the evidence');
  add('p','Switch between Original and Patched. On Deep Freight, pick another repair to see how the route changes. The shortest path may be too easy for a designer.');
  add('h3','The four-sponsor workflow');
  add('p','Alook carries the design brief and result. Qwen recommends a candidate. Daytona executes the solver. A Nosana model reviews the result. Load run rechecks an exported JSON receipt offline.');
  add('p','Local mode runs the solver alone. It never calls a provider.');
};
$('evidence').onclick=()=>{
  const add=modal('Run evidence');
  const r=report||game.probe(level);
  add('p',receipt===hackSprintRun?'Recorded on 19 Dec 2026. The models and sandbox ran once. This browser rechecks the result without contacting them.':receipt?'Imported run · The route is recomputed here. Provider records are supplied by the file.':'Local computation · No sponsor APIs called.');
  add('h3',game.levels[level].name+' · original');
  add('p',r.before.states+' reachable positions, no win. Breadth-first search considers the robot and crate positions together. One removal is the minimum edit.');
  add('h3','Valid repairs · '+r.candidates.length+' of '+r.tested);
  add('pre',r.candidates.map(c=>c.cell+'   '+String(c.path.length).padStart(2)+' moves   '+c.pushes+' pushes   '+c.path).join('\n'));
  add('p','U, D, L and R mean up, down, left and right. Click a barrier on the board to test it.');
  if(receipt){
    add('h3','Alook · '+receipt.alook.start+' → '+receipt.alook.end);
    add('p',receipt===hackSprintRun?'The operator posted the challenge brief and verdict in a private playtest channel. The brief favored a detour with more pushes.':receipt.intent);
    add('h3','Qwen Cloud · '+receipt.qwen.model+' · '+receipt.proof.after.cell);
    add('p',receipt.qwen.reason);
    if(receipt===hackSprintRun){
      add('h3','Move 10 · Qwen follow-up');
      add('p',receipt.analysis.recommendation);
      add('p','Proposed test · '+receipt.analysis.measure);
    }
    add('h3','Daytona · '+receipt.daytona.ms+' ms');
    add('p','Sandbox '+receipt.daytona.sandbox+' · '+receipt.daytona.cleanup);
    add('h3','Nosana · '+receipt.review.model+' · '+receipt.review.verdict);
    add('p',receipt.review.reason);
    if(receipt===hackSprintRun)add('p','235 input tokens · 432 output tokens · $0.000911 in hosted inference credits.');
  }
};
$('receipt').onclick=()=>$('upload').click();
$('upload').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
    if(file.size>32768)throw Error();
    const r=JSON.parse(await file.text());
    game.checkReceipt(r);
    choose(r.proof.level,r);
    if(r.review.verdict==='HOLD'){
      $('evidence').click();choose(level);return;
    }
    scan();
  }catch{
    modal('Receipt rejected')('p','Choose a Patchrun JSON file with a matching board, tested route and complete sponsor records.');
  }
};
function sprint(){
  game.checkReceipt(hackSprintRun);
  choose(hackSprintRun.proof.level,hackSprintRun);
}
$('event').onclick=sprint;
sprint();
requestAnimationFrame(frame);
if(new URLSearchParams(location.search).get('demo')==='1')scan();
