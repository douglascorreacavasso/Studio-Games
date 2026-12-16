(function(root){'use strict';
const bounds=[0,.16,.20,.76,.85,1],ys=[0,.045,.075,.12,.16,.20,.76,.80,.85,.90,.96,1];
const profiles={wood:[.57,.62,.62,.48,.48,.38,.36,.48,.48,.60,.53,.38],stone:[.68,.68,.58,.55,.43,.43,.40,.46,.56,.62,.62,.47],fire:[.60,.60,.48,.45,.39,.47,.38,.49,.35,.49,.35,.13],ice:[.62,.63,.50,.42,.37,.44,.43,.35,.48,.33,.23,.015]};
const assets={wood:Array(5).fill('CustomV18WoodBoard'),stone:['CustomV16PillarPlinth','CustomV16ArchMasonry','CustomV16RockSurface','CustomV18StoneBlock','CustomV16PillarStone'],fire:Array(5).fill('CustomV16RockSurface'),ice:['CustomV18Ice','CustomV18Glass','CustomV18Water','CustomV18Glass','CustomV18Ice']};
function physicalUV(x,y,z,repeat,radius,reference=0){const a=Math.atan2(z,x)/(2*Math.PI)+.5;const u=a+Math.round(reference-a);return [u*Math.max(1,Math.round(2*Math.PI*radius/repeat[0])),y/repeat[1]];}
function slotAt(y){return 'section'+Math.min(4,Math.max(0,bounds.findIndex((v,i)=>i>0&&y<v)-1===-2?4:bounds.findIndex((v,i)=>i>0&&y<v)-1));}
function radius(kind,y){const p=profiles[kind];let i=ys.findIndex(v=>v>=y);if(i<=0)return p[0]/Math.max(...p)*.5;const t=(y-ys[i-1])/(ys[i]-ys[i-1]);return (p[i-1]*(1-t)+p[i]*t)/Math.max(...p)*.5;}
function build(kind,diameter=1,height=2.85,segments=16){if(!profiles[kind]||!Number.isFinite(diameter)||diameter<.1||diameter>20||!Number.isFinite(height)||height<.2||height>6||!Number.isInteger(segments)||segments<8||segments>32)throw Error('Dimensões de totem inválidas');const levels=[...ys,...bounds];if(kind==='wood')for(let y=.1;y<height;y+=.1)levels.push(Math.max(0,(y-.0015)/height),y/height,Math.min(1,(y+.0015)/height));const rings=[...new Set(levels.map(v=>+v.toFixed(8)))].sort((a,b)=>a-b),vertices=[],faces=[],faceSlots=[];
 for(const y of rings){let r=radius(kind,y);if(kind==='wood'&&y>0&&y<1&&Math.abs(y*height/.1-Math.round(y*height/.1))<1e-5)r-=.002/diameter;for(let i=0;i<segments;i++){const a=i/segments*2*Math.PI;vertices.push([r*Math.cos(a),y,r*Math.sin(a)]);}}
 function push(f,s){faces.push(f);faceSlots.push(s);}
 for(let j=0;j<rings.length-1;j++){const slot=slotAt((rings[j]+rings[j+1])/2);for(let i=0;i<segments;i++){const k=(i+1)%segments,a=j*segments+i,b=j*segments+k,c=a+segments,d=b+segments;push([a,c,b],slot);push([b,c,d],slot);}}
 const bottom=vertices.length;vertices.push([0,0,0],[0,1,0]);for(let i=0;i<segments;i++){const k=(i+1)%segments,top=(rings.length-1)*segments;push([bottom,i,k],'section0');push([bottom+1,top+k,top+i],'section4');}
 if(vertices.length>4096||faces.length>8192)throw Error('Malha excede orçamento editável; reduza resolução');
 const slots={};for(let i=0;i<5;i++){const isOptical=kind==='ice';slots['section'+i]={kind:kind==='wood'?'wood':isOptical?'solid':'stone',asset:assets[kind][i],scale:1,roughness:kind==='wood'?.75:isOptical?(i===1||i===3?.075:.28):.85,metallic:0,finish:kind==='wood'?'dry':'natural',uvMode:'metric-cylinder',repeatMeters:kind==='wood'?[.58,.1]:kind==='stone'?[.10,.10]:[.28,.28],radiusMeters:Math.max(.005,radius(kind,(bounds[i]+bounds[i+1])/2)*diameter)};}
 return {mesh:{vertices,faces,faceSlots},size:[diameter,height,diameter],surface:{kind:'solid',roughness:.8,metallic:0,scale:1,slots}};
}
function assign(mesh,slot,indices){if(!mesh||!Array.isArray(indices)||!indices.length||!indices.every(i=>Number.isInteger(i)&&i>=0&&i<mesh.faces.length))throw Error('Faces inválidas');const result=mesh.faceSlots?mesh.faceSlots.slice():mesh.faces.map(()=>null);for(const i of indices)result[i]=slot;return result;}
const api={build,physicalUV,assign,bounds};if(typeof module!=='undefined')module.exports=api;else root.SGSurfaceStructure=api;
})(globalThis);
