(function(root){'use strict';
function box(){return {vertices:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.5,1,-.5],[.5,1,-.5],[.5,1,.5],[-.5,1,.5]],faces:[[0,1,2],[0,2,3],[4,7,6],[4,6,5],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]]};}
function subdivide(m){if(m.faces.length*4>8192)throw Error('Limite de subdivisão: 8192 triângulos por peça');const vertices=m.vertices.map(v=>v.slice()),faces=[],edges=new Map();
function mid(a,b){const k=[Math.min(a,b),Math.max(a,b)].join(':');if(!edges.has(k)){if(vertices.length>=4096)throw Error('Limite de 4096 vértices');edges.set(k,vertices.length);vertices.push(vertices[a].map((x,i)=>(x+vertices[b][i])/2));}return edges.get(k);}
for(const [a,b,c] of m.faces){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);faces.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}return {vertices,faces};}
function moveVertex(m,index,v){if(!Number.isInteger(index)||!m.vertices[index]||!Array.isArray(v)||v.length!==3||v.some((x,i)=>!Number.isFinite(x)||x<(i===1?0:-.5)||x>(i===1?1:.5)))throw Error('Vértice fora dos limites locais');const vertices=m.vertices.map((p,i)=>i===index?v.slice():p.slice());return {vertices,faces:m.faces.map(f=>f.slice())};}
// Closed, convex-section stone with tapered caps and seeded irregularity.
// Local coordinates stay within the same normalized box used by collision bounds.
function stone(seed=1,wear=.65){
 if(!Number.isInteger(seed)||seed<0||seed>2147483647||!Number.isFinite(wear)||wear<0||wear>1)throw Error('Parâmetros da pedra inválidos');
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const ring=[[-.5,-.31],[-.31,-.5],[.31,-.5],[.5,-.31],[.5,.31],[.31,.5],[-.31,.5],[-.5,.31]];
 const jitter=ring.map(()=>.90+random()*.10),vertices=[],faces=[];
 const levels=[.03,.17,.48,.83,.97],taper=[.70,.96,1,.96,.72];
 for(let j=0;j<levels.length;j++)for(let i=0;i<8;i++){
  const [x,z]=ring[i],f=taper[j]*(1-wear*(1-jitter[i]))*(1-wear*random()*.055);
  vertices.push([x*f,levels[j]+(random()-.5)*.04*wear,z*f]);
 }
 for(let j=0;j<4;j++)for(let i=0;i<8;i++){const a=j*8+i,b=j*8+(i+1)%8,c=b+8,d=a+8;faces.push([a,d,c],[a,c,b]);}
 const bottom=vertices.length;vertices.push([0,.03,0],[0,.97,0]);
 for(let i=0;i<8;i++){const k=(i+1)%8;faces.push([bottom,i,k],[bottom+1,32+k,32+i]);}
 return {vertices,faces};
}
const api={box,subdivide,moveVertex,stone};if(typeof module!=='undefined')module.exports=api;else root.SGMesh=api;
})(globalThis);
