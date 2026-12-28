"use strict";
/* Independent fixture receiver and reference search; never imported by either CAIN planner. */
const crypto=require("node:crypto");
const hash=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
function accepted(v,ranges){return !ranges.some(r=>v[r[0]]<r[1]||v[r[0]]>r[2])}
function transit(c,src,a){
 for(const r of a.requires)if(!accepted(src,[r]))return null;
 const dst=src.map((v,i)=>{const d=a.delta.find(x=>x[0]===i),s=a.assign.find(x=>x[0]===i);return s?s[1]:d?v+d[1]:v});
 if(dst.some((v,i)=>v<0||v>c.limits[i])||dst.every((v,i)=>v===src[i]))return null;return dst;
}
function inspect(q,alt){
 const c=q.context;if(!Array.isArray(alt?.path)||alt.path.length>c.horizon)return {ok:false,reason:"path"};
 let v=c.initial.slice();const roles=[];
 for(const id of alt.path){const a=c.actions.find(x=>x.id===id);if(!a)return {ok:false,reason:"unknown action"};v=transit(c,v,a);roles.push(a.role);if(!v)return {ok:false,reason:"infeasible transition"}}
 const ok=accepted(v,c.target)&&(!alt.state||JSON.stringify(v)===JSON.stringify(alt.state))&&(!alt.roles||JSON.stringify(roles)===JSON.stringify(alt.roles));
 return {ok,state:v,roles,length:alt.path.length,receipt:hash({request:q,alternative:alt,verifiedState:v,verdict:ok})};
}
function exact(q){
 const c=q.context,queue=[{v:c.initial.slice(),d:0}],seen=new Set([c.initial.join("/")]);let at=0,ops=0;
 while(at<queue.length){
  const x=queue[at++];if(accepted(x.v,c.target))return {reachable:true,optimal:x.d,states:seen.size,oracleOps:ops};
  if(x.d>=c.horizon)continue;
  for(const a of c.actions){ops++;const v=transit(c,x.v,a);if(!v)continue;const k=v.join("/");if(!seen.has(k)){seen.add(k);queue.push({v,d:x.d+1})}}
 }
 return {reachable:false,optimal:null,states:seen.size,oracleOps:ops};
}
function astar(q){
 const c=q.context,k=q.constraints;
 const maxCells=Math.max(1,...c.actions.map(a=>a.delta.length+a.assign.length));
 const byCell=c.limits.map((l,i)=>Math.max(1,...c.actions.map(a=>a.assign.some(z=>z[0]===i)?l:Math.abs(a.delta.find(z=>z[0]===i)?.[1]||0))));
 function heuristic(v){const d=c.target.map(([i,l,h])=>[i,Math.max(l-v[i],v[i]-h,0)]);return Math.max(Math.ceil(d.filter(x=>x[1]>0).length/maxCells),...d.map(([i,z])=>Math.ceil(z/byCell[i])))}
 function distance(v){return c.target.reduce((s,[i,l,h])=>s+Math.max(l-v[i],v[i]-h,0)/(c.limits[i]+1),0)}
 const queue=[{v:c.initial.slice(),path:[],roles:[]}],seen=new Map([[c.initial.join("/"),0]]),hits=new Map();let used=0,expanded=0;
 while(queue.length&&used<k.budget&&hits.size<k.alternatives){
  queue.sort((a,b)=>(a.path.length+heuristic(a.v))-(b.path.length+heuristic(b.v))||distance(a.v)-distance(b.v)||a.path.length-b.path.length);
  const x=queue.shift();expanded++;
  if(accepted(x.v,c.target)){const key=x.roles.join(">"),old=hits.get(key);if(!old||x.path.length<old.path.length)hits.set(key,x);continue}
  if(x.path.length>=c.horizon)continue;
  for(const a of c.actions){
   if(used>=k.budget)break;used++;
   const v=transit(c,x.v,a);if(!v)continue;
   const path=x.path.concat(a.id),roles=x.roles.concat(a.role),key=v.join("/");
   // Same goal-alternative semantics as candidate: accept distinct role signatures before state dedup.
   if(accepted(v,c.target)){const sig=roles.join(">"),old=hits.get(sig);if(!old||path.length<old.path.length)hits.set(sig,{v,path,roles});continue}
   if((seen.get(key)??Infinity)<=path.length)continue;seen.set(key,path.length);queue.push({v,path,roles});
  }
 }
 const alternatives=[...hits.values()].sort((a,b)=>a.path.length-b.path.length).slice(0,k.alternatives).map((x,i)=>({id:"base-"+(i+1),path:x.path,roles:x.roles,state:x.v,cost:x.path.length}));
 return {status:alternatives.length?"proposed":used>=k.budget?"abstain_budget":"abstain_no_verified_plan",used,alternatives,expanded};
}
module.exports={inspect,exact,astar,transit,hash};
