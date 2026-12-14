(function(root){'use strict';
const rows=[
['Cor base','low',0,'Malha simples; material sem mapas.','Cor sólida, primitivas e iluminação básica'],
['Diffuse leve','low',256,'Imagem de cor sem normal map.','Albedo, UV planar e filtragem'],
['Tilável e iluminação','medium',512,'Repetição de textura e luz básica.','Tiling, mipmaps; lightmap baked é meta pendente'],
['Diffuse + normal','medium',1024,'Relevo aparente, sem deslocar vértices.','Normal map, edição de vértices e subdivisão'],
['PBR básico','high',2048,'Albedo, normal, rugosidade, metal e AO.','PBR direto; HDRI e reflexos avançados offline'],
['PBR + microdetalhe','high',2048,'Camada de detalhe e desgaste.','Micro-normal offline; decals/máscaras pintadas pendentes'],
['Blend de materiais','ultra',4096,'Mistura de materiais por máscaras.','Blend procedural offline; vertex paint e triplanar pendentes'],
['Deslocamento real','ultra',4096,'Subdivisão e altura deslocam vértices.','Displace offline; POM e tesselação dinâmica pendentes'],
['Scan + iluminação avançada','cinema',8192,'Assets escaneados e iluminação indireta.','Cycles offline; reconstrução por fotos, streaming e RT em jogo pendentes'],
['Cinemático','cinema',8192,'Pipeline high-poly, bake e path tracing.','Cycles offline; bake high→low, geometria virtual e produção AAA pendentes']
];
const recipes=Object.freeze(rows.map((r,i)=>Object.freeze({level:i+1,name:r[0],quality:r[1],texture:r[2],example:r[3],tools:r[4],offline:i>=5})));
function recipe(level){if(!Number.isInteger(level)||level<1||level>10)throw Error('Nível gráfico deve estar entre 1 e 10');return recipes[level-1];}
function apply(p,level){const r=recipe(level);p.render={...p.render,style:level===1?'flat':p.render?.style==='painted'?'painted': 'realistic',quality:r.quality,level};return p;}
function budget(level,materials=3){const r=recipe(level),size=Math.min(1024,r.texture),maps=level===1?0:level<=3?1:level===4?2:5;return {previewCap:size,maps,mib:size*size*4*maps*materials*4/3/1048576};}
const api={recipes,recipe,apply,budget};if(typeof module!=='undefined')module.exports=api;else root.SGQuality=api;
})(globalThis);
