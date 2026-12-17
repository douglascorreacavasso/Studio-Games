const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),L=require('../src/material-library.js');
const root=process.argv[2];assert.ok(root);
const report=JSON.parse(fs.readFileSync(path.join(root,'report.json'),'utf8'));
assert.equal(report.length,1);assert.equal(report[0].status,'generated');assert.deepEqual(report[0].levels,[1,2,3,4,5,6,7,8,9,10]);
const folder=path.join(root,report[0].block),sizes=[128,128,128,128,256,512,512,1024,1024,2048],ids=new Set();
for(let i=1;i<=10;i++){const p=JSON.parse(fs.readFileSync(path.join(folder,'N'+i+'.json'),'utf8')),m=L.parse(p)[0];assert.equal(m.size,sizes[i-1]);assert.equal(Object.keys(m.maps).length,6);assert.ok(!ids.has(m.id));ids.add(m.id);console.log(m.id,m.size,Object.values(m.maps).reduce((n,b)=>n+b.size,0));}
console.log('10 real packs passed the library parser (PNG headers; browser decode separate).');
