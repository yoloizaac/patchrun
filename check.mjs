import {readFileSync} from 'node:fs';
import game from './engine.js';

try {
  const [file,cell]=process.argv.slice(2);
  if(!file)throw Error('Usage: node check.mjs map.txt [cell]');
  const bytes=readFileSync(file);
  // Windows PowerShell 5 redirects native output to UTF-16 by default.
  const encoding=bytes[0]===255&&bytes[1]===254?'utf16le':'utf8';
  const map=game.parseLevel(bytes.toString(encoding));
  if(cell)process.stdout.write(game.applyEdit(map,cell));
  else{
    const {before,tested,candidates}=game.probe(map);
    console.log(JSON.stringify({solvable:before.won,states:before.states,
      shortestRoute:before.won?before.path:null,tested,
      repairs:candidates.map(({cell,path,pushes})=>({cell,path,pushes}))},null,2));
    if(!before.won)process.exitCode=1;
  }
}catch(error){
  console.error(error.message);
  process.exitCode=2;
}
