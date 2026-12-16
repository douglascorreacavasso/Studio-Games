(function(root){'use strict';
const rows=[
['Cor base','low',0,'Malha simples; material sem mapas.','Cor sólida, primitivas e iluminação básica'],
['Diffuse leve','low',256,'Imagem de cor sem normal map.','Albedo, UV planar e filtragem'],
['Tilável e iluminação','medium',512,'Repetição de textura e luz básica.','Tiling, mipmaps; lightmap baked é meta pendente'],
['Diffuse + normal','medium',1024,'Relevo aparente, sem deslocar vértices.','Normal map, edição de vértices e subdivisão'],
['PBR básico','high',2048,'Albedo, normal, rugosidade, metal e AO.','PBR direto; sombras direcionais opcionais; HDRI e reflexos avançados pendentes'],
['PBR + microdetalhe','high',2048,'Camada de detalhe e desgaste.','Micro-normal de segunda frequência na prévia e offline; decals/máscaras pintadas pendentes'],
['Blend de materiais','ultra',4096,'Mistura de materiais por máscaras.','Blend PBR no WebGL e Blender; vertex paint e triplanar pendentes'],
['Deslocamento real','ultra',4096,'Subdivisão e altura deslocam vértices.','Displace offline; POM e tesselação dinâmica pendentes'],
['Scan + iluminação avançada','cinema',8192,'Assets escaneados e iluminação indireta.','Cycles offline; reconstrução por fotos, streaming e RT em jogo pendentes'],
['Cinemático extremo','cinema',8192,'8K, altura de 16 bits e microgeometria multiescala.','Produção offline V17; bake high→low e path tracing integral ainda pendentes']
];
const recipes=Object.freeze(rows.map((r,i)=>Object.freeze({level:i+1,name:r[0],quality:r[1],texture:r[2],example:r[3],tools:r[4],offline:i>=5})));
function recipe(level){if(!Number.isInteger(level)||level<1||level>10)throw Error('Nível gráfico deve estar entre 1 e 10');return recipes[level-1];}
const controls=Object.freeze([[3,'tiling','Repetição UV',1],[4,'normalStrength','Intensidade normal',1],[5,'exposure','Intensidade da iluminação',1],[5,'shadowStrength','Sombras direcionais (0–1)',.8],[6,'microStrength','Microdetalhe (WebGL e Blender)',.22],[7,'blend','Intensidade da camada Blender',.65],[8,'displacement','Deslocamento Blender (u)',.035],[8,'subdivision','Subdivisões Blender',3],[9,'fstop','Abertura de câmera Blender',8],[9,'lens','Distância focal Blender (mm)',45],[10,'samples','Amostras Cycles',256]]);function settings(level,existing={}){recipe(level);return Object.fromEntries(controls.filter(c=>c[0]<=level).map(c=>[c[1],existing[c[1]]??c[3]]));}
function apply(p,level){const r=recipe(level);p.render={...p.render,style:p.render?.style||'realistic',quality:r.quality,level,settings:{...p.render?.settings,...settings(level,p.render?.settings)}};return p;}
function budget(level,materials=3){recipe(level);const size=1024,maps=5,generatedResolution=level===1?0:level===2?256:level===3?512:1024;return {previewCap:size,maps,mib:size*size*4*maps*materials*4/3/1048576,generatedResolution,previewLevel:Math.min(level,7),offlineRequired:level>=8};}
const api={recipes,recipe,apply,budget,controls,settings};if(typeof module!=='undefined')module.exports=api;else root.SGQuality=api;
})(globalThis);
