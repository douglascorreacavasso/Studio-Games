'use strict';
// XODÓ rebuild bridge: Studio Games native engines, original source objects. 
const converter=function converter(C,Q,M,W){
const supported=new Set(C.types);
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,d)=>Number.isFinite(v)?v:d;
const text=(s,d)=>String(s||d).slice(0,100);
const styleFor=(o,kind)=>{
 const s=[o.name,o.patternId,o.materialType,o.sourceType].join(" ").toLowerCase();
 let k="solid",asset;
 if(/tecido|cloth|fabric|cama|cortina|almofada|tapete/.test(s)){k="fabric";asset="Fabric001"}
 else if(/metal|steel|ferro|motor|esteira|trilho/.test(s)){k="metal";asset="PaintedMetal015"}
 else if(/madeira|wood|tronco|mesa|tábua|estante/.test(s)){k="wood";asset="Planks011"}
 else if(/grass|grama|terra|solo|sand|areia|musgo/.test(s)){k="ground";asset="Ground037"}
 else if(/stone|pedra|rocha|brick|tijolo|parede|wall|muro/.test(s)){k="stone";asset=/brick|tijolo|parede|wall/.test(s)?"Bricks099":"Rock030"}
 let v={kind:k,scale:cap(1/Math.max(.1,num(o.tileSize,1)),.1,16),roughness:k==="metal"?.38:.76,metallic:k==="metal"?.65:0};
 if(asset){v.asset=asset;if(k==="stone"&&kind==="world")v.layer={asset:"Ground037",amount:.28,scale:2,metallic:0}}
 return v;
};
function prism(n,mode){
 const vertices=[],faces=[];
 for(let j=0;j<2;j++)for(let i=0;i<n;i++){
  let a=2*Math.PI*i/n, r=mode==="star"&&i%2?.48:1,x=Math.cos(a)*r*.5,z=Math.sin(a)*r*.5;
  if(mode==="rounded"){x=Math.sign(x)*Math.pow(Math.abs(x*2),.45)*.5;z=Math.sign(z)*Math.pow(Math.abs(z*2),.45)*.5}
  if(mode==="trapezoid"&&z<0)x*=.65;
  vertices.push([x,j,z]);
 }
 for(let i=0;i<n;i++){let k=(i+1)%n;faces.push([i,n+i,n+k],[i,n+k,k]);}
 const lo=vertices.length;vertices.push([0,0,0],[0,1,0]);
 for(let i=0;i<n;i++){let k=(i+1)%n;faces.push([lo,i,k],[lo+1,n+k,n+i]);}
 return {vertices,faces};
}
function triangular(){
 return {vertices:[[-.5,0,-.5],[.5,0,-.5],[0,1,-.5],[-.5,0,.5],[.5,0,.5],[0,1,.5]],faces:[[0,2,1],[3,4,5],[0,3,5],[0,5,2],[1,2,5],[1,5,4],[0,1,4],[0,4,3]]};
}
function stair(n=5){
 // Closed staircase solid; polygon along YZ extruded across X.
 let p=[[-.5,0],[.5,0],[.5,1/n]];for(let i=1;i<=n;i++){let z=.5-i/n;p.push([z,i/n]);if(i<n)p.push([z,(i+1)/n]);}
 const vertices=[];for(let x of [-.5,.5])for(let [z,y] of p)vertices.push([x,y,z]);const l=p.length,faces=[];
 for(let i=0;i<l;i++){let j=(i+1)%l;faces.push([i,j,l+j],[i,l+j,l+i]);}
 // triangulate each side from bottom back; monotone staircase fan lies within outline.
 for(let i=1;i<l-1;i++){faces.push([0,i+1,i],[l,l+i,l+i+1]);}
 // remove any degenerate triangles due to collinear staircase points.
 return {vertices,faces:faces.filter(f=>{const [a,b,c]=f.map(i=>vertices[i]);const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-12;})};
}
function convert(raw,meta,sha="local"){
 if(!raw||!Array.isArray(raw.objects))throw Error("Formato fonte inesperado: "+meta.id);
 const p=C.blank(text(raw.name,meta.id));p.area=cap(num(raw.area,Math.max(meta.workspace?.width||2,meta.workspace?.depth||2)),2,1000);
 p.genre=meta.kind==="room"?"simulacao":"aventura";
 p.camera="orbit";
 p.environment={biome:"flat",sky:meta.kind==="room"?"#263648":"#6c9db1",ground:meta.kind==="room"?"#414a54":"#71865d",light:1.2,fog:0};
 Q.apply(p,meta.kind==="room"?5:7);
 const notes={approximated:[],materials:0,custom:0,clips:0,untranslatedRules:0,clamped:0};
 p.source={format:"xodo.studio.rebuild/1",id:meta.id,kind:meta.kind,sha,original:{id:raw.id||meta.id,portal:raw.portal??null,worldRules:raw.worldRules??{},catalogMeta:raw.catalogMeta??meta},sourcePath:(meta.kind==="world"?"mundos/":"comodos/")+meta.id+".json",notes};
 for(let i=0;i<raw.objects.length;i++){
  const o=raw.objects[i],id=text(o.id,meta.id+"_"+i);
  const dims=[o.w,o.h,o.d];if(dims.some(v=>!Number.isFinite(v)||v<=0))throw Error("Dimensão inválida "+id);
  const size=dims.map(v=>cap(v,.02,1000));if(size.some((v,k)=>v!==dims[k]))notes.clamped++;
  const pos=[o.x,o.y,o.z];if(pos.some(v=>!Number.isFinite(v)))throw Error("Posição inválida "+id);
  let shape=o.type,mesh;
  if(shape==="wall"||shape==="rect"||shape==="cube")shape="box";
  else if(shape==="water"||shape==="step")shape="slab";
  else if(shape==="tri"){shape="box";mesh=triangular();}
  else if(shape==="stairs"){shape="box";mesh=stair(cap(Math.round(num(o.steps,5)),2,20));}
  else if(["hexprism","octprism","pentprism","starprism","trapezoid","rounded"].includes(shape)){const t=shape,n={hexprism:6,octprism:8,pentprism:5,starprism:10,trapezoid:4,rounded:16}[t];shape="box";mesh=prism(n,t==="starprism"?"star":t);}
  else if(!supported.has(shape)){notes.approximated.push({id,type:shape});shape="box";}
  if(mesh)notes.custom++;
  let surface=styleFor(o,meta.kind);if(surface.asset)notes.materials++;
  const rule=o.rule??o.behavior;
  let body=["static","dynamic","kinematic"].includes(o.body)?o.body:"static";
  // Do not reinterpret source state machines as Studio Games physics.
  const e=C.entity(id,{name:text(o.name,id),shape,position:pos,size,rotationY:num(o.rot,0),color:/^#[0-9a-f]{6}$/i.test(o.color||"")?o.color:"#8496a0",mass:cap(num(o.mass,1),.01,100000),friction:cap(num(o.friction,.5),0,1),restitution:cap(num(o.restitution,.2),0,1),body,role:o.terrainBase?"environment":o.economy?"item":"component",group:o.groupId?text(o.groupId,""):"",surface,legacy:{id:o.id,type:o.type,dimensions:dims,groupName:o.groupName,patternId:o.patternId,tileSize:o.tileSize,textures:o.textures,rule,economy:o.economy,availability:o.availability,terrainBase:o.terrainBase}});
  if(mesh)e.mesh=mesh;
  if(rule)notes.untranslatedRules++;
  p.entities.push(e);
 }
 // Up to four local lights from actual source light entities; no invented events.
 p.environment.lights=p.entities.filter(e=>e.legacy?.rule?.action==="light"||/luminária|lampada|lâmpada|luz/i.test(e.name)).slice(0,4).map((e,i)=>({id:"light-"+i,name:e.name,position:[e.position[0],e.position[1]+e.size[1],e.position[2]],color:"#ffe6b5",intensity:2,range:6,enabled:true}));
 return C.validate(p);
}
function pack(name,scenes){
 if(!scenes.length||scenes.length>64)throw Error("Limite de cenas");
 const w={schema:"studio.games.workspace/1",name,entry:scenes[0].id,active:scenes[0].id,levels:scenes.map(({id,scene})=>({id,scene})),transitions:[]};
 return W.validate(w);
}
return {convert,pack};
};
const A=converter(require('../src/project.js'),require('../src/quality.js'),require('../src/mesh.js'),require('../src/workspace.js'));
module.exports=A;
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const src=process.argv[2],out=process.argv[3]||'xodo-reconstruido';if(!src)throw Error('Uso: node scripts/rebuild-xodo.cjs /caminho/Studio-XODO saida');fs.mkdirSync(out,{recursive:true});const cat=JSON.parse(fs.readFileSync(path.join(src,'catalogo.json'),'utf8'));const manifest={schema:'xodo.rebuild.manifest/1',source:src,entries:[],errors:[]};for(const kind of ['world','room']){let batch=[],seq=0;const flush=()=>{if(!batch.length)return;const name=kind+'-'+String(++seq).padStart(3,'0')+'.workspace.studio-games.json';fs.writeFileSync(path.join(out,name),JSON.stringify(A.pack('XODÓ '+kind+' '+seq,batch)));for(const e of batch)manifest.entries.push({id:e.id,kind,workspace:name,pieces:e.scene.entities.length,notes:e.scene.source.notes});batch=[];};for(const meta of cat.filter(x=>x.kind===kind)){try{const raw=fs.readFileSync(path.join(src,kind==='world'?'mundos':'comodos',meta.id+'.json'));const hash=crypto.createHash('sha1').update('blob '+raw.length+'\\0'.replace('\\0','\x00')).update(raw).digest('hex');const scene=A.convert(JSON.parse(raw),meta,hash);if(batch.length&&(batch.length>=32||JSON.stringify(batch).length+JSON.stringify(scene).length>750000))flush();batch.push({id:meta.id,scene});}catch(e){manifest.errors.push({id:meta.id,error:String(e.message)});}}flush();}fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));console.log(JSON.stringify({built:manifest.entries.length,errors:manifest.errors},null,2));if(manifest.errors.length)process.exitCode=1;}
