const test=require('node:test'),assert=require('node:assert/strict'),T=require('../src/templates.js');
const flat=()=>({heights:Array.from({length:5},()=>Array(5).fill(0)),start:[0,0],crystal:[2,0],exit:[2,2]});
function custom(t=flat()){return {...T.template('iso'),terrain:t};}
function move(s,key){for(let i=0;i<20;i++)T.tick(s,{[key]:true});}
test('legacy iso terrain is preserved and solvable',()=>{const p=T.template('iso'),t=T.terrain(p);assert.deepEqual(t.start,[0,0]);assert.deepEqual(t.crystal,[3,1]);assert.deepEqual(t.exit,[4,4]);assert.ok(T.terrainAudit(t).total>0);assert.equal(p.terrain,undefined);});
test('flat custom map reports exact minimum step counts',()=>assert.deepEqual(T.terrainAudit(flat()),{toCrystal:2,toExit:2,total:4}));
test('custom terrain can be played to victory using normal inputs',()=>{const s=T.create(custom());for(let i=0;i<100&&s.score===0;i++)T.tick(s,{right:true});assert.equal(s.score,1);assert.deepEqual(s.cell,[2,0]);for(let i=0;i<100&&s.status==='playing';i++)T.tick(s,{down:true});assert.equal(s.status,'won');assert.deepEqual(s.cell,[2,2]);});
test('blocked crystal or exit is rejected',()=>{for(const key of ['crystal','exit']){const t=flat(),[x,y]=t[key];t.heights[y][x]=3;assert.throws(()=>T.validate(custom(t)));}});
test('malformed grids and overlapping positions are rejected',()=>{for(const change of [t=>t.heights.pop(),t=>t.heights[0][0]=4,t=>t.heights[0][0]=1.5,t=>t.start=t.exit,t=>t.crystal=[5,0],t=>t.extra=1]){const t=flat();change(t);assert.throws(()=>T.validate(custom(t)));}assert.throws(()=>T.validate({...T.template('maze'),terrain:flat()}));});
test('two-level cliff blocks motion while one-level stairs remain traversable',()=>{const t=flat();t.heights[0][1]=2;t.heights[1][1]=1;const s=T.create(custom(t));move(s,'right');assert.deepEqual(s.cell,[0,0]);move(s,'down');assert.equal(s.cell[0],0);});
test('terrain and play state remain isolated and restart resets progress',()=>{const p=custom(),s=T.create(p);s.heights[0][0]=3;s.cell[0]=1;assert.equal(p.terrain.heights[0][0],0);assert.deepEqual(T.create(p).cell,[0,0]);});
test('standalone runtime accepts custom terrain',()=>{const g={};new Function('globalThis',T.runtimeSource())(g);assert.deepEqual(g.SGTemplates.terrainAudit(flat()),{toCrystal:2,toExit:2,total:4});assert.deepEqual(g.SGTemplates.create(custom()).exit,[2,2]);});
