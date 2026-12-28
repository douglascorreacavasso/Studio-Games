(function(root){"use strict";
const M=root.SGCreativeMission,P=root.SGCainPlan,mk=(t,text)=>{const n=document.createElement(t);if(text!==undefined)n.textContent=text;return n};
const cap=30;
function memory(key){try{const d=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(d)?d.filter(x=>x&&typeof x.signature==="string"&&["useful","not_useful","seen"].includes(x.verdict)).slice(-cap):[]}catch{return []}}
function save(key,x){const old=memory(key);if(x.verdict==="seen"&&old.some(p=>p.signature===x.signature))return;let list=old.filter(p=>p.signature!==x.signature);list.push(x);try{localStorage.setItem(key,JSON.stringify(list.slice(-cap)))}catch{}}
function render(host,ctx){
 const scope=P.hash(JSON.stringify(ctx.workspace())),key="studio-games-creative-v1-"+scope;
 host.classList.add("creative-host");
 const hero=mk("section");hero.className="sgc-hero";hero.append(mk("span","CAIN · LABORATÓRIO CRIATIVO"),mk("h3","Uma ideia. Uma fase jogável."),mk("p","Gere layouts, narrativa e objetivos originais. A prova usa movimentos no motor real; a fase atual permanece intacta."));host.append(hero);
 const label=(name,id,type,options,value)=>{const l=mk("label",name),e=mk(type==="select"?"select":"input");e.id=id;e.setAttribute("aria-label",name);if(type==="select"){for(const [v,t] of options){const o=mk("option",t);o.value=v;e.append(o)}}else{e.type="number";e.step="1"}e.value=value;l.append(e);host.append(l);return e};
 const theme=label("Universo original","sgcTheme","select",Object.entries(M.themes).map(([k,x])=>[k,x.name]),"observatory");
 const mode=label("Mecânica jogável","sgcMode","select",Object.entries(M.modes).map(([k,x])=>[k,x.name]),"ordered");
 const difficulty=label("Estrutura do mapa","sgcDifficulty","select",[["short","Curta · 2 barreiras"],["medium","Média · 3 barreiras"],["complex","Complexa · 5 barreiras"]],"medium");
 const seed=label("Semente","sgcSeed","number",[],1234);seed.min=0;seed.max=1000000000;
 const time=label("Limite de tempo (s)","sgcTime","number",[],30);time.min=3;time.max=60;
 const budget=label("Orçamento por layout","sgcBudget","number",[],1000);budget.min=32;budget.max=1500;
 const planner=label("Rota de planejamento","sgcPlanner","select",[["baseline","Padrão · A* determinístico"],["adaptive","CAIN R24 · opcional / fallback R22"]],"baseline");
 const run=mk("button","Gerar até 3 alternativas");run.id="sgcRun";run.className="sgc-primary";host.append(run);
 const status=mk("p","Aguardando parâmetros.");status.id="sgcStatus";status.setAttribute("role","status");host.append(status);
 const prog=mk("div");prog.className="sgc-progress";host.append(prog);
 const out=mk("section");out.id="sgcResults";host.append(out);
 const info=mk("p","Memória local por fingerprint do projeto; sem pesos ou promoção automática.");info.className="sgc-note";host.append(info);
 let serial=0,busy=false;
 for(const e of [theme,mode,difficulty,seed,time,budget,planner])e.onchange=()=>{serial++;busy=false;run.disabled=false;out.replaceChildren();status.textContent="Parâmetros alterados. Gere novamente.";prog.className="sgc-progress"};
 function card(c,i){
  const b=mk("article");b.className="sgc-card";b.dataset.signature=c.signature;
  const prior=memory(key).find(x=>x.signature===c.signature);
  b.append(mk("h4","Alternativa "+(i+1)+" · "+c.scene.name),mk("p",c.scene.challenge.description));
  const grid=mk("div");grid.className="sgc-map";grid.setAttribute("aria-label","Mapa de células");
  for(let j=0;j<16;j++){const v=mk("span",j===c.layout.start?"P":c.layout.targets.includes(j)?String(c.layout.targets.indexOf(j)+1):c.layout.blocked.includes(j)?"■":"");v.className=c.layout.blocked.includes(j)?"wall":j===c.layout.start?"start":c.layout.targets.includes(j)?"target":"cell";grid.append(v)}b.append(grid);
  const metrics=mk("div");metrics.className="sgc-metrics";for(const [k,v] of [["Vitória",c.proof.seconds+" s"],["Movimentos",c.proof.ticks],["Busca",c.work+"/"+c.budget]]){const x=mk("div");x.append(mk("small",k),mk("strong",String(v)));metrics.append(x)}b.append(metrics);
  const route=mk("p",(c.route==="base_no_evidence"?"R22 — sem evidência de macro":c.route==="baseline_astar"?"A* determinístico":c.route)+" · "+(prior?"assinatura já vista neste projeto":"assinatura nova neste projeto"));route.className="sgc-note";b.append(route);
  const buttons=mk("div");buttons.className="sgc-actions";
  const add=mk("button","Inserir nova fase");add.dataset.action="insert";add.onclick=()=>{try{M.validateCandidate(c);if(!confirm("Inserir esta fase como novo nível? O projeto atual será preservado e a alteração será reversível."))return;ctx.insert(c);save(key,{signature:c.signature,verdict:"seen"});status.textContent="Fase adicionada."}catch(e){status.textContent=e.message}};buttons.append(add);
  const ex=mk("button","Exportar projeto");ex.onclick=()=>{M.validateCandidate(c);ctx.download(c.workspace,"studio-games-missao-"+c.signature.slice(0,10)+".json")};buttons.append(ex);
  const receipt=mk("button","Exportar prova");receipt.onclick=()=>ctx.download(c.receipt,"studio-games-recibo-"+c.signature.slice(0,10)+".json");buttons.append(receipt);
  for(const [verdict,text] of [["useful","👍 Útil"],["not_useful","👎 Não útil"]]){const bt=mk("button",text);bt.onclick=()=>{save(key,{signature:c.signature,verdict});route.textContent="Preferência registrada neste fingerprint · "+verdict;};buttons.append(bt)}
  b.append(buttons);return b;
 }
 run.onclick=async()=>{
  if(busy)return;let brief;try{brief=M.validateBrief({theme:theme.value,mode:mode.value,difficulty:difficulty.value,seed:Number(seed.value),time:Number(time.value),budget:Number(budget.value),planner:planner.value})}catch(e){status.textContent=e.message;return}
  const token=++serial;busy=true;run.disabled=true;out.replaceChildren();prog.className="sgc-progress running";let found=[],work=0,attempts=0,seen=new Set();
  try{
   for(let i=0;i<12&&found.length<3;i++){
    await new Promise(resolve=>setTimeout(resolve,0));if(token!==serial||!run.isConnected)return;
    status.textContent="Layout "+(i+1)+"/12 · gerando e verificando no runtime…";
    const c=M.one(brief,i);attempts++;work+=c.work;
    if(c.status==="verified"&&!seen.has(c.signature)){seen.add(c.signature);found.push(c)}
   }
   let neuralNote="";
   if(brief.theme==="archive"&&brief.planner==="adaptive"&&["ordered","collect"].includes(brief.mode)&&root.SGCainNeural){
    try{const n=await root.SGCainNeural.observe(scope,brief);neuralNote=" | CAIN MLP: "+n.samples+" observacoes verificadas / partida a frio."}catch{neuralNote=" | CAIN MLP indisponivel; resultado normal preservado."}
    if(token!==serial||!run.isConnected)return;
   }
   const prior=new Map(memory(key).map(x=>[x.signature,x.verdict]));const rank=c=>prior.get(c.signature)==="useful"?0:prior.get(c.signature)==="not_useful"?2:1;
   found.sort((a,b)=>rank(a)-rank(b)||a.work-b.work);
   for(let i=0;i<found.length;i++)out.append(card(found[i],i));
   status.textContent=found.length?found.length+" alternativas verificadas em "+attempts+" layouts · "+work+" transições totais.":"Abstenção: nenhuma fase venceu no orçamento/tempo solicitado.";
     status.textContent+=neuralNote;
  }catch(e){status.textContent="Recusado: "+e.message}finally{if(token===serial){busy=false;run.disabled=false;prog.className="sgc-progress done"}}
 };
}
root.SGCreativeUI={render};
})(globalThis);
