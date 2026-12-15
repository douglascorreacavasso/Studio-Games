(function(root){'use strict';
const C=typeof module!=='undefined'?require('./project.js'):root.SGCore,W=typeof module!=='undefined'?require('./workspace.js'):root.SGWorkspace,R=typeof module!=='undefined'?require('./runtime.js'):root.SGRuntime,M=typeof module!=='undefined'?require('./minigames.js'):root.SGMini;
function inside(s,t){const a=s.runtime.p.actors.find(a=>a.kind==='player'),e=s.runtime.p.entities.find(e=>e.id===a?.id);return !!e&&Math.hypot(...e.position.map((v,i)=>v-t.position[i]))<=t.radius;}
function enter(s,id){const level=s.workspace.levels.find(l=>l.id===id);if(!level)throw Error('Nível inexistente');const runtime=R.create(level.scene),challenge=M.create(runtime.p);s.level=id;s.runtime=runtime;s.challenge=challenge;s.rules=(s.workspace.transitions||[]).filter(t=>t.from===id);s.armed=new Set(s.rules.filter(t=>t.kind==='portal'&&!inside(s,t)).map(t=>t.id));}
function create(w,start='active'){W.validate(w);if(!['active','entry'].includes(start))throw Error('Modo inicial inválido');const s={workspace:C.clone(w),level:null,runtime:null,rules:[],armed:new Set(),transitions:[],blockedTransitions:new Set(),get p(){return this.runtime.p;},get events(){return this.runtime.events;}};enter(s,s.workspace[start]);return s;}
function step(s,dt,input={}){
 if(s.challenge&&s.challenge.status!=='playing')return s;
 R.step(s.runtime,dt,input);M.step(s.challenge,s.runtime);
 let next=null;
 for(const t of s.rules){if(s.blockedTransitions.has(t.id))continue;
  if(t.kind==='timer'&&s.runtime.t+1e-9>=t.seconds){if(!next)next=t;}
  if(t.kind==='portal'){
   if(!inside(s,t))s.armed.add(t.id);
   else if(s.armed.has(t.id)&&s.runtime.t>=.25){if(!next)next=t;}
  }
 }
 if(next){const event={id:next.id,from:s.level,to:next.to,kind:next.kind,seconds:s.runtime.t};try{enter(s,next.to);s.transitions.push(event);if(s.transitions.length>200)s.transitions.shift();}catch(err){s.blockedTransitions.add(next.id);s.runtime.diagnostics.push({t:s.runtime.t,id:next.id,code:'LEVEL_TRANSITION_REJECTED',from:s.level,to:next.to,message:err.message});if(s.runtime.diagnostics.length>200)s.runtime.diagnostics.shift();}}
 return s;
}
const api={create,step};if(typeof module!=='undefined')module.exports=api;else root.SGGame=api;
})(globalThis);
