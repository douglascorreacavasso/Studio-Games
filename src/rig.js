(function(root){'use strict';
// Fixed humanoid bind skeleton in normalized entity coordinates. Parent indices are topological.
const bones=[
 ['pelvis',-1,[0,.49,0]],['spine',0,[0,.58,0]],['chest',1,[0,.72,0]],['neck',2,[0,.82,0]],['head',3,[0,.86,0]],
 ['upperArmL',2,[.145,.74,0]],['forearmL',5,[.28,.59,0]],['handL',6,[.365,.455,0]],
 ['upperArmR',2,[-.145,.74,0]],['forearmR',8,[-.28,.59,0]],['handR',9,[-.365,.455,0]],
 ['thighL',0,[.09,.49,0]],['shinL',11,[.105,.265,0]],['footL',12,[.11,.07,0]],
 ['thighR',0,[-.09,.49,0]],['shinR',14,[-.105,.265,0]],['footR',15,[-.11,.07,0]]
];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>scale(a,1/(Math.hypot(...a)||1)),mul=(a,b)=>a.map((v,i)=>v*b[i]);
const identity=()=>[[1,0,0],[0,1,0],[0,0,1]],apply=(m,v)=>m.map(row=>dot(row,v)),matrixMul=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((s,x,k)=>s+x*b[k][j],0)));
function rotation(a){const [x,y,z]=a.map(v=>v*Math.PI/180),cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);return matrixMul([[cz,-sz,0],[sz,cz,0],[0,0,1]],matrixMul([[cy,0,sy],[0,1,0],[-sy,0,cy]],[[1,0,0],[0,cx,-sx],[0,sx,cx]]));}
function body(){
 const vertices=[],faces=[],weights=[];
 const w=(i,j,t)=>j===undefined?[[i,1]]:[[i,1-t],[j,t]];
 // Each limb has continuous ring topology across its joints; body has separate closed shells.
 function tube(nodes,seg=12){
  const start=vertices.length;
  for(let i=0;i<nodes.length;i++){
   const [c,r,d,weight]=nodes[i],prev=nodes[Math.max(0,i-1)][0],next=nodes[Math.min(nodes.length-1,i+1)][0],axis=unit(sub(next,prev)),u=unit(cross(axis,[0,0,1])),v=unit(cross(axis,u));
   for(let j=0;j<seg;j++){const a=j*2*Math.PI/seg;vertices.push(add(c,add(scale(u,Math.cos(a)*r),scale(v,Math.sin(a)*d))));weights.push(weight.map(x=>x.slice()));}
  }
  for(let i=0;i<nodes.length-1;i++)for(let j=0;j<seg;j++){const a=start+i*seg+j,b=start+i*seg+(j+1)%seg,c=b+seg,d=a+seg;faces.push([a,b,d],[b,c,d]);}
  const bottom=vertices.length;vertices.push(nodes[0][0].slice(),nodes.at(-1)[0].slice());weights.push(nodes[0][3].map(x=>x.slice()),nodes.at(-1)[3].map(x=>x.slice()));const end=start+(nodes.length-1)*seg;
  for(let j=0;j<seg;j++){const k=(j+1)%seg;faces.push([bottom,start+k,start+j],[bottom+1,end+j,end+k]);}
 }
 tube([[[0,.435,0],.065,.075,w(0)],[[0,.49,0],.13,.115,w(0)],[[0,.56,0],.105,.09,w(0,1,.5)],[[0,.65,0],.135,.105,w(1,2,.45)],[[0,.73,0],.16,.105,w(2)],[[0,.79,0],.09,.075,w(2,3,.5)],[[0,.845,0],.045,.055,w(3)]]);
 tube([[[0,.835,0],.043,.055,w(3,4,.5)],[[0,.875,0],.075,.095,w(4)],[[0,.93,0],.085,.10,w(4)],[[0,.98,0],.04,.05,w(4)]]);
 for(const [s,u,f,h,t,k,foot] of [[1,5,6,7,11,12,13],[-1,8,9,10,14,15,16]]){
  tube([[[s*.125,.75,0],.044,.062,w(2,u,.6)],[[s*.18,.70,0],.055,.065,w(u)],[[s*.255,.615,0],.046,.055,w(u,f,.25)],[[s*.28,.59,0],.04,.049,w(u,f,.5)],[[s*.31,.545,0],.041,.045,w(f)],[[s*.365,.455,0],.026,.034,w(f,h,.5)],[[s*.394,.415,0],.036,.043,w(h)],[[s*.421,.385,0],.02,.03,w(h)]]);
  tube([[[s*.085,.505,0],.063,.085,w(0,t,.5)],[[s*.09,.45,0],.073,.09,w(t)],[[s*.102,.31,0],.052,.065,w(t,k,.2)],[[s*.105,.265,0],.044,.057,w(t,k,.5)],[[s*.108,.22,0],.053,.06,w(k)],[[s*.11,.09,0],.032,.045,w(k,foot,.35)],[[s*.11,.065,0],.032,.045,w(k,foot,.6)],[[s*.11,.035,0],.04,.06,w(foot)]]);
  tube([[[s*.11,.012,.025],.035,.042,w(foot)],[[s*.11,.032,.025],.048,.08,w(foot)],[[s*.11,.066,.025],.035,.045,w(foot)]]);
 }
 return {mesh:{vertices,faces},rig:{type:'humanoid-v1',pose:{},weights}};
}
function valid(mesh,rig){return !!(mesh&&rig&&rig.type==='humanoid-v1'&&rig.pose&&typeof rig.pose==='object'&&!Array.isArray(rig.pose)&&Object.entries(rig.pose).every(([k,v])=>bones.some(b=>b[0]===k)&&Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=180))&&Array.isArray(rig.weights)&&rig.weights.length===mesh.vertices.length&&rig.weights.every(w=>Array.isArray(w)&&w.length>=1&&w.length<=4&&new Set(w.map(x=>Array.isArray(x)?x[0]:null)).size===w.length&&w.every(x=>Array.isArray(x)&&x.length===2&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<bones.length&&Number.isFinite(x[1])&&x[1]>=0&&x[1]<=1)&&Math.abs(w.reduce((s,x)=>s+x[1],0)-1)<1e-6));}
function transforms(rig,size,pose=rig.pose){const result=[];for(const [name,parent,coord] of bones){const bind=mul(coord,size),r=rotation(pose[name]||[0,0,0]);if(parent<0)result.push({bind,origin:bind,matrix:r});else{const p=result[parent];result.push({bind,origin:add(p.origin,apply(p.matrix,sub(bind,p.bind))),matrix:matrixMul(p.matrix,r)});}}return result;}
function deform(mesh,rig,size,pose=rig.pose){const t=transforms(rig,size,pose);return mesh.vertices.map((v,i)=>{const p=mul(v,size);return rig.weights[i].reduce((out,[b,w])=>{const q=t[b];return add(out,scale(add(q.origin,apply(q.matrix,sub(p,q.bind))),w));},[0,0,0]);});}
function preset(name){if(name==='rest')return {};if(name==='wave')return {upperArmL:[0,0,90],forearmL:[0,0,30]};if(name==='stride')return {thighL:[25,0,0],thighR:[-25,0,0],shinL:[-25,0,0],upperArmL:[-20,0,0],upperArmR:[20,0,0]};throw Error('Pose inválida');}
const api={bones,body,valid,transforms,deform,preset};if(typeof module!=='undefined')module.exports=api;else root.SGRig=api;
})(globalThis);
