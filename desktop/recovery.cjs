'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash,randomUUID}=require('node:crypto');
const W=require('../src/workspace.js'),T=require('../src/templates.js');
const limit=15_000_000,keep=8,idPattern=/^\d{13}-[a-f0-9-]{36}$/;
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
function project(kind,data){if(!['workspace','template'].includes(kind))throw Error('Tipo de recuperação inválido');if(typeof data!=='string'||Buffer.byteLength(data)>limit)throw Error('Cópia maior que 15 MB');const p=JSON.parse(data);(kind==='workspace'?W:T).validate(p);return p;}
function recovery(root){
 const dir=kind=>{if(!['workspace','template'].includes(kind))throw Error('Tipo inválido');const d=path.join(root,kind);fs.mkdirSync(d,{recursive:true});return d;};
 function read(kind,id){if(typeof id!=='string'||!idPattern.test(id))throw Error('ID inválido');const f=path.join(dir(kind),id+'.json');if(fs.statSync(f).size>limit*2+2048)throw Error('Cópia excessiva');const e=JSON.parse(fs.readFileSync(f,'utf8'));if(e.schema!=='studio.recovery/1'||e.kind!==kind||e.id!==id||!Number.isSafeInteger(e.created)||typeof e.data!=='string'||hash(e.data)!==e.sha256)throw Error('Cópia corrompida');const p=project(kind,e.data);return {...e,name:p.name};}
 function files(kind){return fs.readdirSync(dir(kind)).filter(n=>n.endsWith('.json')&&idPattern.test(n.slice(0,-5))).map(n=>n.slice(0,-5)).sort().reverse();}
 function list(kind){return files(kind).map(id=>{try{const {data,...e}=read(kind,id);return {...e,valid:true};}catch(e){return {id,kind,valid:false,error:String(e.message)};}});}
 function save(kind,data){const p=project(kind,data),created=Date.now(),id=String(created).padStart(13,'0')+'-'+randomUUID(),sha256=hash(data),d=dir(kind),target=path.join(d,id+'.json'),tmp=target+'.tmp';
 const e={schema:'studio.recovery/1',kind,id,created,sha256,data};let fd;
 try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(e));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(tmp,target);}
 finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp);}catch{}}
 // Only prune after a verified write. Keep damaged snapshots for inspection instead of hiding them.
 const verified=read(kind,id);const old=list(kind).filter(x=>x.valid&&x.id!==id).slice(keep-1);for(const o of old){try{fs.unlinkSync(path.join(d,o.id+'.json'));}catch{}}
 return {id,created,sha256,name:p.name,kind,valid:!!verified};
 }
 return {save,list,read};
}
module.exports={recovery,hash,project,limit,keep};
