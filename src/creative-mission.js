(function(root){"use strict";
const C=typeof module!=="undefined"?require("./project.js"):root.SGCore,W=typeof module!=="undefined"?require("./workspace.js"):root.SGWorkspace,G=typeof module!=="undefined"?require("./game.js"):root.SGGame,S=typeof module!=="undefined"?require("./solidity.js"):root.SGSolid,P=typeof module!=="undefined"?require("./cain-planner-bundle.js"):root.SGCainPlan;
const themes={
 conservatory:{name:"Horto de cristal",genre:"aventura",sky:"#2d5266",ground:"#406a58",wall:"#71988c",accent:"#a7f2da",story:"Reconecte os sinais de irrigação no horto após a névoa."},
 observatory:{name:"Observatório de sal",genre:"sci-fi",sky:"#243a70",ground:"#465470",wall:"#8296bd",accent:"#76dfff",story:"Calibre transmissores de uma estação astronômica isolada."},
 archive:{name:"Arquivo das marés",genre:"puzzle",sky:"#37516a",ground:"#4f6375",wall:"#b8b18a",accent:"#ffdc89",story:"Recupere fragmentos de um mapa inventado antes da mudança da maré."},
 springs:{name:"Fontes de cobre",genre:"simulacao",sky:"#735c4b",ground:"#8a795c",wall:"#ac805d",accent:"#9cf2cd",story:"Conduza a peça de manutenção pelas fontes sem bloquear o canal."}
};
const modes={ordered:{name:"Sinais ordenados",label:"Ative os sinais na ordem.",id:3},collect:{name:"Coleta",label:"Recolha todos os fragmentos.",id:1},delivery:{name:"Entrega",label:"Pegue a carga e leve ao portal.",id:8},timed:{name:"Travessia cronometrada",label:"Alcance o portal antes do tempo.",id:17}};
const rng=seed=>n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)};
const N=4,CELL=3.2,all=Array.from({length:N*N},(_,i)=>i),integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const clone=x=>JSON.parse(JSON.stringify(x)),hash=x=>P.hash(JSON.stringify(x));
function validateBrief(b){if(!b||Object.keys(b).sort().join("|")!=="budget|difficulty|mode|planner|seed|theme|time"||!Object.hasOwn(themes,b.theme)||!Object.hasOwn(modes,b.mode)||!["short","medium","complex"].includes(b.difficulty)||!["baseline","adaptive"].includes(b.planner)||!integer(b.seed,0,1000000000)||!integer(b.time,3,60)||!integer(b.budget,32,1500))throw Error("Contrato criativo inválido");return clone(b)}
function neighbors(i){const a=i%N,z=Math.floor(i/N);return [[a-1,z],[a+1,z],[a,z-1],[a,z+1]].filter(([x,y])=>x>=0&&x<N&&y>=0&&y<N).map(([x,y])=>y*N+x)}
function pos(i){return [(i%N-1.5)*CELL,0,(Math.floor(i/N)-1.5)*CELL]}
function layout(brief,attempt){const r=rng((brief.seed+Math.imul(attempt+1,2654435761))>>>0),start=12+r(4),pool=all.filter(i=>i!==start);
 for(let i=pool.length-1;i>0;i--){const j=r(i+1);[pool[i],pool[j]]=[pool[j],pool[i]]}
 const n=brief.mode==="timed"?1:brief.mode==="delivery"?2:brief.difficulty==="short"?2:brief.difficulty==="medium"?3:4;
 const targets=pool.splice(0,n),count=brief.difficulty==="short"?2:brief.difficulty==="medium"?3:5,blocked=pool.splice(0,count).sort((a,b)=>a-b);
 return {start,targets,blocked};
}
function contract(b,l){const actions=[],eq=(i,v)=>[i,v,v],open=all.filter(i=>!l.blocked.includes(i));
 for(const i of open)for(const j of neighbors(i))if(open.includes(j))actions.push({id:"move-"+i+"-"+j,role:"route",requires:[eq(0,i)],delta:[],assign:[[0,j]]});
 l.targets.forEach((cell,i)=>actions.push({id:"visit-"+i,role:i===0?"prepare":i===l.targets.length-1?"verify":"combine",requires:[eq(0,cell),eq(1,i)],delta:[],assign:[[1,i+1]]}));
 return {version:3,id:"sg-"+hash(l).slice(0,18),goal:"plan",context:{domain:"mission-route",initial:[l.start,0],limits:[N*N-1,l.targets.length],target:[[1,l.targets.length,l.targets.length]],actions,horizon:16},constraints:{budget:b.budget,alternatives:1}};
}
function makeScene(b,l,attempt){
 const theme=themes[b.theme],mode=modes[b.mode],name=theme.name+" · "+mode.name+" "+(attempt+1),p=C.blank(name);
 p.area=14;p.genre=theme.genre;p.camera="top";p.environment={biome:"flat",sky:theme.sky,ground:theme.ground,light:1.25,fog:.05};p.render={style:"arcade",quality:"low",level:2};
 for(const i of l.blocked)p.entities.push(C.entity("obstacle-"+i,{name:"Barreira modular "+i,position:pos(i),size:[2.25,1.5+(i%3)*.25,2.25],color:theme.wall,shape:"box"}));
 // Decorative tiles mark walkable cells; all geometry is generated locally from primitive forms.
 for(const i of all.filter(i=>!l.blocked.includes(i)))p.entities.push(C.entity("tile-"+i,{position:[pos(i)[0],-.09,pos(i)[2]],size:[2.9,.08,2.9],color:i%2?theme.ground:"#394d59",role:"environment",shape:"slab",collision:"decoration"}));
 const start=pos(l.start);
 p.entities.push(C.entity("player",{name:"Explorador",position:start,size:[.62,1.3,.62],color:"#f2d89d",role:"character",body:"kinematic"}));
 p.actors.push({id:"player",kind:"player",speed:5,initial:"idle",home:start.slice(),route:[start.slice()],rules:[]});
 const ids=l.targets.map((i,j)=>b.mode==="delivery"?(j===0?"carga":"portal"):b.mode==="timed"?"portal":"sinal-"+(j+1));
 l.targets.forEach((i,j)=>p.entities.push(C.entity(ids[j],{name:b.mode==="delivery"?(j===0?"Carga":"Portal"):b.mode==="timed"?"Portal final":"Sinal "+(j+1),position:[pos(i)[0],.08,pos(i)[2]],size:[.7,.65,.7],shape:b.mode==="delivery"&&j===0?"box":j===l.targets.length-1?"cylinder":"sphere",role:"environment",collision:"decoration",color:j===l.targets.length-1?"#54f3b1":theme.accent})));
 p.challenge={mode:b.mode,targets:ids,seconds:b.time,description:theme.story+" "+mode.label,id:mode.id};return C.validate(p)
}
function simulate(scene,q,alt){
 // Independent logical inspection and true engine movement inputs; never directly write actor position.
 if(!P.inspect(q,alt).ok)return {won:false,reason:"typed_replay_refused"};
 const before=JSON.stringify(scene),g=G.create(W.create(scene),"entry"),ops=new Map(q.context.actions.map(a=>[a.id,a]));let ticks=0,visits=0;
 for(const id of alt.path){
  if(g.challenge.status!=="playing")break;
  const a=ops.get(id);
  if(a.id.startsWith("move-")){
   const dst=pos(a.assign[0][1]);let stepCount=0;
   for(;stepCount<180&&g.challenge.status==="playing";stepCount++){
    const e=g.p.entities.find(e=>e.id==="player");const dx=dst[0]-e.position[0],dz=dst[2]-e.position[2];
    if(Math.hypot(dx,dz)<.11)break;
    G.step(g,1/60,{x:Math.abs(dx)<.08?0:Math.sign(dx),z:Math.abs(dz)<.08?0:Math.sign(dz)});ticks++;
   }
   const e=g.p.entities.find(e=>e.id==="player");
   if(g.challenge.status==="playing"&&Math.hypot(dst[0]-e.position[0],dst[2]-e.position[2])>=.15)return {won:false,reason:"runtime_movement_blocked",ticks};
  }else{
   const next=Number(id.split("-").at(-1));const target=g.challenge.spec.targets[next];
   // Near markers are collected by native SGGame challenge logic, not this validator.
   if(!g.challenge.done.includes(target)&&g.challenge.status==="playing"){G.step(g,1/60,{});ticks++}
   if(!g.challenge.done.includes(target)&&g.challenge.status==="playing")return {won:false,reason:"runtime_objective_unreached",ticks};
   visits++;
  }
 }
 if(JSON.stringify(scene)!==before)throw Error("Fonte do cenário foi alterada por simulação");
 return {won:g.challenge.status==="won",reason:g.challenge.status,seconds:Number(g.runtime.t.toFixed(4)),ticks,visits,done:g.challenge.done.length,engine:"SGGame.step + SGMini.step",no_teleport:true,scene_preserved:true};
}
function one(raw,attempt=0){
 const b=validateBrief(raw),l=layout(b,attempt),q=contract(b,l),r=P.plan(q,b.planner);
 if(!Number.isInteger(r.used)||r.used<0||r.used>q.constraints.budget)throw Error("Orçamento inválido");
 const signature=hash({blocked:l.blocked,start:l.start,targets:l.targets,mode:b.mode}),summary={attempt,signature,layout:l,work:r.used,budget:b.budget,route:r.route||r.method||"baseline_astar",status:r.status};
 if(!r.alternatives.length)return {...summary,status:"abstained",reason:r.status};
 const alt=r.alternatives[0],scene=makeScene(b,l,attempt),audit=S.audit(scene);
 if(audit.length)return {...summary,status:"abstained",reason:"scene_geometry_audit",issues:audit.length};
 const proof=simulate(scene,q,alt);
 if(!proof.won)return {...summary,status:"abstained",reason:proof.reason,proof};
 const receipt={schema:"studio.games.creative-mission-receipt/1",brief:b,layout:l,signature,scene_sha:hash(scene),route_q_sha:hash(q),plan:alt.path,planner_work:r.used,budget:b.budget,route:summary.route,proof,scope:"Original procedural scene; native control-input win, not global difficulty or novelty certificate"};
 receipt.receipt=hash(receipt);
 return {...summary,status:"verified",scene,workspace:W.create(scene),receipt,proof};
}
function validateCandidate(c){if(!c||c.status!=="verified"||!c.receipt||!c.proof?.won)throw Error("Candidato não provado");const r=c.receipt,body={...r};delete body.receipt;if(hash(body)!==r.receipt||hash(c.scene)!==r.scene_sha)throw Error("Recibo/cenário divergiu");C.validate(c.scene);W.validate(c.workspace);if(JSON.stringify(W.active(c.workspace))!==JSON.stringify(c.scene))throw Error("Workspace divergiu");return c}
function generate(b,max=3,attempts=12){b=validateBrief(b);if(!integer(max,1,3)||!integer(attempts,1,12))throw Error("Limite");const found=[],runs=[],seen=new Set();
 for(let i=0;i<attempts&&found.length<max;i++){const r=one(b,i);runs.push({attempt:i,signature:r.signature,status:r.status,work:r.work,reason:r.reason||null});if(r.status==="verified"&&!seen.has(r.signature)){seen.add(r.signature);found.push(validateCandidate(r))}}
 return {candidates:found,runs,totalWork:runs.reduce((n,x)=>n+x.work,0),attemptLimit:attempts,status:found.length?"verified":"abstained"}
}
const api={validateBrief,layout,contract,makeScene,simulate,one,generate,validateCandidate,themes,modes};if(typeof module!=="undefined")module.exports=api;else root.SGCreativeMission=api;
})(globalThis);
