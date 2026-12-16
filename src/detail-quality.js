(function(root){'use strict';
const resolution=[0,256,512,1024,2048,2048,4096,4096,8192,8192],segments=[8,12,16,24,32,48,64,96,160,256],rings=[18,24,32,48,64,96,128,192,320,512];
function production(level){if(!Number.isInteger(level)||level<1||level>10)throw Error('Nível inválido');const i=level-1,s=resolution[i],n=segments[i],r=rings[i];return {level,resolution:s,segments:n,rings:r,triangles:2*n*(r+1),heightBits:16,rawMapMiB:s*s*14/1048576,micro:level>=6,displacement:level>=8,finish:level>=9,previewCap:1024,offline:true};}
const api={production};if(typeof module!=='undefined')module.exports=api;else root.SGDetailQuality=api;
})(globalThis);
