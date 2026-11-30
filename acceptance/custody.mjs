import assert from 'node:assert/strict';
import {generateKeyPairSync,randomBytes,sign} from 'node:crypto';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {canonical} from '../src/seam.mjs';
import {policy,state,step,ACTIONS,STATES,check} from '../src/conjugate/quotient.mjs';
import {buildPowers,checkPowers,jump} from '../src/conjugate/powers.mjs';
import {generateEnvelopeKey,encapsulate,REQUEST_BYTES,RESPONSE_BYTES} from '../src/conjugate/envelope.mjs';
import {issuerKey,prepareTicket,approveIssuance,createIssuer,policyCommitment,verifyIssuanceReceipt} from '../src/conjugate/ticket.mjs';
import {resourceManifest,readIntent,readRequest,verifyRead,issuerService,gatewayService,relayService,post,custodyRead} from '../src/conjugate/custody.mjs';
const temp=mkdtempSync(join(tmpdir(),'httpc-custody-')),servers=[],checks=[];
const ok=(name,detail={})=>checks.push({name,status:'PASS',...detail});
async function start(server,host='127.0.0.1'){
  servers.push(server);await new Promise((r,j)=>{server.once('error',j);server.listen(0,host,r);});
  return 'http://'+(host==='::1'?'[::1]':host)+':'+server.address().port;
}
async function stop(s){s.closeAllConnections();await new Promise(r=>s.close(r));}
try{
  const t0=performance.now(),q=policy();
  ok('complete minimal policy quotient',{...q.evidence,compile_and_check_ms:+(performance.now()-t0).toFixed(3)});
  const corrupted=structuredClone(q);corrupted.table[0][0][0]=2-corrupted.table[0][0][0];
  assert.throws(()=>check(STATES,ACTIONS.length,step,corrupted),/mismatch/);ok('corrupt quotient rejected');
  const powers=buildPowers(q.table,4,53),entries=checkPowers(q.table,4,powers);
  const initial=q.projection[state(1,64,1)],length=1_000_000_000_000n,j=jump(powers,initial,length);
  let expected=state(1,64,1),n=0;for(let k=0;k<65;k++){const [o,t]=step(expected,4);n+=o===2?1:0;expected=t;}
  assert.equal(j.state,q.projection[expected]);assert.equal(j.accepted,String(n));
  assert.deepEqual(step(expected,4),[0,expected]);
  for(let k=0;k<=128;k++){let s=state(1,64,1),c=0;for(let i=0;i<k;i++){const [o,t]=step(s,4);s=t;c+=o===2?1:0;}const r=jump(powers,initial,BigInt(k));assert.equal(r.state,q.projection[s]);assert.equal(r.accepted,String(c));}
  ok('exact repeated policy transition',{logical_steps:length.toString(),table_lookups:j.lookups,accepted:j.accepted,prechecked_entries:entries});
  const envelope=await generateEnvelopeKey(),rsa=await issuerKey(),rsa2=await issuerKey();
  const now=Math.floor(Date.now()/1000),scope={id:'public-read',audience:'custody.local',epoch:'pilot-1',expires:now+240,index:0,paths:['/index.html','/about.html'],...rsa};
  const other={...scope,id:'restricted-read',index:1,paths:['/private.html'],...rsa2};
  const manifest=resourceManifest([
    {path:'/index.html',type:'text/html',content:'<!doctype html><title>httpc</title><h1>Conjugate custody</h1>'},
    {path:'/about.html',type:'text/html',content:'<!doctype html><h1>Independent content verification</h1>'},
    {path:'/private.html',type:'text/plain',content:'restricted fixture'}
  ]);
  const pin={root:manifest.root,count:manifest.count};
  const holders=Array.from({length:3},(_,i)=>({id:'holder-'+i,...generateKeyPairSync('ed25519'),state:state(1,i===0?3:2,1)}));
  const il=[],rl=[],gl=[];
  const receiptKey=generateKeyPairSync('ed25519');
  const issuerConfig={scopes:[scope,other],holders,quotient:q,receiptKey:receiptKey.privateKey,statePath:join(temp,'issuer.json')};
  let issuer=createIssuer(issuerConfig);
  const policyPin=policyCommitment(q),coordinates=new Map(holders.map(h=>[h.id,q.projection[h.state]]));
  const issuerServer=issuerService(issuer,x=>il.push(x));
  const issueURL=await start(issuerServer)+'/issue';
  const gc={privateKey:envelope.privateKey,scope,manifest,replayDir:join(temp,'spent'),observe:x=>gl.push(x)};
  const gateway=gatewayService(gc),gatewayURL=await start(gateway)+'/conjugate';
  const relayURL=await start(relayService(gatewayURL,x=>rl.push(x)),'::1')+'/conjugate';
  const intent=readIntent(scope,pin,'/index.html'),about=readIntent(scope,pin,'/about.html');
  async function issue(holder,intent,s=scope){
    const p=await prepareTicket(s.publicKey,s,intent),approval=approveIssuance(holder.id,s,p.blinded,holder.privateKey);
    const raw=JSON.parse(await post(issueURL,Buffer.from(canonical(approval)),'application/json'));
    const next=verifyIssuanceReceipt(policyPin,receiptKey.publicKey,approval,raw,coordinates.get(holder.id),4+s.index);
    const forged=structuredClone(raw);forged.receipt.body.to=(raw.receipt.body.to+1)%policyPin.count;forged.receipt.signature=sign(null,Buffer.from(canonical(forged.receipt.body)),receiptKey.privateKey).toString('base64url');assert.throws(()=>verifyIssuanceReceipt(policyPin,receiptKey.publicKey,approval,forged,coordinates.get(holder.id),4+s.index),/transition proof/);
    coordinates.set(holder.id,next);
    return {ticket:await p.finalize(raw.signature),approval};
  }
  const a=await issue(holders[0],intent),b=await issue(holders[1],about);
  const startTime=performance.now();
  const content=await custodyRead({relay:relayURL,publicKey:envelope.publicKey,intent:about,ticket:b.ticket,manifest:pin});
  const firstMs=performance.now()-startTime;
  assert.equal(content.content,manifest.get('/about.html').content);
  const received=await custodyRead({relay:relayURL,publicKey:envelope.publicKey,intent,ticket:a.ticket,manifest:pin});
  assert.equal(received.content,manifest.get('/index.html').content);
  assert.equal(rl[0].peer,'::1');assert.equal(gl[0].peer,'127.0.0.1');assert(rl.every(x=>x.bytes===REQUEST_BYTES));
  assert(il.every(x=>!x.blinded.includes('holder')&&!('path' in x)&&!('nonce' in x)));
  assert(gl.every(x=>!('holder' in x)&&!('blinded' in x)));
  ok('blind issuance and reverse-order private web reads',{first_read_ms:+firstMs.toFixed(3),request_bytes:REQUEST_BYTES,response_bytes:RESPONSE_BYTES,ingress_peer:rl[0].peer,gateway_peer:gl[0].peer,manifest_root:pin.root});
  await assert.rejects(custodyRead({relay:relayURL,publicKey:envelope.publicKey,intent,ticket:a.ticket,manifest:pin}),/content proof rejected/);
  ok('one-use token replay rejected across new HPKE context');
  const c=await issue(holders[0],intent);
  await assert.rejects(custodyRead({relay:relayURL,publicKey:envelope.publicKey,intent:about,ticket:c.ticket,manifest:pin}),/content proof rejected/);
  ok('blind ticket bound to exact intended resource');
  await assert.rejects(post(issueURL,Buffer.from(canonical(c.approval)),'application/json'));ok('blind issuance replay rejected');
  const d=await issue(holders[0],intent);
  await assert.rejects(issue(holders[0],intent));ok('compiled quotient enforces issue budget');
  await assert.rejects(issue(holders[2],readIntent(other,pin,'/private.html'),other));ok('issuer scope denied');
  const fake=structuredClone(d.ticket);fake.signature=randomBytes(256).toString('base64url');
  await assert.rejects(custodyRead({relay:relayURL,publicKey:envelope.publicKey,intent,ticket:fake,manifest:pin}));ok('forged blind credential rejected');
  const pre=await prepareTicket(scope.publicKey,scope,intent),wrong=approveIssuance(holders[2].id,scope,pre.blinded,holders[1].privateKey);
  await assert.rejects(post(issueURL,Buffer.from(canonical(wrong)),'application/json'));ok('unauthorized issue signature rejected');
  assert.equal(issuer.transition(holders[2].id,1),2);coordinates.set(holders[2].id,q.table[coordinates.get(holders[2].id)][1][1]);await assert.rejects(issue(holders[2],intent));
  assert.equal(issuer.transition(holders[2].id,2),2);coordinates.set(holders[2].id,q.table[coordinates.get(holders[2].id)][2][1]);const e=await issue(holders[2],intent);
  assert.equal(issuer.transition(holders[2].id,3),2);await assert.rejects(issue(holders[2],intent));
  ok('suspend resume revoke lifecycle enforced at issuance');
  ok('issuer transition receipts verified against pinned quotient root; validly signed false transition rejected',{root:policyPin.root,classes:policyPin.count});
  await stop(issuerServer);issuer=createIssuer(issuerConfig);const resumed=issuerService(issuer);servers.push(resumed);await new Promise((r,j)=>{resumed.once('error',j);resumed.listen(Number(new URL(issueURL).port),'127.0.0.1',r);});
  await assert.rejects(issue(holders[0],intent));await assert.rejects(issue(holders[2],intent));ok('quota and revocation survive issuer restart');
  const wire=await encapsulate(envelope.publicKey,readRequest(intent,d.ticket)),wire2=await encapsulate(envelope.publicKey,readRequest(intent,d.ticket));
  assert.equal(wire.wire.length,wire2.wire.length);assert(!wire.wire.equals(wire2.wire));
  const bad=Buffer.from(wire.wire);bad[100]^=1;await assert.rejects(post(relayURL,bad));ok('fresh encapsulations and tampered request rejected');
  const wrongOp=readRequest(intent,d.ticket);wrongOp.operation=readRequest(about,d.ticket).operation;
  const w=await encapsulate(envelope.publicKey,wrongOp);assert.equal(w.open(await post(relayURL,w.wire)).status,403);ok('independent binary operation and torsion seam rejects substitution');
  const good=await post(relayURL,wire.wire);assert.equal(good.length,RESPONSE_BYTES);
  const answer=wire.open(good);assert.equal(verifyRead(intent,pin,answer).content,received.content);
  const replayCtx=await encapsulate(envelope.publicKey,readRequest(intent,d.ticket));const rejected=await post(relayURL,replayCtx.wire);
  assert.equal(rejected.length,good.length);assert.equal(replayCtx.open(rejected).status,403);ok('equal-size accept and reject responses');
  const tampered=structuredClone(answer);tampered.content+='!';assert.throws(()=>verifyRead(intent,pin,tampered));ok('incorrect content fails pinned root verification');
  const altered=structuredClone(answer);altered.proof.siblings[0]='00'.repeat(32);assert.throws(()=>verifyRead(intent,pin,altered));ok('invalid Merkle path rejected');
  const c2=await encapsulate(envelope.publicKey,readRequest(intent,e.ticket));const answer2=await post(relayURL,c2.wire);
  const changed=Buffer.from(answer2);changed[30]^=1;assert.throws(()=>c2.open(changed));ok('response AEAD tamper rejected');
  await stop(gateway);const restarted=gatewayService(gc);servers.push(restarted);
  await new Promise((r,j)=>{restarted.once('error',j);restarted.listen(Number(new URL(gatewayURL).port),'127.0.0.1',r);});
  await assert.rejects(custodyRead({relay:relayURL,publicKey:envelope.publicKey,intent,ticket:d.ticket,manifest:pin}));ok('spent token survives gateway restart');
  // A real endpoint that owns the HPKE key returns changed content with the old proof.
  const maliciousManifest={...manifest,get(path){const item=manifest.get(path);return {...item,content:item.content+' altered'};}};
  const hostileGateway=await start(gatewayService({...gc,manifest:maliciousManifest,replayDir:join(temp,'hostile-spent')}))+'/conjugate';
  const hostileRelay=await start(relayService(hostileGateway),'::1')+'/conjugate';
  const attack=await issue(holders[1],intent);
  await assert.rejects(custodyRead({relay:hostileRelay,publicKey:envelope.publicKey,intent,ticket:attack.ticket,manifest:pin}),/content proof rejected/);
  ok('real gateway with legitimate encryption key cannot substitute committed content');
  const report={status:'PASS',checks,scope:'loopback issuer, IPv6 ingress and IPv4 gateway; RFC 9180 HPKE and RFC 9474 blind RSA; fixed frames; pinned static content; persistent single-writer issuer state; no live independent operators'};
  console.log(JSON.stringify(report,null,2));if(process.env.HTTPC_RECEIPT)writeFileSync(process.env.HTTPC_RECEIPT,JSON.stringify(report,null,2)+'\n');
}finally{for(const s of servers.reverse())if(s.listening)await stop(s);rmSync(temp,{recursive:true,force:true});}
