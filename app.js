const $=i=>document.getElementById(i);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const cfg=load("cfg",{company:"PixelProTech Solutions",cta:"065 197 1461",colour:"#7b2fff",voice:"en-ZA-LeahNeural",seconds:"30",format:"vertical",pw:"",prompt:""});
let videos=load("videos",[]),draft=load("script",[]),timer;
function say(t,ms=6000){$("msg").textContent=t;$("msg").hidden=false;clearTimeout(timer);timer=setTimeout(()=>$("msg").hidden=true,ms)}
for(const k of ["pw","company","cta","colour","voice","prompt"]){$(k).value=cfg[k];$(k).oninput=()=>{cfg[k]=$(k).value;save("cfg",cfg)}}
document.querySelectorAll(".chips").forEach(g=>{const k=g.dataset.k,paint=()=>[...g.children].forEach(b=>{b.className=b.dataset.v===cfg[k]?"on":"";b.setAttribute("aria-pressed",b.className==="on")});g.onclick=e=>{if(e.target.dataset.v){cfg[k]=e.target.dataset.v;save("cfg",cfg);paint()}};paint()});
async function api(path,body){
  if(!cfg.pw){location.hash="settings";throw new Error("Enter your studio password first.")}
  if(!navigator.onLine)throw new Error("You are offline.");
  const r=await fetch(path,{method:body?"POST":"GET",headers:{"x-admin":encodeURIComponent(cfg.pw)},body:body&&JSON.stringify(body)});
  const d=await r.json().catch(()=>({error:"Server error "+r.status}));if(!r.ok)throw new Error(d.error);return d}
async function run(btn,label,fn){const old=btn.textContent;btn.disabled=true;btn.textContent=label;try{await fn()}catch(e){say(e.message)}btn.disabled=false;btn.textContent=old}
function el(tag,props,parent){const e=Object.assign(document.createElement(tag),props);parent.append(e);return e}
let sel=0,playing=0;
const frames=()=>[...draft,{headline:cfg.company,narration:"pixelprotechsolutions.co.za",end:true}];
function stage(i,words){const f=frames()[i],S=$("stage");S.className=cfg.format+(f&&f.end&&draft.length?" end":"");
  if(!draft.length){$("shot").textContent="See it before you pay for it";$("cap").textContent="Write an idea and your scenes appear here.";$("pic").textContent="";$("bars").textContent="";return}
  $("shot").textContent=f.headline;$("pic").textContent=f.end?"":"Picture: "+f.visual;
  const w=f.narration.split(/\s+/);$("cap").textContent="";
  if(words===undefined)$("cap").textContent=f.narration;else{const s=words-words%4;w.slice(s,s+4).forEach((x,n)=>el("span",{textContent:x+" ",className:s+n===words?"hot":""},$("cap")))}
  $("bars").textContent="";frames().forEach((_,n)=>el("i",{className:n<=i?"on":""},$("bars")))}
function cost(){const n=draft.reduce((t,s)=>t+s.narration.split(/\s+/).length,0);$("render").textContent="Make video, about "+Math.round(n/2.3+3)+" credits"+($("draft").checked?"":" + images")}
function pick(i){stop();sel=i;stage(i);[...$("strip").children].forEach((c,n)=>c.className=n===i?"on":"");$("edit").textContent="";const s=draft[i];
  if(!s){el("p",{textContent:"End card. Change the name and closing line in Settings."},$("edit"));return}
  for(const [k,n] of [["headline","Headline"],["narration","Voice-over"],["visual","Picture"]]){const l=el("label",{textContent:n},$("edit"));el("textarea",{value:s[k],rows:k==="headline"?1:3,oninput(){s[k]=this.value;save("script",draft);stage(i);cost()}},l)}}
function scenes(){$("strip").textContent="";$("go").hidden=!draft.length;if(!draft.length)return stage(0);
  frames().forEach((f,i)=>el("button",{textContent:f.end?"End":i+1,title:f.headline,onclick:()=>pick(i)},$("strip")));cost();pick(0)}
function stop(){if(!playing)return;clearInterval(playing);playing=0;window.speechSynthesis?.cancel();$("play").textContent="▶ Rehearse free"}
$("play").onclick=()=>{if(playing){stop();stage(sel);return}let i=0,w=0;
  const say1=()=>{const y=window.speechSynthesis;if(y){const u=new SpeechSynthesisUtterance(frames()[i].narration);u.lang="en-ZA";y.speak(u)}};
  say1();stage(0,0);$("play").textContent="■ Stop";
  playing=setInterval(()=>{const n=frames()[i].narration.split(/\s+/).length;if(++w<n)return stage(i,w);if(window.speechSynthesis?.speaking&&w<n+15)return;
    if(++i>=frames().length){stop();return pick(0)}w=0;say1();stage(i,0)},400)};
$("draft").onchange=cost;
const brand=()=>document.body.style.setProperty("--brand",cfg.colour);brand();$("colour").addEventListener("input",brand);
for(const k of ["company","cta"])$(k).addEventListener("input",()=>scenes());
document.querySelector('[data-k="format"]').addEventListener("click",()=>stage(sel));
for(const [n,t] of [["Repair offer","A computer repair offer. Area: . Contact: 065 197 1461."],["Quick tip","A short tech tip about: . End by inviting people to ask for help."],["App launch","Introducing our app called . It helps people to: ."]])
  el("button",{textContent:n,onclick:()=>{$("prompt").value=cfg.prompt=t;save("cfg",cfg);$("prompt").focus()}},$("ideas"));
function list(){const L=$("list");L.textContent="";if(!videos.length)el("p",{textContent:"No videos yet. Make your first one on Create."},L);
  videos.forEach(v=>{const c=el("div",{className:"card"},L),old=Date.now()-v.at>6048e5;el("h3",{textContent:v.title},c);
    el("p",{textContent:new Date(v.at).toLocaleString("en-ZA")+" · "+(old?"expired":v.status)},c);
    if(v.url&&!old){el("video",{src:v.url,controls:true,playsInline:true,preload:"metadata"},c);el("a",{href:v.url,target:"_blank",rel:"noopener",className:"btn tonal",textContent:"Download"},c);
      if(navigator.share)el("button",{textContent:"Share link",onclick:()=>navigator.share({title:v.title,url:v.url}).catch(()=>{})},c)}
    el("button",{textContent:"Remove",onclick:()=>{videos=videos.filter(x=>x!==v);save("videos",videos);list()}},c)})}
async function poll(){let changed=false;
  if(cfg.pw&&navigator.onLine&&!document.hidden)for(const v of videos.filter(v=>v.status==="pending"||v.status==="running")){
    try{const m=(await api("/api/status?project="+encodeURIComponent(v.id))).movie;if(m.status!==v.status){v.status=m.status;v.url=m.url;changed=true;if(m.status==="done")say("Your video is ready.");if(m.message&&m.status==="error")say(m.message)}}catch(e){say(e.message)}}
  if(changed){save("videos",videos);list()}setTimeout(poll,8000)}
function route(){stop();const h=["videos","settings"].includes(location.hash.slice(1))?location.hash.slice(1):"create";document.querySelectorAll("section").forEach(s=>s.hidden=s.id!==h);document.querySelectorAll("nav a").forEach(a=>a.className=a.hash==="#"+h?"on":"")}
let prompt_;addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt_=e;$("install").hidden=false});
$("install").onclick=()=>{prompt_.prompt();$("install").hidden=true};
addEventListener("hashchange",route);route();scenes();list();poll();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
$("write").onclick=()=>run($("write"),"Writing…",async()=>{
  if(!cfg.prompt.trim())throw new Error("Say what the video is about first.");
  const d=await api("/api/script",{company:cfg.company,prompt:cfg.prompt,seconds:+cfg.seconds});
  stop();draft=d.scenes;save("script",draft);scenes()});
$("render").onclick=()=>run($("render"),"Sending…",async()=>{
  const d=await api("/api/render",{scenes:draft,company:cfg.company,cta:cfg.cta,colour:cfg.colour,voice:cfg.voice,format:cfg.format,draft:$("draft").checked});
  videos.unshift({id:d.project,title:draft[0].headline,at:Date.now(),status:"pending"});
  save("videos",videos);list();location.hash="videos"});
