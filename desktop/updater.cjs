'use strict';
// Update metadata is obtained only from our public GitHub repository.
// The executable is unsigned. Never launch it automatically.
const fs=require('node:fs'),path=require('node:path'),{createHash,randomUUID}=require('node:crypto');
const repo='douglascorreacavasso/Studio-Games',api='https://api.github.com/repos/'+repo+'/releases/latest';
const max=500_000_000,version=/^(\d{1,5})\.(\d{1,5})\.(\d{1,5})$/;
function parts(v){const m=typeof v==='string'&&v.match(version);if(!m)throw Error('Versão incompatível');return m.slice(1).map(Number);}
function newer(a,b){const aa=parts(a),bb=parts(b);for(let i=0;i<3;i++)if(aa[i]!==bb[i])return aa[i]>bb[i];return false;}
function offerFrom(release,current){parts(current);if(!release||release.draft||release.prerelease||typeof release.tag_name!=='string'||!release.tag_name.startsWith('v'))return null;const v=release.tag_name.slice(1);if(!newer(v,current))return null;const name='Studio-Games-Setup-'+v+'-x64.exe',url='https://github.com/'+repo+'/releases/download/v'+v+'/'+name,asset=release.assets?.find(a=>a.name===name);
 if(!asset||asset.browser_download_url!==url||!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>max||typeof asset.digest!=='string'||!/^sha256:[a-f0-9]{64}$/i.test(asset.digest))throw Error('Release sem instalador verificável');
 return {version:v,name,url,size:asset.size,sha256:asset.digest.slice(7).toLowerCase()};
}
async function checkLatest(current,{fetchImpl=fetch}={}){const res=await fetchImpl(api,{headers:{Accept:'application/vnd.github+json','User-Agent':'Studio-Games'},redirect:'error',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('GitHub indisponível: '+res.status);return offerFrom(await res.json(),current);}
const allowed=new Set(['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com']);
function verifyHost(url){const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port||!allowed.has(u.hostname))throw Error('Destino de download não permitido');return u.href;}
async function streamResponse(url,fetchImpl,signal){for(let n=0;n<=5;n++){url=verifyHost(url);const r=await fetchImpl(url,{redirect:'manual',signal,headers:{'User-Agent':'Studio-Games'}});if([301,302,303,307,308].includes(r.status)){const location=r.headers.get('location');if(!location)throw Error('Redirecionamento inválido');await r.body?.cancel();url=new URL(location,url).href;continue;}if(!r.ok||!r.body)throw Error('Download indisponível: '+r.status);return r;}throw Error('Redirecionamentos excessivos');}
async function verifiedDownload(o,root,{fetchImpl=fetch}={}){const v=o?.version;parts(v);const name='Studio-Games-Setup-'+v+'-x64.exe';if(o.name!==name||o.url!=='https://github.com/'+repo+'/releases/download/v'+v+'/'+name||!Number.isSafeInteger(o.size)||o.size<1||o.size>max||!/^[a-f0-9]{64}$/.test(o.sha256))throw Error('Oferta inválida');
 const dir=path.join(root,'v'+v+'-'+randomUUID());fs.mkdirSync(dir,{recursive:true});const target=path.join(dir,name),tmp=target+'.part';let fd;
 try{const response=await streamResponse(o.url,fetchImpl,AbortSignal.timeout(300000)),h=createHash('sha256');let bytes=0;fd=fs.openSync(tmp,'wx',0o600);for await(const chunk of response.body){bytes+=chunk.length;if(bytes>o.size)throw Error('Arquivo maior que o informado');h.update(chunk);fs.writeFileSync(fd,chunk);}if(bytes!==o.size||h.digest('hex')!==o.sha256)throw Error('SHA-256 ou tamanho não confere');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;const disk=createHash('sha256');for await(const chunk of fs.createReadStream(tmp))disk.update(chunk);if(disk.digest('hex')!==o.sha256)throw Error('Falha de integridade no disco');fs.renameSync(tmp,target);return {path:target,bytes,sha256:o.sha256,version:v};}
 catch(e){if(fd!==undefined)fs.closeSync(fd);fs.rmSync(dir,{recursive:true,force:true});throw e;}
}
module.exports={newer,offerFrom,checkLatest,verifiedDownload,repo,max};
