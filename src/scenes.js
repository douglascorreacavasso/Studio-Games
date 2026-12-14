(function(root){'use strict';const C=typeof module!=='undefined'?require('./project.js'):root.SGCore;
function scene(genre='sci-fi'){let p=C.blank(genre==='sci-fi'?'Vale das sentinelas':genre==='corrida'?'Circuito de veículos':genre==='plataforma'?'Travessia vertical':'Arena '+genre);p.genre=genre;p.area=60;p.environment.biome=genre==='sci-fi'?'valley':'flat';
let add=(id,x,y,z,w,h,d,color,shape='box',extra={})=>p.entities.push(C.entity(id,{position:[x,y,z],size:[w,h,d],color,shape,...extra}));
function rover(id,x,z){add(id,x,0,z,2.2,.8,3.4,'#43586c','box',{role:'item',body:'kinematic',group:id});for(let i of [-1,1])for(let j of [-1,1])add(id+'-roda-'+i+'-'+j,x+i*1.05,0,z+j*1.1,.7,.7,.7,'#25323b','sphere',{role:'item',group:id,body:'kinematic'});}
if(genre==='sci-fi'){add('citadel',0,0,-5,12,.6,10,'#6f8797');add('patamar',0,.6,-5,8,.65,6,'#9eb9c2');for(let i=0;i<8;i++){let x=(i%4-1.5)*4,z=i<4?-10:1;add('coluna-'+i,x,0,z,.85,5+(i%3),.85,'#39c7d8');add('coroa-'+i,x,5+(i%3),z,1.4,.3,1.4,'#b5f0f0')}for(let i=0;i<16;i++){let x=-14+i%4*2,z=-16+Math.floor(i/4)*2;add('caixa-'+i,x,0,z,1.2,1.2,1.2,'#bd9b5b','box',{role:'item'})}for(let i=0;i<10;i++){let x=18+i%2*3,z=-14+i*3;add('tronco-'+i,x,0,z,.5,2,.5,'#785945','cylinder',{role:'environment'});add('copa-'+i,x,1.6,z,3,4,3,'#4d956a','cone',{role:'environment'})}rover('rover',-10,10);rover('rover2',10,10);}
else if(genre==='corrida'){for(let i=0;i<12;i++)add('pista-'+i,0,0,i*4-22,10,.08,4,'#56606a','slab',{role:'environment'});rover('rover',-2,10);rover('rover2',2,10)}
else if(genre==='plataforma'){for(let i=0;i<12;i++)add('plataforma-'+i,i*3-18,i*.45,-5,2.5,.6,3,'#769dd9')}
else {for(let i=0;i<9;i++)add('bloco-'+i,(i%3-1)*5,0,Math.floor(i/3)*5-8,2,1+i%3,2,'#729da9')}
add('jogador',0,0,14,.75,1.8,.75,'#d8dce3','box',{role:'character',body:'kinematic'});p.actors.push({id:'jogador',kind:'player',speed:4,initial:'idle',home:[0,0,14],route:[[0,0,14]],rules:[]});
for(let i=0;i<2;i++){let id='npc-'+i,home=[-6+i*12,0,6];add(id,...home,.8,1.6,.8,'#eab16c','box',{role:'npc',body:'kinematic'});p.actors.push({id,kind:'npc',speed:2,initial:'patrol',home,route:[home,[home[0],0,11]],rules:[{from:'patrol',event:'near',value:4,to:'follow'},{from:'follow',event:'far',value:7,to:'return'},{from:'return',event:'arrived',value:.2,to:'wait'},{from:'wait',event:'timer',value:5,to:'patrol'}]})}
add('teste-gravidade',-5,7,13,1,1,1,'#cf93e2','sphere',{body:'dynamic'});return C.validate(p)}
if(typeof module!=='undefined')module.exports={scene};else root.SGScenes={scene};
})(globalThis);
