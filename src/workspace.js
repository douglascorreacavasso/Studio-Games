'use strict';
// Independent workspace contract: each level uses the existing validated scene format.
(function(root){
const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
const clone=C.clone;
function validate(w){
 if(!w||w.schema!=='studio.games.workspace/1'||typeof w.name!=='string'||!w.name.trim()||w.name.length>100||!Array.isArray(w.levels)||w.levels.length<1||w.levels.length>64)throw Error('Workspace inválido');
 const ids=new Set();
 for(const l of w.levels){if(!l||typeof l.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(l.id)||ids.has(l.id))throw Error('ID de nível inválido ou duplicado');ids.add(l.id);C.validate(l.scene);}
 if(!ids.has(w.active)||!ids.has(w.entry))throw Error('Nível ativo ou inicial inexistente');
 return w;
}
function create(scene,id='level-1'){C.validate(scene);return validate({schema:'studio.games.workspace/1',name:scene.name,active:id,entry:id,levels:[{id,scene:clone(scene)}]});}
function change(w,fn){const next=clone(validate(w));fn(next);return validate(next);}
function add(w,id,scene){return change(w,n=>{n.levels.push({id,scene:clone(scene)});});}
function select(w,id){return change(w,n=>{n.active=id;});}
function setEntry(w,id){return change(w,n=>{n.entry=id;});}
function save(w,scene){return change(w,n=>{n.levels.find(l=>l.id===n.active).scene=clone(scene);});}
function remove(w,id){return change(w,n=>{if(id===n.entry||id===n.active)throw Error('Altere o nível ativo e inicial antes de excluir');if(!n.levels.some(l=>l.id===id))throw Error('Nível inexistente');n.levels=n.levels.filter(l=>l.id!==id);});}
function active(w){return clone(validate(w).levels.find(l=>l.id===w.active).scene);}
// Immutable workspace snapshots; editor commands share one undo/redo history.
function store(initial){
 let w=clone(validate(initial)),undo=[],redo=[];
 function commit(next){next=validate(next);if(JSON.stringify(next).length>10000000)throw Error('Limite de tamanho do projeto excedido');undo.push(w);if(undo.length>40)undo.shift();w=next;redo=[];return active(w);}
 function edit(fn){let scene=active(w);fn(scene);return commit(save(w,scene));}
 return {get:()=>active(w),workspace:()=>clone(w),edit,replace:scene=>commit(save(w,scene)),
 replaceWorkspace:next=>commit(clone(validate(next))),
 addLevel:(id,scene)=>commit(select(add(w,id,scene),id)),
 selectLevel:id=>id===w.active?active(w):commit(select(w,id)),
 entryLevel:id=>id===w.entry?active(w):commit(setEntry(w,id)),
 removeLevel:id=>commit(remove(w,id)),
 rename:name=>commit(change(w,n=>{n.name=name;})),
 undo(){if(undo.length){redo.push(w);w=undo.pop();}return active(w);},
 redo(){if(redo.length){undo.push(w);w=redo.pop();}return active(w);}
 };
}
function importProject(raw){return raw?.schema==='studio.games.workspace/1'?clone(validate(raw)):create(C.fromXodo(raw));}
const api={validate,create,add,select,setEntry,save,remove,active,store,importProject};
if(typeof module!=='undefined')module.exports=api;else root.SGWorkspace=api;
})(globalThis);
