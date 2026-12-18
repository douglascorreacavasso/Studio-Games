(function(root){'use strict';
const T=typeof module!=='undefined'?require('./templates.js'):root.SGTemplates;
const render=typeof module!=='undefined'?require('./templates-render.js'):root.SGRenderGame;
const fire=typeof module!=='undefined'?require('./fire-study.js'):root.SGFireStudy;
function boot(project,renderGame){
 'use strict';
 const T=globalThis.SGTemplates,$=id=>document.getElementById(id),ctx=$('game').getContext('2d');
 const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'action','1':'n1','2':'n2','3':'n3','4':'n4',a:'left',d:'right',w:'up',s:'down',f:'attack',h:'heal',e:'equip',q:'armor'},labels={left:'←',right:'→',up:'↑',down:'↓',action:'Ação',n1:'1',n2:'2',n3:'3'};
 const held=Object.create(null),pending=Object.create(null),p=T.validate(project);let s=T.create(p),playing=false,last=performance.now();
 document.title=p.name;$('name').textContent=p.name;$('keys').textContent=T.catalog.find(c=>c.id===p.template).controls;
 const clear=()=>{for(const k of Object.keys(held))delete held[k];for(const k of Object.keys(pending))delete pending[k];};const down=k=>{if(playing&&!held[k])pending[k]=true;held[k]=true;};
 function restart(){clear();s=T.create(p);playing=false;$('play').textContent='Jogar';}
 $('restart').onclick=restart;$('play').onclick=()=>{if(s.status!=='playing')restart();playing=!playing;clear();$('play').textContent=playing?'Pausar':'Jogar';$('game').focus();};
 if(p.npcs?.some(n=>n.choice))labels.n4='4';if(p.rpg){Object.assign(labels,{attack:'Atacar',heal:'Curar',equip:'Arma',armor:'Armadura'});$('keys').textContent+=' · F ataca · H cura · E arma · Q armadura';}for(const [k,v] of Object.entries(labels)){const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-label',k);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(k);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{held[k]=false;};$('touch').append(b);}
 addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r'&&!e.repeat){restart();return;}if(Object.hasOwn(keys,e.key)){e.preventDefault();down(keys[e.key]);}});
 addEventListener('keyup',e=>{if(Object.hasOwn(keys,e.key))held[keys[e.key]]=false;});addEventListener('blur',()=>{clear();if(playing){playing=false;$('play').textContent='Jogar';}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();playing=false;$('play').textContent='Jogar';}});
 function frame(t){const dt=Math.max(0,Math.min(.1,(t-last)/1000));last=t;if(playing)T.step(s,dt,held,pending);if(s.status!=='playing'&&playing){playing=false;clear();$('play').textContent='Jogar novamente';}$('status').textContent=renderGame(ctx,s,{playing});$('score').textContent='Pontuação '+s.score+' · bônus '+s.bonus;requestAnimationFrame(frame);}
 requestAnimationFrame(frame);
}
function exportHTML(project){
 T.validate(project);
 const data=JSON.stringify(JSON.stringify(project)).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
 const script=T.runtimeSource()+(project.effects?.length?'\n'+fire.runtimeSource():'')+'\n;('+boot.toString()+') (JSON.parse('+data+'),('+render.toString()+'));';
 if(/<\/script/i.test(script))throw Error('Código de exportação inválido');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"><title>Studio Games</title><style>body{margin:0;background:#111b28;color:#e9f3fa;font:16px system-ui}main{max-width:1000px;margin:auto;padding:20px}canvas{width:100%;display:block;aspect-ratio:16/9;background:#182c45;border-radius:12px}button{background:#243d51;border:1px solid #56788c;color:inherit;font:inherit;border-radius:8px;padding:12px;touch-action:none;cursor:pointer}.row{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#status{color:#8be5dd;font-weight:bold}canvas:focus-visible,button:focus-visible{outline:2px solid #72dce0}</style></head><body><main><h1 id="name"></h1><p id="keys"></p><canvas id="game" width="800" height="450" tabindex="0" aria-label="Área do jogo"></canvas><p id="status" role="status"></p><p id="score"></p><div class="row"><button id="play">Jogar</button><button id="restart">Reiniciar</button></div><div class="row" id="touch"></div><small>Exportado com Studio Games · funciona offline</small></main><script>'+script+'</script></body></html>';
}
const api={exportHTML};if(typeof module!=='undefined')module.exports=api;else root.SGStandalone=api;
})(globalThis);
