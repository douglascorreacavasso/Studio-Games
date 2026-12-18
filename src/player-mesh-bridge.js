(function(root){'use strict';
const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
const S=typeof module!=='undefined'?require('./solidity.js'):root.SGSolid;
const Geo=typeof module!=='undefined'?require('./geometry.js'):root.SGGeometry;
const clone=C.clone;
const version='studio.player.mesh/1';
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function readPlayer(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!raw.mesh)throw Error('Selecione a malha JSON exportada pelo PLAYER');
 const {v,f}=raw.mesh;if(!Array.isArray(v)||v.length<3||v.length>4096||v.some(x=>!vec(x)||x.some(n=>Math.abs(n)>10000))||!Array.isArray(f)||!f.length||f.length>8192||f.some(x=>!Array.isArray(x)||x.length!==3||new Set(x).size!==3||x.some(i=>!Number.isInteger(i)||i<0||i>=v.length)))throw Error('Malha fora dos limites Studio: 4096 vértices / 8192 faces');
 if(raw.profile!==undefined&&(!Number.isInteger(raw.profile)||raw.profile<1||raw.profile>10))throw Error('Perfil N1–N10 inválido');
 const mats=raw.materials??{recipes:[],faces:f.map(()=>-1)};
 if(!mats||!Array.isArray(mats.recipes)||mats.recipes.length>64||mats.recipes.some(r=>!r||![1,2].includes(r.schema)||typeof r.kind!=='string'||!Number.isInteger(r.level)||r.level<1||r.level>10)||!Array.isArray(mats.faces)||mats.faces.length!==f.length||mats.faces.some(i=>!Number.isInteger(i)||i<-1||i>=mats.recipes.length))throw Error('Receitas ou atribuições por face inválidas');
 if(JSON.stringify(raw).length>8e6)throw Error('Malha excede 8 MB JSON');
 return {v,f,mats};
}
function toStudio(raw,id){
 const {v,f,mats}=readPlayer(raw),lo=[0,1,2].map(k=>Math.min(...v.map(p=>p[k]))),hi=[0,1,2].map(k=>Math.max(...v.map(p=>p[k]))),scale=Math.max(...hi.map((n,k)=>n-lo[k]));
 if(scale<.02||scale>1000)throw Error('Escala fora dos limites Studio (.02–1000)');
 const origin=[(hi[0]+lo[0])/2,lo[1],(hi[2]+lo[2])/2];
 const mesh={vertices:v.map(p=>p.map((n,k)=>Math.max(k===1?0:-.5,Math.min(k===1?1:.5,(n-origin[k])/scale)))),faces:clone(f)};
 if(!S.closedSolid(mesh).valid)throw Error('A malha deve ser sólida e fechada para importar neste modo.');
 const color=/^#[0-9a-f]{6}$/i.test(mats.recipes[0]?.color)?mats.recipes[0].color:'#5fbacb';
 const e=C.entity(id,{name:'Malha PLAYER '+(raw.profile?'N'+raw.profile:''),mesh,size:[scale,scale,scale],color,playerExchange:{schema:version,original:clone(raw),origin,scale,imported:clone(mesh)}});
 return e;
}
function toPlayer(e,profile=5){
 if(!e||e.rig)throw Error('Selecione uma peça sem esqueleto; skin não é convertida nesta ponte');
 if(!Number.isInteger(profile)||profile<1||profile>10)throw Error('Perfil inválido');
 const mesh=e.mesh||Geo.build(e.shape);
 if(!S.closedSolid(mesh).valid)throw Error('Exporte somente malhas fechadas válidas');
 const side=e.playerExchange;
 if(side?.schema===version){
  const {mats}=readPlayer(side.original);
  if(!same(mesh.faces,side.imported.faces))throw Error('Topologia alterada: não exportamos receitas com atribuições ambíguas. Exporte como peça nova sem receitas.');
  if(!vec(side.origin)||!Number.isFinite(side.scale)||side.scale<=0)throw Error('Transformação PLAYER inválida');
  if(same(mesh.vertices,side.imported.vertices))return clone(side.original);
  const out=clone(side.original);out.mesh.v=mesh.vertices.map(p=>p.map((n,k)=>n*side.scale+side.origin[k]));out.mesh.f=clone(mesh.faces);out.materials=clone(mats);return out;
 }
 // Bake entity local dimensions but keep object position/rotation as metadata, not vertex transforms.
 const out={schema:version,mesh:{v:mesh.vertices.map(p=>p.map((n,k)=>n*e.size[k])),f:clone(mesh.faces)},kind:'importada',profile,materials:{recipes:[],faces:mesh.faces.map(()=>-1)},studioSource:{entityId:e.id,name:e.name,position:clone(e.position),rotationY:e.rotationY,size:clone(e.size),surface:e.surface?clone(e.surface):null,faceSlots:mesh.faceSlots?clone(mesh.faceSlots):null,notice:'IDs de mapas Studio não são receitas PLAYER; não convertidos.'}};
 readPlayer(out);return out;
}
const api={version,readPlayer,toStudio,toPlayer};if(typeof module!=='undefined')module.exports=api;else root.SGPlayerMeshBridge=api;
})(globalThis);
