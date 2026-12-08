/* Talk to me: retrieval only. The question is matched against hand-written Q&A and the text of each
   case-deck slide with BM25; the best match is shown as written. Nothing is generated. */
(function(){
  const KB=window.KB,log=document.getElementById("chatlog"),form=document.getElementById("askf"),input=document.getElementById("askq"),chipsEl=document.getElementById("chips");
  if(!KB||!log||!form)return;
  const STOP=new Set("a an the and or but if of to in on at for with by from as is are was were be been being do does did have has had i you your yours me my mine we our us he she it its they them their this that these those what which who whom whose when where why how can could would should will shall may might must about tell give show please any some there here just also than then so very too not no yes into over under up down out more most much many such own same other like love know".split(" "));
  const SYN={pm:["product","manager","management"],cv:["resume"],"résumé":["resume"],job:["role","opportunity"],jobs:["role"],hire:["role","looking"],hiring:["role","looking"],
    salary:["compensation"],ai:["agentic","llm","ml"],genai:["ai","llm"],ml:["machine","learning","model"],mba:["isb","pgp"],school:["isb","vit"],college:["vit","engineering"],
    company:["employer","work"],companies:["employer","work"],llms:["llm","agentic"],merck:["msd"],kirana:["khata","paytm"],study:["education","isb"],studied:["education","vit"],
    hobby:["hobbies","fun"],interests:["hobbies"],f1:["verstappen","formula"],film:["dune"],movie:["dune"],book:["dune"],email:["contact","mail"],linkedin:["contact"],phone:["contact"],
    project:["case","build"],projects:["case","build"],strengths:["habits","approach"],strength:["habits","approach"],process:["approach","habits"],
    prioritize:["prioritise","roadmap"],prioritization:["prioritise","roadmap"],metrics:["metric","success"],pricing:["priced","price","fee"],gtm:["go-to-market","market"]};
  const stem=w=>w.length>4?w.replace(/(ing|ed|es|s)$/,""):w.length>3?w.replace(/s$/,""):w;
  const tok=s=>(s||"").toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9₹%.\-\s]/g," ").replace(/(^|\s)[.\-]+|[.\-]+(\s|$)/g," ").split(/\s+/).filter(w=>w&&!STOP.has(w));
  const terms=s=>tok(s).map(stem);
  // ---- index ----
  const docs=[];
  KB.qa.forEach(e=>docs.push({kind:"qa",e,t:terms([e.q.join(" "),e.q.join(" "),e.k.join(" "),e.k.join(" "),e.k.join(" "),e.a].join(" "))}));
  KB.slides.forEach(e=>docs.push({kind:"slide",e,t:terms([e.title,e.title,e.name,e.text].join(" "))}));
  const N=docs.length,df=new Map();let avg=0;
  docs.forEach(d=>{d.tf=new Map();d.t.forEach(w=>d.tf.set(w,(d.tf.get(w)||0)+1));d.len=d.t.length;avg+=d.len;d.tf.forEach((_,w)=>df.set(w,(df.get(w)||0)+1))});avg/=N;
  const idf=w=>Math.log(1+(N-(df.get(w)||0)+.5)/((df.get(w)||0)+.5));
  const score=(q,d)=>{let s=0;q.forEach(w=>{const f=d.tf.get(w);if(!f)return;s+=idf(w)*f*2.2/(f+1.2*(1-.75+.75*d.len/avg))});return s*(d.kind==="qa"?1.7:1)};
  const search=text=>{let q=tok(text);const ex=[];q.forEach(w=>(SYN[w]||[]).forEach(x=>ex.push(x)));q=[...new Set(q.concat(ex).map(stem))];
    if(!q.length)return[];return docs.map(d=>({d,s:score(q,d)})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s)};
  // ---- ui ----
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
  const scrollEnd=()=>{log.scrollTop=log.scrollHeight};
  const say=(node,who)=>{const m=el("div","msg "+who);m.appendChild(node);log.appendChild(m);scrollEnd();return m};
  const linkBtn=l=>{if(!l)return null;let b;
    if(l.deck){b=el("button","src-btn",l.label);b.type="button";b.dataset.deck=l.deck;b.dataset.start=l.slide||1}
    else if(l.resume){b=el("button","src-btn",l.label);b.type="button";b.dataset.resume=""}
    else if(l.video){b=el("button","src-btn",l.label);b.type="button";b.dataset.video="wb-full.mp4"}
    else if(l.go){b=el("a","src-btn",l.label);b.href="#"+l.go}
    else if(l.href){b=el("a","src-btn",l.label);b.href=l.href}
    return b};
  const answer=(text)=>{
    const t=text.trim().toLowerCase();const box=el("div");
    if(/^(hi|hello|hey|hola|namaste|yo|good (morning|afternoon|evening))\b/.test(t)&&t.split(/\s+/).length<=4){box.appendChild(el("p",null,"Hi! Ask me about my work, my cases or why I'm moving into product."));return box}
    if(/^(thanks|thank you|thx|great|cool|ok|okay|nice)\b/.test(t)&&t.split(/\s+/).length<=4){box.appendChild(el("p",null,"Happy to help. If you'd like to talk properly, email me at pranavnb@gmail.com."));return box}
    const r=search(text),top=r[0];
    if(!top||top.s<(top.d.kind==="qa"?3.5:6)){box.appendChild(el("p",null,"I don't have that in my notes. Email me at pranavnb@gmail.com and I'll answer it myself."));
      const b=linkBtn({href:"mailto:pranavnb@gmail.com",label:"Email me"});box.appendChild(el("div","src")).appendChild(b);return box}
    const d=top.d,src=el("div","src");
    if(d.kind==="qa"){box.appendChild(el("p",null,d.e.a));src.appendChild(el("span","from","From my notes"))}
    else{const e=d.e;box.appendChild(el("p","slide-t",e.title));const body=e.text.replace(e.title,"").replace(/\b(?:[A-Z0-9&,.’'\-]{2,}\s+){1,}[A-Z0-9&,.’'\-]{2,}\b/g," ").replace(/^\s*\d+\.\s*/,"").replace(/\(\s*\)/g,"").replace(/\s+([,.:;])/g,"$1").replace(/\s+/g," ").replace(/^[^A-Za-z0-9₹~≥]+/,"").trim();
      if(body)box.appendChild(el("p","slide-x",body.length>260?body.slice(0,260).replace(/\s\S*$/,"")+"…":body));
      src.appendChild(el("span","from",e.name+", slide "+e.slide))}
    const b=linkBtn(d.kind==="qa"?d.e.link:{deck:d.e.deck,slide:d.e.slide,label:"Open slide "+d.e.slide});if(b)src.appendChild(b);box.appendChild(src);
    // related questions from the next best Q&A matches
    const rel=r.slice(1).filter(x=>x.d.kind==="qa"&&x.s>2.5&&x.d!==d).slice(0,2);
    if(rel.length){const c=el("div","rel");rel.forEach(x=>{const k=el("button","chip",x.d.e.q[0]);k.type="button";k.addEventListener("click",()=>ask(x.d.e.q[0]));c.appendChild(k)});box.appendChild(c)}
    return box};
  const ask=q=>{q=q.trim();if(!q)return;chipsEl.hidden=true;say(el("p",null,q),"you");const typing=say(el("p","dots","…"),"pb");
    setTimeout(()=>{typing.remove();say(answer(q),"pb")},matchMedia("(prefers-reduced-motion: reduce)").matches?0:350)};
  form.addEventListener("submit",e=>{e.preventDefault();ask(input.value);input.value=""});
  ["Why product management?","What AI products have you built?","Tell me about the Paytm case","What roles are you looking for?"].forEach(q=>{
    const k=el("button","chip",q);k.type="button";k.addEventListener("click",()=>ask(q));chipsEl.appendChild(k)});
  const hi=el("div");hi.appendChild(el("p",null,"Hi, I'm Pranav. Ask me about my work, my case decks or why I'm moving into product. I answer from my own notes and slides."));say(hi,"pb");
  const wrap=document.getElementById("talkw"),fab=document.getElementById("talkfab"),panel=document.getElementById("talkpanel"),xb=document.getElementById("talkx");
  const setOpen=o=>{wrap.classList.toggle("is-open",o);panel.hidden=!o;fab.setAttribute("aria-expanded",String(o));fab.setAttribute("aria-label",o?"Close chat":"Talk to me");if(o){scrollEnd();input.focus({preventScroll:true})}else fab.focus({preventScroll:true})};
  fab.addEventListener("click",()=>setOpen(panel.hidden));xb.addEventListener("click",()=>setOpen(false));
  panel.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();setOpen(false)}});
  ["wheel","pointerdown"].forEach(t=>wrap.addEventListener(t,e=>e.stopPropagation()));
  window.__talk={search,answer,setOpen};
})();
