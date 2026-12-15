(function(root){'use strict';
const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
const axes=['X','Y','Z'];
function move(p,id,axis,delta){
 if(!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(delta))throw Error('Deslocamento inválido');
 const q=C.clone(p),e=q.entities.find(e=>e.id===id);if(!e)throw Error('Entidade inexistente');
 const ids=new Set(q.entities.filter(o=>o.id===id||(e.group&&o.group===e.group)).map(o=>o.id));
 const shift=v=>{v[axis]+=delta;};
 for(const o of q.entities)if(ids.has(o.id))shift(o.position);
 for(const a of q.actors)if(ids.has(a.id)){shift(a.home);a.route.forEach(shift);}
 for(const c of q.clips)if(ids.has(c.target))c.keys.forEach(k=>shift(k.position));
 C.validate(q);(typeof module!=='undefined'?require('./solidity.js'):root.SGSolid).validateEdit(p,q);return q;
}
function handles(project,e,cam,W,H){
 const center=[e.position[0],e.position[1]+e.size[1]/2,e.position[2]],a=cam.project(center);
 if(a[2]<=.1||a[2]>=cam.far)return [];
 const length= Math.max(.01,85*a[2]/(H*.5*cam.focal));
 return axes.map((name,axis)=>{const end=center.slice();end[axis]+=length;const b=cam.project(end);return {axis,name,a,b,length,pixels:Math.hypot(b[0]-a[0],b[1]-a[1])};}).filter(h=>h.b[2]>.1&&h.pixels>=12);
}
function hit(handles,x,y,tolerance=12){
 let best=null,score=tolerance;
 for(const h of handles){const dx=h.b[0]-h.a[0],dy=h.b[1]-h.a[1],t=((x-h.a[0])*dx+(y-h.a[1])*dy)/(dx*dx+dy*dy);if(t<.22||t>1.25)continue;const d=Math.hypot(x-h.a[0]-dx*Math.min(1,t),y-h.a[1]-dy*Math.min(1,t));if(d<score){score=d;best=h;}}
 return best;
}
function dragDelta(h,dx,dy,snap=0){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(snap)||snap<0||h.pixels<12)throw Error('Arraste inválido');
 const amount=(dx*(h.b[0]-h.a[0])+dy*(h.b[1]-h.a[1]))/(h.pixels*h.pixels)*h.length;
 return snap?Math.round(amount/snap)*snap:amount;
}
const api={move,handles,hit,dragDelta};if(typeof module!=='undefined')module.exports=api;else root.SGTransform=api;
})(globalThis);
