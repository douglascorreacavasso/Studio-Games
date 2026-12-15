(function(root){'use strict';const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
function scene(){const p=C.blank('Laboratório PBR — pedra, madeira e metal');p.area=16;p.render={style:'realistic',quality:'high'};p.environment.ground='#77736b';p.environment.sky='#7e9cae';
const add=(id,pos,size,asset,kind,scale=1)=>p.entities.push(C.entity(id,{name:id,position:pos,size,color:'#9d9385',surface:{kind,asset,roughness:.75,metallic:0,scale}}));
// Identical front-facing geometry before/after; a window is an actual opening.
for(const [id,x,y,w,h] of [['lado-esq',-1.65,0,2.1,3.3],['lado-dir',1.65,0,2.1,3.3],['peitoril',0,0,1.2,1.1],['verga',0,2.35,1.2,.95]])add('Parede '+id,[x,y,-1.5],[w,h,.55],'Bricks063','stone',.45);
for(let i=0;i<5;i++){add('Tábua frontal '+i,[-2.7,i*.32,1.65],[1.8,.3,.13],'Planks011','wood',.8);add('Tábua lateral '+i,[-1.87,i*.32,2.4575],[.13,.3,1.485],'Planks011','wood',.8);}
add('Tampa caixa',[-2.7,1.6,2.4],[1.8,.16,1.6],'Planks011','wood',.8);
add('Painel metálico',[2.1,0,1.5],[1.8,2,.16],'PaintedMetal015','metal',.8);
return C.validate(p);}
// Same corridor for every recipe; the geometry is not changed by a quality switch.
function corridor(){const p=C.blank('Corredor de referência — dez níveis');p.area=24;p.render={style:'realistic',quality:'high'};p.environment.sky='#354556';p.environment.ground='#79746c';
const add=(id,position,size,asset,kind,scale=.8,mesh)=>{const e=C.entity(id,{position,size,color:kind==='wood'?'#927354':kind==='metal'?'#767e83':'#9d9385',surface:{kind,asset,roughness:.75,metallic:0,scale}});if(mesh)e.mesh=mesh;p.entities.push(e);};
for(const side of [-1,1]){add('Parede '+side,[side*2.65,0,2],[.6,3.2,16],'Bricks063','stone',.5);for(let z=-4;z<=8;z+=4)add('Pilar '+side+' '+z,[side*2.14,0,z],[.42,2.2,.65],'Bricks063','stone',.7);}
add('Piso',[0,-.18,2],[4.7,.18,16],'Bricks063','stone',.7);add('Cobertura',[0,4.55,2],[5.9,.35,16],'Bricks063','stone',.6);add('Parede final',[0,0,10],[4.7,4.55,.55],'Bricks063','stone',.5);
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
// A masonry reference built from individual editable stones, not a flat textured plane.
function masonry(seed=17,wear=.75){
 const M=typeof module!=='undefined'?require('./mesh.js'):root.SGMesh;
 if(!Number.isInteger(seed)||seed<0||seed>2147483000||!Number.isFinite(wear)||wear<0||wear>1)throw Error('Receita de alvenaria inválida');
 const p=C.blank('Alvenaria — pedras individuais');p.area=14;p.render={style:'realistic',quality:'high',level:7};p.environment.sky='#849bad';p.environment.ground='#77746a';
 const add=(id,position,size,extra)=>p.entities.push(C.entity(id,{position,size,...extra}));
 let serial=0;
 function segment(left,right,row){
  const height=.46,y=row*height,w=right-left;
  const count=Math.max(1,Math.round(w/(.70+(row%2)*.13)));
  let cuts=[left];for(let i=1;i<count;i++){const shift=Math.sin(seed*.19+row*3.17+i*7.37)*.13;cuts.push(left+w*i/count+shift);}cuts.push(right);
  add('argamassa-'+row+'-'+left,[(left+right)/2,y,-.36],[w,height,.23],{color:'#4b4941',surface:{kind:'solid',roughness:1,metallic:0,scale:1}});
  for(let i=0;i<count;i++){
   const x=(cuts[i]+cuts[i+1])/2,stoneSeed=seed+serial++,depth=.48+Math.sin(stoneSeed*2.17)*.065;
   add('pedra-'+stoneSeed,[x,y+.009,.04],[cuts[i+1]-cuts[i]-.018,height-.018,depth],{color:['#9b9588','#817d71','#a9a292','#77786e'][stoneSeed%4],mesh:M.stone(stoneSeed,wear),surface:{kind:'stone',asset:'Rock030',roughness:.88,metallic:0,scale:1.4,...(row<2||stoneSeed%5===0?{layer:{asset:'Ground037',amount:row<2?.85:.4,scale:1.5,metallic:0}}:{})}});
  }
 }
 for(let row=0;row<8;row++){if(row>=2&&row<=4){segment(-3,-.7,row);segment(.7,3,row);}else segment(-3,3,row);}
 add('peitoril',[0,.92,.09],[1.39,.10,.72],{color:'#8f8979',mesh:M.stone(seed+500,wear*.45),surface:{kind:'stone',asset:'Rock030',roughness:.8,metallic:0,scale:1}});
 add('pavimento',[0,-.09,0],[8,.08,5],{color:'#68675d',role:'environment',surface:{kind:'stone',asset:'Bricks063',roughness:.9,metallic:0,scale:.7}});
 return C.validate(p);
}
function lighting(){const p=C.blank('Laboratório de luz e sombras');p.area=16;p.render={style:'realistic',quality:'high',level:5,settings:{shadowStrength:.8}};p.environment.sky='#728da4';p.environment.ground='#8e8c7c';p.entities=[
 C.entity('pilar',{position:[-2,0,0],size:[1.4,3.5,1.4],color:'#c0aa8d',surface:{kind:'stone',asset:'Rock030',scale:1,roughness:.85,metallic:0}}),
 C.entity('esfera',{position:[1.7,0,-1.5],size:[1.8,1.8,1.8],shape:'sphere',color:'#b2805f',surface:{kind:'metal',asset:'PaintedMetal015',scale:1,roughness:.55,metallic:.5}}),
 C.entity('laje',{position:[0,0,2],size:[3,.4,1.4],color:'#b4b2a2',surface:{kind:'stone',asset:'Bricks063',scale:1,roughness:.85,metallic:0}})
 ];return C.validate(p);}
function coloredLighting(){const p=lighting();p.name='Laboratório de iluminação colorida';p.environment.light=.25;p.environment.lights=[{id:'warm',name:'Âmbar',position:[-3,2.6,2],color:'#ff9b42',intensity:5,range:10,enabled:true},{id:'cool',name:'Azul',position:[3,2.2,1],color:'#429dff',intensity:5,range:10,enabled:true}];return C.validate(p);}
const api={scene,corridor,masonry,lighting,coloredLighting};if(typeof module!=='undefined')module.exports=api;else root.SGMaterialDemo=api;
})(globalThis);
