(function(root){'use strict';
const sizes=[16,32,64,128,256,512,768,1024,1536,2048],quant=[6,10,16,24,40,64,96,128,192,256];
function plan(level){if(!Number.isInteger(level)||level<1||level>10)throw Error('Nível inválido');return {level,size:sizes[level-1],colorsPerChannel:quant[level-1],referenceWeight:((level-1)/9)**1.35,normalWeight:level<4?0:(level-3)/7,detailWeight:(level-1)/9};}
function blend(low,high,level){const p=plan(level);if(!low||!high||low.length!==high.length||low.length%4)throw Error('Mapas incompatíveis');const o=new Uint8ClampedArray(low.length);for(let i=0;i<o.length;i++){const v=low[i]*(1-p.referenceWeight)+high[i]*p.referenceWeight;if(i%4===3)o[i]=v;else o[i]=Math.round(Math.round(v/255*(p.colorsPerChannel-1))/(p.colorsPerChannel-1)*255);}return o;}
function search(catalog,q){const s=q.trim().toLowerCase();return catalog.blocks.filter(b=>!s||b.id.includes(s)||b.label.toLowerCase().includes(s)||b.family===s);}
function request(b){if(!b.query)throw Error('Bloco sem representação visual');return {acao:'pesquisa_rapida',alvo:b.query,quero:['imagem','texto'],limite:20,quem:'Studio Games / '+b.id,aula:false};}
const api={plan,blend,search,request};if(typeof module!=='undefined')module.exports=api;else root.SGVoxelLevels=api;
})(globalThis);
