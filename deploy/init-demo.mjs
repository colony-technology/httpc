import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {generateKeyPairSync} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const dir=resolve(process.argv[2]||'./demo-state');
mkdirSync(dir,{mode:0o700});
const p=x=>join(dir,x);
const write=(n,v)=>writeFileSync(p(n),typeof v==='string'?v:JSON.stringify(v,null,2)+'\n',{mode:0o600,flag:'wx'});
const pem=(k,type)=>k.export({type,format:'pem'});
const gen=n=>{const k=generateKeyPairSync('ed25519');write(n+'.key',pem(k.privateKey,'pkcs8'));return pem(k.publicKey,'spki');};
for(const n of ['relay','gateway']){
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',p(n+'.tls.key'),'-out',p(n+'.tls.pem'),'-days','1','-subj','/CN='+n+'.local','-addext','subjectAltName=DNS:'+n+'.local'],{stdio:'ignore'});
}
const trust={audience:'aq.compute',receiver:'gateway.local',epoch:'demo-1',quorum:2,limits:{registers:64,gates:4096},authorities:['north','south','third'].map(id=>({id,public_key:gen(id)})),receipt_public_key:gen('receipt')};
const gp=Number(process.env.HTTPC_GATEWAY_PORT||9443),rp=Number(process.env.HTTPC_RELAY_PORT||8443);
const route='aq.compute:443';
write('trust.json',trust);
write('gateway.json',{bind:'127.0.0.1',port:gp,key:p('gateway.tls.key'),cert:p('gateway.tls.pem'),receipt_key:p('receipt.key'),replay_dir:p('replay'),trust});
write('relay.json',{bind:'::1',port:rp,key:p('relay.tls.key'),cert:p('relay.tls.pem'),gateway_host:'127.0.0.1',gateway_port:gp,route});
write('client.json',{relay_host:'::1',relay_port:rp,relay_name:'relay.local',relay_ca:p('relay.tls.pem'),gateway_name:'gateway.local',gateway_ca:p('gateway.tls.pem'),route});
write('program.json',{state:[3,4,7,2],gates:[[0,1,2,3],[0,1,2,3],[0,2,3,3]]});
console.log(dir);
