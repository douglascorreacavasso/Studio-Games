const test=require('node:test'),assert=require('node:assert/strict'),L=require('../src/material-library.js'),C=require('../src/project.js');
function png(size=512){const a=Buffer.alloc(33);Buffer.from([137,80,78,71,13,10,26,10]).copy(a);a.write('IHDR',12);a.writeUInt32BE(size,16);a.writeUInt32BE(size,20);return a.toString('base64');}
function pack(){return {schema:'studio.games.texture-pack/1',materials:[{id:'CustomV15ShieldWood',label:'Madeira',provenance:'V8',tileable:false,maps:Object.fromEntries(L.channels.map(k=>[k,png()]))}]};}
test('catalog and six channel schema',()=>{assert.equal(Object.keys(C.textureCatalog).filter(k=>k.startsWith('CustomV15')).length,31);const [m]=L.parse(pack());assert.equal(m.size,512);assert.equal(Object.keys(m.maps).length,6);assert.equal(m.tileable,false);});
test('reject duplicate IDs, missing channels and mismatched resolution',()=>{let p=pack();p.materials.push(p.materials[0]);assert.throws(()=>L.parse(p));p=pack();delete p.materials[0].maps.height;assert.throws(()=>L.parse(p));p=pack();p.materials[0].maps.normal=png(256);assert.throws(()=>L.parse(p));});
test('reject unsafe IDs, non-PNG and excessive dimensions',()=>{let p=pack();p.materials[0].id='../x';assert.throws(()=>L.parse(p));p=pack();p.materials[0].maps.albedo='AAAA';assert.throws(()=>L.parse(p));assert.throws(()=>L.decode(png(65536)));});

test('large 2K payload header passes bounded parser; lower resolution retains old limit',()=>{const a=Buffer.alloc(9_100_000);Buffer.from(png(2048),'base64').copy(a);assert.equal(L.decode(a.toString('base64')).size,2048);a.writeUInt32BE(1024,16);a.writeUInt32BE(1024,20);assert.throws(()=>L.decode(a.toString('base64')));});
test('absolute base64 cap remains enforced',()=>{assert.throws(()=>L.decode('A'.repeat(24_000_004)));});
