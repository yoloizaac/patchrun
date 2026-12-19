'use strict';
function downloadMap(map,cell){
  const url=URL.createObjectURL(new Blob([game.applyEdit(map,cell)],{type:'text/plain'}));
  const a=document.createElement('a');
  a.href=url;a.download='patchrun-'+cell+'.txt';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('save').onclick=()=>downloadMap(level,fix.cell);
$('lab').onclick=()=>{
  const add=modal('Test your map');
  add('p','Paste seven rows of eleven tiles, or edit this example. The solver runs in your browser.');
  add('p','R robot · C cargo · G dock · # wall · . floor');
  const input=add('textarea','');
  input.setAttribute('aria-label','Puzzle map');
  input.value=game.levels[level].map.join('\n');
  input.rows=7;input.spellcheck=false;input.maxLength=150;input.wrap='off';
  const check=add('button','Check map');
  const out=add('div','');out.id='labResult';out.setAttribute('aria-live','polite');
  input.oninput=()=>out.replaceChildren();
  function line(text,tag='p'){
    const e=document.createElement(tag);e.textContent=text;out.append(e);return e;
  }
  check.onclick=()=>{
    out.replaceChildren();
    try{
      const map=game.parseLevel(input.value);
      const {before,tested,candidates}=game.probe(map);
      if(before.won){
        line('Already solvable · '+before.path.length+' moves','h3');
        line(before.path,'pre');return;
      }
      line('Blocked · '+before.states+' reachable positions','h3');
      if(!candidates.length){
        line('None of the '+tested+' single-wall edits works. Try moving the crate away from an edge or opening another lane.');
        return;
      }
      line('Select a repair to play it. Export fix saves the repaired grid as a text file.');
      for(const c of candidates){
        const playButton=line(c.cell+' · '+c.path.length+' moves · '+c.pushes+' pushes','button');
        playButton.onclick=()=>{
          game.levels[3]=map;
          $('modal').close();
          choose(3);
          report=game.probe(3);
          fix=report.candidates.find(option=>option.cell===c.cell);
          replay();
        };
      }
    }catch(error){line(error.message);}
  };
};
