(function(root){'use strict';
function parse(text){
 if(typeof text!=='string'||text.length>8*1024*1024)throw Error('Referência inválida ou acima de 8 MiB');
 const a=JSON.parse(text),v=a.vertices,f=a.faces,u=a.uv,n=a.normals;
 const vector=(p,k)=>Array.isArray(p)&&p.length===k&&p.every(Number.isFinite);
 if(a.schema!=='vision-game-reference-v1'||a.units!=='m'||a.coordinate_system!=='camera_x_right_y_down_z_forward'||a.collision_enabled!==false||a.solid_verified!==false||a.hidden_geometry!=='unknown'||!/^[a-f0-9]{64}$/.test(a.source_sha256)||!Array.isArray(v)||v.length<3||v.length>4096||!Array.isArray(f)||!f.length||f.length>8192||!Array.isArray(u)||u.length!==v.length||!Array.isArray(n)||n.length!==v.length)throw Error('Contrato de referência incompatível');
 if(v.some(p=>!vector(p,3)||p.some(x=>Math.abs(x)>1e6))||u.some(p=>!vector(p,2)||p.some(x=>x<0||x>1))||n.some(p=>!vector(p,3)||Math.abs(Math.hypot(...p)-1)>.001))throw Error('Coordenadas inválidas');
 for(const t of f){if(!Array.isArray(t)||t.length!==3||new Set(t).size!==3||t.some(i=>!Number.isInteger(i)||i<0||i>=v.length))throw Error('Face inválida');
 const [a,b,c]=t.map(i=>v[i]),x=b.map((q,j)=>q-a[j]),y=c.map((q,j)=>q-a[j]);if(Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])<=1e-14)throw Error('Face degenerada');}
 return {vertices:v,faces:f,uv:u,normals:n,source_sha256:a.source_sha256,units:'m',collision_enabled:false,solid_verified:false,reviewOnly:true};
}
async function verify(manifest,reference,texture,cryptoProvider=root.crypto){
 const m=JSON.parse(manifest);if(m.schema!=='vision-game-reference-package-v1'||m.review_only!==true||!m.assets||!cryptoProvider?.subtle)throw Error('Manifesto ou SHA-256 indisponível');
 for(const [name,bytes] of [['reference.json',reference],['observed.png',texture]]){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>64*1024*1024)throw Error('Arquivo acima do limite');
 const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==m.assets[name])throw Error('SHA-256 divergente: '+name);}
 return parse(new TextDecoder('utf-8',{fatal:true}).decode(reference));
}
const api={parse,verify};if(typeof module==='object'&&module.exports)module.exports=api;else root.VisionReference=api;
})(typeof globalThis!=='undefined'?globalThis:this);
