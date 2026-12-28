"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto");
const n=require("../desktop/creative-neural.cjs"),M=require("../src/creative-mission.js");
const base={theme:"archive",mode:"ordered",difficulty:"short",planner:"adaptive",seed:1234,time:60,budget:1500};
const scope="a".repeat(64),alt="b".repeat(64),hash=x=>crypto.createHash("sha256").update(x).digest("hex");
test("native objective labels, eight descriptors, persisted independent cold start",()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"sg-cain-neural-"));try{
 let good=null,bad=null;
 for(let seed=1;seed<40&&(!good||!bad);seed++){const b={...base,seed};if(n.inspect(b).y)good=b;const f={...b,time:3};if(!n.inspect(f).y)bad=f;}
 assert(good&&bad);const original=M.generate(good);const a=n.service(root);let r=a.observe(scope,good);assert.equal(r.samples,1);assert.equal(r.trained,false);assert.equal(r.status,"cold_start");assert.deepEqual(r.classes,[0,1]);const file=path.join(root,scope+".json"),first=hash(fs.readFileSync(file));
 assert.equal(a.observe(scope,good).deduplicated,true);assert.equal(hash(fs.readFileSync(file)),first);
 const restarted=n.service(root),s=restarted.observe(scope,bad);assert.deepEqual(s.classes,[1,1]);assert.equal(s.initial_sha,r.initial_sha);
 const disk=JSON.parse(fs.readFileSync(file));assert.equal(disk.snapshot.state.functionalGuard,null);assert.equal(disk.snapshot.state.functionalReplay.length,2);assert.equal(disk.snapshot.features.length,8);assert(disk.snapshot.state.functionalReplay.every(x=>x.x.every(v=>v>=0&&v<=1)));
 assert.equal(restarted.observe(alt,good).samples,1);assert.equal(restarted.observe(scope,{...good,planner:"baseline"}).status,"not_applicable");assert.equal(restarted.observe(scope,{...good,theme:"observatory"}).status,"not_applicable");
 assert.deepEqual(M.generate(good),original);assert.throws(()=>restarted.observe("../x",good));disk.ledger[0].event.y=0;fs.writeFileSync(file,JSON.stringify(disk));assert.throws(()=>n.service(root).observe(scope,{...good,seed:87}));
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
