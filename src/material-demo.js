(function(root){'use strict';const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
function scene(){const p=C.blank('Laboratório PBR — pedra, madeira e metal');p.area=16;p.render={style:'realistic',quality:'high'};p.environment.ground='#77736b';p.environment.sky='#7e9cae';
const add=(id,pos,size,asset,kind,scale=1)=>p.entities.push(C.entity(id,{name:id,position:pos,size,color:'#9d9385',surface:{kind,asset,roughness:.75,metallic:0,scale}}));
// Identical front-facing geometry before/after; a window is an actual opening.
for(const [id,x,y,w,h] of [['lado-esq',-1.65,0,2.1,3.3],['lado-dir',1.65,0,2.1,3.3],['peitoril',0,0,1.2,1.1],['verga',0,2.35,1.2,.95]])add('Parede '+id,[x,y,-1.5],[w,h,.55],'Bricks063','stone',.45);
for(let i=0;i<5;i++){add('Tábua frontal '+i,[-2.7,i*.32,1.65],[1.8,.3,.13],'Planks011','wood',.8);add('Tábua lateral '+i,[-1.87,i*.32,2.4],[.13,.3,1.6],'Planks011','wood',.8);}
add('Tampa caixa',[-2.7,1.6,2.4],[1.8,.16,1.6],'Planks011','wood',.8);
add('Painel metálico',[2.1,0,1.5],[1.8,2,.16],'PaintedMetal015','metal',.8);
return C.validate(p);}
const api={scene};if(typeof module!=='undefined')module.exports=api;else root.SGMaterialDemo=api;
})(globalThis);
