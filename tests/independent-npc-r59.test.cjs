'use strict';
const T=require('../src/templates.js');
const assert=require('node:assert/strict');
const test=require('node:test');
const rect=(x,y,w,h)=>({x,y,w,h});
const map=(f,i)=>{
 if(f==='corridors')return [rect(225,38+3*i,28,119),rect(376,142+i,29,138),rect(544,25,26,195+i*4)];
 if(f==='lanes')return [rect(300,25,22,181+i),rect(425,190+3*i,25,145),rect(575,108,28,60)];
 return [rect(238,35,29,205+i),rect(238,239+i,117,25),rect(495,155-i,27,115),rect(521,252,73,23)];
};
function state(f,i,mode){
 const p=T.template('quest');
 p.npcs=[{id:'n1',name:'Fixture',x:100,y:106+i,color:'#dddd55',dialogue:'Controle',
    route:{speed:120,wait:0,points:[[635,108+i]],navigation:mode}}];
 const s=T.create(p);s.collisionSolids=map(f,i);return s;
}
const eq=(a,b)=>assert.deepEqual(a,b);
function pathSafe(p,s,g,solids){
 if(!p)return;
 let a=s;
 for(const b of p){
  assert.ok(a[0]===b[0]||a[1]===b[1]);
  assert.ok(!solids.some(o=>T.overlap(rect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),24+Math.abs(a[0]-b[0]),24+Math.abs(a[1]-b[1])),o)));
  a=b;
 }
 eq(a,g);
}
test('native RPG ticks: 12 independent maps across 3 new topologies; moving blocker invalidation',()=>{
 let baseline=0,plans=0,reuses=0,ticks=0,cold=0;
 for(const f of ['corridors','lanes','corners'])for(let j=0;j<4;j++){
  const a=state(f,j,'adaptive'),b=state(f,j,'astar');
  for(let i=0;i<3400;i++){
   if(i===2000){
    const wall=rect(680,20,30,145);a.collisionSolids=[...a.collisionSolids,wall];b.collisionSolids=[...b.collisionSolids,wall];
   }
   T.tick(a,{});T.tick(b,{});
   if(i===0){assert.equal(a.npcExperience.stats.plans,1);assert.equal(a.npcExperience.stats.reuses,0);cold++;}
   const x=a.npcActors.n1,y=b.npcActors.n1;
   eq([x.x,x.y,x.target],[y.x,y.y,y.target]);assert.ok(!a.collisionSolids.some(o=>T.overlap(x,o)));
   ticks++;
  }
  const s=a.npcExperience.stats;
  assert.ok(s.completed>=2);
  baseline+=s.plans+s.reuses;plans+=s.plans;reuses+=s.reuses;
 }
 console.log('INDEPENDENT_RUNTIME '+JSON.stringify({maps:12,families:3,ticks,cold,baseline,plans,reuses,collisions:0,motionMismatches:0}));
});
function lru(){
 const mem=new Map();
 return {plans:0,reuses:0,plan(start,goal,solids){
  const k=JSON.stringify([start,goal,solids.map(b=>[b.x,b.y,b.w,b.h])]);
  if(mem.has(k)){const path=mem.get(k);mem.delete(k);mem.set(k,path);this.reuses++;return path;}
  this.plans++;const p=T.npcPath(start,goal,solids);
  if(p){mem.set(k,p);if(mem.size>64)mem.delete(mem.keys().next().value);}
  return p;
 }};
}
function route(j,rev=0){
 const f=['corridors','lanes','corners'][Math.floor(j/40)%3],i=j%40;
 const a=[62+(i%9)*5,86+(i%20)],b=[637+(j%11),116+(i%17)];
 const walls=map(f,i%7).concat(rect(691,30+rev,24,20));
 return {a,b,walls};
}
test('equal cap 64: native A*, exact LRU and learned retention; shift and geometry cases',()=>{
 const totals={};
 for(const workload of ['warm-shifts','alternating-phases','no-reuse']){
  const candidate=T.createNPCExperience(),strong=lru();
  const seq=workload==='warm-shifts'?
    [...Array.from({length:96},(_,j)=>[j,0]),
     ...Array.from({length:240},(_,j)=>[j%24===0?97+j:j%36,0]),
     ...Array.from({length:144},(_,j)=>[20+j%55,j<72?0:1])]:
    workload==='alternating-phases'?Array.from({length:480},(_,j)=>[(Math.floor(j/12)%2)*61+j%12+i0(j),0]):
    Array.from({length:96},(_,j)=>[j,j]);
  for(const [j,rev] of seq){
   const {a,b,walls}=route(j,rev),expected=T.npcPath(a,b,walls),got=candidate.plan(a,b,walls);
   eq(got.path,expected);eq(strong.plan(a,b,walls),expected);pathSafe(got.path,a,b,walls);
   if(got.path)candidate.finish(got.k,true);
  }
  assert.ok(candidate.size()<=64);
  totals[workload]={baseline:seq.length,lru:strong.plans,learned:candidate.stats.plans,learnedReuses:candidate.stats.reuses};
 }
 const a=[100,120],b=[620,120],m=T.createNPCExperience();
 const first=m.plan(a,b,[]);m.finish(first.k,true);assert.deepEqual(m.plan(a,b,[]).path,first.path);
 const wall=rect(300,0,32,450);
 assert.equal(m.plan(a,b,[wall]).path,null);
 assert.equal(m.stats.reuses,1);
 console.log('INDEPENDENT_CACHE '+JSON.stringify(totals));
});
function i0(j){return (Math.floor(j/84)%5)*4;}

