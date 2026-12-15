'use strict';
// Independent workspace contract: each level uses the existing validated scene format.
(function(root){
const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
const clone=C.clone,S=typeof module!=='undefined'?require('./solidity.js'):root.SGSolid;
function validate(w){
 if(!w||w.schema!=='studio.games.workspace/1'||typeof w.name!=='string'||!w.name.trim()||w.name.length>100||!Array.isArray(w.levels)||w.levels.length<1||w.levels.length>64)throw Error('Workspace inválido');
 const ids=new Set();
 for(const l of w.levels){if(!l||typeof l.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(l.id)||ids.has(l.id))throw Error('ID de nível inválido ou duplicado');ids.add(l.id);C.validate(l.scene);}
 if(!ids.has(w.active)||!ids.has(w.entry))throw Error('Nível ativo ou inicial inexistente');
 if(w.transitions!==undefined){
  if(!Array.isArray(w.transitions)||w.transitions.length>256)throw Error('Limite de 256 transições');
  const seen=new Set();for(const t of w.transitions){
   if(!t||typeof t.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(t.id)||seen.has(t.id)||!ids.has(t.from)||!ids.has(t.to)||t.from===t.to)throw Error('Transição inválida');seen.add(t.id);
   if(t.kind==='timer'){if(!Number.isFinite(t.seconds)||t.seconds<.25||t.seconds>3600)throw Error('Tempo entre 0,25 e 3600 s');}
   else if(t.kind==='portal'){if(!Array.isArray(t.position)||t.position.length!==3||!t.position.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)||!Number.isFinite(t.radius)||t.radius<.1||t.radius>100)throw Error('Portal inválido');}
   else throw Error('Tipo de transição inválido');
  }
 }
 return w;
}
function create(scene,id='level-1'){C.validate(scene);return validate({schema:'studio.games.workspace/1',name:scene.name,active:id,entry:id,levels:[{id,scene:clone(scene)}]});}
function change(w,fn){const next=clone(validate(w));fn(next);return validate(next);}
function add(w,id,scene){return change(w,n=>{n.levels.push({id,scene:clone(scene)});});}
function select(w,id){return change(w,n=>{n.active=id;});}
function setEntry(w,id){return change(w,n=>{n.entry=id;});}
function save(w,scene){return change(w,n=>{n.levels.find(l=>l.id===n.active).scene=clone(scene);});}
function remove(w,id){return change(w,n=>{if(id===n.entry||id===n.active)throw Error('Altere o nível ativo e inicial antes de excluir');if(!n.levels.some(l=>l.id===id))throw Error('Nível inexistente');if(n.transitions?.some(t=>t.from===id||t.to===id))throw Error('Remova as transições que referenciam este nível primeiro');n.levels=n.levels.filter(l=>l.id!==id);});}
function addTransition(w,t){return change(w,n=>{n.transitions=[...(n.transitions||[]),clone(t)];});}
function removeTransition(w,id){return change(w,n=>{if(!n.transitions?.some(t=>t.id===id))throw Error('Transição inexistente');n.transitions=n.transitions.filter(t=>t.id!==id);});}
function active(w){return clone(validate(w).levels.find(l=>l.id===w.active).scene);}
// Immutable workspace snapshots; editor commands share one undo/redo history.
function store(initial){
 let w=clone(validate(initial)),undo=[],redo=[];
 function commit(next){next=validate(next);if(JSON.stringify(next).length>10000000)throw Error('Limite de tamanho do projeto excedido');undo.push(w);if(undo.length>40)undo.shift();w=next;redo=[];return active(w);}
 function edit(fn){const before=active(w),scene=clone(before);fn(scene);C.validate(scene);S.validateEdit(before,scene);return commit(save(w,scene));}
 return {get:()=>active(w),workspace:()=>clone(w),edit,replace:scene=>{C.validate(scene);S.validateEdit(active(w),scene);return commit(save(w,scene));},replaceScene:scene=>commit(save(w,scene)),
 replaceWorkspace:next=>commit(clone(validate(next))),
 addLevel:(id,scene)=>commit(select(add(w,id,scene),id)),
 selectLevel:id=>id===w.active?active(w):commit(select(w,id)),
 entryLevel:id=>id===w.entry?active(w):commit(setEntry(w,id)),
 removeLevel:id=>commit(remove(w,id)),
 addTransition:t=>commit(addTransition(w,t)),removeTransition:id=>commit(removeTransition(w,id)),
 rename:name=>commit(change(w,n=>{n.name=name;})),
 undo(){if(undo.length){redo.push(w);w=undo.pop();}return active(w);},
 redo(){if(redo.length){undo.push(w);w=redo.pop();}return active(w);}
 };
}
// Audit all levels without mutating them. Legacy documents can still be opened
// to repair them; the report is explicit rather than silently rewriting data.
function auditWorkspace(w){validate(w);const levels=w.levels.map(l=>({id:l.id,name:l.scene.name,issues:S.audit(l.scene)}));return {schema:'studio.games.audit/1',levels,total:levels.reduce((n,l)=>n+l.issues.length,0)};}
function importProject(raw){return raw?.schema==='studio.games.workspace/1'?clone(validate(raw)):create(C.fromXodo(raw));}
const api={validate,create,add,select,setEntry,save,remove,active,store,importProject,auditWorkspace,addTransition,removeTransition};
if(typeof module!=='undefined')module.exports=api;else root.SGWorkspace=api;
})(globalThis);
