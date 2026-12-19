// All network operations live here. No UI action, test or import can start a paid run.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {setTimeout as delay} from 'node:timers/promises';
import game from './engine.js';

const URLs = {
  alook:'https://alook.ai/api/community/automation',
  qwen:'https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1',
  daytona:'https://app.daytona.io/api/sandbox',
  nosana:'https://inference.nosana.com/v1',
  balance:'https://api.nosana.com/credits/balance'
};
const qwenModel='qwen3.8-flash';
export const briefs={
  challenge:'Keep a satisfying detour. Favor more crate pushes over fewer moves.',
  tutorial:'Make the first delivery accessible for a new player. Favor fewer moves.',
  pacing:'Keep a clear route that takes about 17 moves without excessive pushing.'
};
const guard=(ok,message)=>{if(!ok)throw Error(message);};
export function setup(env){
  const required=['ALOOK_ACCESS_CODE','ALOOK_CHANNEL','QWEN_API_KEY','DAYTONA_API_KEY','NOSANA_API_KEY'];
  const missing=required.filter(k=>!env[k]?.trim());
  guard(!missing.length,'Missing settings: '+missing.join(', '));
  guard(/^aac_[a-f0-9]{64}$/i.test(env.ALOOK_ACCESS_CODE),'Use an Alook Automation access code');
  guard(/^\/[^/#\s]+#\d{4}\/[^/\s]+$/u.test(env.ALOOK_CHANNEL),'Expected an Alook channel ref such as /patchrun#1234/general');
  guard(!env.QWEN_API_KEY.startsWith('sk-sp-'),'Use a Singapore workspace key. Individual Token Plan keys are unsupported.');
  guard(env.QWEN_FREE_ONLY==='yes','Confirm Free quota only for '+qwenModel+' in QwenCloud first');
  return true;
}
export async function request(label,url,key,body,method=body?'POST':'GET'){
  let r;
  try{
    r=await fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(24000),
      headers:{Authorization:'Bearer '+key,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},
      body:body?JSON.stringify(body):undefined});
  }catch{throw Error(label+' connection failed or timed out. Check the provider before retrying.');}
  guard(r.ok,label+' returned HTTP '+r.status);
  if(method==='DELETE')return;
  try{return await r.json();}catch{throw Error(label+' returned invalid JSON');}
}
export function pickModel(models,preferred){
  const viable=models.map(m=>{
    const p=Number(m.pricing?.prompt), c=Number(m.pricing?.completion);
    // Bill the full input window plus the explicit completion limit, including reasoning.
    const limit=Math.min(2048,m.max_output_tokens);
    const cost=p*m.context_length+c*limit;
    if(!m.id || /embed|rerank/i.test(m.id) || m.pricing?.prompt==null || m.pricing?.completion==null ||
      p<0||c<0||!Number.isFinite(cost)||cost>0.05||
      !(m.context_length>=2048&&m.max_output_tokens>=256))return null;
    return {id:m.id,cost,limit};
  }).filter(Boolean).filter(m=>!preferred||m.id===preferred);
  viable.sort((a,b)=>a.cost-b.cost);
  guard(viable.length,'No serving Nosana model within the $0.05 credit ceiling. No fallback rental.');
  return viable[0];
}
function chooseText(r){
  const s=r?.choices?.[0]?.message?.content;
  guard(typeof s==='string'&&s.trim()&&s.length<3000,'Model did not return a short answer');
  return s.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'');
}
function reason(s){
  guard(typeof s==='string'&&s.trim().length>0,'Missing model rationale');
  return s.replace(/\s+/g,' ').trim().slice(0,500);
}
async function alook(env,api,content,nonce){
  const ack=await api('Alook handoff',URLs.alook+'/messages',env.ALOOK_ACCESS_CODE,
    {target:env.ALOOK_CHANNEL,as:'me',content,nonce});
  guard(ack.state==='sent'&&/^#[1-9]\d*$/.test(ack.seq),'Alook did not acknowledge the handoff');
  return ack.seq;
}
export async function preflight(env,api=request){
  setup(env);
  const [directory,model]=await Promise.all([
    api('Alook room',URLs.alook+'/servers',env.ALOOK_ACCESS_CODE),
    checkInference(env,api)
  ]);
  const channel=directory.servers.flatMap(s=>s.channels).find(c=>c.ref===env.ALOOK_CHANNEL);
  guard(channel,'Alook cannot see the chosen room. Check the channel reference and server.read.');
  return model;
}
export async function checkInference(env,api=request){
  const [market,credit]=await Promise.all([
    api('Nosana model list',URLs.nosana+'/models',env.NOSANA_API_KEY),
    api('Nosana balance',URLs.balance,env.NOSANA_API_KEY)
  ]);
  const model=pickModel(market.data,env.NOSANA_MODEL);
  const available=credit.assignedCredits-credit.reservedCredits-credit.settledCredits;
  // The operator checks the dashboard dollar amount as well as this free-credit reserve.
  guard(Number.isFinite(available)&&available>=1&&available>=credit.assignedCredits*0.2+model.cost,
    'Insufficient verified Nosana credits for the safety reserve');
  return model;
}
async function plan(env,api,level,brief,options){
  const prompt=[
    'You design crate puzzles. Pick one edit that meets this playtest brief.',
    brief,'Remove just one wall. Grid coordinates use A1 at top left.',
    'R robot, C crate, G goal, # wall. The robot can only push.',
    game.levels[level].map.join('\n'),
    'Candidate edits and shortest winning traces:',JSON.stringify(options),
    'Answer as JSON only, with cell and reason. Give one short reason referencing a tradeoff.'
  ].join('\n');
  const r=await api('Qwen',URLs.qwen+'/chat/completions',env.QWEN_API_KEY,{
    model:qwenModel,stream:false,enable_thinking:false,max_completion_tokens:192,
    messages:[{role:'user',content:prompt}]
  });
  let pick;
  try{pick=JSON.parse(chooseText(r));}catch{throw Error('Qwen did not return a JSON decision');}
  guard(options.some(opt=>opt.cell===pick.cell),'Qwen proposed a non-candidate. Release blocked.');
  return {cell:pick.cell,model:qwenModel,reason:reason(pick.reason)};
}
export function sandboxProgram(level,cell){
  guard(Number.isInteger(level)&&game.levels[level]&&/^[A-K][1-7]$/.test(cell),'Invalid sandbox inputs');
  const source=readFileSync(new URL('./engine.js',import.meta.url),'utf8');
  const verify='console.log(JSON.stringify(module.exports.verify('+level+','+JSON.stringify(cell)+')));';
  return source+'\n'+verify;
}
export async function sandbox(env,api,level,cell){
  const program=sandboxProgram(level,cell);
  const args=JSON.stringify({grid:game.levels[level].map,level,cell});
  const py=readFileSync(new URL('./verify.py',import.meta.url)).toString('base64');
  const command="if command -v python3 >/dev/null; then printf %s '"+py+"' | base64 -d | python3 - '"+args+
    "'; else printf %s '"+Buffer.from(program).toString('base64')+"' | base64 -d | node; fi";
  const start=Date.now(), key=env.DAYTONA_API_KEY;
  let box=await api('Daytona create',URLs.daytona,key,{
    public:false,networkBlockAll:true,autoStopInterval:1,autoDeleteInterval:0,
    ttlMinutes:1,labels:{project:'patchrun'}
  });
  guard(typeof box?.id==='string'&&/^[\w-]+$/.test(box.id),'No sandbox ID. Check the Daytona dashboard.');
  const id=box.id, url=URLs.daytona+'/'+id;
  let proof;
  try{
    while(box.state!=='started'){
      guard(Date.now()-start<26000&&!['error','destroyed','stopped','build_failed'].includes(box.state),'Daytona sandbox did not become ready');
      await delay(650);
      box=await api('Daytona status',url,key);
    }
    const proxy=new URL(box.toolboxProxyUrl);
    guard(proxy.protocol==='https:'&&/\.daytona\.(io|com)$/.test(proxy.hostname)&&!proxy.username&&!proxy.password&&!proxy.port,
      'Unexpected Daytona toolbox host');
    const exec=await api('Daytona test',proxy.href.replace(/\/$/,'')+'/'+id+'/process/execute',key,{command,timeout:10});
    guard(exec.exitCode===0,'Daytona job exited with an error');
    try{proof=JSON.parse(exec.result);}catch{throw Error('Daytona did not return a test record');}
    guard(isDeepStrictEqual(proof,game.verify(level,cell)),'Daytona and local replay disagree');
  }finally{
    try{await api('Daytona delete',url,key,null,'DELETE');}
    catch{throw Error('Verify cleanup of Daytona sandbox '+id+' in the dashboard. A 1 minute TTL was requested.');}
  }
  return {proof,daytona:{sandbox:id,ms:Date.now()-start,cleanup:'deleted'}};
}
export async function review(env,api,model,brief,options,proof){
  const question=[
    'You are the independent release reviewer for a push puzzle. Does the tested edit fit the design brief?',
    brief,'All options shown solve the puzzle. The bot cannot pull the crate.',
    'Options: '+JSON.stringify(options),'Verified choice: '+JSON.stringify(proof.after),
    'Answer exactly SHIP or HOLD followed by a short reason comparing the chosen edit with alternatives.'
  ].join('\n');
  const result=await api('Nosana inference',URLs.nosana+'/chat/completions',env.NOSANA_API_KEY,{
    model:model.id,max_tokens:model.limit,stream:false,messages:[{role:'user',content:question}]
  });
  const match=chooseText(result).replace(/\*/g,'').match(/^(SHIP|HOLD)\b[\s:.—-]*(.+)$/is);
  guard(match,'Nosana did not return a release decision');
  return {model:model.id,verdict:match[1].toUpperCase(),reason:reason(match[2])};
}
export async function live(env,intent,api=request,log=console.log){
  guard(Object.hasOwn(briefs,intent),'Unknown brief');
  const level=1, brief=briefs[intent], id=randomUUID(), run=id.slice(0,8);
  const model=await preflight(env,api);
  const options=game.probe(level).candidates.map(c=>({cell:c.cell,moves:c.path.length,pushes:c.pushes}));
  log('1/5  Dispatching Deep Freight to the Alook room');
  const start=await alook(env,api,'Patchrun '+run+' · Deep Freight QA. '+brief+' Qwen selects an edit. Daytona tests it. Nosana decides whether to release.',id+'-start');
  log('2/5  Asking Qwen to choose among '+options.length+' edits');
  const qwen=await plan(env,api,level,brief,options);
  log('3/5  Checking '+qwen.cell+' in a temporary Daytona CPU sandbox');
  const {proof,daytona}=await sandbox(env,api,level,qwen.cell);
  log('4/5  Asking Nosana for a second opinion on the verified route');
  const decision=await review(env,api,model,brief,options,proof);
  log('5/5  Recording the decision in Alook');
  const end=await alook(env,api,'Patchrun '+run+' · '+decision.verdict+' · Deep Freight. Qwen chose '+qwen.cell+'. Daytona verified '+proof.before.states+' original positions, '+proof.after.path.length+' moves, '+proof.after.pushes+' pushes. Replay '+proof.after.path+'. Nosana reviewed the route.',id+'-end');
  const result={schema:'patchrun/1',run,at:new Date().toISOString(),intent,alook:{start,end},qwen,proof,daytona,review:decision};
  game.checkReceipt(result);
  return result;
}
async function main(){
  if(process.argv[2]==='--check'){
    setup(process.env);
    console.log('Local settings present. No credentials tested and no network requests sent.');
    return;
  }
  const intent=process.argv[2]||'challenge';
  guard(process.argv.length===4&&process.argv[3]==='--approve-one-run',
    'No calls made. Read README.md before approving one live run.');
  const result=await live(process.env,intent);
  const file='run-'+result.run+'.json';
  writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log(result.review.verdict+' · Load '+file+' in index.html to review the result.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(e=>{console.error(e.message);process.exitCode=1;});
}
