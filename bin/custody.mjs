#!/usr/bin/env node
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {generateKeyPairSync,createPrivateKey,createPublicKey,randomBytes} from 'node:crypto';
import {canonical} from '../src/seam.mjs';
import {policy,state} from '../src/conjugate/quotient.mjs';
import {issuerKey,createIssuer,policyCommitment,prepareTicket,approveIssuance,verifyIssuanceReceipt} from '../src/conjugate/ticket.mjs';
import {generateEnvelopeKey,exportEnvelopePublic,exportEnvelopePrivate,importEnvelopePublic,importEnvelopePrivate} from '../src/conjugate/envelope.mjs';
import {resourceManifest,readIntent,issuerService,gatewayService,relayService,post,custodyRead} from '../src/conjugate/custody.mjs';
const E=x=>Buffer.from(canonical(x));
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const put=(p,x)=>writeFileSync(p,E(x),{flag:'wx',mode:0o600,flush:true});
const replace=(p,x)=>{const tmp=p+'.'+randomBytes(8).toString('hex');put(tmp,x);renameSync(tmp,p);};
const publicPem=k=>k.export({type:'spki',format:'pem'}),privatePem=k=>k.export({type:'pkcs8',format:'pem'});
const rsaPub=j=>crypto.subtle.importKey('jwk',j,{name:'RSA-PSS',hash:'SHA-384'},true,['verify']);
const rsaPriv=j=>crypto.subtle.importKey('jwk',j,{name:'RSA-PSS',hash:'SHA-384'},true,['sign']);
const serve=(s,host,port)=>{if(!['127.0.0.1','::1'].includes(host))throw Error('local custody preview requires loopback');s.listen(port,host,()=>console.log('listening '+host+':'+s.address().port));};
const [cmd,...a]=process.argv.slice(2);
try{
  if(cmd==='init'){
    const dir=resolve(a[0]);mkdirSync(dir,{mode:0o700});
    for(const r of ['issuer','gateway','relay','client'])mkdirSync(join(dir,r),{mode:0o700});
    const q=policy(),envelope=await generateEnvelopeKey(),rsa=await issuerKey(),receipt=generateKeyPairSync('ed25519'),holder=generateKeyPairSync('ed25519');
    const ports=a.slice(1).map(Number);const [ip=19441,gp=19442,rp=19443]=ports;
    if([ip,gp,rp].some(p=>!Number.isInteger(p)||p<1024||p>65535)||new Set([ip,gp,rp]).size!==3)throw Error('ports');
    const resources=[{path:'/index.html',type:'text/html',content:'<!doctype html><title>httpc</title><h1>Conjugate custody</h1>'},{path:'/about.html',type:'text/html',content:'<!doctype html><h1>Verified content</h1>'}];
    const m=resourceManifest(resources),scope={id:'read',audience:'custody.local',epoch:randomBytes(16).toString('hex'),expires:Math.floor(Date.now()/1000)+3600,index:0,paths:resources.map(r=>r.path)};
    const rsa_public=await crypto.subtle.exportKey('jwk',rsa.publicKey),rsa_private=await crypto.subtle.exportKey('jwk',rsa.privateKey);
    const initial=state(1,8,1);
    put(join(dir,'issuer','config.json'),{port:ip,scope,rsa_public,rsa_private,receipt_private:privatePem(receipt.privateKey),holder:{id:'owner',public_key:publicPem(holder.publicKey),state:initial},statePath:join(dir,'issuer','state.json')});
    put(join(dir,'gateway','config.json'),{port:gp,scope,rsa_public,envelope_private:await exportEnvelopePrivate(envelope.privateKey),resources,replayDir:join(dir,'gateway','spent')});
    put(join(dir,'relay','config.json'),{port:rp,target:'http://127.0.0.1:'+gp+'/conjugate'});
    put(join(dir,'client','config.json'),{issuer:'http://127.0.0.1:'+ip+'/issue',relay:'http://[::1]:'+rp+'/conjugate',scope,rsa_public,receipt_public:publicPem(receipt.publicKey),
      holder_id:'owner',holder_private:privatePem(holder.privateKey),envelope_public:await exportEnvelopePublic(envelope.publicKey),manifest:{root:m.root,count:m.count},policy:policyCommitment(q),coordinate:q.projection[initial]});
    console.log('initialized four separate role directories');
  }else if(cmd==='issuer'){
    const c=read(a[0]),q=policy(),scope={...c.scope,publicKey:await rsaPub(c.rsa_public),privateKey:await rsaPriv(c.rsa_private)};
    const i=createIssuer({scopes:[scope],holders:[{id:c.holder.id,publicKey:createPublicKey(c.holder.public_key),state:c.holder.state}],quotient:q,receiptKey:createPrivateKey(c.receipt_private),statePath:c.statePath});
    serve(issuerService(i),'127.0.0.1',c.port);
  }else if(cmd==='gateway'){
    const c=read(a[0]);serve(gatewayService({privateKey:await importEnvelopePrivate(c.envelope_private),scope:{...c.scope,publicKey:await rsaPub(c.rsa_public)},manifest:resourceManifest(c.resources),replayDir:c.replayDir}),'127.0.0.1',c.port);
  }else if(cmd==='relay'){
    const c=read(a[0]);serve(relayService(c.target),'::1',c.port);
  }else if(cmd==='issue'){
    const [config,path,out]=a,c=read(config),publicKey=await rsaPub(c.rsa_public),intent=readIntent(c.scope,c.manifest,path);
    if(!c.scope.paths.includes(path))throw Error('path not in client scope');
    const p=await prepareTicket(publicKey,c.scope,intent),approval=approveIssuance(c.holder_id,c.scope,p.blinded,createPrivateKey(c.holder_private));
    const response=JSON.parse(await post(c.issuer,E(approval),'application/json'));
    const next=verifyIssuanceReceipt(c.policy,createPublicKey(c.receipt_public),approval,response,c.coordinate,4+c.scope.index);
    const ticket=await p.finalize(response.signature);
    replace(config,{...c,coordinate:next});
    put(out,{intent,ticket});
    console.log('blind credential issued; independently verified policy transition');
  }else if(cmd==='read'){
    const [config,ticketFile,out]=a,c=read(config),{intent,ticket}=read(ticketFile);
    const result=await custodyRead({relay:c.relay,publicKey:await importEnvelopePublic(c.envelope_public),intent,ticket,manifest:c.manifest});
    writeFileSync(out,result.content,{flag:'wx',mode:0o600});console.log('verified '+result.type+' '+Buffer.byteLength(result.content)+' bytes');
  }else throw Error('Commands: init directory [issuerPort gatewayPort relayPort] | issuer config | gateway config | relay config | issue clientConfig path ticketFile | read clientConfig ticketFile output');
}catch(e){console.error(e.message);process.exitCode=1;}
