(function(root){'use strict';const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
function scene(){const p=C.blank('Laboratório PBR — pedra, madeira e metal');p.area=16;p.render={style:'realistic',quality:'high'};p.environment.ground='#77736b';p.environment.sky='#7e9cae';
const add=(id,pos,size,asset,kind,scale=1)=>p.entities.push(C.entity(id,{name:id,position:pos,size,color:'#9d9385',surface:{kind,asset,roughness:.75,metallic:0,scale}}));
// Identical front-facing geometry before/after; a window is an actual opening.
for(const [id,x,y,w,h] of [['lado-esq',-1.65,0,2.1,3.3],['lado-dir',1.65,0,2.1,3.3],['peitoril',0,0,1.2,1.1],['verga',0,2.35,1.2,.95]])add('Parede '+id,[x,y,-1.5],[w,h,.55],'Bricks063','stone',.45);
for(let i=0;i<5;i++){add('Tábua frontal '+i,[-2.7,i*.32,1.65],[1.8,.3,.13],'Planks011','wood',.8);add('Tábua lateral '+i,[-1.87,i*.32,2.4],[.13,.3,1.6],'Planks011','wood',.8);}
add('Tampa caixa',[-2.7,1.6,2.4],[1.8,.16,1.6],'Planks011','wood',.8);
add('Painel metálico',[2.1,0,1.5],[1.8,2,.16],'PaintedMetal015','metal',.8);
return C.validate(p);}
// Same corridor for every recipe; the geometry is not changed by a quality switch.
function corridor(){const p=C.blank('Corredor de referência — dez níveis');p.area=24;p.render={style:'realistic',quality:'high'};p.environment.sky='#354556';p.environment.ground='#79746c';
const add=(id,position,size,asset,kind,scale=.8,mesh)=>{const e=C.entity(id,{position,size,color:kind==='wood'?'#927354':kind==='metal'?'#767e83':'#9d9385',surface:{kind,asset,roughness:.75,metallic:0,scale}});if(mesh)e.mesh=mesh;p.entities.push(e);};
for(const side of [-1,1]){add('Parede '+side,[side*2.35,0,2],[.6,3.2,16],'Bricks063','stone',.5);for(let z=-4;z<=8;z+=4)add('Pilar '+side+' '+z,[side*2,0,z],[.42,2.25,.65],'Bricks063','stone',.7);}
add('Piso',[0,-.18,2],[4.3,.18,16],'Bricks063','stone',.7);add('Cobertura',[0,4.35,2],[5.2,.35,16],'Bricks063','stone',.6);add('Parede final',[0,0,10],[4.4,4.4,.55],'Bricks063','stone',.5);
for(let z=-4;z<=8;z+=4)for(let i=0;i<9;i++){
 const a=i*Math.PI/9,b=(i+1)*Math.PI/9,points=[[1.95*Math.cos(a),2.2+1.95*Math.sin(a)],[2.35*Math.cos(a),2.2+2.35*Math.sin(a)],[2.35*Math.cos(b),2.2+2.35*Math.sin(b)],[1.95*Math.cos(b),2.2+1.95*Math.sin(b)]];
 const minX=Math.min(...points.map(v=>v[0])),maxX=Math.max(...points.map(v=>v[0])),minY=Math.min(...points.map(v=>v[1])),maxY=Math.max(...points.map(v=>v[1])),w=maxX-minX,h=maxY-minY,mid=(maxX+minX)/2;
 const vertices=[-.5,.5].flatMap(d=>points.map(v=>[Math.max(-.5,Math.min(.5,(v[0]-mid)/w)),Math.max(0,Math.min(1,(v[1]-minY)/h)),d]));
 const faces=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
 add('Arco '+z+' '+i,[mid,minY,z],[w,h,.6],'Bricks063','stone',.8,{vertices,faces});
}
for(let i=0;i<4;i++)add('Tábua '+i,[-1.35,i*.24,-1],[.9,.22,.8],'Planks011','wood',1);
add('Painel oxidado',[1.65,.15,3],[.12,1.5,1.2],'PaintedMetal015','metal',1);
return C.validate(p);}
const api={scene,corridor};if(typeof module!=='undefined')module.exports=api;else root.SGMaterialDemo=api;
})(globalThis);
