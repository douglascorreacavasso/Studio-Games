(function installFireStudy(root){'use strict';
// Original procedural experiments inspired by visual characteristics, not copied reference pixels.
const profiles=[
{id:'stylized',label:'Chama estilizada',refs:[1],category:'flame',tongues:6,reach:.92,warp:.16,detail:.12,smoke:0,embers:0},
{id:'wind',label:'Chama inclinada e brasas',refs:[2,6],category:'flame',tongues:5,reach:.75,warp:.23,detail:.42,smoke:.05,embers:.36},
{id:'turbulent',label:'Chama turbulenta densa',refs:[3,7],category:'flame',tongues:10,reach:.98,warp:.19,detail:.74,smoke:0,embers:.04},
{id:'front',label:'Frente de fogo e fumaça',refs:[4,5],category:'flame',tongues:9,reach:.62,warp:.14,detail:.42,smoke:.28,embers:.07},
{id:'energy',label:'Campo incandescente estilizado',refs:[8],category:'energy'},
{id:'embers',label:'Faíscas e brasas suspensas',refs:[9],category:'particles'},
{id:'magma',label:'Magma com crosta escura',refs:[10],category:'surface'}
];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,fract=x=>x-Math.floor(x),smooth=x=>x*x*(3-2*x);
function hash(x,y,s){return fract(Math.sin(x*127.1+y*311.7+s*17.13)*43758.5453123);}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y));return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b);}
function fbm(x,y,s){return .57*noise(x,y,s)+.29*noise(x*2.03,y*2.03,s+17)+.14*noise(x*4.07,y*4.07,s+37);}
const ramp=[[.10,.008,.002],[.73,.055,.006],[1,.31,.018],[1,.68,.10],[1,.96,.69]];
function heatColor(h){const q=clamp(h)*4,i=Math.min(3,Math.floor(q));return ramp[i].map((v,k)=>mix(v,ramp[i+1][k],q-i));}
function recipe(id,seed=17){const p=profiles.find(x=>x.id===id);if(!p||!Number.isInteger(seed)||seed<0||seed>1000000)throw Error('Receita de fogo inválida');return {schema:'studio.games.fire-study/1',id,seed,category:p.category,refs:p.refs.slice()};}
function sample(r,u,v,time=0){const p=profiles.find(x=>x.id===r.id),s=r.seed;
 if(!p||!Number.isFinite(u)||!Number.isFinite(v)||!Number.isFinite(time))throw Error('Amostra inválida');
 const y=1-clamp(v),x=clamp(u);let a=0,e=0,heat=0,smoke=0,base=[0,0,0];
 if(p.category==='surface'||p.category==='energy'){
  const nx=x*5+1.1*fbm(x*4,y*4,s),ny=y*5+1.1*fbm(x*4+21,y*4,s);let d1=10,d2=10;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const gx=Math.floor(nx)+i,gy=Math.floor(ny)+j,d=Math.hypot(gx+hash(gx,gy,s)-nx,gy+hash(gx,gy,s+1)-ny);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  const seam=1-smooth(clamp((d2-d1)/.16)),grain=fbm(x*48,y*48,s+5);
  if(p.category==='surface'){a=1;heat=clamp(seam*(.45+.5*grain));e=heat*.92;base=[.035+.10*grain,.025+.055*grain,.022+.04*grain].map((q,k)=>mix(q,heatColor(heat)[k],clamp(seam*.9)));}else{a=1;heat=clamp(.35+.65*seam+.15*fbm(nx*3,ny*3-time*.2,s));e=heat;base=heatColor(heat);}
 }else if(p.category==='particles'){
  const px=x*42,py=(y-time*.14)*24,ix=Math.floor(px),iy=Math.floor(py),d=Math.hypot(fract(px)-hash(ix,iy,s),fract(py)-hash(ix,iy,s+1)),mask=hash(ix,iy,s+2)>.71?1:0;
  a=mask*clamp(1-d/.18)*(.3+.7*hash(ix,iy,s+3));e=a;heat=.65+.35*hash(ix,iy,s+4);base=heatColor(heat);
 }else{
  const drift=p.id==='wind'?.23*y:0,warp=(fbm(x*4,y*4-time*.75,s)-.5)*p.warp,xx=x-drift+warp;
  const phase=xx*p.tongues,idx=Math.floor(phase),local=fract(phase),top=p.reach*(.42+.58*noise(idx*2,time*.5,s+11)),q=clamp(y/Math.max(.04,top)),width=.47*(1-q)**.65;
  const core=clamp((width-Math.abs(local-.5+(noise(idx+y*3,time*.8,s+8)-.5)*.25))/.12);
  const envelope=1-smooth(clamp((y-top+.10)/.10)),detail=fbm(x*13,y*11-time*2,s+29);
  const foot=(1-smooth(clamp(y/.13)))*.8;
  a=clamp(Math.max(foot,core*envelope*(1-p.detail*.5+p.detail*.5*detail)));
  heat=clamp(.36+.53*core+.20*detail-.27*q);
  if(p.id==='stylized')heat=Math.round(heat*5)/5;
  smoke=p.smoke*clamp((fbm(x*6,y*6-time*.35,s+45)-.39)*2)*smooth(clamp((y-.25)/.45))*(1-a);
  const px=x*35,py=(y-time*.18)*25,ix=Math.floor(px),iy=Math.floor(py),d=Math.hypot(fract(px)-hash(ix,iy,s+61),fract(py)-hash(ix,iy,s+62));
  const spark=hash(ix,iy,s+63)>1-p.embers*.35?clamp(1-d/.13)*smooth(clamp(y/.2)):0;
  const flame=a;a=clamp(a+smoke+spark);e=clamp(flame*heat+spark);base=heatColor(heat).map((c,k)=>a>0?clamp((c*flame+smoke*.22+heatColor(.9)[k]*spark)/a):0);
 }
 return {rgb:base.map(q=>clamp(q)),alpha:a,emission:e,smoke};
}
function render(r,width,height,time=0){recipe(r.id,r.seed);if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>512||height>512)throw Error('Prévia limitada a 512 px');const rgba=new Uint8ClampedArray(width*height*4),emission=new Uint8ClampedArray(width*height);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const q=sample(r,(x+.5)/width,(y+.5)/height,time),i=y*width+x;for(let k=0;k<3;k++)rgba[i*4+k]=Math.round(q.rgb[k]*255);rgba[i*4+3]=Math.round(q.alpha*255);emission[i]=Math.round(q.emission*255);}return {rgba,emission};}
// A periodic cross-fade of two time windows gives a loop with matching endpoints.
// Mix color in premultiplied form, then recover straight alpha for PNG.
function loopFrame(r,size,phase,duration){if(!Number.isFinite(phase)||!Number.isFinite(duration)||duration<.5||duration>8)throw Error('Ciclo inválido');const t=fract(phase),a=render(r,size,size,t*duration),b=render(r,size,size,(t-1)*duration),w=smooth(t),rgba=new Uint8ClampedArray(a.rgba.length),emission=new Uint8ClampedArray(a.emission.length);for(let i=0;i<emission.length;i++){const j=i*4,aa=a.rgba[j+3]/255,ab=b.rgba[j+3]/255,alpha=mix(aa,ab,w);rgba[j+3]=Math.round(alpha*255);for(let k=0;k<3;k++)rgba[j+k]=alpha>0?Math.round(mix(a.rgba[j+k]*aa,b.rgba[j+k]*ab,w)/alpha):0;emission[i]=Math.round(mix(a.emission[i],b.emission[i],w));}return {rgba,emission};}
function atlas(r,{size=64,frames=16,fps=12}={}){const p=recipe(r.id,r.seed);if(p.category==='surface')throw Error('Magma estático: use a bancada de superfícies');if(![16,32,64,128].includes(size)||![4,8,16,32].includes(frames)||!Number.isInteger(fps)||fps<4||fps>24||frames/fps<.5||frames/fps>8)throw Error('Configuração de atlas inválida');const columns=frames===4?2:frames<=16?4:8,rows=frames/columns,width=columns*size,height=rows*size,rgba=new Uint8ClampedArray(width*height*4),emission=new Uint8ClampedArray(width*height*4),rects=[];for(let i=0;i<frames;i++){const x=i%columns*size,y=Math.floor(i/columns)*size,q=loopFrame(p,size,i/frames,frames/fps);rects.push({x,y,w:size,h:size,durationMs:1000/fps});for(let j=0;j<size;j++){rgba.set(q.rgba.subarray(j*size*4,(j+1)*size*4),((y+j)*width+x)*4);for(let k=0;k<size;k++){const a=((y+j)*width+x+k)*4,v=q.emission[j*size+k];emission[a]=emission[a+1]=emission[a+2]=v;emission[a+3]=255;}}}return {width,height,rgba,emission,manifest:{schema:'studio.games.fire-atlas/1',recipe:p,width,height,columns,rows,frameSize:size,frames:rects,fps,loop:true,alpha:'straight',emission:'grayscale',source:'procedural',review:'pending'}};}
const runtimeSource=()=> '('+installFireStudy.toString()+')(globalThis);';const api={profiles,recipe,sample,render,loopFrame,atlas,runtimeSource};if(typeof module!=='undefined')module.exports=api;else root.SGFireStudy=api;
})(globalThis);
