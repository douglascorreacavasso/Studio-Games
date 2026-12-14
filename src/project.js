(function(root){'use strict';
const clone=o=>JSON.parse(JSON.stringify(o)), finite=Number.isFinite, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const types=['box','sphere','cylinder','cone','ramp','slab'], roles=['component','item','character','npc','environment'];
const genres=['sci-fi','aventura','rpg','fps','corrida','plataforma','estrategia','simulacao','sobrevivencia','puzzle'];
const renderStyles=['flat','arcade','painted','realistic'],renderQualities=['low','medium','high','ultra','cinema'],materials=['auto','solid','stone','wood','metal','fabric','ground'];
const textureCatalog=Object.freeze({Bricks063:'Parede de pedra',Bricks099:'Alvenaria medieval',Planks011:'Tábuas com pregos',PaintedMetal015:'Metal pintado oxidado',PaintedMetal006:'Metal verde oxidado',Fabric001:'Tecido',Ground037:'Solo com musgo',Rock030:'Rocha'});
const states=['idle','patrol','follow','return','wait'], events=['near','far','timer','arrived','always'];
const fail=m=>{throw Error(m)}, number=(v,a,b)=>finite(v)&&v>=a&&v<=b, vec=(v,a=-10000,b=10000)=>Array.isArray(v)&&v.length===3&&v.every(x=>number(x,a,b)), str=(v,n=100)=>typeof v==='string'&&v.length>0&&v.length<=n, color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
function entity(id,extra={}){return {id,name:id,shape:'box',role:'component',position:[0,0,0],size:[1,1,1],rotationY:0,color:'#5fbacb',mass:1,friction:.5,restitution:.2,body:'static',group:'',...extra}}
function blank(name='Novo projeto'){return {schema:'studio.games/1',name,area:60,genre:'sci-fi',camera:'orbit',gravity:[0,-9.81,0],environment:{biome:'flat',sky:'#243e52',ground:'#597958',light:1,fog:.15},entities:[],actors:[],clips:[],source:null}}
function validate(p){
 if(!p||p.schema!=='studio.games/1'||!str(p.name)||!number(p.area,2,1000)||!genres.includes(p.genre)||!['orbit','first','third','top'].includes(p.camera)||!vec(p.gravity,-100,100))fail('Projeto inválido');
 let env=p.environment;if(!env||!['flat','valley','desert','snow'].includes(env.biome)||!color(env.sky)||!color(env.ground)||!number(env.light,0,2)||!number(env.fog,0,1))fail('Ambiente inválido');
 if(p.render!==undefined&&(!p.render||!renderStyles.includes(p.render.style)||!renderQualities.includes(p.render.quality)))fail('Perfil gráfico inválido');
 if(!Array.isArray(p.entities)||p.entities.length>2000)fail('Limite de entidades: 2000');
 let ids=new Set();for(let e of p.entities){if(!e||!str(e.id)||ids.has(e.id)||!str(e.name)||!types.includes(e.shape)||!roles.includes(e.role)||!vec(e.position)||!vec(e.size,.02,1000)||!number(e.rotationY,-36000,36000)||!color(e.color)||!number(e.mass,.01,100000)||!number(e.friction,0,1)||!number(e.restitution,0,1)||!['static','dynamic','kinematic'].includes(e.body)||typeof e.group!=='string'||e.group.length>100)fail('Entidade inválida: '+e?.id);if(e.surface!==undefined&&(!e.surface||!materials.includes(e.surface.kind)||!number(e.surface.roughness,0,1)||!number(e.surface.metallic,0,1)||!number(e.surface.scale,.1,100)))fail('Material inválido: '+e.id);if(e.surface?.asset!==undefined&&!(typeof e.surface.asset==='string'&&(Object.hasOwn(textureCatalog,e.surface.asset)||/^Custom[A-Za-z0-9]{1,30}$/.test(e.surface.asset))))fail('Textura desconhecida: '+e.id);ids.add(e.id)}
 if(!Array.isArray(p.actors)||p.actors.length>50)fail('Limite de 50 atores');
 let actorIds=new Set();if(p.actors.filter(a=>a?.kind==='player').length>1)fail('Apenas um jogador controlável por projeto');for(let a of p.actors){if(!a||actorIds.has(a.id)||!ids.has(a.id)||!['player','npc'].includes(a.kind)||!number(a.speed,.01,20)||!states.includes(a.initial)||!vec(a.home)||!Array.isArray(a.route)||a.route.length<1||a.route.length>50||a.route.some(v=>!vec(v))||!Array.isArray(a.rules)||a.rules.length>100||a.rules.some(r=>!r||!states.includes(r.from)||!events.includes(r.event)||!number(r.value,0,1000)||!states.includes(r.to)))fail('Ator inválido');if(p.entities.find(e=>e.id===a.id).body!=='kinematic')fail('Ator deve ser cinemático');actorIds.add(a.id)}
 if(!Array.isArray(p.clips)||p.clips.length>100)fail('Clipes inválidos');let targets=new Set(),clipIds=new Set();for(let c of p.clips){if(!c||!str(c.id)||clipIds.has(c.id)||!ids.has(c.target)||actorIds.has(c.target)||targets.has(c.target)||!number(c.duration,.1,3600)||!number(c.pause,0,120)||!Array.isArray(c.keys)||c.keys.length<2||c.keys.length>200||c.keys[0].t!==0||c.keys[c.keys.length-1].t!==c.duration||c.keys.some((k,i)=>!k||!number(k.t,0,c.duration)||(i&&k.t<=c.keys[i-1].t)||!vec(k.position)||!number(k.rotationY,-36000,36000)))fail('Clipe inválido ou alvo em conflito');if(p.entities.find(e=>e.id===c.target).body!=='kinematic')fail('Clipe requer corpo cinemático');targets.add(c.target);clipIds.add(c.id)}
 for(let c of p.clips){let e=p.entities.find(e=>e.id===c.target);if(e.group){let members=p.entities.filter(o=>o.group===e.group&&o.id!==e.id);if(members.some(o=>actorIds.has(o.id)||targets.has(o.id)||o.body==='dynamic'))fail('Conflito de controlador dentro do grupo')}}
 if(p.prefabs!==undefined){
  if(!Array.isArray(p.prefabs)||p.prefabs.length>100)fail('Limite de 100 modelos reutilizáveis');
  let prefabIds=new Set();
  for(const f of p.prefabs){
   if(!f||!str(f.id)||prefabIds.has(f.id)||!str(f.name)||!Array.isArray(f.entities)||!f.entities.length||f.entities.length>200)fail('Modelo reutilizável inválido');
   prefabIds.add(f.id);validate({...blank(),entities:f.entities,actors:f.actors,clips:f.clips});
  }
 }
 return p
}
function capturePrefab(p,entityId,prefabId,name){
 validate(p);const anchor=p.entities.find(e=>e.id===entityId);if(!anchor)fail('Selecione uma entidade');
 const entities=p.entities.filter(e=>e.id===entityId||(anchor.group&&e.group===anchor.group)),ids=new Set(entities.map(e=>e.id));
 const offset=v=>v.map((x,i)=>x-anchor.position[i]);
 const f={id:prefabId,name,entities:entities.map(e=>({...clone(e),position:offset(e.position)})),actors:p.actors.filter(a=>ids.has(a.id)).map(a=>({...clone(a),home:offset(a.home),route:a.route.map(offset)})),clips:p.clips.filter(c=>ids.has(c.target)).map(c=>({...clone(c),keys:c.keys.map(k=>({...clone(k),position:offset(k.position)}))}))};
 const q=clone(p);q.prefabs=[...(q.prefabs||[]),f];validate(q);return f
}
function instantiatePrefab(p,prefabId,prefix,position){
 validate(p);if(!str(prefix,80)||!vec(position))fail('Posição ou identificador de instância inválido');
 const f=p.prefabs?.find(x=>x.id===prefabId);if(!f)fail('Modelo não encontrado');
 const q=clone(p),map=new Map(f.entities.map((e,i)=>[e.id,prefix+'-e'+i])),groups=new Map(),translate=v=>v.map((x,i)=>x+position[i]);
 for(const e of f.entities){if(e.group&&!groups.has(e.group))groups.set(e.group,prefix+'-g'+groups.size);q.entities.push({...clone(e),id:map.get(e.id),group:e.group?groups.get(e.group):'',position:translate(e.position)})}
 for(const a of f.actors)q.actors.push({...clone(a),id:map.get(a.id),home:translate(a.home),route:a.route.map(translate)});
 for(const [i,c] of f.clips.entries())q.clips.push({...clone(c),id:prefix+'-c'+i,target:map.get(c.target),keys:c.keys.map(k=>({...clone(k),position:translate(k.position)}))});
 // Reject namespace reuse even if only a group or clip collides.
 if(p.entities.some(e=>[...groups.values()].includes(e.group)))fail('Grupo de instância já existe');
 validate(q);return q
}
function fromXodo(raw){if(raw?.schema==='studio.games/1')return validate(clone(raw));if(!raw||typeof raw!=='object')fail('Arquivo inválido');const runtime=raw.schema==='xodo.world.runtime/1',w=runtime?raw.world:raw,items=runtime?raw.entities:raw.objects;if(!w||!Array.isArray(items))fail('Formato não reconhecido');let p=blank(String(w.name||'Mundo XODÓ').slice(0,100));p.area=w.area;const shapeMap={cube:'box',rect:'box',step:'slab',water:'slab',wall:'box',stairs:'ramp',rounded:'box',tri:'ramp'};p.source={format:runtime?raw.schema:'xodo.editor/legacy',original:clone(raw),warnings:[]};p.entities=items.map((o,i)=>{let type=runtime?o.shape:o.type,shape=shapeMap[type]||type;if(!types.includes(shape)){p.source.warnings.push('Forma aproximada: '+type+' ('+i+')');shape='box'}let pos=runtime?o.position:[o.x,o.y,o.z],sz=runtime?o.size:[o.w,o.h,o.d];return entity(String(o.id??('import-'+i)),{name:String(o.name||o.id||'Peça').slice(0,100),shape,position:pos,size:sz,rotationY:(runtime?o.rotationY:o.rot)??0,color:(runtime?o.material?.color:o.color)||'#8998aa',mass:(runtime?o.physics?.mass:o.mass)??1,friction:(runtime?o.physics?.friction:o.friction)??.5,group:String((runtime?o.group:o.groupId)||''),legacy:clone(o)})});return validate(p)}
function exportXodo(p){validate(p);return {schema:'xodo.world.runtime/1',units:'xodo',axis:'Y-up',origin:'center',world:{id:'studio-games-world',name:p.name,area:p.area,entry:p.source?.original?.world?.entry??p.source?.original?.portal??null,rules:p.source?.original?.world?.rules??p.source?.original?.worldRules??{}},entities:p.entities.map(e=>({...((e.legacy?.position&&e.legacy)||{}),id:e.id,name:e.name,shape:e.shape,position:clone(e.position),size:clone(e.size),rotationY:e.rotationY,group:e.group||null,material:{...(e.legacy?.material||{}),color:e.color},physics:{...(e.legacy?.physics||{}),solid:e.legacy?.physics?.solid??true,mass:e.mass,friction:e.friction},behavior:e.legacy?.behavior??e.legacy?.rule??{}})),profiles:p.source?.original?.profiles||[]}}
function store(initial){let p=clone(validate(initial)),undo=[],redo=[];return {get:()=>clone(p),edit(fn){let next=clone(p);fn(next);validate(next);undo.push(p);if(undo.length>40)undo.shift();p=next;redo=[];return clone(p)},replace(next){return this.edit(q=>{for(let k of Object.keys(q))delete q[k];Object.assign(q,clone(next))})},undo(){if(undo.length){redo.push(p);p=undo.pop()}return clone(p)},redo(){if(redo.length){undo.push(p);p=redo.pop()}return clone(p)}}}
const api={clone,clamp,types,roles,genres,states,events,renderStyles,renderQualities,materials,textureCatalog,entity,blank,validate,fromXodo,exportXodo,store,capturePrefab,instantiatePrefab};if(typeof module!=='undefined')module.exports=api;else root.SGCore=api;
})(globalThis);
