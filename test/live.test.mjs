import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {live,setup,preflight,sandbox,pickModel} from '../live.mjs';
import game from '../engine.js';

// A test double stops at the HTTP boundary. No stored credentials or live resources.
const env={ALOOK_ACCESS_CODE:'aac_'+'0'.repeat(64),ALOOK_CHANNEL:'/demo#1234/general',
  QWEN_API_KEY:'test-only',QWEN_FREE_ONLY:'yes',DAYTONA_API_KEY:'test-only',NOSANA_API_KEY:'test-only'};
const inventory=[{id:'offline-model',context_length:16384,max_output_tokens:4096,
  pricing:{prompt:'0.000000100',completion:'0.000000300'}}];
const response=content=>({choices:[{message:{content}}]});
function fake({badRun=false,badPick=false,blocked=false,review='SHIP',host='proxy.app.daytona.io'}={}){
  const calls=[], writes=[];
  async function api(name,url,key,body,method){
    calls.push(name);
    if(body)writes.push(body);
    switch(name){
      case 'Alook room':return {servers:[{channels:[{ref:env.ALOOK_CHANNEL}]}]};
      case 'Nosana model list':return {data:inventory};
      case 'Nosana balance':return {assignedCredits:1000,reservedCredits:blocked?950:0,settledCredits:0};
      case 'Alook handoff':{
        assert.equal(body.target,env.ALOOK_CHANNEL);
        assert.equal(body.as,'me');
        return {state:'sent',seq:'#'+calls.length};
      }
      case 'Qwen':return response(JSON.stringify({cell:badPick?'A1':'G6',reason:'A longer detour.'}));
      case 'Daytona create':{
        assert.equal(body.autoDeleteInterval,0);
        assert.equal(body.ttlMinutes,1);
        assert.equal(body.networkBlockAll,true);
        return {id:'test-only',state:'started',toolboxProxyUrl:'https://'+host+'/toolbox'};
      }
      case 'Daytona test':{
        assert.equal(url,'https://proxy.app.daytona.io/toolbox/test-only/process/execute');
        if(badRun)return {exitCode:1};
        const code=Buffer.from(body.command.split("'").at(-2),'base64');
        const output=execFileSync(process.execPath,['-'],{input:code,encoding:'utf8',env:{},timeout:4000});
        return {exitCode:0,result:output};
      }
      case 'Daytona delete':assert.equal(method,'DELETE');return;
      case 'Nosana inference':return response(review+' The detour has ten pushes.');
      default:throw Error('Unrecognized operation');
    }
  }
  return {api,calls,writes};
}
test('offline transport exercises all four adapters and runs actual sandbox payload locally',async()=>{
  const {api,calls}=fake();
  const r=await live(env,'challenge',api,()=>{});
  assert.equal(game.checkReceipt(r).after.pushes,10);
  assert.deepEqual(calls.slice(3),['Alook handoff','Qwen','Daytona create','Daytona test','Daytona delete','Nosana inference','Alook handoff']);
  r.proof.after.path='R';
  assert.throws(()=>game.checkReceipt(r));
});
test('the reviewer can hold a technically valid fix',async()=>{
  const {api}=fake({review:'HOLD'});
  const r=await live(env,'tutorial',api,()=>{});
  assert.equal(r.review.verdict,'HOLD');
});
test('a rejected choice never starts a sandbox',async()=>{
  const {api,calls}=fake({badPick:true});
  await assert.rejects(live(env,'challenge',api,()=>{}),/non-candidate/);
  assert.equal(calls.at(-1),'Qwen');
});
test('cleanup runs on test error and before trusting any unexpected toolbox host',async()=>{
  for(const args of [{badRun:true},{host:'proxy.daytona.io.example.org'}]){
    const {api,calls}=fake(args);
    await assert.rejects(sandbox(env,api,1,'G6'),/Daytona/);
    assert.equal(calls.at(-1),'Daytona delete');
    if(args.host)assert.ok(!calls.includes('Daytona test'));
  }
});
test('insufficient credits or missing quota confirmation prevent billable actions',async()=>{
    const {api,writes}=fake({blocked:true});
  await assert.rejects(preflight(env,api),/Insufficient/);
  assert.deepEqual(writes,[]);
  assert.throws(()=>setup({...env,QWEN_FREE_ONLY:'no'}));
  assert.throws(()=>setup({...env,QWEN_API_KEY:'sk-sp-invalid'}));
  assert.throws(()=>pickModel([{...inventory[0],pricing:{}}]));
  assert.throws(()=>pickModel([{...inventory[0],pricing:{prompt:'1',completion:'1'}}]));
});
