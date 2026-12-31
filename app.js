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
function scenes(){$("scenes").textContent="";$("go").hidden=!draft.length;draft.forEach((s,i)=>{const c=el("div",{className:"card"},$("scenes"));
  for(const [k,n] of [["headline","Headline"],["narration","Voice-over"],["visual","Picture"]]){const l=el("label",{textContent:"Scene "+(i+1)+": "+n},c);el("textarea",{value:s[k],rows:k==="headline"?1:3,oninput(){s[k]=this.value;save("script",draft)}},l)}})}
$("write").onclick=function(){run(this,"Writing…",async()=>{if(!cfg.prompt.trim())throw new Error("Describe the video first.");draft=(await api("/api/script",{...cfg,pw:undefined,seconds:+cfg.seconds})).scenes;save("script",draft);scenes();say("Check every claim before you make the video.")})};
$("render").onclick=function(){run(this,"Sending…",async()=>{const d=await api("/api/render",{...cfg,pw:undefined,scenes:draft,draft:$("draft").checked});videos.unshift({id:d.project,title:draft[0].headline,at:Date.now(),status:"pending"});videos=videos.slice(0,30);save("videos",videos);list();location.hash="videos"})};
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
function route(){const h=["videos","settings"].includes(location.hash.slice(1))?location.hash.slice(1):"create";document.querySelectorAll("section").forEach(s=>s.hidden=s.id!==h);document.querySelectorAll("nav a").forEach(a=>a.className=a.hash==="#"+h?"on":"")}
let prompt_;addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt_=e;$("install").hidden=false});
$("install").onclick=()=>{prompt_.prompt();$("install").hidden=true};
addEventListener("hashchange",route);route();scenes();list();poll();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
