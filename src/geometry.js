(function(root){'use strict';
// One normalized primitive contract. The visual LOD changes tessellation only;
// curved physical colliders remain explicitly conservative until a shape solver.
const cache=new Map();
function build(shape,segments=20,rows=12){
 if(!['box','slab','ramp','sphere','cylinder','cone'].includes(shape))throw Error('Primitiva inválida');
 if(!Number.isInteger(segments)||segments<4||segments>48||!Number.isInteger(rows)||rows<2||rows>28)throw Error('Resolução de primitiva inválida');
 if(['box','slab','ramp'].includes(shape)){segments=4;rows=2;}else if(shape!=='sphere')rows=2;
 const key=[shape,segments,rows].join(':');if(cache.has(key))return cache.get(key);
 let vertices=[],faces=[];
 if(['box','slab','ramp'].includes(shape)){
  vertices=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.5,1,-.5],[.5,1,-.5],[.5,1,.5],[-.5,1,.5]];
  faces=[[0,1,2],[0,2,3],[4,7,6],[4,6,5],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]];
  if(shape==='ramp'){vertices=vertices.slice(0,6);faces=[[0,1,2],[0,2,3],[0,4,5],[0,5,1],[1,5,2],[2,5,4],[2,4,3],[3,4,0]];}
 }else{
  const ring=(height,radius)=>{const start=vertices.length;for(let j=0;j<segments;j++){const a=j/segments*2*Math.PI;vertices.push([Math.cos(a)*radius,height,Math.sin(a)*radius]);}return start;};
  const connect=(lower,upper)=>{for(let j=0;j<segments;j++){const k=(j+1)%segments;faces.push([lower+j,upper+j,upper+k],[lower+j,upper+k,lower+k]);}};
  const cap=(center,start,upper)=>{for(let j=0;j<segments;j++){const k=(j+1)%segments;faces.push(upper?[center,start+k,start+j]:[center,start+j,start+k]);}};
  if(shape==='sphere'){
   vertices.push([0,0,0]);let previous=null;for(let i=1;i<rows;i++){const a=i*Math.PI/rows,start=ring((1-Math.cos(a))/2,Math.sin(a)/2);if(previous===null)cap(0,start,false);else connect(previous,start);previous=start;}
   const top=vertices.length;vertices.push([0,1,0]);cap(top,previous,true);
  }else{
   const lower=ring(0,.5);let upper=null;if(shape==='cylinder'){upper=ring(1,.5);connect(lower,upper);}
   const bottom=vertices.length;vertices.push([0,0,0]);cap(bottom,lower,false);const top=vertices.length;vertices.push([0,1,0]);cap(top,upper===null?lower:upper,true);
  }
 }
 const result=Object.freeze({vertices:Object.freeze(vertices.map(Object.freeze)),faces:Object.freeze(faces.map(Object.freeze))});
 if(cache.size>=256)cache.clear();cache.set(key,result);return result;
}
function localVertices(e,segments=20,rows=12){
 if(e.rig){const H=typeof module!=='undefined'?require('./rig.js'):root.SGRig;return H.deform(e.mesh,e.rig,e.size);}
 const m=e.mesh||build(e.shape,segments,rows);return m.vertices.map(v=>v.map((x,i)=>x*e.size[i]));
}
function worldVertices(e,vertices=localVertices(e),position=e.position){const a=e.rotationY*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return vertices.map(([x,y,z])=>[position[0]+c*x+s*z,position[1]+y,position[2]-s*x+c*z]);}
// Same transform as worldVertices, without allocating an array per vertex.
function worldBounds(e,vertices=localVertices(e)){
 const a=e.rotationY*Math.PI/180,c=Math.cos(a),s=Math.sin(a),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const [x,y,z] of vertices){const u=e.position[0]+c*x+s*z,v=e.position[1]+y,w=e.position[2]-s*x+c*z;lo[0]=Math.min(lo[0],u);lo[1]=Math.min(lo[1],v);lo[2]=Math.min(lo[2],w);hi[0]=Math.max(hi[0],u);hi[1]=Math.max(hi[1],v);hi[2]=Math.max(hi[2],w);}
 return [lo,hi];
}
const api={build,localVertices,worldVertices,worldBounds};if(typeof module!=='undefined')module.exports=api;else root.SGGeometry=api;
})(globalThis);
