(function(root){'use strict';
const E=typeof module!=='undefined'?require('./texture-engine.js'):root.SGTexture;
const entries={
 'minecraft:stone':{recipe:'Rock030',label:'Pedra',code:'Stone'},
 'minecraft:bricks':{recipe:'StudioRedBrick',label:'Tijolos',code:'Bricks'},
 'minecraft:cobblestone':{recipe:'StudioCobblestone',label:'Pedras de calçamento',code:'Cobble'},
 'minecraft:dirt':{recipe:'RefSoil',label:'Terra',code:'Dirt'},
 'minecraft:gravel':{recipe:'StudioGravel',label:'Cascalho',code:'Gravel'},
 'minecraft:oak_planks':{recipe:'RefWood',label:'Tábuas (aproximação de carvalho)',code:'Oak'},
 'minecraft:acacia_planks':{recipe:'Planks011',label:'Tábuas (aproximação de acácia)',code:'Acacia'},
 'minecraft:clay':{recipe:'StudioClayDry',label:'Argila seca',code:'ClayDry'},
 'studio:clay_wet':{recipe:'StudioClayWet',label:'Argila molhada',code:'ClayWet'},
 'studio:clay_fired':{recipe:'StudioClayFired',label:'Argila cozida',code:'ClayFired'},
 'minecraft:sand':{recipe:'StudioSand',label:'Areia granular',code:'Sand'},
 'minecraft:snow_block':{recipe:'StudioSnow',label:'Neve granular opaca',code:'Snow'}
};
const sampling=[16,32,64,96,128,192,256,320,384,512],colors=[6,10,16,24,40,64,96,128,192,256];
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
function plan(block,level,seed=0){if(!Object.hasOwn(entries,block)||!Number.isInteger(level)||level<1||level>10||!Number.isInteger(seed)||seed<0||seed>1000000)throw Error('Receita sólida ou parâmetros não suportados');const e=entries[block];return {...e,block,level,seed,sampling:sampling[level-1],size:level<=5?128:level<=7?256:512,normalStrength:level<4?0:(level-3)/7,source:'procedural-structural-v1',referenceApproved:false,id:'CustomVoxel'+e.code+'N'+level+'S'+seed};}
function generate(block,level,seed=0){const p=plan(block,level,seed),s=p.size,n=p.sampling,raw=E.generate(p.recipe,s,seed),maps=Object.fromEntries(E.channels.map(k=>[k,new Uint8ClampedArray(s*s*4)])),q=colors[level-1]-1;
 const idx=(x,y)=>{const cx=Math.floor(x*n/s),cy=Math.floor(y*n/s);return (Math.min(s-1,Math.floor((cy+.5)*s/n))*s+Math.min(s-1,Math.floor((cx+.5)*s/n)))*4;};
 const write=(k,i,r,g=r,b=r)=>{const a=maps[k];a[i]=clamp(r);a[i+1]=clamp(g);a[i+2]=clamp(b);a[i+3]=255;};
 const strength=p.normalStrength;
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){const i=(y*s+x)*4,j=idx(x,y),a=raw.maps.albedo;
  write('albedo',i,...[0,1,2].map(k=>Math.round(a[j+k]/255*q)/q*255));
  for(const [k,neutral] of [['height',128],['roughness',204],['metallic',0],['ao',255]])write(k,i,neutral+(raw.maps[k][j]-neutral)*strength);
  const v=raw.maps.normal,dx=(v[j]/255*2-1)*strength,dy=(v[j+1]/255*2-1)*strength,dz=1+(v[j+2]/255*2-2)*strength,len=Math.hypot(dx,dy,dz)||1;
  write('normal',i,(dx/len*.5+.5)*255,(dy/len*.5+.5)*255,(dz/len*.5+.5)*255);
 }
 return {plan:p,maps};
}
function makePack(result,encode){const p=result.plan,maps={};for(const k of E.channels)maps[k]=encode(result.maps[k],p.size);return {schema:'studio.games.texture-pack/1',materials:[{id:p.id,label:p.label+' · N'+p.level+' procedural · semente '+p.seed,tileable:true,provenance:'Studio Games '+p.source+'; '+p.block+'; receita '+p.recipe+'; N'+p.level+'; sem referência N10 aprovada',maps}]};}
const api={entries,plan,generate,makePack};if(typeof module!=='undefined')module.exports=api;else root.SGVoxelMaterials=api;
})(globalThis);
