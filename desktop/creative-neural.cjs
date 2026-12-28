"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {ReceiverNeural,digest,snapshotDigest}=require("./receiver-neural-v2.cjs");
const lab=require("./cain-neural-original/laboratory.js"),M=require("../src/creative-mission.js");
const features=["barriers","targets","start_degree","reachable_cells","reachable_targets","ordered_distance","budget","time"];
const check=(v,m)=>{if(!v)throw Error(m)};
const validScope=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const neighbors=x=>[x%4>0?x-1:-1,x%4<3?x+1:-1,x>=4?x-4:-1,x<12?x+4:-1].filter(i=>i>=0);
function bfs(a,blocked){const m=new Map([[a,0]]),q=[a];for(let i=0;i<q.length;i++)for(const b of neighbors(q[i]))if(!blocked.includes(b)&&!m.has(b)){m.set(b,m.get(q[i])+1);q.push(b)}return m}
function descriptors(b,l){const reach=bfs(l.start,l.blocked);let prev=l.start,d=0;for(const t of l.targets){const n=bfs(prev,l.blocked).get(t);if(n===undefined){d=60;break}d+=n;prev=t}
return [l.blocked.length/16,l.targets.length/4,neighbors(l.start).filter(i=>!l.blocked.includes(i)).length/4,reach.size/16,l.targets.filter(t=>reach.has(t)).length/l.targets.length,Math.min(d,60)/60,b.budget/1500,b.time/60];}
function eligible(b){return b.theme==="archive"&&b.planner==="adaptive"&&["ordered","collect"].includes(b.mode)}
function inspect(raw){const b=M.validateBrief(raw);check(eligible(b),"civil puzzle scope only");const c=M.one(b,0);const x=descriptors(b,c.layout);
const y=c.status==="verified"?1:0;if(y)M.validateCandidate(c);
else check(c.status==="abstained","unrecognized outcome");
const evidence={signature:c.signature,layout:c.layout,status:c.status,reason:c.reason||null,proof:c.proof||null,route:c.route,work:c.work,verifiedReceipt:y?c.receipt.receipt:null};
return {b,x,y,evidence};}
function service(dir){
 function filename(scope){check(validScope(scope),"scope");return path.join(dir,scope+".json")}
 function load(scope){const file=filename(scope),d=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{version:2,ledger:[],snapshot:null};
 check(d.version===2&&Array.isArray(d.ledger)&&d.ledger.length<=1000,"ledger");
 const byReceipt=new Map(d.ledger.map(e=>[e.receipt,e]));
 check(byReceipt.size===d.ledger.length,"duplicate");
 const verify=e=>{const r=byReceipt.get(e.receipt);if(!r)return false;const {receipt,...body}=r;return digest(body)===receipt&&snapshotDigest(r.event)===snapshotDigest({receiver:e.receiver,project:e.project,schema:e.schema,cycle:e.cycle,x:e.x,y:e.y})};
 const n=new ReceiverNeural(lab,{receiver:"studio-games",project:scope,features,verify,saved:d.snapshot});
 check(d.ledger.length===n.receipts.length,"ledger/snapshot mismatch");return{file,d,n,byReceipt};
 }
 function observe(scope,raw){check(validScope(scope),"scope");const b=M.validateBrief(raw); if(!eligible(b))return{status:"not_applicable",samples:0};
 const {file,d,n,byReceipt}=load(scope),sample=digest(b);
 if(d.ledger.some(r=>r.sample===sample))return{status:"cold_start",samples:n.receipts.length,deduplicated:true};
 const {x,y,evidence}=inspect(b);const cycle=d.ledger.length?d.ledger.at(-1).event.cycle+1:0;
 const event={receiver:n.receiver,project:n.project,schema:n.schema,cycle,x,y};
 const item={sample,event,evidence};item.receipt=digest(item);
 byReceipt.set(item.receipt,item);check(n.observe({...event,receipt:item.receipt}),"not observed");d.ledger.push(item);d.snapshot=n.export();
 fs.mkdirSync(dir,{recursive:true});const temp=file+"."+crypto.randomBytes(8).toString("hex")+".tmp";
 try{fs.writeFileSync(temp,JSON.stringify(d),{flag:"wx"});fs.renameSync(temp,file)}finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
 return{status:"cold_start",samples:n.receipts.length,classes:[d.ledger.filter(r=>r.event.y===0).length,d.ledger.filter(r=>r.event.y===1).length],initial_sha:n.initial_sha,trained:false};
 }
 return{observe};}
module.exports={service,features,descriptors,inspect};
