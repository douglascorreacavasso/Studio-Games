(function(root){'use strict';
// Shared solid geometry checks. Contact is permitted; penetration is not.
// Triangle tests use floating-point tolerances, not exact arithmetic.
const EPS=1e-8,sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a);
const solid=e=>!e.collectedBy&&(e.collision==='solid'||(e.collision!=='decoration'&&e.role!=='environment'));
function boxOf(v){return [[0,1,2].map(i=>Math.min(...v.map(p=>p[i]))),[0,1,2].map(i=>Math.max(...v.map(p=>p[i])))];}
function bounds(e){const a=e.rotationY*Math.PI/180,c=Math.cos(a),s=Math.sin(a),[w,h,d]=e.size;if(e.mesh){const H=typeof module!=='undefined'?require('./rig.js'):root.SGRig,vs=e.rig?H.deform(e.mesh,e.rig,e.size):e.mesh.vertices.map(v=>v.map((x,i)=>x*e.size[i]));return boxOf(vs.map(([x,y,z])=>[e.position[0]+c*x+s*z,e.position[1]+y,e.position[2]-s*x+c*z]));}const rx=(Math.abs(c)*w+Math.abs(s)*d)/2,rz=(Math.abs(s)*w+Math.abs(c)*d)/2;return [[e.position[0]-rx,e.position[1],e.position[2]-rz],[e.position[0]+rx,e.position[1]+h,e.position[2]+rz]];}
function volume(a,b){const d=a[0].map((v,i)=>Math.min(a[1][i],b[1][i])-Math.max(v,b[0][i]));return d.every(v=>v>EPS)?d.reduce((s,v)=>s*v,1):0;}
function overlap(a,b){return volume(a,b)>0;}
// Swept AABB on pure translations: open intervals allow tangential contact.
function swept(a,b,delta){let enter=0,exit=1;for(let i=0;i<3;i++){const v=delta[i],low=b[0][i]-a[1][i]+EPS,high=b[1][i]-a[0][i]-EPS;if(low>=high)return false;if(Math.abs(v)<EPS){if(!(low<0&&0<high))return false;continue;}const t=low/v,u=high/v;enter=Math.max(enter,Math.min(t,u));exit=Math.min(exit,Math.max(t,u));if(enter>=exit)return false;}return enter<exit&&enter<1&&exit>0;}
function translationBlocked(a,b,delta){const end=a.map(p=>p.map((x,i)=>x+delta[i])),initial=volume(a,b);if(initial>0){ // Existing overlaps may only separate; never tunnel through the obstruction.
 const times=[0,1];for(let i=0;i<3;i++)if(Math.abs(delta[i])>EPS)for(const x of a.map(v=>v[i]))for(const y of b.map(v=>v[i])){const t=(y-x)/delta[i];if(t>0&&t<1)times.push(t);}times.sort((x,y)=>x-y);
 let previous=a[0].map((v,i)=>Math.min(a[1][i],b[1][i])-Math.max(v,b[0][i]));for(const t of times.slice(1)){const d=a[0].map((v,i)=>Math.min(a[1][i]+delta[i]*t,b[1][i])-Math.max(v+delta[i]*t,b[0][i]));if(d.some(x=>x<=EPS))return false;if(d.some((x,i)=>x>previous[i]+EPS))return true;previous=d;}return volume(end,b)>initial+EPS;
 }return swept(a,b,delta);}
function axisArea(poly){let sum=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];sum+=a[0]*b[1]-a[1]*b[0];}return sum/2;}
function coplanarArea(a,b,n){const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),p=a.map(v=>v.filter((_,i)=>i!==axis)),q=b.map(v=>v.filter((_,i)=>i!==axis)),sign=axisArea(q)>=0?1:-1;let poly=p;
 for(let i=0;i<3&&poly.length;i++){const u=q[i],v=q[(i+1)%3],side=x=>sign*((v[0]-u[0])*(x[1]-u[1])-(v[1]-u[1])*(x[0]-u[0])),out=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],sa=side(a),sb=side(b);if(sa>=0)out.push(a);if((sa<0)!==(sb<0)){const t=sa/(sa-sb);out.push(a.map((x,k)=>x+(b[k]-x)*t));}}poly=out;}return Math.abs(axisArea(poly));}
function within(p,t,n){for(let i=0;i<3;i++)if(dot(cross(sub(t[(i+1)%3],t[i]),sub(p,t[i])),n)<-EPS)return false;return true;}
function crosses(a,b){let na=cross(sub(a[1],a[0]),sub(a[2],a[0])),nb=cross(sub(b[1],b[0]),sub(b[2],b[0])),la=length(na),lb=length(nb);if(la<1e-12||lb<1e-12)return true;na=na.map(x=>x/la);nb=nb.map(x=>x/lb);const da=a.map(p=>dot(sub(p,b[0]),nb)),db=b.map(p=>dot(sub(p,a[0]),na));if(da.every(x=>x>EPS)||da.every(x=>x<-EPS)||db.every(x=>x>EPS)||db.every(x=>x<-EPS))return false;
 if(da.every(x=>Math.abs(x)<=EPS)&&db.every(x=>Math.abs(x)<=EPS))return coplanarArea(a,b,na)>1e-10;
 const edge=(p,d,t,n)=>{for(let i=0;i<3;i++){const j=(i+1)%3;if(d[i]*d[j]>=-EPS*EPS)continue;const k=d[i]/(d[i]-d[j]),v=p[i].map((x,l)=>x+(p[j][l]-x)*k);if(within(v,t,n))return true;}return false;};return edge(a,da,b,nb)||edge(b,db,a,na);
}
// Spatial broad phase; shared topology permits adjacent edge/vertex contact.
function intersections(mesh,vertices=mesh.vertices,limit=1){
 const records=mesh.faces.map((f,i)=>{const v=f.map(j=>vertices[j]);return {i,f,v,b:boxOf(v)};}).sort((a,b)=>a.b[0][0]-b.b[0][0]),hits=[];let active=[];
 for(const r of records){active=active.filter(a=>a.b[1][0]>=r.b[0][0]-EPS);for(const a of active){if([1,2].some(i=>a.b[1][i]<r.b[0][i]-EPS||r.b[1][i]<a.b[0][i]-EPS))continue;if(a.f.filter(i=>r.f.includes(i)).length===3){hits.push([a.i,r.i]);if(hits.length>=limit)return hits;continue;}if(crosses(a.v,r.v)){hits.push([a.i,r.i]);if(hits.length>=limit)return hits;}}active.push(r);}return hits;
}
function inspect(mesh,vertices=mesh.vertices){const edges=new Map(),adj=vertices.map(()=>[]);let degenerate=0;for(const f of mesh.faces){const [a,b,c]=f.map(i=>vertices[i]);if(length(cross(sub(b,a),sub(c,a)))<1e-10)degenerate++;for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');const e=edges.get(key)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);adj[a].push(b);adj[b].push(a);}}
 let components=0,seen=new Set();for(let i=0;i<adj.length;i++){if(seen.has(i)||!adj[i].length)continue;components++;const queue=[i];seen.add(i);for(let k=0;k<queue.length;k++)for(const j of adj[queue[k]])if(!seen.has(j)){seen.add(j);queue.push(j);}}
 return {components,degenerate,open:[...edges.values()].filter(e=>e[0]===1).length,nonManifold:[...edges.values()].filter(e=>e[0]>2).length,orientation:[...edges.values()].filter(e=>e[0]===2&&e[1]!==0).length,crossing:intersections(mesh,vertices,1),nested:nestedShells(mesh,vertices)};
}
// Distinct closed shells may be disjoint, but a shell completely inside another is not a
// valid independent solid. Use parity rays only after a cheap component/bounds filter.
function nestedShells(mesh,vertices=mesh.vertices){
 const parent=vertices.map((_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 for(const [a,b,c] of mesh.faces){parent[find(b)]=find(a);parent[find(c)]=find(a);}
 const comps=new Map();for(const f of mesh.faces){const k=find(f[0]);if(!comps.has(k))comps.set(k,{faces:[],indices:new Set(),edges:new Map()});const c=comps.get(k);c.faces.push(f);for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join(':');c.indices.add(a);c.edges.set(k,(c.edges.get(k)||0)+1);}}
 if(comps.size<2)return false;const groups=[...comps.values()].map(c=>({...c,box:boxOf([...c.indices].map(i=>vertices[i])),closed:[...c.edges.values()].every(n=>n===2)}));
 function inside(point,group){const dir=[1,.3713907,.713219],hits=[];for(const f of group.faces){const [a,b,c]=f.map(i=>vertices[i]),ab=sub(b,a),ac=sub(c,a),h=cross(dir,ac),det=dot(ab,h);if(Math.abs(det)<EPS)continue;const s=sub(point,a),u=dot(s,h)/det,q=cross(s,ab),v=dot(dir,q)/det,t=dot(ac,q)/det;if(u>=-EPS&&v>=-EPS&&u+v<=1+EPS&&t>EPS)hits.push(t);}hits.sort((a,b)=>a-b);return hits.filter((t,i)=>!i||t-hits[i-1]>EPS).length%2===1;}
 for(const a of groups)for(const b of groups){if(a===b||!a.closed||!b.closed||!a.box[0].every((v,i)=>v>b.box[0][i]+EPS&&a.box[1][i]<b.box[1][i]-EPS))continue;if(inside(vertices[a.indices.values().next().value],b))return true;}return false;
}
function validSurface(mesh,vertices=mesh.vertices){return mesh.faces.every(f=>{const [a,b,c]=f.map(i=>vertices[i]);return length(cross(sub(b,a),sub(c,a)))>=1e-10;})&&intersections(mesh,vertices,1).length===0&&!nestedShells(mesh,vertices);}
function audit(p){const issues=[];const es=p.entities.filter(solid),boxes=es.map(bounds);for(let i=0;i<es.length;i++){const e=es[i];if(e.mesh){const H=typeof module!=='undefined'?require('./rig.js'):root.SGRig,info=inspect(e.mesh,e.rig?H.deform(e.mesh,e.rig,e.size):e.mesh.vertices);if(info.crossing.length||info.nested||info.degenerate||info.open||info.nonManifold||info.orientation||info.components!==1)issues.push({id:e.id,type:'mesh',...info});}for(let j=0;j<i;j++)if(overlap(boxes[i],boxes[j]))issues.push({id:e.id,other:es[j].id,type:'bounds'});}return issues;}
// Check edits atomically; legacy intersections are reported, not silently destroyed.
const geom=e=>JSON.stringify([e.position,e.size,e.rotationY,e.shape,e.mesh,e.rig?.pose,e.rig?.weights,e.rig?.fit,e.collision,e.role]);
function validateEdit(before,after){
 const old=new Map(before.entities.map(e=>[e.id,e])),changed=new Set(after.entities.filter(e=>!old.has(e.id)||geom(e)!==geom(old.get(e.id))).map(e=>e.id));
 if(!changed.size)return after;const H=typeof module!=='undefined'?require('./rig.js'):root.SGRig;
 const es=after.entities.filter(solid),boxes=new Map(es.map(e=>[e.id,bounds(e)])),previous=new Map();
 function prior(e){if(!e||!solid(e))return null;if(!previous.has(e.id))previous.set(e.id,bounds(e));return previous.get(e.id);}
 for(const e of es){if(!changed.has(e.id))continue;const o=old.get(e.id);
 if(e.mesh&&(!o||JSON.stringify([e.mesh,e.rig?.pose,e.rig?.weights,e.rig?.fit,e.size])!==JSON.stringify([o.mesh,o.rig?.pose,o.rig?.weights,o.rig?.fit,o.size]))){const v=e.rig?H.deform(e.mesh,e.rig,e.size):e.mesh.vertices;if(!validSurface(e.mesh,v)||e.rig&&!validSurface(e.mesh))throw Error('Superfícies se atravessam ou são degeneradas: '+e.name);if(e.rig&&v.some(q=>q[1]<-1e-7))throw Error('Pose atravessa a base local: '+e.name);}
 const a=boxes.get(e.id),a0=prior(o);
 for(const b of es){if(b===e)continue;const b1=boxes.get(b.id),ob=old.get(b.id),b0=prior(ob),prev=a0&&b0?volume(a0,b0):0,now=volume(a,b1);
 if(now>prev+EPS)throw Error('Colisão sólida: '+e.name+' × '+b.name+' (contato permitido; penetração bloqueada)');
 if(a0&&b0&&o&&ob&&e.rotationY===o.rotationY&&b.rotationY===ob.rotationY&&JSON.stringify(e.size)===JSON.stringify(o.size)&&JSON.stringify(b.size)===JSON.stringify(ob.size)&&JSON.stringify(e.mesh)===JSON.stringify(o.mesh)&&JSON.stringify(b.mesh)===JSON.stringify(ob.mesh)&&JSON.stringify(e.rig?.pose)===JSON.stringify(o.rig?.pose)&&JSON.stringify(b.rig?.pose)===JSON.stringify(ob.rig?.pose)){const delta=e.position.map((v,i)=>v-o.position[i]-(b.position[i]-ob.position[i]));if(delta.some(v=>Math.abs(v)>EPS)&&translationBlocked(a0,b0,delta))throw Error('Trajetória bloqueada: '+e.name+' × '+b.name);}
 }}
 return after;
}
const api={solid,bounds,volume,overlap,swept,translationBlocked,crosses,intersections,nestedShells,inspect,validSurface,audit,validateEdit};if(typeof module!=='undefined')module.exports=api;else root.SGSolid=api;
})(globalThis);
