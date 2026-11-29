#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {canonical} from '../src/seam.mjs';
import {makeRequest,approve,verifyReceipt,validateTrust} from '../src/product/protocol.mjs';
import {createGateway,createRelay,submit} from '../src/product/transport.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,v)=>writeFileSync(p,canonical(v)+'\n',{mode:0o600,flag:'wx'});
const [cmd,...args]=process.argv.slice(2);
try{
  switch(cmd){
    case 'gateway':case 'relay':{
      const c=read(args[0]);const s=cmd==='gateway'?createGateway(c):createRelay(c);
      s.listen(c.port,c.bind,()=>console.log(cmd+' listening '+c.bind+':'+s.address().port));break;
    }
    case 'prepare':{
      const [trust,program,out]=args;write(out,makeRequest(read(program),read(trust)));break;
    }
    case 'approve':{
      const [trust,request,authority,key,out]=args;write(out,approve(read(request),read(trust),authority,readFileSync(key)));break;
    }
    case 'assemble':{
      const [request,out,...approvals]=args;const r=read(request);r.approvals=approvals.map(read);write(out,r);break;
    }
    case 'submit':{
      const [config,request,out]=args;const r=await submit(read(config),read(request));
      if(r.status!==200)throw new Error('gateway rejected: '+r.status);
      write(out,r.payload);break;
    }
    case 'verify':{
      const [trust,request,receipt]=args;console.log(canonical(verifyReceipt(read(request),validateTrust(read(trust)),read(receipt))));break;
    }
    default:throw new Error('Commands: gateway config | relay config | prepare trust program out | approve trust request authority key out | assemble request out approvals... | submit client request out | verify trust request receipt');
  }
}catch(e){console.error(e.message);process.exitCode=1;}
