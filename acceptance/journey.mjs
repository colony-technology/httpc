import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {sign} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {canonical} from '../src/seam.mjs';
import {makeRequest,approve,verifyReceipt,validateTrust} from '../src/product/protocol.mjs';
import {encode,decode,execute,inverseVerify} from '../src/product/spine.mjs';
import {createGateway,createRelay,submit} from '../src/product/transport.mjs';
const temp=mkdtempSync(join(tmpdir(),'httpc-accept-'));
const dir=join(temp,'config');
const read=n=>JSON.parse(readFileSync(join(dir,n)));
const key=n=>readFileSync(join(dir,n+'.key'));
const listen=(s,h,p=0)=>new Promise((resolve,reject)=>{s.once('error',reject);s.listen(p,h,()=>resolve(s.address().port));});
const close=s=>new Promise(resolve=>{s.closeAllConnections?.();s.close(resolve);});
let gateway,relay, checks=[];
const ok=(name,details={})=>checks.push({name,status:'PASS',...details});
try{
  execFileSync(process.execPath,['deploy/init-demo.mjs',dir],{stdio:'ignore'});
  const trust=read('trust.json'), gc=read('gateway.json'), rc=read('relay.json'), cc=read('client.json');
  const entry=[],exit=[];
  const startGateway=async(port=0)=>{
    gateway=createGateway(gc,{onRequest:x=>exit.push(x)});
    return listen(gateway,'127.0.0.1',port);
  };
  rc.gateway_port=await startGateway();
  relay=createRelay(rc,{onConnect:x=>entry.push(x)});
  cc.relay_port=await listen(relay,'::1');
  const authorize=(program=read('program.json'),t=trust)=>{
    const r=makeRequest(program,t);r.approvals=['north','south'].map(id=>approve(r,t,id,key(id)));return r;
  };
  const r=authorize();
  const t0=performance.now(),response=await submit(cc,r),elapsed=performance.now()-t0;
  assert.equal(response.status,200);
  const result=verifyReceipt(r,trust,response.payload);
  assert.deepEqual(result.output,[3,4,2,7]);assert.equal(result.original_gates,3);assert.equal(result.executed_gates,1);
  assert.equal(entry[0].peer,'::1');assert.equal(exit[0].peer,'127.0.0.1');
  assert.equal(entry[0].tls,'TLSv1.3');assert.equal(exit[0].tls,'TLSv1.3');assert.equal(exit[0].forwarded,false);
  ok('two TLS hops, authorized result, independently verified',{elapsed_ms:+elapsed.toFixed(3),original_gates:3,executed_gates:1,output:result.output,ingress_peer:entry[0].peer,gateway_peer:exit[0].peer,tls:entry[0].tls});
  const cases=[
    ['same nonce replay',r,409],
    ['one signature',({...authorize(),approvals:[authorize().approvals[0]]}),403],
    ['duplicate signer',null,403],
    ['intent substitution',null,403],
    ['binary trailing byte',null,403],
    ['wrong audience',null,403],
    ['wrong receiver',null,403],
    ['wrong epoch',null,403],
    ['expired request',null,403],
    ['torsion substitution',null,403],
    ['signature substitution',null,403]
  ];
  for(const [name,supplied,status] of cases){
    const x=supplied||authorize();
    if(name==='one signature') {const q=authorize();q.approvals.pop();Object.assign(x,q);}
    if(name==='duplicate signer')x.approvals=[x.approvals[0],x.approvals[0]];
    if(name==='intent substitution')x.intent.state[1]=9;
    if(name==='binary trailing byte')x.wire=Buffer.concat([Buffer.from(x.wire,'base64url'),Buffer.from([0])]).toString('base64url');
    if(name==='wrong audience')x.audience='other';
    if(name==='wrong receiver')x.receiver='other';
    if(name==='wrong epoch')x.epoch='revoked';
    if(name==='expired request')x.expires=1;
    if(name==='torsion substitution')x.torsion_sha256='00'.repeat(32);
    if(name==='signature substitution')x.approvals[0].signature=x.approvals[1].signature;
    const q=await submit(cc,x);assert.equal(q.status,status,name);ok(name,{http_status:q.status});
  }
  // A valid signature over a wrong answer is still rejected.
  const wrong=structuredClone(response.payload);wrong.body.output[0]=9;
  wrong.signature=sign(null,Buffer.from('httpc.receipt.v1\n'+canonical(wrong.body)),key('receipt')).toString('base64url');
  assert.throws(()=>verifyReceipt(r,trust,wrong),/invalid computation certificate/);ok('service-signed false computation rejected');
  const mutated=structuredClone(response.payload);mutated.body.output[0]=9;
  assert.throws(()=>verifyReceipt(r,trust,mutated),/invalid receipt signature/);ok('unsigned receipt mutation rejected');
  assert.throws(()=>verifyReceipt(authorize(),trust,response.payload),/receipt binding mismatch/);ok('receipt substitution rejected');
  const weak=structuredClone(trust);weak.quorum=1;assert.throws(()=>validateTrust(weak));ok('gateway refuses single-factor configuration');
  const alias=structuredClone(trust);alias.authorities[1].public_key=alias.authorities[0].public_key;
  assert.throws(()=>validateTrust(alias),/duplicate authority key/);ok('one key under two authority IDs rejected');
  await assert.rejects(submit({...cc,route:'other:443'},authorize()),/relay refused/);ok('relay denies alternate destination');
  await assert.rejects(submit({...cc,relay_ca:cc.gateway_ca},authorize()));ok('untrusted relay TLS rejected');
  await assert.rejects(submit({...cc,gateway_ca:cc.relay_ca},authorize()));ok('untrusted gateway TLS rejected');
  await close(gateway);await startGateway(rc.gateway_port);
  assert.equal((await submit(cc,r)).status,409);ok('persistent replay after gateway restart');
  await close(gateway);
  gc.trust={...trust,epoch:'demo-2'};await startGateway(rc.gateway_port);
  assert.equal((await submit(cc,authorize())).status,403);
  const fresh=authorize(read('program.json'),gc.trust),freshResponse=await submit(cc,fresh);
  assert.equal(freshResponse.status,200);verifyReceipt(fresh,gc.trust,freshResponse.payload);ok('revocation by epoch rotation');
  // Exercise the full finite gate domain through the two form factors. No sampling.
  let finite=0;
  for(let c=0;c<12;c++)for(let a=0;a<12;a++)for(let b=0;b<12;b++)for(let v=0;v<12;v++){
    const p={state:[c,a,b],gates:[[0,1,2,v]]};const y=execute(decode(encode(p))).output;
    assert.deepEqual(y,c===v?[c,b,a]:[c,a,b]);
    assert(inverseVerify(p,y));finite++;
  }
  ok('exhaustive finite gate comparison',{cases:finite});
  // Nontrivial contracted program over the actual wire and independent inverse.
  const p={state:[3,4,7,2],gates:[...Array.from({length:2000},()=>[0,1,2,3]),[0,2,3,3]]};
  const large=authorize(p,gc.trust);const largeResp=await submit(cc,large);
  assert.equal(largeResp.status,200);
  const lb=verifyReceipt(large,gc.trust,largeResp.payload);
  assert.equal(lb.original_gates,2001);assert.equal(lb.executed_gates,1);assert.deepEqual(lb.output,[3,4,2,7]);
  ok('large exact contracted computation over TLS',{original_gates:2001,executed_gates:1,independent_inverse_gates:2001});
  const report={status:'PASS',checks,scope:'local IPv6 client/relay and IPv4 gateway; distinct TLS trust roots; software authority keys; restart of gateway listener with persistent replay directory'};
  console.log(JSON.stringify(report,null,2));
  if(process.env.HTTPC_RECEIPT)writeFileSync(process.env.HTTPC_RECEIPT,JSON.stringify(report,null,2)+'\n');
}finally{
  if(relay)await close(relay);if(gateway)await close(gateway);rmSync(temp,{recursive:true,force:true});
}
