(function(root){'use strict';
// Procedural material recipes are reproducible offline, not copies of scanned assets.
// UV coordinates are periodic; normals use OpenGL (+Y) convention, no baked lighting.
const recipes=Object.freeze({
 Bricks063:{kind:'brick',color:[132,119,101],seed:63},Bricks099:{kind:'brick',color:[118,107,91],seed:99},
 Planks011:{kind:'wood',color:[145,102,63],seed:11},PaintedMetal015:{kind:'metal',color:[104,119,124],seed:15},
 PaintedMetal006:{kind:'metal',color:[77,112,83],seed:6},Fabric001:{kind:'fabric',color:[105,116,130],seed:1},
 Ground037:{kind:'ground',color:[100,104,69],seed:37},Rock030:{kind:'stone',color:[127,123,114],seed:30},
 StudioWeatheredWood:{kind:'oldwood',color:[128,91,55],seed:201},StudioRedBrick:{kind:'brick',color:[151,76,46],seed:202},
 StudioConcrete:{kind:'concrete',color:[139,137,128],seed:203},StudioDiamondPlate:{kind:'diamond',color:[128,132,135],seed:204},
 StudioNeutralFabric:{kind:'fabric',color:[132,128,116],seed:205},StudioCobblestone:{kind:'cobble',color:[133,125,100],seed:206},
 StudioGravel:{kind:'gravel',color:[111,82,55],seed:207},StudioCeramicTile:{kind:'tile',color:[113,144,157],seed:208}
});
const defaults=Object.freeze({stone:'Rock030',wood:'Planks011',metal:'PaintedMetal015',fabric:'Fabric001',ground:'Ground037'});
const channels=Object.freeze(['albedo','normal','roughness','metallic','ao','height']);
const clamp=x=>Math.max(0,Math.min(1,x)),byte=x=>Math.round(clamp(x)*255),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>x*x*(3-2*x);
function hash(x,y,seed){let h=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(seed+1,1442695041);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(u,v,nx,ny,seed){const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j),wrap=(x,n)=>((x%n)+n)%n;return mix(mix(hash(wrap(i,nx),wrap(j,ny),seed),hash(wrap(i+1,nx),wrap(j,ny),seed),a),mix(hash(wrap(i,nx),wrap(j+1,ny),seed),hash(wrap(i+1,nx),wrap(j+1,ny),seed),a),b);}
function profile(level){if(!Number.isInteger(level)||level<1||level>10)throw Error('Nível de textura inválido');return {level,resolution:level===1?0:level===2?256:level===3?512:1024,channels:level===1?[]:level<4?['albedo']:level===4?['albedo','normal']:channels.slice(0,5),micro:level>=6,blend:level>=7,previewLevel:Math.min(level,7),offline:level>=8};}
function materialAt(id,u,v,seedOffset=0,pre=null){const q=Object.hasOwn(recipes,id)?recipes[id]:null;if(!q)throw Error('Receita procedural desconhecida: '+id);const seed=q.seed+seedOffset;if(u<0||u>=1)u=((u%1)+1)%1;if(v<0||v>=1)v=((v%1)+1)%1;
 const n=pre?pre[0]:noise(u,v,4,4,seed),m=pre?pre[1]:noise(u,v,16,16,seed+7),f=pre?pre[2]:noise(u,v,64,64,seed+17),grain=pre?pre[3]:noise(u,v,128,128,seed+23);
 let height=.48+.22*(n-.5)+.16*(m-.5)+.08*(f-.5),rough=.8,metal=0,ao=.88,shade=.8+.32*n+.15*(m-.5)+.08*(grain-.5),color=q.color;
 if(q.kind==='brick'){const row=Math.floor(v*6),x=(u*4+(row%2)*.5)%1,y=(v*6)%1,dist=Math.min(x,1-x,y,1-y),edge=smooth(clamp((dist-.027)/.085)),block=hash(Math.floor((u*4+(row%2)*.5)%4),row,seed+31);height=mix(.16+.025*f,.58+.13*m+.06*f,edge);shade=.83+.28*block+.12*(m-.5)+.09*(grain-.5);color=q.color.map((c,i)=>mix([77,73,64][i],c*shade,edge));shade=1;ao=mix(.53,.94,edge);rough=mix(.98,.76,edge);}
 else if(q.kind==='wood'){const x=(u*5)%1,dist=Math.min(x,1-x),edge=smooth(clamp((dist-.016)/.045)),g=pre?pre[4]:noise(u,v,90,5,seed+53),w=.5+.5*Math.sin(2*Math.PI*(u*45+n*.8+m*.15)),board=hash(Math.floor(u*5),0,seed);height=mix(.18,.54+.10*g+.05*w+.035*f,edge);shade=.76+.28*board+.17*g+.06*w;shade*=mix(.42,1,edge);rough=.68+.18*g;ao=mix(.52,.96,edge);}
 else if(q.kind==='metal'){const rust=smooth(clamp((n*.65+m*.35-.51)*5));color=q.color.map((c,i)=>mix(c,[141,72,37][i],rust));height=.45+.08*(f-.5)+rust*.12*(m+.2);rough=mix(.27,.86,rust);metal=mix(.76,.02,rust);ao=.98-.22*rust;shade=.94+.12*f;}
 else if(q.kind==='fabric'){const warp=.5+.5*Math.cos(2*Math.PI*u*64),weft=.5+.5*Math.cos(2*Math.PI*v*64),parity=(Math.floor(u*64)+Math.floor(v*64))%2;const weave=parity?Math.max(warp*.7,weft):Math.max(warp,weft*.7);height=.4+.17*weave+.03*(f-.5);shade=.78+.27*weave+.1*(n-.5);rough=.91;ao=.79+.18*weave;}
 else if(q.kind==='ground'){const moss=smooth(clamp((n*.7+m*.3-.45)*4));color=[mix(116,71,moss),mix(99,109,moss),mix(79,51,moss)];height=.4+.22*m+.1*f+.08*grain;rough=.92;ao=.77+.17*m;}
 else if(q.kind==='oldwood'){const t=(v*6)%1,dist=Math.min(t,1-t),edge=smooth(clamp((dist-.012)/.035)),g=.5+.5*Math.sin(2*Math.PI*(v*51+.85*n+.2*m)),board=.85+.23*hash(0,Math.floor(v*6),seed);height=mix(.12,.55+.10*g+.09*m+.07*f,edge);shade=board*(.70+.24*g+.18*m+.13*grain)*mix(.48,1,edge);rough=.73+.18*m;ao=mix(.52,.95,edge);}
 else if(q.kind==='concrete'){const t=(v*3)%1,edge=smooth(clamp((Math.min(t,1-t)-.008)/.025));height=mix(.25,.52+.08*m+.10*f+.06*grain,edge);shade=(.79+.24*n+.17*f+.13*grain)*mix(.68,1,edge);rough=.88+.10*f;ao=mix(.67,.95,edge);}
 else if(q.kind==='diamond'){const x=u*8,y=v*8,i=Math.floor(x),j=Math.floor(y),a=x-i-.5,b=y-j-.5,sign=(i+j)%2===0?1:-1,along=(a+sign*b)/Math.SQRT2,across=(b-sign*a)/Math.SQRT2,shape=smooth(clamp((.34-Math.abs(along))/.06))*smooth(clamp((.085-Math.abs(across))/.035));height=.36+.22*shape+.07*f+.03*grain;shade=.85+.18*m+.19*shape+.06*grain;metal=.94;rough=.28+.28*m;ao=.92+.06*shape;}
 else if(q.kind==='cobble'){const row=Math.floor(v*6),x=(u*5+(row%2)*.5)%1,y=(v*6)%1,a=Math.abs(x-.5),b=Math.abs(y-.5),d=Math.pow(a/.48,4)+Math.pow(b/.45,4),edge=smooth(clamp((1.02-d+.15*(m-.5))/.38)),block=hash(Math.floor((u*5+(row%2)*.5)%5),row,seed);height=mix(.13,.55+.17*(1-clamp(d))+.12*f,edge);color=q.color.map((c,i)=>mix([56,51,41][i],c*(.70+.35*block+.19*m+.13*f),edge));shade=1;rough=.85+.12*m;ao=mix(.45,.96,edge);}
 else if(q.kind==='gravel'){const x=u*24,y=v*24,i=Math.floor(x),j=Math.floor(y),a=x-i-.5-.18*(hash(i,j,seed)-.5),b=y-j-.5-.18*(hash(i,j,seed+5)-.5),r=.20+.22*hash(i,j,seed+11),pebble=smooth(clamp((r-Math.hypot(a,b))/.12));height=.29+.14*m+.30*pebble+.10*f+.06*grain;shade=.70+.24*n+.16*f+.45*pebble+.12*grain;rough=.86+.12*f;ao=.76+.20*pebble;}
 else if(q.kind==='tile'){const x=u*5,y=v*5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,edge=smooth(clamp((Math.min(a,1-a,b,1-b)-.018)/.035)),variant=hash(i,j,seed);height=mix(.16,.57+.035*f,edge);color=q.color.map((c,k)=>mix([48,47,42][k],mix(c,[174,171,155][k],variant),edge));shade=.91+.12*m+.05*grain;rough=mix(.91,.32+.12*m,edge);ao=mix(.48,.98,edge);}
 else {height=.42+.26*n+.18*m+.08*f+.035*grain;rough=.73+.2*m;ao=.76+.18*m;}
 return {color:color.map(c=>Math.round(Math.max(0,Math.min(255,c*shade)))),height:clamp(height),rough:clamp(rough),metal:clamp(metal),ao:clamp(ao)};
}
// Precompute periodic lattice coordinates and interpolate rows without per-pixel hashing.
function noiseField(size,nx,ny,seed){const grid=new Float64Array(nx*ny);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)grid[y*nx+x]=hash(x,y,seed);const xs=Array.from({length:size},(_,i)=>{const f=(i+.5)/size*nx,j=Math.floor(f);return [j,(j+1)%nx,smooth(f-j)];}),out=new Float64Array(size*size);
 for(let y=0;y<size;y++){const f=(y+.5)/size*ny,j=Math.floor(f),a=j*nx,b=((j+1)%ny)*nx,t=smooth(f-j);for(let x=0;x<size;x++){const [i,k,w]=xs[x];out[y*size+x]=mix(mix(grid[a+i],grid[a+k],w),mix(grid[b+i],grid[b+k],w),t);}}return out;}
function generate(id,size=512,seedOffset=0,wanted=channels){
 if(!Object.hasOwn(recipes,id)||![64,128,256,512,1024,2048].includes(size)||!Number.isInteger(seedOffset)||seedOffset<0||seedOffset>1000000||!Array.isArray(wanted)||wanted.some(k=>!channels.includes(k)))throw Error('Parâmetros de textura inválidos');
 const maps=Object.fromEntries([...new Set(wanted)].map(k=>[k,new Uint8Array(size*size*4)])),height=new Float32Array(size*size),seed=recipes[id].seed+seedOffset,fields=[[4,4,0],[16,16,7],[64,64,17],[128,128,23],...(recipes[id].kind==='wood'?[[90,5,53]]:[])].map(([x,y,z])=>noiseField(size,x,y,seed+z)),pre=new Float64Array(fields.length);
 function write(k,i,r,g=r,b=r){const a=maps[k];if(a){a[i]=r;a[i+1]=g;a[i+2]=b;a[i+3]=255;}}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x;for(let j=0;j<fields.length;j++)pre[j]=fields[j][i];const q=materialAt(id,(x+.5)/size,(y+.5)/size,seedOffset,pre);height[i]=q.height;write('albedo',i*4,...q.color);write('roughness',i*4,byte(q.rough));write('metallic',i*4,byte(q.metal));write('ao',i*4,byte(q.ao));write('height',i*4,byte(q.height));}
 if(maps.normal)for(let y=0;y<size;y++)for(let x=0;x<size;x++){const at=(a,b)=>height[((b+size)%size)*size+(a+size)%size],dx=(at(x+1,y)-at(x-1,y))*size*.055,dy=(at(x,y+1)-at(x,y-1))*size*.055,l=Math.hypot(dx,dy,1);write('normal',(y*size+x)*4,byte(.5-dx/l*.5),byte(.5-dy/l*.5),byte(.5+.5/l));}
 return {id,seedOffset,size,source:'procedural-v1',maps};
}
function source(id,kind,style='realistic'){return id||(style==='realistic'||style==='painted'?defaults[kind]||null:null);}
function key(id,seed){if(seed===undefined)return id;if(!Object.hasOwn(recipes,id)||!Number.isInteger(seed)||seed<0||seed>1000000)throw Error('Semente procedural inválida');return 'generated:'+id+':'+seed;}
function resolve(id){const m=/^generated:([A-Za-z0-9]+):([0-9]+)$/.exec(id||'');return m&&Object.hasOwn(recipes,m[1])&&Number(m[2])<=1000000?{id:m[1],seed:Number(m[2]),forced:true}:Object.hasOwn(recipes,id)?{id,seed:0,forced:false}:null;}
function describe(id,level,installed=false){const p=profile(level);return {...p,id,source:level===1?'solid':installed?'imported-session':resolve(id)?'procedural-v1':id?'missing':'none',requiresExternal:level>=8,notes:level>=8?'N8–N10 dependem de produção offline; prévia limitada a N7.':null};}
function assess(id,level,installed,dimensions,activeChannels,generatedResolution){const p=describe(id,level,installed),res=k=>dimensions?.[k]?.preview?Math.min(...dimensions[k].preview):generatedResolution||0;const channelsReady=p.channels.every(k=>activeChannels.includes(k)),resolutionReady=p.channels.every(k=>res(k)>=p.resolution);return {...p,actualResolution:level>1?(dimensions?.albedo?.preview||generatedResolution||null):null,activeChannels,dimensions:dimensions||null,channelsReady,resolutionReady,ready:channelsReady&&resolutionReady,requestedSatisfied:level<=6&&channelsReady&&resolutionReady,needsLayer:level>=7};}
function entityMaterial(e,style='flat'){const kind=e.surface?.kind||'auto',mat=kind==='auto'?(e.role==='environment'?(e.shape==='cylinder'?'wood':'ground'):e.role==='character'||e.role==='npc'?'fabric':e.role==='item'?'metal':'stone'):kind;return {kind:mat,id:key(source(e.surface?.asset,mat,style),e.surface?.textureSeed)};}
// Material readiness is not the same as achieved texture quality on an object.
function auditScene(p,materialStatus,renderer='WebGL'){
 const level=p.render?.level??5,style=p.render?.style||'flat',settings=p.render?.settings||{},ids=new Set(),entities=[];
 for(const e of p.entities){if(e.collectedBy)continue;const {id,kind}=entityMaterial(e,style),layer=level>=7?e.surface?.layer:null;if(id)ids.add(id);if(id&&layer?.asset)ids.add(layer.asset);
  const base=id?materialStatus(id,level):null,secondary=id&&layer?.asset?materialStatus(layer.asset,level):null,blendActive=!!(base?.ready&&secondary?.ready&&layer.amount>0),normalActive=level>=4&&(settings.normalStrength??1)>0,microActive=level>=6&&(settings.microStrength??.22)>0;
  let preview=level===1?1:base?.ready?Math.min(level,7):null;if(preview>=7&&!blendActive)preview=6;if(preview>=6&&!microActive)preview=5;if(preview>=4&&!normalActive)preview=3;
  entities.push({id:e.id,material:id,kind,intentionalSolid:kind==='solid'&&!id,layer:layer?.asset||null,blendActive,normalActive,microActive,effectivePreviewLevel:preview,offlineRequired:level>=8});
 }
 const materials=[...ids].map(id=>materialStatus(id,level)),applicable=entities.filter(e=>!e.intentionalSolid&&e.material),sceneHasBlend=entities.some(e=>e.blendActive);
 return {schema:'studio.games.texture-audit/1',requested:level,renderer,materials,entities,sceneHasBlend,requestedSatisfied:renderer==='WebGL'&&level<=7&&(level===1||applicable.length>0&&applicable.every(e=>e.effectivePreviewLevel>=Math.min(level,6))&&(level<7||sceneHasBlend))};
}
const api={recipes,defaults,channels,profile,materialAt,generate,source,key,resolve,describe,assess,entityMaterial,auditScene};if(typeof module!=='undefined')module.exports=api;else root.SGTexture=api;
})(globalThis);
