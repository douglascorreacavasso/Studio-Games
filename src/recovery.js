(function(root){'use strict';
const limit=15_000_000,keep=8;
const allowed=kind=>{if(!['workspace','template'].includes(kind))throw Error('Tipo inválido');};
async function hash(data){const bytes=new TextEncoder().encode(data);if(bytes.length>limit)throw Error('Cópia acima de 15 MB');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');}
function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('studio-games-recovery',1);req.onupgradeneeded=()=>req.result.createObjectStore('snapshots',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function transact(mode,fn){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('snapshots',mode),s=tx.objectStore('snapshots');let result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Transação interrompida'));fn(s,v=>result=v);});}finally{d.close();}}
const browser={
 async save(kind,data){allowed(kind);const sha256=await hash(data),p=JSON.parse(data),created=Date.now(),id=String(created).padStart(13,'0')+'-'+crypto.randomUUID(),e={schema:'studio.recovery/1',id,kind,created,sha256,data,name:p.name};return transact('readwrite',(s,result)=>{s.add(e);const req=s.getAll();req.onsuccess=()=>{const a=req.result.filter(x=>x.kind===kind&&x.id!==id).sort((a,b)=>b.id.localeCompare(a.id));for(const x of a.slice(keep-1))s.delete(x.id);const {data,...meta}=e;result({...meta,valid:true});};});},
 async list(kind){allowed(kind);const a=await transact('readonly',(s,result)=>{const r=s.getAll();r.onsuccess=()=>result(r.result);});return Promise.all(a.filter(x=>x.kind===kind).sort((a,b)=>b.id.localeCompare(a.id)).map(async x=>{try{const {data,...e}=x;return {...e,valid:x.schema==='studio.recovery/1'&&await hash(data)===x.sha256};}catch(e){return {id:x.id,kind,valid:false,error:e.message};}}));},
 async read(kind,id){allowed(kind);const x=await transact('readonly',(s,result)=>{const r=s.get(id);r.onsuccess=()=>result(r.result);});if(!x||x.kind!==kind||x.schema!=='studio.recovery/1'||await hash(x.data)!==x.sha256)throw Error('Cópia corrompida ou inexistente');return x;}
};
function mount({kind,get,validate,restore,canRestore=()=>true}){
 const panel=document.getElementById('recoveryPanel'),status=document.getElementById('recoveryStatus'),list=document.getElementById('recoveryList'),save=document.getElementById('recoverySave');
 const api=root.SGDesktopRecovery||browser;let last=JSON.stringify(get()),queue=Promise.resolve(),latestSerial=0;
 const show=t=>status.textContent=t;
 async function refresh(){try{const a=await api.list(kind);list.replaceChildren();for(const e of a){const li=document.createElement('div'),b=document.createElement('button');b.textContent=e.valid?'Restaurar '+e.name+' · '+new Date(e.created).toLocaleString('pt-BR'):'Cópia danificada · '+e.id;b.disabled=!e.valid;b.dataset.snapshot=e.id;li.append(b);list.append(li);b.onclick=async()=>{if(!canRestore()){show('Encerre o modo teste antes de restaurar.');return;}if(!confirm('Restaurar esta cópia? O estado atual será guardado antes da troca.'))return;try{await queue;const entry=await api.read(kind,e.id),q=JSON.parse(entry.data);validate(q);const current=JSON.stringify(get());if(current!==entry.data)await api.save(kind,current);if(!canRestore())throw Error("Encerre o modo teste");last=entry.data;restore(q);show('Cópia restaurada · SHA-256 verificado.');await refresh();}catch(err){show('Não restaurado: '+err.message);}};}if(!a.length)list.textContent='Nenhuma cópia ainda.';return a.length;}catch(e){show('Recuperação indisponível: '+e.message);return 0;}}
 function enqueue(data){const serial=++latestSerial;show('Salvando cópia local…');queue=queue.then(async()=>{try{validate(JSON.parse(data));await api.save(kind,data);if(serial===latestSerial){show('Cópia local salva · '+new Date().toLocaleTimeString('pt-BR'));if(panel.open)await refresh();}}catch(e){if(serial===latestSerial){last=null;show('Não foi possível salvar: '+e.message);}}});return queue;}
 function changed(){const data=JSON.stringify(get());if(data===last)return queue;last=data;return enqueue(data);}
 save.onclick=()=>{last=JSON.stringify(get());enqueue(last);panel.open=true;};
 panel.addEventListener('toggle',()=>{if(panel.open)refresh();});
 refresh().then(n=>{if(n&&latestSerial===0)show(n+' cópia(s) disponível(is) · abra Recuperação.');});
 return {changed,flush:()=>queue,refresh};
}
const api={mount,hash,browser,limit,keep};if(typeof module!=='undefined')module.exports=api;else root.SGRecovery=api;
})(globalThis);
