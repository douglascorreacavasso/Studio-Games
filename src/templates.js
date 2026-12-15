(function(root){'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),W=800,H=450,DT=1/120;
const catalog=[
{id:'line',name:'Pulso na linha',dimension:'1D',genre:'ritmo e precisão',description:'Mova-se em um único eixo, recolha três sinais e evite a barreira móvel.',controls:'← →',defaults:{speed:210,time:20}},
{id:'platform',name:'Ilhas e moedas',dimension:'2D',genre:'plataforma lateral',description:'Corra, salte sobre o vão e alcance a bandeira após recolher moedas.',controls:'← → · Espaço salta',defaults:{speed:210,jump:410,gravity:900}},
{id:'flight',name:'Asas entre torres',dimension:'2D',genre:'voo de impulso',description:'Atravesse três pares de torres sem tocar nas bordas.',controls:'Espaço dá impulso',defaults:{speed:145,gravity:650,impulse:250,gap:175}},
{id:'launch',name:'Estilingue orbital',dimension:'2D',genre:'lançamento balístico',description:'Ajuste ângulo e força; derrube o alvo com uma esfera.',controls:'← → ângulo · ↑ ↓ força · Espaço lança',defaults:{gravity:420,power:465,angle:42}},
{id:'shooter',name:'Defesa estelar',dimension:'2D',genre:'arcade de projéteis fictícios',description:'Desvie dos drones e acerte três alvos no espaço.',controls:'← → · Espaço dispara',defaults:{speed:260,projectile:500,enemySpeed:42}},
{id:'gears',name:'Oficina de engrenagens',dimension:'2D',genre:'puzzle mecânico',description:'Conecte a transmissão usando os dois espaços; a saída deve girar em sentido oposto à entrada.',controls:'1 / 2 alternam engrenagens · Espaço testa',defaults:{teeth:12,drive:20}},
{id:'mystery',name:'Arquivo de sinais',dimension:'2D',genre:'mistério e dedução',description:'Leia as pistas e escolha a sequência correta de três símbolos.',controls:'1 2 3 escolhem · R reinicia',defaults:{code:[2,1,3],attempts:3}},
{id:'maze',name:'Labirinto das chaves',dimension:'2D',genre:'exploração top-down',description:'Contorne as paredes, encontre a chave e abra a saída.',controls:'Setas',defaults:{speed:185,time:45}}
];
const bounds={speed:[60,350],time:[5,120],jump:[280,550],gravity:[200,1200],impulse:[150,360],gap:[130,230],power:[220,600],angle:[15,75],projectile:[250,750],enemySpeed:[15,100],teeth:[8,24],drive:[10,60],attempts:[1,5]};
function validate(p){const c=catalog.find(x=>x.id===p?.template);if(!c||p.schema!=='studio.games.template/1'||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||p.dimension!==c.dimension||!p.params||Array.isArray(p.params)||Object.keys(p.params).length!==Object.keys(c.defaults).length)throw Error('Modelo inválido');for(const k of Object.keys(c.defaults)){const v=p.params[k];if(k==='code'){if(!Array.isArray(v)||v.length!==3||v.some(n=>![1,2,3].includes(n)))throw Error('Código inválido');}else if(!Number.isFinite(v)||v<bounds[k][0]||v>bounds[k][1]||(['teeth','attempts'].includes(k)&&!Number.isInteger(v)))throw Error('Parâmetro inválido: '+k);}if(p.layout!==undefined)validateLayout(p.template,p.layout);if(p.transmission!==undefined){const t=p.transmission;if(p.template!=='gears'||!t||!Array.isArray(t.teeth)||t.teeth.length!==4||t.teeth.some(n=>!Number.isInteger(n)||n<8||n>24)||!Number.isFinite(t.torque)||t.torque<1||t.torque>100||!Number.isFinite(t.load)||t.load<0||t.load>100||!Number.isFinite(t.efficiency)||t.efficiency<.5||t.efficiency>1)throw Error('Transmissão inválida');}return p;}
function template(id){const c=catalog.find(x=>x.id===id);if(!c)throw Error('Modelo desconhecido');return validate({schema:'studio.games.template/1',template:id,name:c.name,dimension:c.dimension,params:clone(c.defaults)});}
const rect=(x,y,w,h)=>({x,y,w,h}),overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const editable=['line','platform','maze'];
function validateLayout(id,l){
 if(!editable.includes(id)||!l||Object.keys(l).some(k=>!['player','solids','items','goal'].includes(k)))throw Error('Layout não suportado');
 const valid=b=>b&&Object.keys(b).length===4&&['x','y','w','h'].every(k=>Number.isFinite(b[k]))&&b.x>=0&&b.y>=0&&b.w>=8&&b.h>=8&&b.x+b.w<=W&&b.y+b.h<=H;
 if(!valid(l.player)||!Array.isArray(l.solids)||l.solids.length>100||!Array.isArray(l.items)||!l.items.length||l.items.length>100||![...l.solids,...l.items].every(valid)||(id==='line'?l.goal!==null||l.solids.length!==0:!valid(l.goal)))throw Error('Layout inválido ou fora do mapa');
 if(id==='line'&&(l.player.y!==213||l.player.h!==24||l.items.some(b=>b.y!==211||b.h!==28)))throw Error('Respeite o eixo único');
 const objects=[l.player,...l.items,...(l.goal?[l.goal]:[])];
 if(objects.some(b=>l.solids.some(o=>overlap(b,o)))||l.solids.some((b,i)=>l.solids.slice(i+1).some(o=>overlap(b,o)))||objects.some((b,i)=>objects.slice(i+1).some(o=>overlap(b,o))))throw Error('Objetos sobrepostos no layout');
 return l;
}
function layout(p){if(!editable.includes(p.template))throw Error('Modelo sem editor de mapa');const s=create(p);return clone({player:s.player,solids:s.solids,items:s.items,goal:s.goal||null});}
function create(p){validate(p);const s={project:clone(p),status:'playing',tick:0,t:0,score:0,player:rect(40,200,24,24),vx:0,vy:0,solids:[],items:[],bullets:[],last:{},acc:0};switch(p.template){
case 'line':s.player=rect(40,213,24,24);s.items=[150,300,450].map(x=>rect(x,211,18,28));s.hazard=rect(365,205,24,40);s.hazardActive=false;break;
case 'platform':s.player=rect(40,336,24,24);s.solids=[rect(0,360,300,90),rect(365,360,435,90),rect(470,270,100,16),rect(610,210,110,16)];s.items=[rect(150,330,18,18),rect(440,330,18,18)];s.goal=rect(750,302,18,58);s.grounded=true;break;
case 'flight':s.player=rect(120,210,25,25);s.pipes=[400,650,900].map((x,i)=>({x,y:190+i%2*40,passed:false}));break;
case 'launch':s.player=rect(65,355,18,18);s.goal=rect(560,330,65,50);s.angle=p.params.angle;s.power=p.params.power;s.launched=false;s.shots=0;break;
case 'shooter':s.player=rect(387,395,26,26);s.items=[140,390,640].map(x=>rect(x,55,35,25));s.cool=0;break;
case 'gears':s.slots=[false,false];s.tested=false;s.angles=[0,0,0,0];s.transmission=transmission(p,s.slots);break;
case 'mystery':s.sequence=[];s.attempts=p.params.attempts;break;
case 'maze':s.player=rect(35,40,20,20);s.solids=[rect(200,0,24,300),rect(400,150,24,300),rect(600,0,24,300)];s.items=[rect(300,365,22,22)];s.goal=rect(742,35,35,40);break;
}if(p.layout){const l=clone(p.layout);s.player=l.player;s.solids=l.solids;s.items=l.items;s.goal=l.goal;if(p.template==='platform')s.grounded=s.solids.some(b=>Math.abs(s.player.y+s.player.h-b.y)<1e-7&&s.player.x+s.player.w>b.x&&s.player.x<b.x+b.w);}return s;}
function move(s,axis,delta){const e=s.player,k=axis==='x'?'w':'h',other=axis==='x'?'y':'x',ok=axis==='x'?'h':'w';let next=e[axis]+delta,hit=false;for(const b of s.solids){if(e[other]+e[ok]<=b[other]||e[other]>=b[other]+b[ok])continue;if(delta>0&&e[axis]+e[k]<=b[axis]+1e-7&&next+e[k]>b[axis]){next=Math.min(next,b[axis]-e[k]);hit=true;}if(delta<0&&e[axis]>=b[axis]+b[k]-1e-7&&next<b[axis]+b[k]){next=Math.max(next,b[axis]+b[k]);hit=true;}}e[axis]=next;return hit;}
function collect(s){s.items=s.items.filter(b=>{if(overlap(s.player,b)){s.score++;return false;}return true;});}
// Ideal gear train with efficiency and resisting load. No tooth contact solver or inertia.
function transmission(p,slots){const t=p.transmission||{teeth:Array(4).fill(p.params.teeth),torque:20,load:5,efficiency:.95},connected=[true,!!slots[0],!!slots[0]&&!!slots[1],slots.every(Boolean)],ratio=t.teeth[0]/t.teeth[3],available=t.torque/ratio*t.efficiency**3,stalled=connected[3]&&available<t.load;return {teeth:t.teeth.slice(),speed:t.teeth.map((n,i)=>connected[i]&&!stalled?p.params.drive*t.teeth[0]/n*(i%2?-1:1):0),available,load:t.load,stalled,connected};}
function tick(s,input={}){if(s.status!=='playing')return s;const p=s.project.params,e=s.player,edge=k=>!!input[k]&&!s.last[k],x=(input.right?1:0)-(input.left?1:0),y=(input.down?1:0)-(input.up?1:0);s.tick++;s.t=s.tick*DT;
switch(s.project.template){
case 'line':e.x=clamp(e.x+x*p.speed*DT,0,W-e.w);s.hazard.x=365+12*Math.sin(s.t*2);s.hazardActive=s.t%3>=2;collect(s);if(s.hazardActive&&overlap(e,s.hazard)||s.t>=p.time)s.status='lost';else if(!s.items.length)s.status='won';break;
case 'platform':move(s,'x',x*p.speed*DT);e.x=clamp(e.x,0,W-e.w);if(edge('action')&&s.grounded){s.vy=-p.jump;s.grounded=false;}s.vy+=p.gravity*DT;const hit=move(s,'y',s.vy*DT);s.grounded=hit&&s.vy>=0;if(hit)s.vy=0;collect(s);if(e.y>H)s.status='lost';else if(!s.items.length&&overlap(e,s.goal))s.status='won';break;
case 'flight':if(edge('action'))s.vy=-p.impulse;s.vy+=p.gravity*DT;e.y+=s.vy*DT;for(const b of s.pipes){b.x-=p.speed*DT;const top=b.y-p.gap/2,bottom=b.y+p.gap/2;if(overlap(e,rect(b.x,0,48,top))||overlap(e,rect(b.x,bottom,48,H-bottom)))s.status='lost';if(!b.passed&&b.x+48<e.x){b.passed=true;s.score++;}}if(e.y<0||e.y+e.h>H)s.status='lost';if(s.score===3&&s.status==='playing')s.status='won';break;
case 'launch':if(!s.launched){s.angle=clamp(s.angle+x*45*DT,15,75);s.power=clamp(s.power-y*120*DT,220,600);if(edge('action')){s.launched=true;s.shots++;const a=s.angle*Math.PI/180;s.vx=Math.cos(a)*s.power;s.vy=-Math.sin(a)*s.power;}}else{s.vy+=p.gravity*DT;e.x+=s.vx*DT;e.y+=s.vy*DT;if(overlap(e,s.goal)){s.score=1;s.status='won';}else if(e.x>W||e.y>380||e.y<-300){s.launched=false;e.x=65;e.y=355;if(s.shots>=3)s.status='lost';}}break;
case 'shooter':e.x=clamp(e.x+x*p.speed*DT,0,W-e.w);s.cool-=DT;if(input.action&&s.cool<=0){s.bullets.push(rect(e.x+10,e.y-8,6,12));s.cool=.25;}for(const b of s.items)b.y+=p.enemySpeed*DT;for(const b of s.bullets){b.y-=p.projectile*DT;const i=s.items.findIndex(t=>overlap(b,t));if(i>=0){s.items.splice(i,1);s.score++;b.dead=true;}}s.bullets=s.bullets.filter(b=>!b.dead&&b.y>-12);if(s.items.some(b=>b.y+b.h>=e.y))s.status='lost';else if(!s.items.length)s.status='won';break;
case 'gears':for(let i=0;i<2;i++)if(edge('n'+(i+1)))s.slots[i]=!s.slots[i];s.transmission=transmission(s.project,s.slots);s.angles=s.angles.map((a,i)=>a+s.transmission.speed[i]*DT);if(edge('action')){s.tested=true;if(s.slots.every(Boolean)&&!s.transmission.stalled){s.status='won';s.score=1;}}break;
case 'mystery':for(let i=1;i<=3;i++)if(edge('n'+i)&&s.status==='playing'){s.sequence.push(i);if(s.sequence.length===3){if(s.sequence.every((v,j)=>v===p.code[j])){s.status='won';s.score=1;}else{--s.attempts;s.sequence=[];if(!s.attempts)s.status='lost';}}}break;
case 'maze':move(s,'x',x*p.speed*DT/(x&&y?Math.SQRT2:1));move(s,'y',y*p.speed*DT/(x&&y?Math.SQRT2:1));e.x=clamp(e.x,0,W-e.w);e.y=clamp(e.y,0,H-e.h);collect(s);if(!s.items.length&&overlap(e,s.goal))s.status='won';else if(s.t>=p.time)s.status='lost';break;
}s.last={...input};return s;}
function step(s,seconds,input={}){if(!Number.isFinite(seconds)||seconds<0||seconds>.25)throw Error('Passo inválido');s.acc+=seconds;while(s.acc+1e-10>=DT){s.acc-=DT;tick(s,input);}return s;}
const api={catalog,template,validate,create,tick,step,overlap,editable,layout,validateLayout,transmission,W,H,DT};if(typeof module!=='undefined')module.exports=api;else root.SGTemplates=api;
})(globalThis);
