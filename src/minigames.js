(function(root){'use strict';
const C=typeof module!=='undefined'?require('./project.js'):root.SGCore,Q=typeof module!=='undefined'?require('./quality.js'):root.SGQuality;
const rows=[
['Caça às relíquias','rpg','collect','ruins',5],['Labirinto de musgo','aventura','exit','maze',7],['Corrida de checkpoint','corrida','ordered','track',3],['Slalom industrial','corrida','ordered','slalom',5],['Arena de alvos','fps','targets','arena',5],['Defesa do cristal','estrategia','survive','fort',6],['Fuga da sentinela','sci-fi','escape','station',8],['Entrega de suprimentos','simulacao','delivery','town',4],['Coleta na floresta','sobrevivencia','collect','forest',7],['Piso de memória','puzzle','ordered','tiles',2],
['Parque de obstáculos','plataforma','ordered','park',1],['Resgate no cais','aventura','delivery','dock',6],['Expedição à mina','rpg','collect','mine',8],['Travessia do deserto','sobrevivencia','exit','desert',4],['Patrulha da base','sci-fi','ordered','base',9],['Caça aos drones','fps','targets','hangar',6],['Circuito de velocidade','corrida','timed','oval',5],['Jardim das chaves','puzzle','collect','garden',7],['Fuga do castelo','aventura','escape','castle',10],['Estação de carga','simulacao','delivery','cargo',5],
['Templo dos quatro sinais','puzzle','ordered','temple',8],['Guarda da vila','estrategia','survive','village',6],['Ilha dos tesouros','rpg','collect','island',9],['Ponte de inspeção','plataforma','exit','bridge',3],['Bosque encantado','aventura','timed','grove',10],['Oficina de reciclagem','simulacao','delivery','factory',5],['Campo de treinamento','fps','targets','range',4],['Refúgio congelado','sobrevivencia','survive','snow',9],['Ruínas orbitais','sci-fi','escape','orbit',8],['Arena dos portais','estrategia','timed','portals',2]];
const catalog=Object.freeze(rows.map((v,i)=>Object.freeze({id:i+1,name:v[0],genre:v[1],mode:v[2],layout:v[3],level:v[4]})));
const assets=['Bricks063','Planks011','PaintedMetal015'],kinds=['stone','wood','metal'],colors=['#a79882','#986d47','#6f9299'];
const instructions={collect:'Recolha todos os orbes.',exit:'Alcance o portal final.',ordered:'Passe pelos marcadores na ordem numérica.',targets:'Toque os alvos para desativá-los.',survive:'Evite o perseguidor até o tempo terminar.',escape:'Chegue ao portal sem ser alcançado.',delivery:'Pegue a carga amarela e leve ao portal.',timed:'Chegue ao portal antes do tempo acabar.'};
function scene(id){const spec=Number.isInteger(id)&&catalog[id-1];if(!spec)throw Error('Mini-jogo inválido');const p=C.blank(spec.name);p.area=32;p.genre=spec.genre;p.camera='orbit';p.environment={biome:'flat',sky:['#415c72','#8298a2','#354857','#a6b8be','#525e71'][id%5],ground:['#5d6651','#92826d','#747b81','#657b62','#a5afb1'][id%5],light:1.2,fog:.12};Q.apply(p,spec.level);p.render.style=id%5===0?'painted':id%4===0?'arcade':'realistic';
function add(n,x,y,z,w,h,d,m=0,shape='box',extra={}){const e=C.entity(n,{position:[x,y,z],size:[w,h,d],shape,color:colors[m],surface:{kind:kinds[m],asset:assets[m],roughness:.72,metallic:m===2?.65:0,scale:.55},...extra});p.entities.push(e);return e;}
const post=(x,z,i)=>add('estrutura-'+i,x,0,z,.85+(id%4)*.12,1.6+((i+id)%5)*.4,.9,i%3,(i+id)%3===0?'cone':i%2?'cylinder':'box');
const slab=(x,z,w,d,i)=>add('piso-'+i,x,-.09,z,w,.08,d,i%3,'slab',{role:'environment'});
// Distinct layout construction families, each arranged with its own deterministic parameters.
const l=spec.layout;
if(['maze','castle','mine','ruins','temple'].includes(l)){for(let i=0;i<8;i++){const z=-11+i*3;add('muro-'+i,(i%2?1:-1)*(l==='maze'?2.4:5.8),0,z,l==='maze'?2.8:1.2,2.4,1,i%3);post(-8,z,i+10);post(8,z,i+20);}}
else if(['track','slalom','oval','bridge','dock'].includes(l)){for(let i=0;i<10;i++){const z=-13+i*2.8,x=l==='oval'?Math.sin(i*.6)*3:0;slab(x,z,8,2.8,i);post(x-5,z,i);post(x+5,z,i+10);if(l==='slalom')post(i%2?2.6:-2.6,z,i+30);}}
else if(['forest','garden','grove','island','desert','snow'].includes(l)){for(let i=0;i<16;i++){const a=i*2.399+id*.3,r=7+(i%4)*1.4,x=Math.cos(a)*r,z=Math.sin(a)*r;post(x,z,i);add('copa-'+i,x,2,z,2.1,2.5,2.1,i%3,l==='desert'?'sphere':'cone',{role:'environment'});}}
else if(['town','village','fort','factory','cargo','station','base','hangar','orbit'].includes(l)){for(let i=0;i<8;i++){const x=i%2?7:-7,z=-10+Math.floor(i/2)*6;add('edificio-'+i,x,0,z,3.8,2.6+i%3,4,i%3);add('teto-'+i,x,2.6+i%3,z,4.2,.35,4.3,(i+1)%3);post(x*.6,z,i+20);}}
else{for(let i=0;i<12;i++){const a=i*Math.PI/6,r=8+(id%3);post(Math.cos(a)*r,Math.sin(a)*r,i);slab(Math.cos(a)*5,Math.sin(a)*5,2,2,i);}}
// Keep the central play lane free of solid props; art assets remain on both sides.
p.entities=p.entities.filter(e=>e.role==='environment'||Math.abs(e.position[0])>e.size[0]/2+1.6);
for(let i=0;i<3;i++){let x=-3+i*3,z=12;while(p.entities.some(e=>e.role!=='environment'&&Math.abs(e.position[0]-x)<e.size[0]/2+.8&&Math.abs(e.position[2]-z)<e.size[2]/2+.8)&&z>7)z-=.5;add('amostra-'+i,x,0,z,1.6,1.3,1.6,i,['box','cylinder','sphere'][i]);}
const marker=(name,x,z,color,shape='sphere')=>add(name,x,.08,z,.65,.65,.65,0,shape,{surface:undefined,color,role:'environment'});
add('player',0,0,10,.65,1.45,.65,1,'box',{surface:undefined,color:'#f4e5aa',role:'character',body:'kinematic'});
p.actors.push({id:'player',kind:'player',speed:5,initial:'idle',home:[0,0,10],route:[[0,0,10]],rules:[]});
const mode=spec.mode,targets=[];
if(['collect','targets','ordered'].includes(mode)){for(let i=0;i<4+(id%3);i++){let x=mode==='ordered'?(i%2?.7:-.7):((i*5+id)%3-1)*.65,z=7-i*3;let k='objetivo-'+(i+1);marker(k,x,z,mode==='targets'?'#ff7270':mode==='ordered'?'#57d5ff':'#ffd65b');targets.push(k);}}
else if(mode==='delivery'){marker('carga',0,4,'#ffd65b','box');targets.push('carga');}
if(['exit','escape','timed','delivery'].includes(mode)){marker('portal',0,-11,'#64ffa8','cylinder');targets.push('portal');}
if(['survive','escape'].includes(mode)){add('perseguidor',0,0,-7,.8,1.55,.8,2,'box',{surface:undefined,color:'#f05e66',role:'npc',body:'kinematic'});p.actors.push({id:'perseguidor',kind:'npc',speed:2.2,initial:'follow',home:[0,0,-7],route:[[0,0,-7]],rules:[]});}
p.challenge={mode,targets,seconds:mode==='survive'?12:mode==='timed'?25:90,description:instructions[mode],id};return C.validate(p);}
function create(p){if(!p.challenge)return null;return {spec:C.clone(p.challenge),done:[],status:'playing',elapsed:0};}
function step(s,runtime){if(!s||s.status!=='playing')return s;const p=runtime.p,player=p.actors.find(a=>a.kind==='player'),e=p.entities.find(e=>e.id===player?.id);if(!e){s.status='lost';return s;}s.elapsed=runtime.t;const near=o=>o&&Math.hypot(o.position[0]-e.position[0],o.position[2]-e.position[2])<1.25;const mode=s.spec.mode;
if(['escape','survive'].includes(mode)&&near(p.entities.find(o=>o.id==='perseguidor'))){s.status='lost';return s;}
if(mode==='survive'){if(s.elapsed>=s.spec.seconds)s.status='won';return s;}
if(s.elapsed>=s.spec.seconds){s.status='lost';return s;}
const pending=s.spec.targets.filter(id=>!s.done.includes(id));const candidates=['ordered','delivery'].includes(mode)?pending.slice(0,1):pending;
for(const id of candidates){if(near(p.entities.find(o=>o.id===id))){s.done.push(id);p.entities=p.entities.filter(o=>o.id!==id);}}
if(s.done.length===s.spec.targets.length)s.status='won';return s;}
function hud(s){if(!s)return '';const progress=s.spec.mode==='survive'?'Sobrevivência: '+Math.min(Math.floor(s.elapsed),s.spec.seconds)+'/'+s.spec.seconds+' s':s.spec.mode==='delivery'?(s.done.includes('carga')?'Carga recolhida — siga ao portal':'Recolha a carga amarela'):s.spec.mode==='ordered'&&s.status==='playing'?'Próximo marcador: '+(s.done.length+1)+'/'+s.spec.targets.length:s.done.length+'/'+s.spec.targets.length;return (s.status==='won'?'VITÓRIA':s.status==='lost'?'FIM DE JOGO':'EM JOGO')+' · '+s.spec.description+' · '+progress+' · '+Math.max(0,Math.ceil(s.spec.seconds-s.elapsed))+' s';}
const api={catalog,scene,create,step,hud};if(typeof module!=='undefined')module.exports=api;else root.SGMini=api;
})(globalThis);
