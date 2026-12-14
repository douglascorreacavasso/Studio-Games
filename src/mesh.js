(function(root){'use strict';
function box(){return {vertices:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.5,1,-.5],[.5,1,-.5],[.5,1,.5],[-.5,1,.5]],faces:[[0,1,2],[0,2,3],[4,7,6],[4,6,5],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]]};}
function subdivide(m){if(m.faces.length*4>8192)throw Error('Limite de subdivisão: 8192 triângulos por peça');const vertices=m.vertices.map(v=>v.slice()),faces=[],edges=new Map();
function mid(a,b){const k=[Math.min(a,b),Math.max(a,b)].join(':');if(!edges.has(k)){if(vertices.length>=4096)throw Error('Limite de 4096 vértices');edges.set(k,vertices.length);vertices.push(vertices[a].map((x,i)=>(x+vertices[b][i])/2));}return edges.get(k);}
for(const [a,b,c] of m.faces){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);faces.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}return {vertices,faces};}
function moveVertex(m,index,v){if(!Number.isInteger(index)||!m.vertices[index]||!Array.isArray(v)||v.length!==3||v.some((x,i)=>!Number.isFinite(x)||x<(i===1?0:-.5)||x>(i===1?1:.5)))throw Error('Vértice fora dos limites locais');const vertices=m.vertices.map((p,i)=>i===index?v.slice():p.slice());return {vertices,faces:m.faces.map(f=>f.slice())};}
const api={box,subdivide,moveVertex};if(typeof module!=='undefined')module.exports=api;else root.SGMesh=api;
})(globalThis);
