const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),T=require('../src/templates.js');
const store=()=>{let x;return {getItem:()=>x,setItem:(_,v)=>{x=v;}}};
const wall={x:256,y:96,w:32,h:32};
function state(table,mode){
 let p=T.template('quest');
 p.npcs=[{id:'guia',name:'Guia',x:220,y:100,color:'#d9a05b',dialogue:'Oi',route:{speed:120,wait:0,points:[[300,100]],navigation:mode}}];
 p=T.paintTiles(p,{layer:'solid',kind:'stone',col:8,row:3});
 const s=T.create(p);if(table)s.collisionSolids=table;return s;
}
test('real RPG tick; separate map holdout; same motion/safety as A* baseline',()=>{
 const storage=store();T.setNPCExperienceStorage(storage);
 const fixture=Array.from({length:10},(_,i)=>[{...wall,y:92+i,w:28+i,h:28+i},{x:400+i*3,y:15,w:45,h:65}]);
 let learnedPlans=0,reuses=0,comparisons=0,coldChecks=0;
 for(let j=0;j<fixture.length;j++){
  const table=fixture[j], a=state(table,'adaptive'), b=state(table,'astar');
  for(let i=0;i<1050;i++){
   T.tick(a,{});T.tick(b,{});
   const x=a.npcActors.guia,y=b.npcActors.guia;
   assert.deepEqual([x.x,x.y,x.target],[y.x,y.y,y.target]);
   assert.equal(table.some(o=>T.overlap(x,o)),false);
   if(j>=6 && i===0){assert.equal(a.npcExperience.stats.reuses,0);assert.equal(a.npcExperience.stats.plans,1);coldChecks++;}
   if(j>=6)comparisons++;
  }
  assert.ok(a.npcExperience.stats.completed>=5);
  if(j>=6){learnedPlans+=a.npcExperience.stats.plans;reuses+=a.npcExperience.stats.reuses;}
 }
 assert.equal(coldChecks,4);
 assert.ok(reuses>learnedPlans);
 assert.equal(JSON.parse(storage.getItem()).schema,1);
 console.log(JSON.stringify({trainingMaps:6,holdoutMaps:4,tickComparisons:comparisons,astarPlans:learnedPlans+reuses,adaptivePlans:learnedPlans,confirmedReuses:reuses}));
 T.setNPCExperienceStorage(null);
});
test('cold restart replans, storage failure is safe, changed geometry invalidates',()=>{
 const storage=store(),m=T.createNPCExperience(storage),a=[220,100],b=[300,100];
 const result=m.plan(a,b,[wall]);assert.ok(result.path);m.finish(result.k,true);
 assert.deepEqual(m.plan(a,b,[wall]).path,result.path);assert.equal(m.stats.reuses,1);
 const cold=T.createNPCExperience(storage);assert.equal(cold.size(),1);
 assert.deepEqual(cold.plan(a,b,[wall]).path,result.path);
 assert.equal(cold.stats.plans,1);
 const closed={x:256,y:0,w:32,h:450};
 assert.equal(cold.plan(a,b,[closed]).path,null);
 assert.equal(cold.stats.reuses,0);
 const corrupt={getItem:()=>'{broken',setItem:()=>{throw Error('quota')}};
 const fallback=T.createNPCExperience(corrupt);assert.equal(fallback.size(),0);
 const r=fallback.plan(a,b,[wall]);fallback.finish(r.k,true);
 assert.ok(fallback.plan(a,b,[wall]).path);
});
test('bounded routing graph and independent exported RPG runtime',()=>{
 const m=T.createNPCExperience(store());for(let i=0;i<80;i++){
  const r=m.plan([100,30],[130+i,30],[]);m.finish(r.k,true);
 }
 assert.ok(m.size()<=64);
 const scope={};vm.runInNewContext(T.runtimeSource(),scope);
 assert.equal(typeof scope.SGTemplates.createNPCExperience,'function');
 assert.ok(scope.SGTemplates.create(state(null,'adaptive').project));
});
