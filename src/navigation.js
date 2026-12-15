(function(root){'use strict';
// Bounded 2D grid A* with conservative clearance and continuous segment checks.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const S=typeof module!=='undefined'?require('./solidity.js'):root.SGSolid;
function clearance(e){const b=S.bounds(e),r=Math.hypot(Math.max(Math.abs(b[0][0]-e.position[0]),Math.abs(b[1][0]-e.position[0])),Math.max(Math.abs(b[0][2]-e.position[2]),Math.abs(b[1][2]-e.position[2])));return Math.max(r,Math.hypot(e.size[0],e.size[2])/2)+.04;}
function obstacles(p,e,pad=clearance(e),ignore=null){
 return p.entities.filter(o=>o.id!==e.id&&o.id!==ignore&&S.solid(o)).map(o=>{const b=S.bounds(o);return [b[0][0]-pad,b[0][2]-pad,b[1][0]+pad,b[1][2]+pad];});
}
function clear(a,b,boxes){for(const [x,z,X,Z] of boxes){let low=0,high=1;for(const [j,min,max] of [[0,x,X],[2,z,Z]]){const v=b[j]-a[j];if(Math.abs(v)<1e-9){if(a[j]<min||a[j]>max){low=2;break;}}else{const t=(min-a[j])/v,u=(max-a[j])/v;low=Math.max(low,Math.min(t,u));high=Math.min(high,Math.max(t,u));if(low>high)break;}}if(low<=high&&low<=1&&high>=0)return false;}return true;}
function plan(p,e,target,radius=.3,accept=()=>true){
 const boxes=obstacles(p,e),start=e.position,margin=clearance(e)+.01,half=p.area/2-margin;
 if(half<=0)return null;
 const inside=q=>Math.abs(q[0])<=half&&Math.abs(q[2])<=half,open=q=>inside(q)&&clear(q,q,boxes);
 if(dist(start,target)<=radius&&accept(start))return [];
 if(accept(target)&&open(target)&&clear(start,target,boxes))return [target.slice()];
 // Coarsen large maps; bounded search, no diagonal corner cutting.
 const n=Math.min(81,Math.max(9,Math.ceil(half*2/.4)+1)),step=2*half/(n-1),point=(i)=>[-half+(i%n)*step,start[1],-half+Math.floor(i/n)*step];
 let first=[],goal=[];for(let i=0;i<n*n;i++){const q=point(i);if(!open(q))continue;if(dist(start,q)<=step*1.6&&clear(start,q,boxes))first.push(i);if((dist(q,target)<=radius&&accept(q))||(accept(target)&&open(target)&&dist(q,target)<=step*1.6&&clear(q,target,boxes)))goal.push(i);}
 if(!first.length||!goal.length)return null;
 const end=new Set(goal),g=new Float64Array(n*n).fill(Infinity),parent=new Int32Array(n*n).fill(-1),seen=new Uint8Array(n*n),queue=[];for(const i of first){g[i]=dist(start,point(i));queue.push(i);}
 const h=i=>Math.max(0,dist(point(i),target)-radius);let found=-1;
 while(queue.length){let best=0;for(let k=1;k<queue.length;k++)if(g[queue[k]]+h(queue[k])<g[queue[best]]+h(queue[best]))best=k;const i=queue.splice(best,1)[0];if(seen[i])continue;seen[i]=1;if(end.has(i)){found=i;break;}const x=i%n,z=Math.floor(i/n),a=point(i);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){if(x+dx<0||x+dx>=n||z+dz<0||z+dz>=n)continue;const j=i+dx+dz*n,b=point(j);if(seen[j]||!open(b)||!clear(a,b,boxes))continue;const cost=g[i]+dist(a,b);if(cost<g[j]){g[j]=cost;parent[j]=i;queue.push(j);}}}
 if(found<0)return null;const route=[];for(let i=found;i>=0;i=parent[i])route.push(point(i));route.reverse();if(dist(route.at(-1),target)>radius&&open(target)&&clear(route.at(-1),target,boxes))route.push(target.slice());
 // Shortcut only if the entire segment is unobstructed.
 const smooth=[];let at=start;for(let i=0;i<route.length;){let j=route.length-1;while(j>i&&!clear(at,route[j],boxes))j--;smooth.push(route[j]);at=route[j];i=j+1;}return smooth;
}
const api={plan,clear,obstacles,dist,clearance};if(typeof module!=='undefined')module.exports=api;else root.SGNav=api;
})(globalThis);
