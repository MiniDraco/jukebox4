/* ============================================================
   JUKEBOX — ambient audio-reactive player for Suno tracks
   Three.js centerpiece (PBR + dynamic lights + bloom),
   shape/spin/backdrop controls, 10 party modes.
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = s => document.querySelector(s);
let meterLvl=null;
const lerp=(a,b,t)=>a+(b-a)*t;
const uid=()=>Math.random().toString(36).slice(2,9);
function hashHue(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%360;}

/* ---------------- persistent state ---------------- */
const LS="jukebox4.v2";
const defaultCfg={bloom:1,glow:1,lights:1,ambient:1,reflect:1,spin:1,particles:1,artSize:1,exposure:1,drift:1};
let state={ queue:[], current:0, shuffle:false, loop:true, volume:0.85,
            mode:0, shape:"disc", spin:"record", bg:"nebula", bg2:"void", mix:0,
            bg3:"void", bg4:"void", mix2:0, mix3:0, bgPreset:6, viz:[],
            bgPattern:1, bgColA:"#20104a", bgColB:"#04060f", bgColC:"#b060ff",
            bgIntensity:1, accentBoost:1, bgReact:0.6, bgHueSpeed:0, quality:"hq",
            vizColor:"#ffcf6b", vizBassHue:false, vizHeight:1, vizWidth:1, border:0, borderColor:"#ffcf6b", borderV:2,
            faceFrame:0, faceFrameColor:"#ffcf6b", faceFrameOpacity:1, centerImg:null, reliefDepth:0.6, reliefSolid:false, centerColor:"#ffffff",
            matReflect:1, matTransparency:0, matBump:0,
            bgHue:0, bgMedia:null, bgMediaType:null, radio:false, vatMode:false, djMode:false, surprise:false,
            fxKaleido:0, fxWarp:false, fxZoom:false, vizV:2,
            sensitivity:1.0, autoGain:true, cfg:Object.assign({},defaultCfg) };
let needBgMigrate=false, legacyViz=false, legacyBorder=false;
try{const s=JSON.parse(localStorage.getItem(LS));if(s){const savedCfg=s.cfg;
  if(s.bgPattern===undefined && s.bgPreset!==undefined) needBgMigrate=true; // old palette×pattern save
  legacyViz = !(s.vizV>=2);                       // detect from the RAW save, before defaults mask it
  legacyBorder = (s.border!==undefined) && !(s.borderV>=2); // old 20-entry builder×colour border save
  state=Object.assign(state,s);
  state.cfg=Object.assign({},defaultCfg,savedCfg||{});}}catch(e){}
// Visualizers were once 60 colour×variant presets; now they're TYPE ids + a free
// colour wheel. Saves WITHOUT vizV are the legacy 0..59 preset space → map to the
// 14 original factories via %14. Saves WITH vizV>=2 already store raw type-ids, so
// just keep them (clamped to the factory count after VFAC is built). Dedupe, cap 3.
state.viz=[...new Set((state.viz||[]).map(id=>{id=id|0;return legacyViz?(((id%14)+14)%14):id;}))].filter(id=>id>=0).slice(0,3);
state.vizV=2;
// Borders were once 20 builder×colour presets; now they're TYPE ids + a free colour
// wheel (state.borderColor). Map a legacy 0..19 index → its new {type, colour}.
if(legacyBorder){
  const BMIG=[[0,null],[1,"#ffcf6b"],[1,"#66e0ff"],[1,"#ff6bbf"],[2,"#ffcf6b"],[2,"#9fd8ff"],
    [3,"#ffcf6b"],[3,"#b060ff"],[3,"#fff4d8"],[4,"#ffcf6b"],[4,"#66e0ff"],[4,"#fff4d8"],
    [5,"#ffcf6b"],[5,"#ff5a5a"],[5,"#57e08a"],[6,"#ffcf6b"],[6,"#ffb24d"],[7,"#ffcf6b"],[7,"#ff5cf0"],[8,"#ffcf6b"]];
  const m=BMIG[state.border|0]; if(m){state.border=m[0]; if(m[1])state.borderColor=m[1];} else state.border=0;
}
state.borderV=2;
if(!(state.border>=0&&state.border<9))state.border=0;
function save(){
  const q=state.queue.map(t=>({id:t.id,title:t.title,artist:t.artist,mood:t.mood,kind:t.kind,
    src:t.kind==='file'?null:t.src,accent:t.accent,missing:t.kind==='file'}));
  localStorage.setItem(LS,JSON.stringify({queue:q,current:state.current,shuffle:state.shuffle,
    loop:state.loop,volume:state.volume,mode:state.mode,shape:state.shape,spin:state.spin,bg:state.bg,
    bg2:state.bg2,mix:state.mix,bg3:state.bg3,bg4:state.bg4,mix2:state.mix2,mix3:state.mix3,
    bgPreset:state.bgPreset,viz:state.viz,
    bgPattern:state.bgPattern,bgColA:state.bgColA,bgColB:state.bgColB,bgColC:state.bgColC,
    bgIntensity:state.bgIntensity,accentBoost:state.accentBoost,bgReact:state.bgReact,bgHueSpeed:state.bgHueSpeed,quality:state.quality,
    vizColor:state.vizColor,vizBassHue:state.vizBassHue,vizHeight:state.vizHeight,vizWidth:state.vizWidth,
    border:state.border,borderColor:state.borderColor,borderV:state.borderV,
    faceFrame:state.faceFrame,faceFrameColor:state.faceFrameColor,faceFrameOpacity:state.faceFrameOpacity,centerImg:state.centerImg,reliefDepth:state.reliefDepth,reliefSolid:state.reliefSolid,centerColor:state.centerColor,
    matReflect:state.matReflect,matTransparency:state.matTransparency,matBump:state.matBump,
    bgHue:state.bgHue,bgMedia:state.bgMedia,bgMediaType:state.bgMediaType,radio:state.radio,vatMode:state.vatMode,djMode:state.djMode,surprise:state.surprise,
    fxKaleido:state.fxKaleido,fxWarp:state.fxWarp,fxZoom:state.fxZoom,vizV:state.vizV,
    sensitivity:state.sensitivity,autoGain:state.autoGain,cfg:state.cfg}));
}

/* ---------------- audio graph ---------------- */
let audioCtx,analyser,masterGain,freq,srcReal;
// Listen / ambient mode: react to EXTERNAL audio (a Discord music bot, another tab, system sound)
// without playing our own tracks. Its own analyser is NOT wired to output, so there's no echo.
let listenMode=false, listenStream=null, listenSrc=null, listenAnalyser=null, listenSink=null;
const elReal=new Audio(), elSim=new Audio();
elReal.crossOrigin="anonymous"; elReal.preload="auto"; elSim.preload="auto";
let activeEl=elReal, mode="real", audioReady=false;
function initAudio(){
  if(audioReady)return;
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  analyser=audioCtx.createAnalyser(); analyser.fftSize=4096; analyser.smoothingTimeConstant=0.6;
  freq=new Uint8Array(analyser.frequencyBinCount);
  masterGain=audioCtx.createGain(); masterGain.gain.value=state.volume;
  srcReal=audioCtx.createMediaElementSource(elReal);
  srcReal.connect(analyser); analyser.connect(masterGain); masterGain.connect(audioCtx.destination);
  audioReady=true;
}
const A={bass:0,mid:0,high:0,energy:0,slow:0,warmth:0,beat:0,beatAvg:0,lastBeat:0,peak:0,agc:1};
const binHz=()=>audioCtx?audioCtx.sampleRate/analyser.fftSize:10.7;
function bandAvg(lo,hi){const hz=binHz();let a=Math.max(1,(lo/hz)|0),b=Math.min(freq.length-1,(hi/hz)|0),s=0;
  for(let i=a;i<=b;i++)s+=freq[i];return (s/(b-a+1))/255;}
function analyseReal(){(listenMode&&listenAnalyser?listenAnalyser:analyser).getByteFrequencyData(freq);
  return {bass:Math.min(1,bandAvg(20,160)*1.15),mid:bandAvg(160,2000)*1.25,high:bandAvg(2000,11000)*1.7};}
let simT=0;
function analyseSim(dt,playing){
  simT+=dt*(playing?1:0.25);
  const bpm=112,bl=60/bpm,ph=(simT%bl)/bl,kick=Math.pow(1-ph,3.2),swell=0.5+0.5*Math.sin(simT*0.13),
        shimmer=0.5+0.5*Math.sin(simT*1.9+Math.sin(simT*0.4)*2),e=playing?1:0.32;
  return {bass:(0.18+0.6*kick*swell)*e,mid:(0.16+0.4*shimmer*swell)*e,
          high:(0.10+0.5*Math.max(0,Math.sin(simT*7.3))*shimmer)*e};
}

/* ---------------- playback ---------------- */
let isPlaying=false,started=false,swap={active:false,t:0};
const fmt=s=>{s=Math.max(0,s|0);return (s/60|0)+":"+("0"+(s%60)).slice(-2);};
function softThunk(){if(!audioReady)return;const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.type="sine";o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.22);
  o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+.25);}
function setVolume(v){state.volume=Math.max(0,Math.min(1,v));if(audioReady)masterGain.gain.value=state.volume;elSim.volume=state.volume;save();drawVol();}
function loadReal(src){return new Promise((res,rej)=>{let done=false;
  const ok=()=>{if(done)return;done=true;cl();res();},err=()=>{if(done)return;done=true;cl();rej();};
  const cl=()=>{elReal.removeEventListener("canplay",ok);elReal.removeEventListener("error",err);clearTimeout(to);};
  const to=setTimeout(err,7000);elReal.addEventListener("canplay",ok);elReal.addEventListener("error",err);
  elReal.src=src;elReal.load();});}
async function playTrack(i){
  if(!state.queue.length)return;
  if(listenMode)stopListen();   // playing our own track exits ambient/listen mode
  i=((i%state.queue.length)+state.queue.length)%state.queue.length;
  const prev=state.current; state.current=i; const t=state.queue[i];
  markVatPlayed(t);
  if(i!==prev){swap.active=true;swap.t=0;softThunk();
    if(state.surprise)randomLook();}   // 🎲 re-roll the whole look on each new track
  initAudio(); if(audioCtx.state==="suspended")await audioCtx.resume();
  ensureTex(t); applyTex(t); buildFace(t); renderRows();
  try{elReal.pause();}catch(e){} try{elSim.pause();}catch(e){}
  if(t.missing){t.mood="re-add file";updateNowPlaying();return;}
  if(t.kind==="file"){activeEl=elReal;mode="real";t.mode="real";elReal.src=t.src;
    try{await elReal.play();isPlaying=true;}catch(e){isPlaying=false;}}
  else{ try{await loadReal(t.src);activeEl=elReal;mode="real";t.mode="real";await elReal.play();isPlaying=true;}
    catch(e){activeEl=elSim;mode="sim";t.mode="sim";elSim.src=t.src;elSim.volume=state.volume;
      try{await elSim.play();isPlaying=true;}catch(e2){isPlaying=false;t.mood="unreachable";}}}
  started=true;updatePlayIcon();updateNowPlaying();renderRows();save();
}
function togglePlay(){if(!started){gateOpen();return;}
  if(listenMode){stopListen();if(state.queue.length)playTrack(state.current||0);return;} // leave ambient → play our track
  if(!activeEl){return;}
  if(isPlaying){try{activeEl.pause();}catch(e){}isPlaying=false;}
  else{initAudio();try{const r=audioCtx&&audioCtx.resume();if(r&&r.catch)r.catch(()=>{});}catch(e){}
    // play() returns a promise that REJECTS if a track swap (DJ request popping in) interrupts it —
    // swallow it so a harmless race doesn't bubble up as a fatal "engine stopped" overlay.
    const pp=activeEl.play();if(pp&&pp.then){pp.then(()=>{isPlaying=true;updatePlayIcon();}).catch(()=>{isPlaying=false;updatePlayIcon();});}
    else isPlaying=true;}
  updatePlayIcon();}
function nextTrack(){if(!state.queue.length)return;if(state.djMode){djOnAdvance();return;}
  // auto-fresh vat: the song that just finished was the last unheard one → pour a new batch
  if(state.vatMode&&vatCount()>0&&vatRemaining()===0){refillVat();return;}
  maybeTopUp();let n;
  if(state.shuffle&&state.queue.length>1){do{n=Math.random()*state.queue.length|0;}while(n===state.current);}else n=state.current+1;
  if(n>=state.queue.length&&!state.loop&&!state.shuffle){
    if(state.radio){fetchFeedBatch(12).then(a=>{if(a)playTrack(n);else{activeEl.pause();isPlaying=false;updatePlayIcon();}});return;}
    activeEl.pause();isPlaying=false;updatePlayIcon();return;}playTrack(n);}
function prevTrack(){if(activeEl.currentTime>3){activeEl.currentTime=0;return;}playTrack(state.current-1);}
elReal.addEventListener("ended",()=>{if(mode==="real")nextTrack();});
elSim.addEventListener("ended",()=>{if(mode==="sim")nextTrack();});

/* ---------------- artwork: thumbnail (disc) + 3D texture ---------------- */
const SRGB=THREE.SRGBColorSpace;
const hsl=(h,s,l)=>{h=((h%360)+360)%360/360;const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;
  const f=t=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};
  return [f(h+1/3)*255,f(h)*255,f(h-1/3)*255];};
const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;

function buildFace(t){ if(t._face)return;
  const S=256,cv=document.createElement("canvas");cv.width=cv.height=S;const c=cv.getContext("2d");
  const cx=S/2,cy=S/2,R=S/2-3;
  const g=c.createRadialGradient(cx,cy,8,cx,cy,R);g.addColorStop(0,"#15161c");g.addColorStop(.7,"#0c0d12");g.addColorStop(1,"#050507");
  c.beginPath();c.arc(cx,cy,R,0,7);c.fillStyle=g;c.fill();
  for(let r=R-5;r>R*0.32;r-=3){c.beginPath();c.arc(cx,cy,r,0,7);c.strokeStyle="rgba(217,164,65,"+(0.02+Math.random()*0.03)+")";c.lineWidth=1;c.stroke();}
  c.beginPath();c.arc(cx,cy,R,0,7);c.lineWidth=3;c.strokeStyle=rgba(hsl(t.accent,0.5,0.55),0.85);c.stroke();
  const lr=R*0.3,lg=c.createRadialGradient(cx,cy,2,cx,cy,lr);
  lg.addColorStop(0,rgba(hsl(t.accent,0.55,0.45),1));lg.addColorStop(1,rgba(hsl(t.accent,0.6,0.22),1));
  c.beginPath();c.arc(cx,cy,lr,0,7);c.fillStyle=lg;c.fill();
  c.beginPath();c.arc(cx,cy,4,0,7);c.fillStyle="#070708";c.fill();
  t._face=cv; t._thumb=cv.toDataURL("image/png");
}
function drawArt(t,S=512){
  const cv=document.createElement("canvas");cv.width=cv.height=S;const c=cv.getContext("2d");
  const g=c.createLinearGradient(0,0,S,S);
  g.addColorStop(0,rgba(hsl(t.accent,0.55,0.30),1));g.addColorStop(.55,rgba(hsl(t.accent+18,0.6,0.13),1));g.addColorStop(1,rgba(hsl(t.accent-20,0.5,0.06),1));
  c.fillStyle=g;c.fillRect(0,0,S,S);
  c.globalCompositeOperation="lighter";
  for(let i=0;i<5;i++){const rg=c.createRadialGradient(S*Math.random(),S*Math.random(),0,S/2,S/2,S*0.7);
    rg.addColorStop(0,rgba(hsl(t.accent+i*30,0.6,0.5),0.05));rg.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=rg;c.fillRect(0,0,S,S);}
  c.globalCompositeOperation="source-over";
  const vg=c.createRadialGradient(S/2,S/2,S*0.2,S/2,S/2,S*0.72);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.6)");
  c.fillStyle=vg;c.fillRect(0,0,S,S);
  const txt=(t.title||"").toUpperCase(),words=txt.split(" ");let lines=[],cur="";
  c.font="600 46px Georgia,serif";
  for(const w of words){const tn=cur?cur+" "+w:w;if(c.measureText(tn).width>S*0.8&&cur){lines.push(cur);cur=w;}else cur=tn;}
  if(cur)lines.push(cur);lines=lines.slice(0,3);
  c.textAlign="center";c.textBaseline="middle";c.fillStyle="rgba(245,238,222,.95)";
  c.shadowColor=rgba(hsl(t.accent,0.7,0.5),0.8);c.shadowBlur=24;
  const lh=54,y0=S/2-(lines.length-1)*lh/2;lines.forEach((l,i)=>c.fillText(l,S/2,y0+i*lh));
  c.shadowBlur=0;
  if(t.artist){c.font="italic 26px Georgia,serif";c.fillStyle=rgba(hsl(t.accent,0.55,0.66),0.9);
    c.fillText(t.artist.toUpperCase(),S/2,y0+lines.length*lh+6);}
  c.font="600 18px Georgia,serif";c.fillStyle=rgba(hsl(t.accent,0.6,0.6),0.7);
  c.fillText((t.mood||"SUNO").toUpperCase(),S/2,S*0.86);
  return cv;
}
const texLoader=new THREE.TextureLoader();texLoader.crossOrigin="anonymous";
// Suno cover-art lives at predictable URLs keyed by the song uuid (prefix varies, so try a few).
const sunoArt=id=>["https://cdn2.suno.ai/image_large_"+id+".jpeg",
                   "https://cdn2.suno.ai/image_"+id+".jpeg",
                   "https://cdn1.suno.ai/image_"+id+".png"];
function artCandidates(t){ if(t.art)return t.art; if(t.img)return (t.art=[t.img]);
  const m=(t.src||"").match(UUID); return (t.art=m?sunoArt(m[0]):[]); }
function tryArt(t,list,i){ if(i>=list.length)return; // exhausted → keep procedural art
  texLoader.load(list[i],tx=>{tx.colorSpace=SRGB;tx.anisotropy=MAXANISO;t._tex=tx;t._artUrl=list[i];
      if(state.queue[state.current]===t)applyTex(t);},undefined,()=>tryArt(t,list,i+1)); }
function ensureTex(t){ if(t._tex)return t._tex;
  // start with procedural art immediately, then swap in real cover art when/if it loads (CORS-permitting)
  t._tex=new THREE.CanvasTexture(drawArt(t)); t._tex.colorSpace=SRGB; t._tex.anisotropy=MAXANISO;
  const cands=artCandidates(t); if(cands.length)tryArt(t,cands,0);
  return t._tex;
}
// Eagerly resolve a track's REAL cover art (Suno CDN) for the lobby thumbnail — runs for every
// queued track, not just the playing one, so the actual album art shows in the list. Uses a plain
// <img> probe (no WebGL needed) that walks the candidate list and caches the first that loads.
function prefetchArt(t){
  if(t._artUrl||t._artTried)return;
  const cands=artCandidates(t); if(!cands.length)return;
  t._artTried=true;
  (function next(i){ if(i>=cands.length)return;
    const im=new Image(); im.crossOrigin="anonymous";
    im.onload=()=>{ t._artUrl=t._thumb=cands[i];
      const el=rowsEl&&rowsEl.querySelector('.row[data-id="'+t.id+'"] .thumb img'); if(el)el.src=cands[i];
      if(state.queue[state.current]===t&&artMat&&!t._tex3d){ t._tex3d=true;
        texLoader.load(cands[i],tx=>{tx.colorSpace=SRGB;tx.anisotropy=MAXANISO;t._tex=tx;applyTex(t);}); } };
    im.onerror=()=>next(i+1);
    im.src=cands[i];
  })(0);
}

/* ---------------- queue building ---------------- */
const UUID=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
function parseLink(raw){const url=raw.trim();if(!url)return null;
  if(/suno\.(com|ai)/i.test(url)){
    if(/\/playlist\//i.test(url))return {error:"Suno playlists can't expand in-browser — paste each song link, or import a saved set."};
    const m=url.match(UUID);if(m)return {kind:"suno",src:"https://cdn1.suno.ai/"+m[0]+".mp3",title:"Suno • "+m[0].slice(0,6)};
    const sm=url.match(/\/s\/([A-Za-z0-9_-]{6,})/)||url.match(/[?&]sh=([A-Za-z0-9_-]{6,})/);
    if(sm)return {kind:"suno-short",code:sm[1]};
    return {error:"Couldn't read a song id from that Suno link — use the /song/ link."};}
  if(/^https?:\/\/.+\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i.test(url)||/audiopipe\.suno|cdn\d*\.suno/i.test(url)){
    const m=url.match(UUID);return {kind:"url",src:url,title:m?("Suno • "+m[0].slice(0,6)):decodeURIComponent(url.split("/").pop().split("?")[0].replace(/\.\w+$/,"")).slice(0,40)||"Track"};}
  if(/^https?:\/\//i.test(url))return {kind:"url",src:url,title:"Track"};
  return {error:"Not a recognized link: "+url.slice(0,40)};}
function addTrack(o){const t={id:uid(),title:o.title||"Track",artist:o.artist||"",mood:o.mood||"",kind:o.kind,src:o.src,img:o.img||null,
  accent:o.accent!=null?o.accent:hashHue((o.title||"")+o.src),mode:"unknown",missing:!!o.missing};state.queue.push(t);return t;}
// Resolve a Suno /s/{code} share link to its song UUID. Suno's redirect has no CORS
// headers, so the browser can't read it directly — we first ask our own local server
// (serve.py /resolve endpoint) to follow the redirect server-side. Falls back to a
// best-effort direct fetch (works only if the page happens to allow it), then null.
// Returns {uuid, src(real audio), title, artist, img} or null. Asks serve.py /resolve
// (which now reads the song page's OG tags) for the REAL title + reachable audio, so a
// DJ-pasted link plays + names itself just like the explore-feed filler does.
async function resolveSunoMeta(codeOrUuid){
  const fallback=u=>({uuid:u,src:"https://cdn1.suno.ai/"+u+".mp3",title:"",artist:"",img:null});
  try{const r=await fetch(location.origin+"/resolve?code="+encodeURIComponent(codeOrUuid));
    if(r.ok){const j=await r.json();
      if(j&&j.uuid&&UUID.test(j.uuid)){const u=j.uuid.match(UUID)[0];
        return {uuid:u,
          src:(j.src&&/^https?:/i.test(j.src))?j.src:("https://cdn1.suno.ai/"+u+".mp3"),
          title:(j.title||"").trim(), artist:(j.artist||"").trim(), img:j.img||null,
          found:!!j.found};}}    // server verdict: true = real uuid, false = 404/misread
  }catch(e){/* server hop unavailable (not launched via serve.py) — fall through */}
  const urls=["https://suno.com/s/"+codeOrUuid,"https://suno.com/song/"+codeOrUuid];
  for(const u of urls){
    try{const r=await fetch(u,{redirect:"follow"});
      let m=(r.url||"").match(UUID);if(m)return fallback(m[0]);
      const txt=await r.text();m=txt.match(UUID);if(m)return fallback(m[0]);
    }catch(e){/* CORS or network — fall through */}
  }
  return null;
}
// Each pasted line may carry a label before the URL: "Title | Artist | <url>" (or "Title — Artist <url>", "Title <url>").
async function addLinks(text){const lines=text.split(/\n+/).map(s=>s.trim()).filter(Boolean);let added=0,errs=[];
  for(const line of lines){const um=line.match(/https?:\/\/\S+/);const url=um?um[0]:line;
    const label=um?line.slice(0,um.index).trim().replace(/[|\-–—:]+$/,"").trim():"";
    const p=parseLink(url);if(!p)continue;if(p.error){errs.push(p.error);continue;}
    if(p.kind==="suno-short"){
      flash("Resolving Suno share link…");
      const info=await resolveSunoMeta(p.code);
      if(!info){errs.push("Suno /s/ link couldn't be resolved in-browser — open it once and paste the /song/… URL it lands on.");continue;}
      p.kind="suno";p.src=info.src;p.title=info.title||("Suno • "+info.uuid.slice(0,6));
      if(info.artist)p.artist=info.artist;if(info.img)p.img=info.img;delete p.code;}
    if(label){const parts=label.split(/\s*[|–—]\s*|\s+-\s+/).map(s=>s.trim()).filter(Boolean);
      p.title=parts[0]||p.title;if(parts.length>1)p.artist=parts.slice(1).join(" ");}
    addTrack(p);added++;}
  if(added){renderRows();save();}$("#links").value="";if(errs.length)flash(errs[0]);if(added)flash(added+" added to the set");return added;}
function addFiles(list){let audio=0;
  for(const f of list){if(f.type.startsWith("audio/")){addTrack({kind:"file",src:URL.createObjectURL(f),title:f.name.replace(/\.\w+$/,"").slice(0,40)});audio++;}
    else if(f.type.startsWith("image/"))setUserBg(URL.createObjectURL(f),"image");
    else if(f.type.startsWith("video/"))setUserBg(URL.createObjectURL(f),"video");}
  if(audio){renderRows();save();flash(audio+" file"+(audio>1?"s":"")+" added");}}
function removeTrack(id){const i=state.queue.findIndex(t=>t.id===id);if(i<0)return;const wasCur=i===state.current;
  state.queue.splice(i,1);if(i<state.current)state.current--;if(state.current>=state.queue.length)state.current=Math.max(0,state.queue.length-1);
  renderRows();save();if(wasCur&&state.queue.length)playTrack(state.current);
  if(!state.queue.length){activeEl.pause();isPlaying=false;updatePlayIcon();updateNowPlaying();}}
function exportQueue(){const data={name:"Jukebox set",exported:new Date().toISOString(),
  tracks:state.queue.filter(t=>t.kind!=="file").map(t=>({title:t.title,artist:t.artist,mood:t.mood,kind:t.kind,src:t.src,accent:t.accent}))};
  const b=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");
  a.href=URL.createObjectURL(b);a.download="jukebox4-set.json";a.click();flash("Set exported ("+data.tracks.length+" tracks)");}
function importQueue(file){const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);const arr=Array.isArray(d)?d:d.tracks||[];
  let n=0;for(const t of arr){if(t.src){addTrack({kind:t.kind||"url",src:t.src,title:t.title,artist:t.artist,mood:t.mood,accent:t.accent});n++;}}
  renderRows();save();flash(n+" imported");}catch(e){flash("Couldn't read that file");}};r.readAsText(file);}

/* ================= Discord DJ mode — fair round-robin from a watched window ===============
   Toggle ON to turn the queue into a fair-play DJ booth: each person who drops Suno links
   gets their own row, and we interleave column-major so order is ABC-AC-A (everyone's 1st
   before anyone's 2nd, etc). Links arrive two ways: (1) screen-share a Discord window and we
   OCR each frame (~1fps) to scrape "Username: link" lines, or (2) paste the same text. We
   never click or type into Discord — read-only capture of YOUR shared window. ------------- */
const DJK="jukebox4.dj";
let dj={users:[]};                 // [{name, hue, items:[track,...]}]  items = not-yet-played, arrival order
let djSeenSet=new Set();           // de-dupe by src across the whole session
// Filler pool: fresh-from-Suno tracks that play ONLY when no real request is waiting, kept in
// their own queue so a real request can pop in on top and we skip straight to it. Runtime-only
// (re-fetched as needed, never persisted — we always want them fresh).
let djFiller=[], djFillerBusy=false;
const DJ_FILL_MIN=4, DJ_FILL_BATCH=8;
let djCapStream=null, djCapVideo=null, djCapTimer=0, djOCR=null, djOCRBusy=false, djLastUser="";
let djSnipNo=0;
try{const d=JSON.parse(localStorage.getItem(DJK));if(d&&Array.isArray(d.users))dj.users=d.users;}catch(e){}
function djSave(){try{localStorage.setItem(DJK,JSON.stringify({users:dj.users.map(u=>({name:u.name,hue:u.hue,
  items:u.items.map(t=>({id:t.id,title:t.title,artist:t.artist,mood:t.mood,kind:t.kind,src:t.src,accent:t.accent,djUser:u.name}))}))}));}catch(e){}}
function djUser(name){name=(name||"Guest").trim().slice(0,32)||"Guest";
  let u=dj.users.find(x=>x.name.toLowerCase()===name.toLowerCase());
  if(!u){u={name,hue:hashHue(name),items:[]};dj.users.push(u);}return u;}
// Each screen-snip / paste = one numbered bucket ("DJ 1", "DJ 2", …) with its own distinct
// colour. We no longer try to OCR who posted a link — too lossy — only the blue Suno hyperlink
// matters; the number+hue just keeps each drop visually separate and the round-robin fair.
function djNextSnipUser(){
  let max=0;for(const u of dj.users){const m=/^DJ\s+(\d+)$/.exec(u.name);if(m)max=Math.max(max,+m[1]);}
  const n=Math.max(djSnipNo,max)+1; djSnipNo=n;
  const name="DJ "+n;
  let u=dj.users.find(x=>x.name===name);
  if(!u){u={name,hue:Math.round((n*137.508)%360),items:[]};dj.users.push(u);} // golden-angle hue spread
  return u;}
function djTotal(){return dj.users.reduce((n,u)=>n+u.items.length,0);}
// Column-major interleave: round k takes the k-th still-queued item from each user in turn.
function djInterleave(){const out=[],max=dj.users.reduce((m,u)=>Math.max(m,u.items.length),0);
  for(let k=0;k<max;k++)for(const u of dj.users)if(u.items[k])out.push(u.items[k]);
  return out;}
// Rebuild state.queue: currently-playing pinned, then real requests (priority), then Suno filler.
function djSync(opts){opts=opts||{};
  const playing=(!opts.dropCurrent&&started)?state.queue[state.current]:null;
  const fair=djInterleave();
  const q=[]; if(playing)q.push(playing);
  for(const t of fair)if(t!==playing)q.push(t);          // real requests sit above the filler
  for(const t of djFiller)if(t!==playing&&!q.includes(t))q.push(t); // Suno fill — only plays in the gaps
  state.queue=q; state.current=playing?Math.max(0,q.indexOf(playing)):0;
  renderRows();updateDJBoard();save();djSave();
  djMaybeFill();}
// Pull fresh tracks from the Suno feed into the FILLER pool (separate from real requests).
async function djFetchFiller(n){n=n||DJ_FILL_BATCH;
  if(djFillerBusy)return 0; djFillerBusy=true;
  try{
    let added=0,pages=0;
    while(added===0&&pages<5){pages++;             // skip already-heard pages so fillers stay fresh
      const u=location.origin+"/feed?feed="+feedName+"&n="+n+(feedCursor?"&cursor="+encodeURIComponent(feedCursor):"");
      const r=await fetch(u); if(!r.ok)throw new Error("feed "+r.status);
      const j=await r.json();
      if(j.error||!j.items||!j.items.length){if(feedCursor){feedCursor="";continue;}break;} // stale cursor → restart once
      feedCursor=j.next_cursor||"";
      for(const it of j.items){if(!_feedNew(it.src))continue; djSeenSet.add(it.src);feedSeen.add(it.src);
        djFiller.push({id:uid(),title:it.title||"Track",artist:it.artist||"",mood:it.mood||"",kind:"url",src:it.src,
          img:it.img||null,accent:hashHue((it.title||"")+it.src),mode:"unknown",missing:false,_djFiller:true});
        added++;}
      if(!feedCursor)break;
    }
    saveFeedState();
    return added;
  }catch(e){return 0;} finally{djFillerBusy=false;}}
// Keep the floor fed: when requests + filler run low, fetch more fresh Suno and (if idle) start it.
function djMaybeFill(){
  if(!state.djMode)return;
  if((djTotal()+djFiller.length)>=DJ_FILL_MIN||djFillerBusy)return;
  djFetchFiller(DJ_FILL_BATCH).then(a=>{if(a){djSync();if(!started&&state.queue.length)playTrack(0);}});}
// A real request just arrived: if a filler (or nothing) is playing, skip straight to the request.
function djJumpToRequest(){
  const cur=state.queue[state.current];
  if(started&&cur&&!cur._djFiller)return;          // a real request is already playing — leave it
  const idx=state.queue.findIndex(t=>t&&!t._djFiller);
  if(idx>=0)playTrack(idx);                          // pop the filler, play the requester
  else if(!started&&state.queue.length)playTrack(0); // nothing requested yet — let the filler roll
}
async function djAdd(name,rawUrl){const p=parseLink(rawUrl);if(!p||p.error)return false;
  if(p.kind==="suno-short"){const info=await resolveSunoMeta(p.code);if(!info)return false;
    if(info.found===false)return false;  // server checked the page → uuid doesn't exist (OCR misread)
    p.kind="suno";p.src=info.src;p.title=info.title||("Suno • "+info.uuid.slice(0,6));
    if(info.artist)p.artist=info.artist; if(info.img)p.img=info.img; delete p.code;}
  else if(p.kind==="suno"){ // direct /song/ or cdn link → fetch the REAL title/art (was "Suno • xxxxx")
    const m=(p.src||rawUrl).match(UUID);
    if(m){const info=await resolveSunoMeta(m[0]);
      // found===false = serve.py confirmed the song page 404s → almost always a misread UUID.
      // Reject it so the queue never fills with dead "Track / unreachable" rows. (found===undefined
      // = serve.py wasn't reachable; we can't judge, so we keep the cdn-guess like before.)
      if(info&&info.found===false)return false;
      if(info){p.src=info.src||p.src; if(info.title)p.title=info.title;
        if(info.artist)p.artist=info.artist; if(info.img)p.img=info.img;}}}
  if(!p.src||djSeenSet.has(p.src))return false; djSeenSet.add(p.src);
  const u=djUser(name);
  const t={id:uid(),title:p.title||"Track",artist:p.artist||"",mood:p.mood||"",kind:p.kind,src:p.src,
    img:p.img||null,accent:hashHue((p.title||"")+p.src),mode:"unknown",missing:false,djUser:u.name};
  u.items.push(t); return true;}
// One track finished → drop it from its pool (request row or filler), then play the next best.
// Remove + exclude the finished track BY ID (object identity can drift after a queue rebuild,
// which left the just-played filler in the pool → it replayed = the "looping instead of popping" bug).
function djOnAdvance(){const cur=state.queue[state.current];
  const curId=cur&&cur.id;
  if(curId){
    const fi=djFiller.findIndex(t=>t.id===curId);if(fi>=0)djFiller.splice(fi,1);   // pop finished filler
    if(cur.djUser){const u=dj.users.find(x=>x.name.toLowerCase()===cur.djUser.toLowerCase());
      if(u){const ui=u.items.findIndex(t=>t.id===curId);if(ui>=0)u.items.splice(ui,1);}}
  }
  const fair=djInterleave();
  const next=[];
  for(const t of fair)if(t.id!==curId)next.push(t);                                 // requests first…
  for(const t of djFiller)if(t.id!==curId&&!next.some(x=>x.id===t.id))next.push(t); // …then filler, never the finished one
  if(!next.length){ // nothing left — try to pour a FRESH batch before going silent
    state.queue=[];state.current=0;renderRows();updateDJBoard();save();djSave();
    djFetchFiller(DJ_FILL_BATCH).then(a=>{if(a){djSync();playTrack(0);}
      else{try{activeEl.pause();}catch(e){}isPlaying=false;updatePlayIcon();flash("DJ queue empty — drop a Suno link");}});
    return;}
  state.queue=next;state.current=0;renderRows();updateDJBoard();save();djSave();playTrack(0);
  djMaybeFill();}
// hydrate persisted rows back into live tracks on load (ids/accents preserved).
// Drop rows that died last session ("unreachable" = misread/dead UUID) so a refresh self-cleans
// the board instead of re-showing "Track / unreachable"; their src is freed so a corrected re-add works.
(function djHydrate(){for(const u of dj.users){u.hue=u.hue!=null?u.hue:hashHue(u.name);
  u.items=(u.items||[]).filter(t=>t.src&&t.mood!=="unreachable").map(t=>{djSeenSet.add(t.src);
    return {id:t.id||uid(),title:t.title||"Track",artist:t.artist||"",mood:t.mood||"",kind:t.kind||"url",
      src:t.src,img:null,accent:t.accent!=null?t.accent:hashHue((t.title||"")+t.src),mode:"unknown",missing:false,djUser:u.name};});}
  dj.users=dj.users.filter(u=>u.items.length);})();

// OCR (and sloppy paste) often fracture Suno URLs: spaces inside the path, "https : / /",
// "suno . com". Re-glue the common breakage so parseLink/UUID can still read the song id.
function djRepairUrls(s){return s
  .replace(/(https?)\s*:\s*\/\s*\//gi,"$1://")              // "https : / /" → "https://"
  .replace(/suno\s*\.\s*(com|ai)/gi,"suno.$1")               // "suno . com" → "suno.com"
  .replace(/(suno\.(?:com|ai)\/(?:song|s|playlist)\/[0-9a-zA-Z\- ]{6,})/gi,m=>m.replace(/\s+/g,"")) // strip spaces inside the id path
  .replace(/(cdn\d*\.suno(?:\.ai)?\/[0-9a-zA-Z\-/ ]{6,}\.mp3)/gi,m=>m.replace(/\s+/g,""));}        // and inside cdn mp3 links
// Clean an OCR'd Discord username: drop emoji/symbols/UI chrome, bot commands and the
// trailing "6/1/2026 2:47 PM" timestamp Discord prints next to the name. Returns "" if
// what's left doesn't look like a real name (so we don't spawn "® 4 welcome-pack" DJs).
function djCleanName(s){
  s=(s||"")
    .replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b.*$/,"")     // "… 6/1/2026 2:47 PM" timestamp tail
    .replace(/\b\d{1,2}:\d{2}\s*(AM|PM)?\b.*$/i,"")
    .replace(/^[\s\W_]*!?(add|play|queue|q|p)\b\s*/i,"") // leading bot command "!add"/"/play"
    .replace(/[^A-Za-z0-9 _.\-]/g," ")                   // emoji/symbols (®©|🎮…) → space
    .replace(/\s+/g," ").trim();
  if(!/[A-Za-z]/.test(s))return "";                      // must contain letters
  // reject mostly-symbol garbage: need the result to be majority letters/digits
  const alnum=(s.match(/[A-Za-z0-9]/g)||[]).length;
  if(alnum<2||alnum/s.length<0.55)return "";
  return s.slice(0,24);
}
// Discord WRAPS long links across lines with no space ("…/song/37b5ea3" ⏎ "8-8888-…" ⏎
// "8c4d7a263364"), so OCR yields a broken URL on each line. Re-join a URL line with the
// following id-like fragments, stopping the moment a full UUID is assembled so the embed-card
// text underneath ("The Architecture of Stagnation") never gets swept into the link.
const _UUID_FULL=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
function djGlueUrlWraps(lines){
  const idLike=/^[0-9A-Za-z\-_]{1,40}$/; const out=[];
  for(let i=0;i<lines.length;i++){let ln=lines[i];
    if(/https?:\/\/\S*$/.test(ln)&&!_UUID_FULL.test(ln)){ // a URL ran off the end and isn't complete yet
      let glued=0;
      while(i+1<lines.length&&glued<5&&idLike.test(lines[i+1])){ln+=lines[i+1];i++;glued++;
        if(_UUID_FULL.test(ln))break;}                     // got the whole uuid → stop before card text
    }
    out.push(ln);}
  return out;}
// ---- ingest text (shared by paste + OCR): scrape "Name: link" / "Name link" / bare links ----
// Returns {added, sawLink, failed} so callers can tell "no links seen" from "saw links, none parsed".
async function djIngestText(text){if(!text)return {added:0,sawLink:0,failed:0};let added=0,sawLink=0,failed=0;
  let raw=text.split(/\n/).map(s=>s.replace(/[ \t]+/g," ").trim()).filter(Boolean);
  const lines=djGlueUrlWraps(raw).map(s=>djRepairUrls(s));
  // We don't care who posted it — just harvest every blue hyperlink in the snip.
  const urls=[];
  for(const line of lines){const um=line.match(/https?:\/\/\S+/g);if(um)for(const u of um)urls.push(u);}
  if(!urls.length)return {added:0,sawLink:0,failed:0};
  // This whole snip becomes one numbered, colour-coded bucket (DJ 1 / DJ 2 / …).
  const u=djNextSnipUser(); const name=u.name;
  for(const url of urls){sawLink++;if(await djAdd(name,url))added++;else failed++;}
  if(!added){ // nothing new (e.g. a re-scan of the same screen) — don't leave an empty numbered DJ
    if(!u.items.length){dj.users=dj.users.filter(x=>x!==u);djSnipNo=Math.max(0,djSnipNo-1);}}
  else{djSync();flash(added+" Suno link"+(added>1?"s":"")+" → "+name+" (jumping to it)");
    djJumpToRequest();} // requests outrank filler — pop the Suno fill and play the new drop now
  return {added,sawLink,failed};}
function djPaste(){const box=$("#djPaste");if(!box)return;const v=box.value;
  djIngestText(v).then(r=>{if(r.added)box.value="";
    else if(r.sawLink)flash("Saw a link but couldn't read a Suno song id — check it's a /song/ URL");});}
// ---- inbox ingest (from the standalone watcher): each item carries the REAL Discord author,
// so we bucket by the actual person. Two rapid posts from the same user land in ONE bucket
// (no more "same person counted as different DJs"); authorless links fall back to a numbered snip.
async function djIngestItems(items){
  if(!items||!items.length)return 0;
  let added=0; let snip=null;       // one shared numbered bucket for any authorless links this batch
  for(const it of items){
    const url=(typeof it==="string")?it:(it&&it.url);
    if(!url)continue;
    let name=(typeof it==="string")?"":((it&&it.author||"").trim());
    name=name.replace(/[^\w .\-]/g,"").trim().slice(0,32);     // sanitise the author label
    if(name){ if(await djAdd(name,url))added++; }              // real person → their own bucket
    else{ if(!snip)snip=djNextSnipUser(); if(await djAdd(snip.name,url))added++; }
  }
  if(snip&&!snip.items.length){dj.users=dj.users.filter(x=>x!==snip);djSnipNo=Math.max(0,djSnipNo-1);}
  if(added){djSync();flash(added+" request"+(added>1?"s":"")+" → DJ queue (jumping to it)");djJumpToRequest();}
  return added;}

// ---- screen-share capture + OCR (read-only; never interacts with Discord) ----
function djEnsureOCR(){return new Promise((res,rej)=>{ if(djOCR)return res(djOCR);
  if(window.Tesseract)return res(djOCR=window.Tesseract);
  const s=document.createElement("script");
  s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
  s.onload=()=>res(djOCR=window.Tesseract); s.onerror=()=>rej(new Error("OCR blocked"));
  document.head.appendChild(s); });}
async function djStartCapture(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){flash("This browser can't screen-share — use the paste box");return;}
  try{djCapStream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:1},audio:false});}
  catch(e){flash("Screen-share cancelled");return;}
  let T; try{T=await djEnsureOCR();}catch(e){flash("OCR blocked (VPN/CDN?) — paste links instead");djStopCapture();return;}
  djCapVideo=document.createElement("video");djCapVideo.muted=true;djCapVideo.srcObject=djCapStream;
  await djCapVideo.play().catch(()=>{});
  djCapStream.getVideoTracks()[0].addEventListener("ended",djStopCapture);
  flash("Watching shared window — drop Suno links in Discord");updateDJToggle();
  djCapTimer=setInterval(()=>djScanFrame(T),3500);
}
function djStopCapture(){if(djCapTimer){clearInterval(djCapTimer);djCapTimer=0;}
  if(djCapStream){djCapStream.getTracks().forEach(t=>t.stop());djCapStream=null;}
  djCapVideo=null;updateDJToggle();flash("Stopped watching window");}
let djLastWarn=0;
async function djScanFrame(T){if(djOCRBusy||!djCapVideo||!djCapVideo.videoWidth)return;djOCRBusy=true;
  try{const vw=djCapVideo.videoWidth,vh=djCapVideo.videoHeight;
    // Keep near-native resolution (cap 1920) — Discord chat text is small and downscaling
    // below it was the main reason OCR couldn't read the link UUIDs.
    const w=Math.min(1920,vw),h=Math.round(vh*(w/vw));
    const cv=document.createElement("canvas");cv.width=w;cv.height=h;
    const ctx=cv.getContext("2d");ctx.drawImage(djCapVideo,0,0,w,h);
    // Grayscale + contrast stretch so faint anti-aliased glyphs read cleaner.
    try{const im=ctx.getImageData(0,0,w,h),d=im.data,C=1.4,I=128;
      for(let i=0;i<d.length;i+=4){let g=d[i]*.299+d[i+1]*.587+d[i+2]*.114;
        g=(g-I)*C+I;g=g<0?0:g>255?255:g;d[i]=d[i+1]=d[i+2]=g;}
      ctx.putImageData(im,0,0);}catch(e){/* canvas tainted? skip the boost, OCR raw */}
    const r=await T.recognize(cv);const txt=r&&r.data&&r.data.text||"";
    if(/https?:\/\//i.test(txt)){const res=await djIngestText(txt);
      if(res&&!res.added&&res.sawLink){const now=Date.now();
        if(now-djLastWarn>20000){djLastWarn=now;flash("Saw a link on screen but couldn't read its id — paste that one to be safe");}}}
  }catch(e){/* transient OCR error — try again next tick */}
  finally{djOCRBusy=false;}}

// ---- Discord DJ inbox poll (the hands-free bridge) ----
// While DJ mode is on, drain serve.py's /dj-inbox — links the Discord-web userscript
// scraped from the channel you're viewing. Real hrefs, no OCR, no babysitting.
let djInboxTimer=0;
async function djPollInbox(){
  if(!state.djMode)return;
  try{const r=await fetch(location.origin+"/dj-inbox");if(!r.ok)return;
    const j=await r.json();
    if(j&&j.items&&j.items.length)await djIngestItems(j.items);  // items carry {url, author}
  }catch(e){/* serve.py not running / transient — try again next tick */}}
function djStartInbox(){if(djInboxTimer)return;djInboxTimer=setInterval(djPollInbox,4000);djPollInbox();}
function djStopInbox(){if(djInboxTimer){clearInterval(djInboxTimer);djInboxTimer=0;}}
function setDJMode(on){state.djMode=!!on;
  if(state.djMode){flash("DJ mode ON — requests first, fresh Suno fills the gaps");djSync();djStartInbox();
    // no requests yet? pour a fresh Suno batch so the floor never starts silent
    if(!djTotal()&&!djFiller.length)djFetchFiller(DJ_FILL_BATCH).then(a=>{if(a){djSync();if(!started)playTrack(0);}});}
  else{flash("DJ mode off — normal queue");djStopCapture();djStopInbox();}
  save();updateDJToggle();updateDJBoard();}
function djClear(){dj.users=[];djSeenSet.clear();djLastUser="";djFiller=[];djSave();
  if(state.djMode){state.queue=started?[state.queue[state.current]].filter(Boolean):[];state.current=0;renderRows();}
  updateDJBoard();flash("DJ rows + Suno fill cleared");}
// ---- no-repeat memory management ----
// The session "already-heard" set keeps the floor from repeating within a session; it's wiped on every
// start so popular songs are never permanently blocked. This lets you flush it on demand too, and also
// rewinds the feed cursor so popular tracks can come straight back around.
function djResetMemory(){feedSeen.clear();djSeenSet.clear();feedCursor="";saveFeedState();
  updateDJMem();flash("No-repeat memory cleared — popular songs can come back around");}
function updateDJMem(){const el=$("#djMemCount");if(!el)return;
  el.textContent=feedSeen.size?(feedSeen.size+" track"+(feedSeen.size>1?"s":"")+" in this session's no-repeat list"):"No-repeat list is empty.";}

/* ---------------- favourites (saved across sessions, own storage key) ---------------- */
const FAVS="jukebox4.favs";
let favs=[]; try{favs=JSON.parse(localStorage.getItem(FAVS))||[];}catch(e){favs=[];}
const favKey=t=>t.src||t.id||t.title;
function isFav(t){const k=favKey(t);return favs.some(f=>favKey(f)===k);}
function saveFavs(){try{localStorage.setItem(FAVS,JSON.stringify(favs));}catch(e){}updateFavCount();}
function toggleFav(t){if(!t)return;const k=favKey(t);const i=favs.findIndex(f=>favKey(f)===k);
  if(i>=0){favs.splice(i,1);flash("Removed from favourites");}
  else{favs.push({title:t.title,artist:t.artist,mood:t.mood,kind:t.kind==="file"?"url":(t.kind||"url"),
    src:t.src,img:t.img||null,accent:t.accent});flash("♥ Saved to favourites");}
  saveFavs();renderRows();updateFavBtn();}
function loadFavs(){if(!favs.length){flash("No favourites yet — tap ♥ on a song");return;}
  let n=0;for(const f of favs){if(f.src){addTrack({kind:f.kind||"url",src:f.src,title:f.title,artist:f.artist,mood:f.mood,img:f.img,accent:f.accent});n++;}}
  renderRows();save();flash(n+" favourite"+(n>1?"s":"")+" queued");
  if(!isPlaying&&state.queue.length)playTrack(state.queue.length-n);}
function updateFavCount(){const e=$("#favCount");if(e)e.textContent=favs.length;}
function updateFavBtn(){const b=$("#favBtn");if(!b)return;const t=state.queue[state.current];const on=t&&isFav(t);
  b.classList.toggle("on",!!on);b.title=on?"Remove from favourites":"Save to favourites";}

/* ---------------- Suno discover feed + radio (idle auto-fill) ---------------- */
// Songs come from serve.py's /feed proxy (Suno's CORS blocks a direct browser call).
let feedCursor="", feedBusy=false; const feedName="new_songs";
// The "already-heard" set AND the feed cursor are SESSION-ONLY — both reset on every start, so each
// session begins fresh near the top of Suno's feed and popular songs are NEVER permanently blocked.
// Within a session feedSeen still prevents repeats (and the id-based djOnAdvance stops in-session
// looping); flush it anytime from the Discord DJ panel. (djSeenSet stays session-only request dedup.)
let feedSeen=new Set();
function saveFeedState(){ if(typeof updateDJMem==="function")updateDJMem(); }
const _feedNew=src=>!!src&&!djSeenSet.has(src)&&!feedSeen.has(src); // genuinely-unheard feed track?
async function fetchFeedBatch(n){n=n||12;
  if(feedBusy)return 0; feedBusy=true;
  try{
    let added=0,pages=0;
    while(added===0&&pages<5){pages++;            // skip pages that are all already-heard
      const u=location.origin+"/feed?feed="+feedName+"&n="+n+(feedCursor?"&cursor="+encodeURIComponent(feedCursor):"");
      const r=await fetch(u); if(!r.ok)throw new Error("feed "+r.status);
      const j=await r.json();
      if(j.error||!j.items||!j.items.length){
        if(feedCursor){feedCursor="";continue;}    // stale saved cursor → restart from page 1 once
        flash(j.error?"Feed needs serve.py (launch via the .bat)":"No more new songs right now");break;}
      feedCursor=j.next_cursor||"";
      for(const it of j.items){if(!_feedNew(it.src))continue; djSeenSet.add(it.src);feedSeen.add(it.src);
        addTrack({kind:"url",src:it.src,title:it.title,artist:it.artist,mood:it.mood,img:it.img,accent:hashHue((it.title||"")+it.src)});added++;}
      if(!feedCursor)break;
    }
    if(added){renderRows();save();}
    saveFeedState();
    return added;
  }catch(e){flash("Couldn't reach the Suno feed — launch with start-jukebox-hq.bat");return 0;}
  finally{feedBusy=false;}
}
async function discoverNew(){const wasEmpty=!state.queue.length;flash("Fetching new songs from Suno…");
  const before=state.queue.length;
  const n=await fetchFeedBatch(12);
  if(n){
    // PURELY ADDITIVE: append the fresh batch at the END and leave the rest of the queue (and the
    // currently-playing track) untouched. We deliberately do NOT enable vatMode / tag these as _vat
    // here — that auto-refresh is what wiped the whole queue when the batch finished. Endless
    // self-refreshing is opt-in via the ↻ Auto-fresh toggle (#vatBtn) instead.
    flash(n+" fresh songs added to the end of the queue");
    if(wasEmpty)playTrack(before);
  }}
// Pour a fresh batch AND tag it as the vat (used only when Auto-fresh is explicitly turned on
// with an empty queue). Kept separate from discoverNew so the button stays purely additive.
async function pourFreshVat(){const before=state.queue.length;const n=await fetchFeedBatch(12);
  if(n){for(let k=before;k<state.queue.length;k++){state.queue[k]._vat=true;state.queue[k]._vplayed=false;}
    save();updateVatUI();if(before===0)playTrack(0);}return n;}
/* ---------------- auto-fresh "vat": a batch that refills itself once heard ----------------
   When every song in the current vat has played, the queue clears those songs and pours a
   brand-new batch from Suno, so you can leave it on for endless fresh tunes. Plays are
   counted as a track STARTS (markVatPlayed in playTrack); the refill fires from nextTrack
   when the last unplayed vat song finishes. */
let vatRefilling=false;
function vatCount(){return state.queue.reduce((a,t)=>a+(t._vat?1:0),0);}
function vatRemaining(){return state.queue.reduce((a,t)=>a+((t._vat&&!t._vplayed)?1:0),0);}
function vatPlayed(){return state.queue.reduce((a,t)=>a+((t._vat&&t._vplayed)?1:0),0);}
function markVatPlayed(t){if(t&&t._vat&&!t._vplayed){t._vplayed=true;updateVatUI();}}
function updateVatUI(){
  const b=$("#vatBtn");if(b)b.classList.toggle("on",!!state.vatMode);
  const s=$("#vatStatus");if(!s)return;
  if(state.vatMode&&vatCount()){s.style.display="";s.textContent="Auto-fresh on · "+vatPlayed()+" / "+vatCount()+" played — new batch when it finishes.";}
  else if(state.vatMode){s.style.display="";s.textContent="Auto-fresh on · press ★ New from Suno to pour the first batch.";}
  else s.style.display="none";
}
function toggleVat(){state.vatMode=!state.vatMode;save();
  if(state.vatMode){
    // turning it on adopts the current queue as the vat (resets play counts)
    state.queue.forEach((t,i)=>{t._vat=true;t._vplayed=(i<state.current);});
    if(!vatCount()){pourFreshVat();} // empty → pour a first batch (tagged as vat)
    flash("Auto-fresh on — endless fresh batches");
  }else{state.queue.forEach(t=>{t._vat=false;});flash("Auto-fresh off");}
  updateVatUI();save();}
async function refillVat(){
  if(vatRefilling)return; vatRefilling=true;
  flash("Vat finished — pouring a fresh batch…");
  try{elReal.pause();}catch(e){} try{elSim.pause();}catch(e){}
  state.queue=state.queue.filter(t=>!t._vat); // clear the heard batch, keep manual tracks
  const before=state.queue.length;
  const n=await fetchFeedBatch(12); // feedCursor advances so the new batch is genuinely new
  for(let k=before;k<state.queue.length;k++){state.queue[k]._vat=true;state.queue[k]._vplayed=false;}
  vatRefilling=false;
  if(state.queue.length){state.current=Math.min(before,state.queue.length-1);renderRows();save();updateVatUI();playTrack(state.current);}
  else{state.current=0;isPlaying=false;updatePlayIcon();renderRows();save();updateVatUI();flash("No fresh songs available right now");}
}
function maybeTopUp(){ // idle radio: keep the queue fed so playback never runs dry
  if(state.radio&&!feedBusy&&(state.queue.length-state.current)<=2)fetchFeedBatch(12);}
function updateRadioBtn(){const b=$("#radioBtn");if(b)b.classList.toggle("on",!!state.radio);}
function toggleRadio(){state.radio=!state.radio;save();updateRadioBtn();
  if(state.radio){flash("Radio on — streaming fresh Suno songs");
    if(!state.queue.length)discoverNew();
    else maybeTopUp();
  }else flash("Radio off");}

/* ---------------- DOM render ---------------- */
const rowsEl=$("#rows");
const esc=s=>(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function renderRows(){
  $("#count").textContent=state.queue.length; rowsEl.innerHTML="";
  state.queue.forEach((t,i)=>{ if(!t._face)buildFace(t); prefetchArt(t);
    const row=document.createElement("div");row.className="row"+(i===state.current?" active":"");
    row.draggable=true;row.dataset.id=t.id;
    const cls=t.missing?"missing":(t.mode==="sim"?"sim":"");
    row.innerHTML=`${i===state.current?'<span class="glowbar"></span>':''}<span class="dot ${cls}"></span>
      <span class="thumb"><img crossorigin="anonymous" src="${t._artUrl||t._thumb||''}" data-fallback="${t._thumb||''}" alt="" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;}"></span>
      <span class="meta"><span class="title">${esc(t.title)}</span><span class="tag" title="Double-click to set artist">${esc(t.artist||(t.missing?'re-add file':(t.mood||(t.kind==='file'?'local':'suno'))))}</span></span>
      <span class="heart${isFav(t)?' on':''}" title="Favourite">&#9829;</span>
      <span class="x" title="Remove">&times;</span>`;
    row.addEventListener("click",e=>{if(e.target.classList.contains("x")){removeTrack(t.id);return;}
      if(e.target.classList.contains("heart")){e.stopPropagation();toggleFav(t);return;}playTrack(i);});
    const refreshArt=()=>{t._face=null;t._tex=null;buildFace(t);renderRows();save();if(i===state.current){ensureTex(t);applyTex(t);updateNowPlaying();}};
    row.querySelector(".title").addEventListener("dblclick",e=>{e.stopPropagation();const n=prompt("Track name:",t.title);
      if(n){t.title=n.trim();refreshArt();}});
    row.querySelector(".tag").addEventListener("dblclick",e=>{e.stopPropagation();const n=prompt("Artist:",t.artist||"");
      if(n!==null){t.artist=n.trim();refreshArt();}});
    row.addEventListener("dragstart",e=>{e.dataTransfer.setData("id",t.id);row.style.opacity=".4";});
    row.addEventListener("dragend",()=>row.style.opacity="");
    row.addEventListener("dragover",e=>e.preventDefault());
    row.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();const id=e.dataTransfer.getData("id");if(!id||id===t.id)return;
      const from=state.queue.findIndex(x=>x.id===id),cur=state.queue[state.current].id,[m]=state.queue.splice(from,1);
      state.queue.splice(i,0,m);state.current=state.queue.findIndex(x=>x.id===cur);renderRows();save();});
    rowsEl.appendChild(row);
  });
}
function updatePlayIcon(){$("#play").innerHTML=isPlaying?"&#10074;&#10074;":"&#9658;";}
function updateNowPlaying(){const t=state.queue[state.current],np=$("#nowp");if(!t){np.classList.remove("show");return;}
  $("#npTitle").textContent=t.title;
  const a=$("#npArtist");a.textContent=t.artist||"";a.style.display=t.artist?"":"none";
  $("#npMood").textContent=t.mood||(t.mode==="sim"?"ambient sync":"now playing");
  np.classList.add("show");clearTimeout(np._h);np._h=setTimeout(()=>np.classList.remove("show"),4500);
  updateFavBtn();}
let toast,toastH;
function flash(msg){if(!toast){toast=document.createElement("div");toast.style.cssText=
  "position:absolute;left:50%;top:24px;transform:translateX(-50%);z-index:60;padding:9px 18px;border-radius:20px;background:rgba(14,15,20,.85);border:1px solid var(--line);color:var(--gold-soft);font-size:13px;letter-spacing:.1em;backdrop-filter:blur(8px);opacity:0;transition:opacity .3s;pointer-events:none;max-width:80vw;text-align:center";
  $("#stage").appendChild(toast);}
  toast.textContent=msg;toast.style.opacity="1";clearTimeout(toastH);toastH=setTimeout(()=>toast.style.opacity="0",2600);}
function drawVol(){$("#volFill").style.width=(state.volume*100)+"%";$("#volKnob").style.left=(state.volume*100)+"%";}

/* ================= THREE.JS SCENE ================= */
const canvas=$("#scene");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
const MAXANISO=renderer.capabilities.getMaxAnisotropy();
function qualityPR(){const d=window.devicePixelRatio||1,q=state.quality||"hq";
  return q==="hq"?Math.min(2,d):q==="balanced"?Math.min(1.5,d):1;}
renderer.setPixelRatio(qualityPR());
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(45,1,0.1,200); camera.position.set(0,0,4.6);
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const ENV=0.4; // global reflection scale — lower = less "turbo" env reflection on the centerpiece

/* postprocessing */
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),0.8,0.6,0.8);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ----- backdrop sphere (shader: void/nebula/aurora/grid) ----- */
const bgUniforms={uTime:{value:0},uEnergy:{value:0},uMode:{value:1},uMode2:{value:0},uMode3:{value:0},uMode4:{value:0},
  uMix:{value:0},uMix2:{value:0},uMix3:{value:0},uBgInt:{value:1},
  uMedia:{value:null},uMediaOn:{value:0},uHue:{value:0},uMediaAspect:{value:1.777},uRes:{value:new THREE.Vector2(1,1)},
  uKaleido:{value:0},uWarp:{value:0},uPulse:{value:0},uBeat:{value:0},uBass:{value:0},uReact:{value:0.6},uHueCycle:{value:0},
  uColA:{value:new THREE.Color(0x20104a)},uColB:{value:new THREE.Color(0x04060f)},uColC:{value:new THREE.Color(0xb060ff)}};
const backdrop=new THREE.Mesh(new THREE.SphereGeometry(80,96,64),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:bgUniforms,
  vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`precision highp float;varying vec3 vDir;uniform float uTime,uEnergy,uMode,uMode2,uMode3,uMode4,uMix,uMix2,uMix3,uBgInt;uniform vec3 uColA,uColB,uColC;
  uniform sampler2D uMedia;uniform float uMediaOn,uHue,uMediaAspect;uniform vec2 uRes;
  uniform float uKaleido,uWarp,uPulse,uBeat,uBass,uReact,uHueCycle;
  vec3 hueShift(vec3 c,float a){const vec3 k=vec3(0.57735);float ca=cos(a),sa=sin(a);return c*ca+cross(k,c)*sa+k*dot(k,c)*(1.0-ca);}
  float hash(vec3 p){p=fract(p*0.3183+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
   return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.02;a*=0.5;}return v;}
  vec3 bg(vec3 d, float uMode){float t=uTime;vec3 col=vec3(0.0);
   if(uMode<0.5){float g=smoothstep(-0.6,0.8,d.y);col=mix(uColB*0.5,uColA*0.5,g)+uColA*0.04;}
   else if(uMode<1.5){float n=fbm(d*2.5+vec3(t*0.02,t*0.012,0.0));float n2=fbm(d*5.0-vec3(0.0,t*0.03,t*0.02));
     col=mix(uColB*0.18,uColA,n*n)*(0.55+0.7*uEnergy);col+=uColC*pow(n2,3.0)*1.3;
     col*=0.45+0.55*smoothstep(-0.8,0.6,d.y);col+=0.012;}
   else if(uMode<2.5){float band=fbm(vec3(d.x*2.0+t*0.06,d.z*2.0,t*0.05));
     float curtain=smoothstep(0.2,0.9,band)*smoothstep(0.95,-0.2,d.y);
     col=mix(uColA,uColC,sin(d.x*3.0+t*0.3)*0.5+0.5)*curtain*(0.7+uEnergy);col+=uColB*0.05*smoothstep(-0.4,0.7,d.y);}
   else if(uMode<3.5){float horizon=smoothstep(0.02,-0.02,d.y);vec3 sky=mix(uColB,uColA,smoothstep(0.0,0.7,d.y));
     float sun=smoothstep(0.17,0.15,length(vec2(d.x,d.y-0.18)));sky+=uColC*sun*1.4;
     vec2 gp=vec2(d.x,d.z)/max(0.04,-d.y);vec2 g2=abs(fract(gp*4.0+vec2(0.0,t*0.6))-0.5);
     float line=smoothstep(0.46,0.5,max(g2.x,g2.y));vec3 fl=mix(uColB*0.25,uColC,line)*smoothstep(0.0,-0.04,d.y);
     col=mix(sky,fl,horizon);}
   else if(uMode<4.5){vec3 cell=floor(d*70.0);float h=hash(cell);
     float star=smoothstep(0.985,1.0,h)*(0.6+0.4*sin(t*3.0+h*40.0));
     vec3 base=mix(uColB*0.35,uColA*0.25,smoothstep(-0.6,0.7,d.y));
     base+=uColC*fbm(d*1.4+vec3(0.0,0.0,t*0.01))*0.05;
     col=base+vec3(star*(1.0+uEnergy*1.5));}
   else if(uMode<5.5){float p=fbm(d*3.0+vec3(t*0.09,t*0.05,t*0.03));
     float q=fbm(d*6.5-vec3(t*0.06,0.0,t*0.045));
     col=mix(uColB,uColA,p)+uColC*pow(q,2.0)*1.3;col*=0.45+0.85*uEnergy;col+=0.02;}
   else if(uMode<6.5){float rad=length(d.xy)+0.02;float a=atan(d.y,d.x);
     float rings=sin((1.0/rad)*7.0-t*1.6);float v=smoothstep(0.1,1.0,rings*0.5+0.5);
     float swirl=0.5+0.5*sin(a*6.0+t*0.5);
     col=mix(uColB*0.15,uColC,v*swirl)*(0.5+uEnergy)+uColA*0.06;}
   else if(uMode<7.5){float w=sin(d.x*4.0+t*0.4+fbm(d*2.0+vec3(0.0,t*0.05,0.0))*4.0);
     float r=smoothstep(0.55,1.0,w);float w2=sin(d.z*5.0-t*0.3+fbm(d*3.0)*3.0);
     float r2=smoothstep(0.7,1.0,w2);
     col=mix(uColB*0.12,uColA,r)+uColC*r2*0.7;col*=0.55+0.7*uEnergy;}
   else if(uMode<8.5){vec2 p=d.xy/(abs(d.z)+0.25);float r=length(p)+1e-4;float a=atan(p.y,p.x);
     float zoom=log2(r)*2.0-t*0.5;float ring=fract(zoom);float ringId=floor(zoom);
     float sectors=16.0;float ang=a*0.1591549+0.5;float cellA=fract(ang*sectors);float sectId=floor(ang*sectors);
     vec2 cuv=vec2(cellA,ring)*2.0-1.0;
     float seam=smoothstep(0.72,0.98,max(abs(cuv.x),abs(cuv.y)));
     float thread=smoothstep(0.16,0.0,abs(abs(cuv.x)-abs(cuv.y)));
     float chk=mod(ringId+sectId,2.0);
     vec3 quiltc=mix(uColB*0.6,uColA,0.2+0.6*chk);quiltc=mix(quiltc,uColC,0.25*thread);
     col=quiltc*(0.4+0.7*uEnergy)+uColC*seam*0.55;col*=smoothstep(2.6,0.15,r);}
   else if(uMode<9.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float seg=0.785398;a=abs(mod(a,2.0*seg)-seg);vec2 q=vec2(cos(a),sin(a))*r;
     float pat=fbm(vec3(q*3.0,t*0.1));
     col=mix(uColB,uColA,pat)+uColC*pow(fbm(vec3(q*6.0,t*0.2)),2.0)*1.2;col*=0.5+0.7*uEnergy;}
   else if(uMode<10.5){float n=fbm(d*2.0+vec3(0.0,t*0.12,0.0));
     float blob=smoothstep(0.45,0.75,n+0.15*sin(t*0.4));
     col=mix(uColB*0.2,uColA,blob)+uColC*smoothstep(0.6,0.8,n)*1.4;col*=0.5+0.7*uEnergy;}
   else if(uMode<11.5){float r=length(d.xy)/(abs(d.z)+0.3);
     float pulse=sin(r*10.0-t*3.0-uEnergy*6.0);float v=smoothstep(0.3,1.0,pulse*0.5+0.5);
     col=mix(uColB*0.15,uColC,v)+uColA*0.05;}
   else if(uMode<12.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x);float r=length(p);
     float bars=fbm(vec3(a*4.0,t*0.5,0.0));float lvl=bars*(0.5+uEnergy*1.5);
     float on=smoothstep(lvl+0.02,lvl-0.02,r*0.5);
     col=mix(uColB*0.1,mix(uColA,uColC,r*0.5),on)*(0.6+uEnergy);}
   else if(uMode<13.5){vec3 q=d*4.0;float c=0.0;
     for(int i=0;i<3;i++){float fi=float(i);
       c+=abs(sin(q.x*1.5+t*0.6+fi)+sin(q.y*1.5+t*0.5+fi)+sin(q.z*1.5+t*0.4+fi));q*=1.3;}
     c=pow(max(0.0,3.0-c)*0.5,2.0);
     col=mix(uColB*0.15,uColA,c)+uColC*c*0.8;col*=0.6+0.6*uEnergy;}
   else if(uMode<14.5){vec2 p=d.xy/(abs(d.z)+0.3)*4.0;
     p.x*=1.1547;p.y+=mod(floor(p.x),2.0)*0.5;vec2 f=fract(p)-0.5;
     float hex=smoothstep(0.35,0.5,max(abs(f.x)*0.866+abs(f.y)*0.5,abs(f.y)));
     float gl2=0.5+0.5*sin(t*1.5+hash(vec3(floor(p),0.0))*30.0);
     col=mix(uColA*0.4,uColB*0.1,hex)+uColC*(1.0-hex)*gl2*(0.5+uEnergy);}
   else if(uMode<15.5){vec2 p=d.xy/(abs(d.z)+0.3);
     float w=sin(length(p-vec2(0.4,0.0))*9.0-t*2.0)+sin(length(p+vec2(0.4,0.0))*9.0-t*2.2);
     float v=smoothstep(0.0,1.5,w+1.0);
     col=mix(uColB*0.12,uColC,v)+uColA*0.06;col*=0.6+0.7*uEnergy;}
   else if(uMode<16.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float arms=sin(a*2.0+log(r+0.1)*6.0-t*0.4);
     float v=smoothstep(0.1,1.0,arms*0.5+0.5)*smoothstep(1.6,0.1,r);float core=smoothstep(0.25,0.0,r);
     col=mix(uColB*0.1,uColA,v)+uColC*(v*0.7+core*1.5);col*=0.6+0.6*uEnergy;}
   else if(uMode<17.5){vec2 p=d.xy/(abs(d.z)+0.2);float r=length(p)+1e-4;float a=atan(p.y,p.x);
     float z=1.0/r+t*0.8;float tex=fbm(vec3(a*1.5,z,z*0.5));float v=smoothstep(0.3,0.8,tex);
     col=mix(uColB*0.1,uColC,v)*smoothstep(2.2,0.1,r)+uColA*0.05;col*=0.5+0.8*uEnergy;}
   else if(uMode<18.5){vec2 p=d.xy/(abs(d.z)+0.3)*vec2(14.0,10.0);
     float ci=floor(p.x);float spd=0.5+hash(vec3(ci,0.0,0.0));float yy=fract(p.y*0.1-t*spd*0.3);
     float head=smoothstep(0.0,0.08,yy)*smoothstep(0.5,0.0,yy);
     float ch=step(0.5,hash(vec3(ci,floor(p.y),floor(t*4.0))));
     col=uColC*head*ch*(0.6+uEnergy)+uColB*0.04;}
   else if(uMode<19.5){vec3 q=d*3.0;float m2=0.0;
     for(int i=0;i<4;i++){float fi=float(i+1);
       vec3 pp=q+vec3(0.0,t*0.3*fi,0.0);float n=hash(floor(pp*3.0));
       m2+=smoothstep(0.96,1.0,n)*fract(pp.y);}
     col=uColB*0.08+uColC*m2*(0.8+uEnergy)+uColA*0.04*smoothstep(-0.5,0.8,d.y);}
   else if(uMode<20.5){vec2 p=d.xy/(abs(d.z)+0.3)*2.0;float m=0.0;
     for(int i=0;i<4;i++){float fi=float(i);vec2 c=vec2(sin(t*0.5+fi*1.7),cos(t*0.4+fi*2.3))*1.1;
       m+=0.18/(length(p-c)+0.05);}
     float v=smoothstep(1.0,2.2,m);
     col=mix(uColB*0.15,uColA,v)+uColC*smoothstep(1.8,2.7,m)*1.2;col*=0.5+0.7*uEnergy;}
   else if(uMode<21.5){vec2 p=d.xy/(abs(d.z)+0.3);
     vec3 sky=mix(uColB*0.15,uColA*0.6,smoothstep(-0.4,0.8,p.y));
     float sun=smoothstep(0.55,0.5,length(p-vec2(0.0,0.25)));
     float scan=step(0.0,sin(p.y*40.0+t*2.0));
     vec3 cc=sky+uColC*sun*scan*1.3;
     if(p.y<-0.05){float hp=-p.y+0.05;float gx=abs(fract(p.x/hp*1.5)-0.5);float gz=abs(fract(1.0/hp+t*0.6)-0.5);
       float gg=smoothstep(0.06,0.0,min(gx,gz)*hp);cc+=uColC*gg*(0.5+uEnergy);}
     col=cc;}
   else if(uMode<22.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float sym=12.0;a=mod(a,6.28318/sym);a=abs(a-3.14159/sym);
     float ring=sin(r*14.0-t)*0.5+0.5;
     float v=smoothstep(0.3,0.9,ring)*smoothstep(1.4,0.1,r);
     col=mix(uColB*0.12,uColA,v)+uColC*pow(ring,3.0)*smoothstep(1.2,0.0,r)*(0.6+uEnergy);}
   else if(uMode<23.5){float n=fbm(d*2.5+vec3(t*0.08,t*0.05,0.0));
     float n2=fbm(d*5.0+vec3(0.0,-t*0.1,t*0.04)+n);
     col=mix(uColB*0.2,uColA,n)+uColC*pow(n2,2.0)*0.9;col*=0.5+0.6*uEnergy;}
   else if(uMode<24.5){vec2 p=d.xy/(abs(d.z)+0.2)*3.0;vec2 g=floor(p);vec2 f=fract(p)-0.5;
     float star=0.0;
     for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));
       vec2 pos=o+vec2(hash(vec3(g+o,1.0)),hash(vec3(g+o,2.0)))-0.5;
       star+=smoothstep(0.12,0.0,length(f-pos));}
     col=uColB*0.06+uColC*star*(0.8+uEnergy)+uColA*0.04;}
   else if(uMode<25.5){vec2 p=d.xy/(abs(d.z)+0.3);
     float curt=smoothstep(0.2,0.0,abs(p.y-fbm(vec3(p.x*2.0,t*0.2,0.0))*0.5+0.1));
     float curt2=smoothstep(0.25,0.0,abs(p.y-fbm(vec3(p.x*3.0+5.0,t*0.15,0.0))*0.6-0.2));
     col=uColB*0.1+uColA*curt*(0.7+uEnergy)+uColC*curt2*(0.6+uEnergy);}
   else if(uMode<26.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float sw=sin(a*3.0+1.0/(r+0.1)*2.0-t*2.0);float v=smoothstep(0.0,1.0,sw*0.5+0.5);
     col=mix(uColB*0.12,uColA,v)+uColC*pow(v,2.0)*smoothstep(1.6,0.0,r)*(0.6+uEnergy);}
   else if(uMode<27.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float petals=abs(cos(a*5.0+t*0.3))*0.6+0.3;
     float v=smoothstep(petals+0.05,petals-0.05,r);
     col=mix(uColB*0.12,uColA,v)+uColC*smoothstep(0.2,0.0,r)*1.2*(0.6+uEnergy);}
   else if(uMode<28.5){vec2 p=d.xy/(abs(d.z)+0.3)*6.0;vec2 g=floor(p);vec2 f=fract(p);
     float h=hash(vec3(g,0.0));
     float line=h<0.5?smoothstep(0.06,0.0,abs(f.x-0.5)):smoothstep(0.06,0.0,abs(f.y-0.5));
     float node=smoothstep(0.12,0.0,length(f-0.5));
     float pulse=0.5+0.5*sin(t*3.0+h*20.0);
     col=uColB*0.06+uColA*line*0.4+uColC*node*pulse*(0.6+uEnergy);}
   else if(uMode<29.5){vec2 p=d.xy/(abs(d.z)+0.3);
     float w=0.0;for(int i=0;i<4;i++){float fi=float(i+1);w+=sin(p.x*fi*3.0+t*fi*0.5)*sin(p.y*fi*2.0-t*fi*0.3)/fi;}
     float v=smoothstep(-0.2,0.6,w)*smoothstep(1.0,-0.3,p.y);
     col=mix(uColB*0.15,uColA,v)+uColC*smoothstep(0.5,0.9,w)*0.8;col*=0.5+0.6*uEnergy;}
   else if(uMode<30.5){float band=fbm(vec3(d.x*1.5+t*0.05,d.z*1.5+t*0.03,t*0.04));
     float c1=smoothstep(0.3,0.9,band)*smoothstep(0.95,-0.1,d.y);
     float c2=smoothstep(0.4,0.95,fbm(vec3(d.x*2.5-3.0,d.z*2.0,t*0.06)))*smoothstep(0.9,0.0,d.y);
     col=uColC*c1*(0.7+uEnergy)+uColA*c2*(0.6+uEnergy)+uColB*0.04;}
   else if(uMode<31.5){float n=fbm(d*1.8+vec3(t*0.015,0.0,t*0.02));
     float n2=fbm(d*4.0+n*1.5-vec3(0.0,t*0.04,0.0));
     col=mix(uColB*0.15,uColA,n*n)+uColC*pow(n2,3.0)*1.5;col*=0.5+0.6*uEnergy;col+=0.01;}
   else if(uMode<32.5){vec2 p=d.xy/(abs(d.z)+0.25)*3.0;vec2 g=floor(p);float h=hash(vec3(g,1.0));
     float ph=fract(h*7.0-t*(0.3+h*0.6));
     float st=smoothstep(0.5,0.0,length(fract(p)-0.5))*smoothstep(0.0,0.1,ph)*smoothstep(1.0,0.3,ph);
     col=uColB*0.05+uColC*st*(0.8+uEnergy)+uColA*0.03;}
   else if(uMode<33.5){vec2 p=d.xy/(abs(d.z)+0.3);float c=0.0;
     for(int i=0;i<4;i++){float fi=float(i+1);c+=smoothstep(0.02,0.0,abs(p.y+0.3-sin(p.x*fi+t*0.2*fi)*0.15/fi-float(i)*0.18))*(1.0-float(i)*0.2);}
     col=mix(uColB*0.2,uColA,smoothstep(-0.3,0.8,d.y))+uColC*c*(0.6+uEnergy);}
   else if(uMode<34.5){vec2 p=d.xy/(abs(d.z)+0.3)*3.0;float m=0.0;
     for(int i=0;i<5;i++){float fi=float(i);vec2 c=vec2(sin(t*0.2+fi*2.1),cos(t*0.17+fi*1.3))*2.0;
       float r2=0.4+0.3*sin(fi*3.0);m+=smoothstep(r2,r2*0.3,length(p-c))*(0.4+0.3*sin(t+fi));}
     col=uColB*0.08+mix(uColA,uColC,0.5)*m*(0.5+uEnergy*0.6);}
   else if(uMode<35.5){vec2 p=d.xy/(abs(d.z)+0.3)*4.0;vec2 g=floor(p),f=fract(p)-0.5;float glw=0.0;
     for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));
       vec2 pos=o+0.4*vec2(sin(t*0.8+hash(vec3(g+o,3.0))*20.0),cos(t*0.7+hash(vec3(g+o,4.0))*20.0));
       float fl=0.5+0.5*sin(t*2.0+hash(vec3(g+o,5.0))*30.0);
       glw+=smoothstep(0.18,0.0,length(f-pos))*fl;}
     col=uColB*0.05+uColC*glw*(0.8+uEnergy)+uColA*0.03;}
   else if(uMode<36.5){vec2 p=d.xy/(abs(d.z)+0.3);float c=0.0;
     for(int i=0;i<3;i++){float fi=float(i);float y=sin(p.x*2.0+t*0.5+fi*2.0)*0.4;
       c+=smoothstep(0.05,0.0,abs(p.y-y))*(0.6+0.4*sin(t+fi));}
     col=mix(uColB*0.12,uColA,c)+uColC*c*0.6*(0.6+uEnergy);}
   else if(uMode<37.5){vec2 p=d.xy/(abs(d.z)+0.2)*4.0;vec2 g=floor(p),f=fract(p);float md=1.0;
     for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));
       vec2 pos=o+vec2(hash(vec3(g+o,1.0)),hash(vec3(g+o,2.0)));md=min(md,length(f-pos));}
     float e=smoothstep(0.0,0.08,md);
     col=mix(uColC,uColB*0.1,e)*(0.5+uEnergy)+uColA*0.05;}
   else if(uMode<38.5){vec2 p=d.xy/(abs(d.z)+0.3)*5.0+vec2(t*0.2,0.0);vec2 f=abs(fract(p)-0.5);
     float line=smoothstep(0.45,0.5,max(f.x,f.y));
     float node=smoothstep(0.12,0.0,length(fract(p)-0.5))*(0.5+0.5*sin(t*2.0+floor(p.x)+floor(p.y)));
     col=uColB*0.06+uColA*line*0.3+uColC*node*(0.6+uEnergy);}
   else if(uMode<39.5){vec2 p=d.xy/(abs(d.z)+0.25)*3.0;float m=0.0;
     for(int i=0;i<4;i++){float fi=float(i);float ph=fract(t*(0.2+fi*0.05)+fi*0.3);
       vec2 st=vec2(2.0-ph*4.0,1.5-ph*3.0)+vec2(fi*0.7,fi*0.3);
       vec2 dd=p-st;m+=smoothstep(0.06,0.0,abs(dd.y-dd.x*0.6))*smoothstep(0.6,0.0,length(dd));}
     col=uColB*0.05+uColC*m*(0.9+uEnergy)+uColA*0.04*smoothstep(-0.5,0.8,d.y);}
   else if(uMode<40.5){vec2 p=d.xy/(abs(d.z)+0.3)*3.0;
     float v=sin(p.x+t)+sin(p.y+t*0.8)+sin((p.x+p.y)*0.7+t*1.2)+sin(length(p)*2.0-t);
     float c=v*0.25+0.5;
     col=mix(uColB,uColA,c)+uColC*pow(c,2.0)*0.8;col*=0.5+0.7*uEnergy;}
   else if(uMode<41.5){vec2 p=d.xy/(abs(d.z)+0.2);float r=length(p)+1e-4;float a=atan(p.y,p.x);
     float u2=a*1.5+t*0.4;float v2=1.0/r+t*1.2;
     float pat=smoothstep(0.4,0.6,sin(u2*3.0)*0.5+0.5)*smoothstep(0.4,0.6,sin(v2*4.0)*0.5+0.5);
     col=mix(uColB*0.1,uColC,pat)*smoothstep(2.5,0.1,r)+uColA*0.05;col*=0.6+0.6*uEnergy;}
   else if(uMode<42.5){vec2 p=d.xy/(abs(d.z)+0.3);float r=length(p);float a=atan(p.y,p.x);
     float corona=fbm(vec3(cos(a)*2.0,sin(a)*2.0,t*0.3));
     float disc=smoothstep(0.55+corona*0.1,0.5,r);float flare=smoothstep(0.9,0.0,r)*corona;
     col=uColA*disc*1.2+uColC*flare*(0.8+uEnergy)+uColB*0.05;}
   else if(uMode<43.5){float n=fbm(d*3.0+vec3(0.0,t*0.05,0.0));float ink=smoothstep(0.45,0.55,n);
     col=mix(uColA*0.8,uColB*0.1,ink)+uColC*smoothstep(0.5,0.52,n)*0.4;}
   else if(uMode<44.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x);
     float seg=mod(a*1.9099+t*0.2,1.0);
     vec3 spec=0.5+0.5*cos(6.2831*(seg+vec3(0.0,0.33,0.67)));
     float v=smoothstep(1.2,0.2,length(p));
     col=spec*v*(0.4+uEnergy*0.7)*mix(uColC,vec3(1.0),0.4)+uColB*0.04;}
   else if(uMode<45.5){vec2 p=d.xy/(abs(d.z)+0.3);float r=length(p);float a=atan(p.y,p.x);
     float s=sin(a*3.0+r*8.0-t*1.5)*0.5+0.5;
     float v=smoothstep(0.4,0.8,s)*smoothstep(1.5,0.1,r);
     col=mix(uColB*0.1,uColA,v)+uColC*pow(s,3.0)*smoothstep(1.2,0.0,r)*(0.6+uEnergy);}
   else if(uMode<46.5){vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float pet=abs(cos(a*6.0+t*0.2))*0.4+0.25;float fl=smoothstep(pet+0.04,pet-0.04,r);
     float core=smoothstep(0.12,0.0,r);
     col=mix(uColB*0.1,uColA,fl)+uColC*(fl*0.5+core)*(0.6+uEnergy);}
   else if(uMode<47.5){vec2 p=d.xy/(abs(d.z)+0.3);
     float sl=0.5+0.5*sin(p.y*60.0+t*3.0);float glow=fbm(vec3(p*2.0,t*0.2));
     col=mix(uColB*0.1,uColC,glow*0.6)*sl*(0.6+uEnergy)+uColA*0.04;}
   else if(uMode<48.5){float n=fbm(d*2.0+vec3(t*0.03,0.0,t*0.02));float n2=fbm(d*4.5+n);
     float sky=smoothstep(-0.5,0.8,d.y);
     col=mix(uColB*0.3,uColA*0.7,sky)+uColC*smoothstep(0.5,0.8,n2)*0.6*(0.5+uEnergy);}
   else if(uMode<49.5){float dep=smoothstep(0.6,-0.7,d.y);float n=fbm(d*3.0+vec3(0.0,t*0.04,0.0));
     float caustic=pow(0.5+0.5*sin(n*8.0+t),3.0);
     col=mix(uColA*0.3,uColB*0.05,dep)+uColC*caustic*0.4*(0.5+uEnergy)*dep;}
   // ---- angular / low-poly family (hard edges, fully colourable via uColA/B/C) ----
   else if(uMode<50.5){ // Slabs — diagonal parallelogram bands (NetHunter-style)
     vec2 p=d.xy/(abs(d.z)+0.3);float diag=p.x*0.7+p.y*0.7;float band=floor(diag*2.5+t*0.1);
     float h=fract(sin(band*12.9898)*43758.5453);
     col=mix(uColB*0.4,uColA,step(0.5,h))*(0.3+0.7*h);col+=uColC*step(0.92,h)*0.85;}
   else if(uMode<51.5){ // Low-poly facets — flat triangulated cells
     vec2 p=d.xy/(abs(d.z)+0.3)*3.0;vec2 ip=floor(p),fp=fract(p);float tri=step(fp.x+fp.y,1.0);
     vec2 cell=ip+vec2(tri*0.37,(1.0-tri)*0.37);
     float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
     float h2=fract(sin(dot(cell,vec2(39.3,11.1)))*1234.5);
     col=mix(uColB*0.5,uColA,h)*(0.5+0.5*h2);col+=uColC*step(0.9,h)*0.6*(0.6+uEnergy);}
   else if(uMode<52.5){ // Iso grid — cube lattice lines
     vec2 p=d.xy/(abs(d.z)+0.3)*4.0;float a1=abs(fract(p.x)-0.5);
     float a2=abs(fract(p.x*0.5+p.y*0.866)-0.5);float a3=abs(fract(p.x*0.5-p.y*0.866)-0.5);
     float line=smoothstep(0.45,0.5,max(a1,max(a2,a3)));
     col=mix(uColB*0.25,uColA*0.6,smoothstep(-0.5,0.8,d.y))+mix(uColC,uColA,0.3)*line*(0.6+uEnergy*0.6);}
   else{ // Shards — angular radial wedges
     vec2 p=d.xy/(abs(d.z)+0.3);float a=atan(p.y,p.x),r=length(p);
     float seg=floor((a/6.28318+0.5)*12.0+t*0.05);float h=fract(sin(seg*45.13)*1234.5);
     float edge=smoothstep(0.03,0.0,abs(fract((a/6.28318+0.5)*12.0)-0.5));
     col=mix(uColB*0.3,uColA,h)*(0.5+0.5*smoothstep(2.0,0.0,r))+uColC*edge*0.5+uColC*step(0.85,h)*0.5;}
   return col;}
  void main(){vec3 d=normalize(vDir);vec3 col;
   if(uMediaOn>0.5){
     // cover-fit: keep media filling the screen without stretching, regardless of aspect
     vec2 uv=gl_FragCoord.xy/uRes;
     float sAspect=uRes.x/max(uRes.y,1.0);
     vec2 c=vec2(0.5);
     if(uMediaAspect>sAspect){ // media wider than screen -> crop sides
       float sc=sAspect/uMediaAspect; uv.x=(uv.x-0.5)*sc+0.5;
     }else{ // media taller -> crop top/bottom
       float sc=uMediaAspect/sAspect; uv.y=(uv.y-0.5)*sc+0.5;
     }
     vec3 m=texture2D(uMedia,uv).rgb;
     m=hueShift(m,uHue);
     // audio-reactive flare: gentle, capped so the piped video doesn't blow out on bass
     m*=0.85+(0.12*uEnergy+0.12*uBass+0.09*uBeat)*uReact;
     col=min(m*uBgInt,vec3(1.25));
   }else{
     // ---- Trippy FX: warp the view direction before sampling the pattern ----
     vec3 dd=d;
     if(uPulse>0.001){float z=1.0-clamp(uPulse,0.0,0.6);dd.xy*=z;dd=normalize(dd);} // B4 radial zoom-pulse on beat
     if(uKaleido>0.5){float ang=atan(dd.y,dd.x);float rad=length(dd.xy);            // B1 N-fold mirror
       float seg=6.28318530718/uKaleido;ang=abs(mod(ang,seg)-seg*0.5);
       dd.xy=vec2(cos(ang),sin(ang))*rad;dd=normalize(dd);}
     if(uWarp>0.001){dd+=uWarp*0.18*vec3(noise(dd*3.0+vec3(uTime*0.2,0.0,0.0))-0.5,  // B3 domain warp w/ bass
       noise(dd*3.0+vec3(0.0,uTime*0.17,7.0))-0.5,noise(dd*3.0+vec3(11.0,0.0,uTime*0.13))-0.5);dd=normalize(dd);}
     col=bg(dd,uMode)*uBgInt;
     // ---- global audio reactivity: a GENTLE pump, hard-capped so loud bass glows, never flashbangs ----
     // (peak multiplier ~1.24 instead of the old ~2.2; "never raise the gains, lower the caps")
     col*=0.92+(0.12*uEnergy+0.12*uBass+0.08*uBeat)*uReact;
     // beat shockwave: a faint ring sweeps out on the kick — kept subtle, scaled by the pulse control
     float rr=length(dd.xy);
     col+=col*uBeat*0.15*uReact*smoothstep(0.35,0.0,abs(rr-uBeat*1.1));
     col=min(col,vec3(1.25));   // hard ceiling so bloom can't blow the backdrop to white
   }
   col=hueShift(col,uHueCycle);   // global looping hue cycle (a=0 → identity; speed set in render loop)
   // subtle ordered dither kills visible banding on dark gradients (HQ)
   float dth=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
   col+=(dth-0.5)/255.0;
   gl_FragColor=vec4(max(col,0.0),1.0);}`
}));
backdrop.frustumCulled=false; scene.add(backdrop);

/* ----- lights ----- */
const ambient=new THREE.AmbientLight(0xffffff,0.18); scene.add(ambient);
const lightGroup=new THREE.Group(); scene.add(lightGroup);
const L={key:null,rim:null,orbits:[]};
function buildLights(mp){
  lightGroup.clear(); L.orbits.length=0;
  L.key=new THREE.PointLight(0xffffff,18,40); L.key.position.set(3,3,4); lightGroup.add(L.key);
  L.rim=new THREE.PointLight(0xffffff,12,40); L.rim.position.set(-4,-2,-3); lightGroup.add(L.rim);
  for(let i=0;i<mp.orbitCount;i++){const p=new THREE.PointLight(0xffffff,8,30);lightGroup.add(p);L.orbits.push({light:p,band:i%3});}
}

/* ----- centerpiece ----- */
const center=new THREE.Group(); scene.add(center);
let centerMesh=null, artMat=null;
// Re-map a faceted solid's UVs so the album art sits FLAT and centred on each
// face instead of being smeared/wrapped by the default spherical projection.
// Triangles are grouped by their plane (so a pentagon's 3 tris share one mapping);
// each face's bounding box is fit, aspect-preserved, into the 0..1 unit square.
function flatFaceUVs(geo){
  if(geo.index)geo=geo.toNonIndexed();
  const pos=geo.attributes.position, N=pos.count;
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),
        e1=new THREE.Vector3(),e2=new THREE.Vector3(),nrm=new THREE.Vector3(),p=new THREE.Vector3();
  const groups=new Map();
  for(let i=0;i<N;i+=3){
    A.fromBufferAttribute(pos,i);B.fromBufferAttribute(pos,i+1);C.fromBufferAttribute(pos,i+2);
    e1.subVectors(B,A);e2.subVectors(C,A);nrm.crossVectors(e1,e2).normalize();
    const d=nrm.dot(A);
    const key=[Math.round(nrm.x*50),Math.round(nrm.y*50),Math.round(nrm.z*50),Math.round(d*50)].join(",");
    let g=groups.get(key); if(!g){g={n:nrm.clone(),tris:[]};groups.set(key,g);} g.tris.push(i);
  }
  const uv=new Float32Array(N*2), u=new THREE.Vector3(), v=new THREE.Vector3();
  for(const g of groups.values()){
    const n=g.n;
    // Orient each face so the art's "up" follows world-up projected into the
    // face plane — keeps the cover upright instead of randomly rotated per face.
    v.set(0,1,0).addScaledVector(n,-n.y);          // world-up projected onto plane
    if(v.lengthSq()<1e-6)v.set(0,0,1).addScaledVector(n,-n.z); // horizontal face: use +Z
    v.normalize();
    u.crossVectors(v,n).normalize();               // u×v=n → upright AND not mirrored
    let minS=1e9,maxS=-1e9,minT=1e9,maxT=-1e9; const st=[];
    for(const i of g.tris)for(let k=0;k<3;k++){
      p.fromBufferAttribute(pos,i+k); const s=p.dot(u),t=p.dot(v);
      st.push(s,t); if(s<minS)minS=s; if(s>maxS)maxS=s; if(t<minT)minT=t; if(t>maxT)maxT=t;
    }
    const w=maxS-minS||1,h=maxT-minT||1,sc=1/Math.max(w,h),offU=(1-w*sc)/2,offV=(1-h*sc)/2;
    let j=0;
    for(const i of g.tris)for(let k=0;k<3;k++){
      const s=st[j++],t=st[j++];
      uv[(i+k)*2]=(s-minS)*sc+offU; uv[(i+k)*2+1]=(t-minT)*sc+offV;
    }
  }
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  return geo;
}
function makeGeometry(shape){
  switch(shape){
    case"card":return new THREE.BoxGeometry(2.6,2.6,0.18);
    case"sphere":return new THREE.SphereGeometry(1.25,64,48);
    case"cube":return flatFaceUVs(new THREE.BoxGeometry(1.7,1.7,1.7));
    case"diamond":return flatFaceUVs(new THREE.OctahedronGeometry(1.45,0));
    case"poly":return flatFaceUVs(new THREE.DodecahedronGeometry(1.4,0));
    case"relief":return new THREE.PlaneGeometry(2.9,2.9,256,256); // finely subdivided so a set image can extrude smoothly
    case"ufo":{ // a flying-saucer silhouette revolved around Y: domed cockpit on a wide brim
      const pts=[[0.0,-0.46],[0.5,-0.30],[1.0,-0.12],[1.5,0.0],[1.0,0.13],[0.62,0.20],
                 [0.42,0.30],[0.24,0.46],[0.0,0.56]].map(p=>new THREE.Vector2(p[0],p[1]));
      return new THREE.LatheGeometry(pts,96);
    }
    default:return new THREE.CylinderGeometry(1.3,1.3,0.16,72,1);
  }
}
function buildCenter(){
  if(centerMesh){center.remove(centerMesh);centerMesh.geometry.dispose();
    (Array.isArray(centerMesh.material)?centerMesh.material:[centerMesh.material]).forEach(m=>m.dispose());}
  const mp=MODES[state.mode], geo=makeGeometry(state.shape);
  const t=state.queue[state.current]; const tex=t?ensureTex(t):null;
  const flat=!!mp.mat.flat && state.shape!=="sphere" && state.shape!=="disc";
  const hasArt=!!tex;
  // When art is present: drop metalness (metals hide their albedo map) and self-light it via emissiveMap
  // so the cover/label is ALWAYS clearly visible in the dark scene regardless of party mode.
  artMat=new THREE.MeshPhysicalMaterial({map:tex,emissiveMap:hasArt?tex:null,
    metalness:hasArt?Math.min(mp.mat.metalness,0.2):mp.mat.metalness,
    roughness:hasArt?Math.max(mp.mat.roughness,0.42):mp.mat.roughness,
    clearcoat:mp.mat.clearcoat||0,clearcoatRoughness:mp.mat.clearcoatRoughness||0.3,
    iridescence:mp.mat.iridescence||0,iridescenceIOR:1.3,envMapIntensity:(mp.mat.env||1.0)*ENV,
    emissive:new THREE.Color(0xffffff),emissiveIntensity:0,flatShading:flat,toneMapped:true});
  if(state.shape==="diamond"||mp.mat.transmission){artMat.transmission=mp.mat.transmission||0.9;
    artMat.ior=mp.mat.ior||2.2;artMat.thickness=1.6;artMat.transparent=true;artMat.roughness=Math.min(artMat.roughness,0.08);artMat.metalness=0;}
  if(state.shape==="card"){
    // Full cover on the two large flat faces (+Z/-Z), dark metal frame on the four thin edges.
    const frame=new THREE.MeshPhysicalMaterial({color:0x0c0c12,metalness:0.7,roughness:0.38,clearcoat:0.5,envMapIntensity:1.0*ENV});
    centerMesh=new THREE.Mesh(geo,[frame,frame,frame,frame,artMat,artMat]);
  } else if(state.shape==="disc"){
    const side=new THREE.MeshPhysicalMaterial({color:0x1a1206,metalness:1,roughness:0.22,clearcoat:0.5,envMapIntensity:1.5*ENV});
    centerMesh=new THREE.Mesh(geo,[side,artMat,artMat]); centerMesh.rotation.x=Math.PI/2;
  } else if(state.shape==="relief"){
    const solidGeo=(state.reliefSolid&&centerImgTex&&centerImgTex.image)?buildExtrudeGeo(centerImgTex.image,state.reliefDepth):null;
    if(solidGeo){ // TRUE solid extrusion: caps use artMat (image), side walls a dark metal
      geo.dispose();
      artMat.side=THREE.DoubleSide; artMat.alphaMap=null; artMat.displacementMap=null; artMat.displacementScale=0;
      artMat.alphaTest=0; artMat.alphaToCoverage=false; artMat.needsUpdate=true;  // DoubleSide → back never culled
      const sideMat=new THREE.MeshPhysicalMaterial({color:0x1a1f26,metalness:0.8,roughness:0.34,envMapIntensity:1.2*ENV,side:THREE.DoubleSide});
      centerMesh=new THREE.Mesh(solidGeo,[artMat,sideMat]);
    } else { // heightfield relief (no image yet, or toggle off): double-sided single shell
      if(state.reliefSolid&&centerImgTex&&centerImgTex.image)flash("Solid extrude couldn't trace that image — using fast relief. Try a cleaner high-contrast logo.");
      artMat.side=THREE.DoubleSide; artMat.alphaToCoverage=true;
      centerMesh=new THREE.Mesh(geo,artMat);
    }
  } else centerMesh=new THREE.Mesh(geo,artMat);
  centerMesh.scale.set(1,state.shape==="diamond"?1.35:1,1);
  center.add(centerMesh);
  // remember the preset's base material values so the user sliders are deltas on top
  // (default slider positions reproduce the preset exactly, incl. the diamond's glass).
  artMat.userData.base={transmission:artMat.transmission||0, roughness:artMat.roughness, env:(mp.mat.env||1.0)*ENV};
  if(t||centerImgTex)applyTex(t); // composite the per-face frame (or custom centre image) onto the material
  applyMatOverrides();
  if(state.shape==="relief")applyRelief();   // drop white + extrude the set image into 3D
  if(state.shape==="relief"&&state.reliefSolid&&Array.isArray(centerMesh.material)){
    // SOLID logo = a clean SETTABLE COLOUR on caps + walls (not the image's own colours), always OPAQUE
    // (glass/transmission would make the faces see-through → looked "missing").
    artMat.map=null; artMat.emissiveMap=null; artMat.emissiveIntensity=0.12; artMat.metalness=0.55;
    artMat.transparent=false; artMat.transmission=0; artMat.opacity=1; artMat.depthWrite=true;
    artMat.alphaMap=null; artMat.alphaTest=0; artMat.alphaToCoverage=false; artMat.needsUpdate=true;
  }
  applyCenterColor();   // solid → paint caps + walls the chosen colour; other shapes → tint (white = no change)
  buildBorder();
}
function applyTex(t){ if(!artMat)return; const map=framedTexture(t); artMat.map=map||null; artMat.emissiveMap=map||null; artMat.needsUpdate=true; applyMatOverrides(); }
// ---- custom centre image: overrides the album art on the centerpiece (still framed + glass) ----
let centerImgTex=null;
function setCenterImage(src){ if(!src)return;
  texLoader.load(src,tx=>{tx.colorSpace=SRGB;tx.anisotropy=MAXANISO;
    if(centerImgTex&&centerImgTex!==tx)centerImgTex.dispose(); centerImgTex=tx;
    state.centerImg=/^https?:/i.test(src)?src:"__file__"; save();   // real URLs persist; blob: can't
    const t=state.queue[state.current]; if(t)t._framedKey=null; applyTex(t);
    if(state.shape==="relief"){ if(state.reliefSolid)buildCenter(); else applyRelief(); } flash("Centre image set");
  },undefined,()=>flash("Couldn't load that image (CORS? try a downloaded file)"));
}
function clearCenterImage(){ if(centerImgTex){centerImgTex.dispose();centerImgTex=null;}
  state.centerImg=null; save(); const t=state.queue[state.current]; if(t){t._framedKey=null;applyTex(t);}
  else if(artMat){artMat.map=null;artMat.emissiveMap=null;artMat.needsUpdate=true;}
  if(state.shape==="relief")applyRelief(); flash("Centre image cleared — back to album art"); }
// ---- Relief shape: drop the WHITE background of a set image, then EXTRUDE the dark pixels into 3D.
// Builds a grey mask (alpha+displacement) from the image: white→0 (cut out + flat), dark→1 (opaque + raised).
let _reliefMask=null;
function applyRelief(){
  if(state.shape!=="relief"||!artMat)return;
  if(state.reliefSolid)return;   // Solid-extrude mode builds real geometry in buildCenter; no displacement/alpha
  const clear=()=>{artMat.alphaMap=null;artMat.displacementMap=null;artMat.displacementScale=0;artMat.alphaTest=0;
    artMat.alphaToCoverage=false; artMat.transparent=(+state.matTransparency||0)>0; artMat.needsUpdate=true;};
  const img=centerImgTex&&centerImgTex.image; if(!img){clear();return;}      // no image → plain plane
  const S=512,cv=document.createElement("canvas");cv.width=cv.height=S;const c=cv.getContext("2d");
  try{ c.imageSmoothingEnabled=true; c.drawImage(img,0,0,S,S); const id=c.getImageData(0,0,S,S),d=id.data;
    // TRANSPARENT PNG? if a meaningful chunk of pixels is transparent, the alpha channel IS the shape
    // (works for light OR dark logos). Otherwise fall back to keying out a WHITE background by luminance.
    let transp=0; for(let i=3;i<d.length;i+=4)if(d[i]<240)transp++;
    const useAlpha=transp>(d.length/4)*0.02;
    for(let i=0;i<d.length;i+=4){let m;
      if(useAlpha){ m=d[i+3]/255; }                                          // shape = opaque areas of the PNG
      else { const lum=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)/255; m=(0.84-lum)/0.10; } // drop white bg (near-binary)
      m=m<0?0:m>1?1:m; const g=m*255|0; d[i]=d[i+1]=d[i+2]=g; d[i+3]=255;}
    c.putImageData(id,0,0);
    c.filter="blur(0.8px)"; c.drawImage(cv,0,0); c.filter="none";           // tiny feather; alphaToCoverage does the AA
  }catch(e){ clear(); return; }                                              // tainted (CORS) → bail
  if(_reliefMask)_reliefMask.dispose();
  _reliefMask=new THREE.CanvasTexture(cv); _reliefMask.anisotropy=MAXANISO;  // linear (mask data, not colour)
  artMat.alphaMap=_reliefMask; artMat.displacementMap=_reliefMask;
  artMat.displacementScale=(state.reliefDepth==null?0.6:+state.reliefDepth);
  // crisp MSAA-smoothed cutout: opaque + alphaTest + alphaToCoverage (no transparency sorting jaggies),
  // double-sided so the back mesh shows too.
  artMat.transparent=false; artMat.alphaTest=0.5; artMat.alphaToCoverage=true;
  artMat.depthWrite=true; artMat.side=THREE.DoubleSide; artMat.needsUpdate=true;
}
// ===== SOLID EXTRUDE: trace the image outline (marching squares) → THREE.Shape → ExtrudeGeometry =====
// A genuinely solid 3D object (front + back + side WALLS), clean at any angle — vs the heightfield relief.
function _msContours(mask,W,H){
  const at=(x,y)=>(x<0||y<0||x>=W||y>=H)?0:mask[y*W+x]; const segs=[];
  for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){
    const tl=at(x,y),tr=at(x+1,y),br=at(x+1,y+1),bl=at(x,y+1),ci=(tl<<3)|(tr<<2)|(br<<1)|bl;
    const T=[2*x+1,2*y],R=[2*x+2,2*y+1],B=[2*x+1,2*y+2],L=[2*x,2*y+1],a=(p,q)=>segs.push([p,q]);
    switch(ci){case 1:a(B,L);break;case 2:a(R,B);break;case 3:a(R,L);break;case 4:a(T,R);break;
      case 5:a(T,L);a(B,R);break;case 6:a(T,B);break;case 7:a(T,L);break;case 8:a(L,T);break;
      case 9:a(B,T);break;case 10:a(L,B);a(R,T);break;case 11:a(R,T);break;case 12:a(L,R);break;
      case 13:a(B,R);break;case 14:a(L,B);break;}
  }
  const K=p=>p[0]+","+p[1],start=new Map();
  segs.forEach((s,i)=>{const k=K(s[0]);(start.get(k)||start.set(k,[]).get(k)).push(i);});
  const used=new Array(segs.length).fill(false),loops=[];
  for(let i=0;i<segs.length;i++){if(used[i])continue;const loop=[];let cur=i,g=0;
    while(cur!=null&&!used[cur]&&g++<1e6){used[cur]=true;const s=segs[cur];loop.push(s[0]);
      const cand=start.get(K(s[1]))||[];cur=null;for(const j of cand){if(!used[j]){cur=j;break;}}}
    if(loop.length>=3)loops.push(loop.map(p=>[p[0]/2,p[1]/2]));}
  return loops;
}
function _polyArea(L){let a=0;for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
function _simplifyPath(pts,eps){if(pts.length<4)return pts;
  const d2=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1;let t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L;t=t<0?0:t>1?1:t;const x=a[0]+t*dx-p[0],y=a[1]+t*dy-p[1];return x*x+y*y;};
  const keep=new Array(pts.length).fill(false);keep[0]=keep[pts.length-1]=true;const st=[[0,pts.length-1]];
  while(st.length){const[s,e]=st.pop();let md=0,mi=-1;for(let i=s+1;i<e;i++){const dd=d2(pts[i],pts[s],pts[e]);if(dd>md){md=dd;mi=i;}}if(md>eps*eps&&mi>0){keep[mi]=true;st.push([s,mi],[mi,e]);}}
  return pts.filter((_,i)=>keep[i]);
}
function _ptInPoly(pt,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];if(((yi>pt[1])!=(yj>pt[1]))&&(pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi))c=!c;}return c;}
function _extrudeShapes(loops,MS){
  const tf=([x,y])=>[x,MS-y];   // flip Y so the logo isn't upside-down
  const polys=loops.map(L=>{const pts=L.map(tf);return{pts,absA:Math.abs(_polyArea(pts))};}).filter(p=>p.absA>6);
  polys.sort((a,b)=>b.absA-a.absA);
  const groups=[];
  for(const p of polys){let parent=null;
    for(const gp of groups){if(_ptInPoly(p.pts[0],gp.outer)&&!gp.holes.some(h=>_ptInPoly(p.pts[0],h))){parent=gp;break;}}
    if(parent)parent.holes.push(p.pts); else groups.push({outer:p.pts,holes:[]});}
  return groups.map(gp=>{const sh=new THREE.Shape();
    gp.outer.forEach((pt,i)=>i?sh.lineTo(pt[0],pt[1]):sh.moveTo(pt[0],pt[1]));sh.closePath();
    gp.holes.forEach(h=>{const pa=new THREE.Path();h.forEach((pt,i)=>i?pa.lineTo(pt[0],pt[1]):pa.moveTo(pt[0],pt[1]));pa.closePath();sh.holes.push(pa);});
    return sh;});
}
// Chaikin corner-cutting → rounds the pixel-stair-step of a traced contour into a smooth curve.
function _smoothPath(pts,iters){
  for(let k=0;k<iters;k++){const out=[],n=pts.length;
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];
      out.push([p[0]*0.75+q[0]*0.25,p[1]*0.75+q[1]*0.25]);out.push([p[0]*0.25+q[0]*0.75,p[1]*0.25+q[1]*0.75]);}
    pts=out;}
  return pts;
}
function buildExtrudeGeo(img,depth){
  const MS=200,cv=document.createElement("canvas");cv.width=cv.height=MS;const c=cv.getContext("2d");
  c.imageSmoothingEnabled=true;c.drawImage(img,0,0,MS,MS);
  let dat;try{dat=c.getImageData(0,0,MS,MS).data;}catch(e){return null;}     // tainted (CORS)
  let transp=0;for(let i=3;i<dat.length;i+=4)if(dat[i]<240)transp++;
  const useAlpha=transp>(dat.length/4)*0.02, mask=new Uint8Array(MS*MS);
  for(let p=0;p<MS*MS;p++){const i=p*4;let on;
    if(useAlpha)on=dat[i+3]>128; else{const lum=(dat[i]*0.299+dat[i+1]*0.587+dat[i+2]*0.114)/255;on=lum<0.78;}
    mask[p]=on?1:0;}
  // trace → simplify out pixel noise → Chaikin-smooth the corners → clean curve
  const loops=_msContours(mask,MS,MS).map(L=>_smoothPath(_simplifyPath(L,2.0),2)).filter(L=>L.length>=3);
  if(!loops.length)return null;
  const shapes=_extrudeShapes(loops,MS); if(!shapes.length)return null;
  const dep=Math.max(0.06,(depth==null?0.6:+depth))*MS*0.18;   // depth in mask-pixel units (scaled out below)
  let geo;
  // SMALL FIXED bevel (was depth-proportional → a fat lip that grew with depth). Now depth just
  // adds straight wall thickness; the face stays flat on the base.
  try{ geo=new THREE.ExtrudeGeometry(shapes,{depth:dep,bevelEnabled:true,bevelThickness:MS*0.006,bevelSize:MS*0.006,bevelSegments:1,steps:1,curveSegments:3}); }
  catch(e){ return null; }
  geo.computeBoundingBox();const bb=geo.boundingBox,sx=bb.max.x-bb.min.x||1,sy=bb.max.y-bb.min.y||1,sz=bb.max.z-bb.min.z||1;
  const sc=2.7/Math.max(sx,sy);
  geo.translate(-(bb.min.x+sx/2),-(bb.min.y+sy/2),-(bb.min.z+sz/2));geo.scale(sc,sc,sc);
  // front/back cap UVs → the image (sides use a separate material, so their UVs don't matter)
  geo.computeBoundingBox();const b2=geo.boundingBox,ux=b2.max.x-b2.min.x||1,uy=b2.max.y-b2.min.y||1;
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  if(uv)for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)-b2.min.x)/ux,(pos.getY(i)-b2.min.y)/uy);
  if(uv)uv.needsUpdate=true;   // keep ExtrudeGeometry's own normals (flat caps + walls) — don't re-average
  return geo;
}
// User material sliders (Centerpiece → Material): let ANY shape get the diamond's glassy
// reflections, see-through glass, or fake raised relief from the cover art. Applied on top
// of the mode preset so defaults (reflect 1 / transparency 0 / bump 0) keep the current look.
function applyMatOverrides(){
  if(!artMat)return; const b=artMat.userData&&artMat.userData.base; if(!b)return;
  const rf=state.matReflect==null?1:+state.matReflect;
  // reflectiveness: above 1 drives roughness toward a mirror, below 1 toward matte
  if(rf>=1){ const k=Math.min(1,rf-1); artMat.roughness=b.roughness*(1-k)+0.02*k; }
  else{ artMat.roughness=b.roughness*rf+0.85*(1-rf); }
  // transparency now lives in the texture ALPHA (baked by framedTexture) — real see-through glass,
  // and the frame can stay solid independently. We keep any preset transmission (diamond) for shimmer.
  const tr=Math.max(0,Math.min(1,+state.matTransparency||0));
  const frameOp=Math.max(0,Math.min(1,state.faceFrameOpacity==null?1:+state.faceFrameOpacity));
  artMat.transmission=b.transmission;
  const glassy=tr>0.002||frameOp<0.998||b.transmission>0.01;
  artMat.transparent=glassy;
  artMat.opacity=1;                 // per-pixel alpha is in the map, not a flat opacity
  artMat.depthWrite=!glassy;        // see-through: don't occlude the backdrop behind the glass
  if(b.transmission>0.01){ if(!(artMat.ior>1.4))artMat.ior=1.5; if(!(artMat.thickness>0))artMat.thickness=1.6; }
  // bump: fake raised relief by re-using the (framed) art as a bump map
  const bm=Math.max(0,Math.min(1,+state.matBump||0));
  if(bm>0){ artMat.bumpMap=artMat.map||null; artMat.bumpScale=bm*0.6; }
  else{ artMat.bumpMap=null; artMat.bumpScale=0; }
  // a SOLID-extrude logo must never go transparent — glass/reflect changes must not "ghost" the faces
  if(state.shape==="relief"&&state.reliefSolid){artMat.transparent=false;artMat.transmission=0;artMat.opacity=1;artMat.bumpMap=null;artMat.bumpScale=0;artMat.depthWrite=true;}
  artMat.needsUpdate=true;
}
// Settable centerpiece colour: solid-extrude → caps + walls one consistent colour; other shapes → tint.
function applyCenterColor(){
  if(!artMat)return; const col=new THREE.Color(state.centerColor||"#ffffff");
  artMat.color.copy(col);
  if(state.shape==="relief"&&state.reliefSolid&&centerMesh&&Array.isArray(centerMesh.material)){
    artMat.emissive.copy(col);                                   // the logo glows its own colour a touch
    const sm=centerMesh.material[1]; if(sm){sm.color.copy(col).multiplyScalar(0.6); sm.needsUpdate=true;} // walls slightly darker
  }
  artMat.needsUpdate=true;
}
// rebuild the framed texture for the *playing* track after a frame style/colour change
function refreshFaceFrame(){ const t=state.queue[state.current]; if(t){ t._framedKey=null; applyTex(t); } }
/* ---------------- per-face frames (album-art frame on each flat face) ----------------
   The art texture is box-fit into 0..1 on every flat face (see flatFaceUVs), so a frame
   drawn around the [0..1] texture border appears as a frame around the art on EACH face.
   Frames are composited into a canvas over the base art, so they work for both procedural
   and real Suno cover art. Colour comes from a single free wheel (state.faceFrameColor). */
function framedTexture(t){
  // A user-set centre image (centerImgTex) overrides the track art as the BASE — it still gets
  // framed + made glass like the cover would.
  const baseTex=centerImgTex||(t&&t._tex);
  if(!t||!baseTex)return baseTex||(t&&t._tex)||null;
  const fid=state.faceFrame|0;
  // Frames only trace cleanly on the box-fit square faces of cube / card / disc. Sphere, diamond and
  // poly don't box-fit a square frame, so they get NO frame — but they can still go glass (art alpha).
  const sh=state.shape;
  const frameOK=(sh==="cube"||sh==="card"||sh==="disc");
  const hasFrame=frameOK&&fid>0&&fid<FRAMES.length&&!!FRAMES[fid][1];
  // Glass: the FACE (art) gets alpha = 1-transparency, baked into the texture, so you see through it.
  // The FRAME is drawn at its OWN alpha (faceFrameOpacity) so it can stay solid → an "enclosed" glass
  // box with a structural frame. Per-pixel alpha (not a flat material opacity) is what lets them differ.
  const faceTr=Math.max(0,Math.min(1,+state.matTransparency||0));
  const frameOp=Math.max(0,Math.min(1,state.faceFrameOpacity==null?1:+state.faceFrameOpacity));
  const artA=1-faceTr;
  if(!hasFrame&&artA>=0.999)return baseTex;             // opaque & frameless → raw base (fast path)
  const base=baseTex.image; if(!base)return baseTex;
  const col=state.faceFrameColor||"#ffcf6b";
  // Key includes the base uuid (art/override swap) + every knob that changes the composite.
  const key=fid+"|"+col+"|"+faceTr.toFixed(3)+"|"+frameOp.toFixed(3)+"|"+(hasFrame?1:0)+"|"+baseTex.uuid;
  if(t._framedTex&&t._framedKey===key)return t._framedTex;
  const S=512,cv=document.createElement("canvas");cv.width=cv.height=S;const c=cv.getContext("2d");
  c.clearRect(0,0,S,S);
  try{ c.globalAlpha=artA; c.drawImage(base,0,0,S,S); c.globalAlpha=1; }catch(e){ return baseTex; } // tainted → raw
  if(hasFrame){ try{ c.globalAlpha=frameOp; FRAMES[fid][1](c,S,col); }catch(e){} c.globalAlpha=1; }
  const tx=new THREE.CanvasTexture(cv); tx.colorSpace=SRGB; tx.anisotropy=MAXANISO;
  if(t._framedTex)t._framedTex.dispose();
  t._framedTex=tx; t._framedKey=key;
  return tx;
}
// Frame styles (index 0 = None). Each draws a frame around the [0..S] art canvas in the chosen
// colour. They live on every flat face via the box-fit UV mapping. These TRACE THE FACE EDGE
// (outer stroke flush to the border) so they read as a structural frame, not an inset border.
const _edgeLoop=(S,m,step,fn)=>{ // walk the 4 edges placing items every `step` px
  const a=m,b=S-m; for(let x=a;x<=b+0.5;x+=step){fn(x,a);fn(x,b);} for(let y=a+step;y<=b-step+0.5;y+=step){fn(a,y);fn(b,y);} };
const _eStroke=(c,S,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.strokeRect(w/2,w/2,S-w,S-w);}; // flush-to-edge rect
const _fcorners=(S,m)=>[[m,m,1,1],[S-m,m,-1,1],[m,S-m,1,-1],[S-m,S-m,-1,-1]]; // frame corners [x,y,dirX,dirY]
const FRAMES=[
 ["None",null],
 // ---- edge-tracing line family ----
 ["Edge Line",(c,S,col)=>{_eStroke(c,S,S*0.03,col);}],
 ["Double Edge",(c,S,col)=>{_eStroke(c,S,S*0.022,col);c.lineWidth=S*0.012;c.strokeRect(S*0.075,S*0.075,S*0.85,S*0.85);}],
 ["Triple Rail",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.018;c.strokeRect(S*0.009,S*0.009,S*0.982,S*0.982);
   c.lineWidth=S*0.01;c.strokeRect(S*0.05,S*0.05,S*0.9,S*0.9);c.lineWidth=S*0.006;c.strokeRect(S*0.085,S*0.085,S*0.83,S*0.83);}],
 ["Thick Band",(c,S,col)=>{_eStroke(c,S,S*0.085,col);}],
 ["Inset Bevel",(c,S,col)=>{const w=S*0.07,g=c.createLinearGradient(0,0,S,S);
   g.addColorStop(0,col);g.addColorStop(0.5,"rgba(255,255,255,0.32)");g.addColorStop(1,"rgba(0,0,0,0.72)");
   c.strokeStyle=g;c.lineWidth=w;c.strokeRect(w/2,w/2,S-w,S-w);}],
 ["Rounded Edge",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.026;const w=S*0.013,r=S*0.12;
   if(c.roundRect){c.beginPath();c.roundRect(w,w,S-2*w,S-2*w,r);c.stroke();}else c.strokeRect(w,w,S-2*w,S-2*w);}],
 // ---- corner family (anchored to the edge) ----
 ["Corner Brackets",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.024;c.lineCap="round";const m=S*0.02,L=S*0.22;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x,y+dy*L);c.lineTo(x,y);c.lineTo(x+dx*L,y);c.stroke();});c.lineCap="butt";}],
 ["Ornate Corners",(c,S,col)=>{c.strokeStyle=col;c.fillStyle=col;c.lineWidth=S*0.016;const m=S*0.02,L=S*0.24;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x,y+dy*L);c.lineTo(x,y);c.lineTo(x+dx*L,y);c.stroke();
     c.beginPath();c.arc(x+dx*L,y,S*0.013,0,7);c.fill();c.beginPath();c.arc(x,y+dy*L,S*0.013,0,7);c.fill();
     c.beginPath();c.arc(x+dx*S*0.055,y+dy*S*0.055,S*0.017,0,7);c.fill();});}],
 ["Deco Steps",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.018;const m=S*0.012,s=S*0.05;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x,y+dy*s*3);c.lineTo(x,y+dy*s*2);c.lineTo(x+dx*s,y+dy*s*2);
     c.lineTo(x+dx*s,y+dy*s);c.lineTo(x+dx*s*2,y+dy*s);c.lineTo(x+dx*s*2,y);c.lineTo(x+dx*s*3,y);c.stroke();});}],
 ["Baroque Corners",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.013;const m=S*0.015;_eStroke(c,S,S*0.012,col);
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x+dx*S*0.02,y+dy*S*0.18);
     c.quadraticCurveTo(x+dx*S*0.02,y+dy*S*0.04,x+dx*S*0.18,y+dy*S*0.04);
     c.moveTo(x+dx*S*0.06,y+dy*S*0.12);c.quadraticCurveTo(x+dx*S*0.12,y+dy*S*0.12,x+dx*S*0.12,y+dy*S*0.06);c.stroke();
     c.fillStyle=col;c.beginPath();c.arc(x+dx*S*0.12,y+dy*S*0.12,S*0.01,0,7);c.fill();});}],
 ["HUD Brackets",(c,S,col)=>{c.strokeStyle=col;c.fillStyle=col;c.lineWidth=S*0.016;const m=S*0.015,L=S*0.2;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x,y+dy*L);c.lineTo(x,y);c.lineTo(x+dx*L,y);c.stroke();
     c.fillRect(x-(dx<0?S*0.05:0),y+dy*(L+S*0.02)-(dy<0?S*0.012:0),S*0.05,S*0.012);});}],
 ["Grid Corners",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.008;const m=S*0.012,g=S*0.045,n=4;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{for(let i=0;i<=n;i++){c.beginPath();c.moveTo(x,y+dy*i*g);c.lineTo(x+dx*n*g,y+dy*i*g);
     c.moveTo(x+dx*i*g,y);c.lineTo(x+dx*i*g,y+dy*n*g);c.stroke();}});}],
 // ---- repeated-element family ----
 ["Dashed Edge",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.022;c.setLineDash([S*0.05,S*0.03]);_eStroke(c,S,S*0.022,col);c.setLineDash([]);}],
 ["Dotted Edge",(c,S,col)=>{c.fillStyle=col;const r=S*0.011;_edgeLoop(S,S*0.018,S*0.05,(x,y)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill();});}],
 ["Beaded",(c,S,col)=>{c.fillStyle=col;const r=S*0.018;_eStroke(c,S,S*0.01,col);_edgeLoop(S,S*0.022,S*0.07,(x,y)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill();});}],
 ["Studs",(c,S,col)=>{_eStroke(c,S,S*0.02,col);c.fillStyle=col;const s=S*0.034;_edgeLoop(S,S*0.02,S*0.14,(x,y)=>c.fillRect(x-s/2,y-s/2,s,s));}],
 ["Ticks",(c,S,col)=>{_eStroke(c,S,S*0.012,col);c.lineWidth=S*0.012;c.strokeStyle=col;const m=S*0.012,t=S*0.04,b=S-m;
   for(let x=m+S*0.05;x<=b-0.5;x+=S*0.06){c.beginPath();c.moveTo(x,m);c.lineTo(x,m+t);c.moveTo(x,b);c.lineTo(x,b-t);c.stroke();}
   for(let y=m+S*0.05;y<=b-0.5;y+=S*0.06){c.beginPath();c.moveTo(m,y);c.lineTo(m+t,y);c.moveTo(b,y);c.lineTo(b-t,y);c.stroke();}}],
 ["Film Strip",(c,S,col)=>{_eStroke(c,S,S*0.016,col);c.fillStyle=col;const hs=S*0.034,m=S*0.05;
   for(let x=S*0.085;x<=S*0.92;x+=S*0.092){c.fillRect(x-hs/2,m-hs/2,hs,hs*1.4);c.fillRect(x-hs/2,S-m-hs*0.9,hs,hs*1.4);}}],
 ["Rope",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.03;c.lineCap="round";const m=S*0.02,b=S-m,step=S*0.05;
   const wig=(x0,y0,x1,y1)=>{const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),n=Math.max(2,Math.round(len/step)),ux=dx/len,uy=dy/len,px=-uy,py=ux;
     for(let k=0;k<n;k++){const t0=k/n,t1=(k+0.6)/n,o=(k%2?1:-1)*S*0.012;c.beginPath();
       c.moveTo(x0+dx*t0,y0+dy*t0);c.lineTo(x0+dx*t1+px*o,y0+dy*t1+py*o);c.stroke();}};
   wig(m,m,b,m);wig(b,m,b,b);wig(b,b,m,b);wig(m,b,m,m);c.lineCap="butt";}],
 // ---- ornate family ----
 ["Greek Key",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.014;const m=S*0.02,b=S-m,u=S*0.05;_eStroke(c,S,S*0.012,col);
   const run=(x0,y0,ux,uy)=>{const px=-uy,py=ux;let x=x0,y=y0;const L=(b-m);const reps=Math.floor(L/(u*4));
     for(let i=0;i<reps;i++){c.beginPath();c.moveTo(x,y);c.lineTo(x+px*u*1.5,y+py*u*1.5);
       c.lineTo(x+px*u*1.5+ux*u*1.5,y+py*u*1.5+uy*u*1.5);c.lineTo(x+ux*u*1.5,y+uy*u*1.5);
       c.lineTo(x+ux*u*1.5+px*u*0.7,y+uy*u*1.5+py*u*0.7);c.stroke();x+=ux*u*4;y+=uy*u*4;}};
   run(m,m+u*0.2,1,0);run(b-u*0.2,m,0,1);run(b,b-u*0.2,-1,0);run(m+u*0.2,b,0,-1);}],
 ["Filigree",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.01;_eStroke(c,S,S*0.01,col);const m=S*0.02;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{for(let s=0;s<3;s++){const o=S*(0.05+s*0.06);c.beginPath();
     c.moveTo(x+dx*o,y);c.quadraticCurveTo(x+dx*o,y+dy*o*0.6,x+dx*o*0.4,y+dy*o*0.6);
     c.quadraticCurveTo(x,y+dy*o*0.6,x,y+dy*o);c.stroke();}});}],
 ["Laurel",(c,S,col)=>{c.strokeStyle=col;c.fillStyle=col;c.lineWidth=S*0.012;const m=S*0.025,b=S-m;
   const leaf=(x,y,ax,ay)=>{const px=-ay,py=ax;c.beginPath();c.ellipse(x+px*S*0.018,y+py*S*0.018,S*0.022,S*0.009,Math.atan2(ay,ax),0,7);c.fill();};
   const side=(x0,y0,x1,y1)=>{const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),n=Math.round(len/(S*0.05)),ux=dx/len,uy=dy/len;
     c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();for(let k=1;k<n;k++){const t=k/n;leaf(x0+dx*t,y0+dy*t,ux,uy);}};
   side(m,m,b,m);side(b,m,b,b);side(b,b,m,b);side(m,b,m,m);}],
 ["Scallop",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.012;const m=S*0.025,b=S-m,r=S*0.03;
   const arcs=(x0,y0,x1,y1,inX,inY)=>{const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),n=Math.round(len/(r*2)),ux=dx/len,uy=dy/len;
     for(let k=0;k<n;k++){const cx=x0+dx*(k+0.5)/n,cy=y0+dy*(k+0.5)/n,a=Math.atan2(inY,inX);c.beginPath();c.arc(cx,cy,r,a-1.4,a+1.4);c.stroke();}};
   arcs(m,m,b,m,0,1);arcs(b,m,b,b,-1,0);arcs(b,b,m,b,0,-1);arcs(m,b,m,m,1,0);}],
 ["Diamonds",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.01;_eStroke(c,S,S*0.012,col);c.fillStyle=col;const d=S*0.022;
   _edgeLoop(S,S*0.022,S*0.08,(x,y)=>{c.beginPath();c.moveTo(x,y-d);c.lineTo(x+d,y);c.lineTo(x,y+d);c.lineTo(x-d,y);c.closePath();c.fill();});}],
 // ---- techie family ----
 ["Circuit Trace",(c,S,col)=>{c.strokeStyle=col;c.fillStyle=col;c.lineWidth=S*0.009;_eStroke(c,S,S*0.012,col);const m=S*0.012;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x+dx*S*0.04,y+dy*S*0.04);c.lineTo(x+dx*S*0.04,y+dy*S*0.16);
     c.lineTo(x+dx*S*0.12,y+dy*S*0.16);c.lineTo(x+dx*S*0.12,y+dy*S*0.1);c.stroke();
     c.beginPath();c.arc(x+dx*S*0.12,y+dy*S*0.1,S*0.012,0,7);c.fill();
     c.beginPath();c.arc(x+dx*S*0.04,y+dy*S*0.16,S*0.01,0,7);c.fill();});}],
 ["Hazard",(c,S,col)=>{const w=S*0.06;c.save();c.beginPath();c.rect(0,0,S,S);c.rect(w,w,S-2*w,S-2*w);c.clip("evenodd");
   c.fillStyle=col;for(let d=-S;d<S*2;d+=S*0.08){c.beginPath();c.moveTo(d,0);c.lineTo(d+S*0.04,0);c.lineTo(d+S*0.04-S,S);c.lineTo(d-S,S);c.closePath();c.fill();}c.restore();}],
 ["Data Bars",(c,S,col)=>{c.fillStyle=col;_eStroke(c,S,S*0.01,col);const m=S*0.03;
   for(let i=0;i<13;i++){const t=i/13,h=S*(0.015+0.05*((i*5)%4)/3);
     c.fillRect(m+(S-2*m)*t,m,S*0.02,h);c.fillRect(m+(S-2*m)*t,S-m-h,S*0.02,h);
     c.fillRect(m,m+(S-2*m)*t,h,S*0.02);c.fillRect(S-m-h,m+(S-2*m)*t,h,S*0.02);}}],
 ["Scanlines",(c,S,col)=>{c.save();c.beginPath();c.rect(0,0,S,S);c.rect(S*0.07,S*0.07,S*0.86,S*0.86);c.clip("evenodd");
   c.strokeStyle=col;c.lineWidth=S*0.006;for(let y=0;y<S;y+=S*0.022){c.beginPath();c.moveTo(0,y);c.lineTo(S,y);c.stroke();}c.restore();
   _eStroke(c,S,S*0.012,col);}],
 ["Hex Tech",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.009;const m=S*0.012,r=S*0.03;_eStroke(c,S,S*0.012,col);
   const hex=(cx,cy)=>{c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.stroke();};
   _edgeLoop(S,m+r,r*2.2,(x,y)=>hex(x,y));}],
 ["Reticle",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.012;c.lineCap="round";const m=S*0.015,L=S*0.16;
   _fcorners(S,m).forEach(([x,y,dx,dy])=>{c.beginPath();c.moveTo(x,y+dy*L);c.lineTo(x,y);c.lineTo(x+dx*L,y);c.stroke();});
   const h=S*0.05;[[S/2,m],[S/2,S-m],[m,S/2],[S-m,S/2]].forEach(([x,y],i)=>{c.beginPath();
     if(i<2){c.moveTo(x-h,y);c.lineTo(x+h,y);}else{c.moveTo(x,y-h);c.lineTo(x,y+h);}c.stroke();});c.lineCap="butt";}],
 ["Barcode",(c,S,col)=>{c.fillStyle=col;const m=S*0.02,th=S*0.06;
   let x=m;while(x<S-m){const w=S*(0.006+0.012*((x*13)%3));c.fillRect(x,m,w,th);c.fillRect(x,S-m-th,w,th);x+=w+S*0.01;}
   let y=m;while(y<S-m){const w=S*(0.006+0.012*((y*11)%3));c.fillRect(m,y,th,w);c.fillRect(S-m-th,y,th,w);y+=w+S*0.01;}}],
 // ---- glow family ----
 ["Neon Glow",(c,S,col)=>{c.save();c.shadowColor=col;c.shadowBlur=S*0.06;c.strokeStyle=col;c.lineWidth=S*0.012;
   const w=S*0.02,r=S*0.06;if(c.roundRect){c.beginPath();c.roundRect(w,w,S-2*w,S-2*w,r);}else{c.beginPath();c.rect(w,w,S-2*w,S-2*w);}
   c.stroke();c.stroke();c.restore();}],
 ["Glow Vignette",(c,S,col)=>{const g=c.createRadialGradient(S/2,S/2,S*0.32,S/2,S/2,S*0.74);
   g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(0.7,"rgba(0,0,0,0)");g.addColorStop(1,col);
   c.save();c.globalCompositeOperation="lighter";c.fillStyle=g;c.fillRect(0,0,S,S);c.restore();_eStroke(c,S,S*0.012,col);}],
 ["Hatch Edge",(c,S,col)=>{const w=S*0.09;c.save();c.beginPath();c.rect(0,0,S,S);c.rect(w,w,S-2*w,S-2*w);c.clip("evenodd");
   c.strokeStyle=col;c.lineWidth=S*0.006;for(let d=-S;d<S*2;d+=S*0.045){c.beginPath();c.moveTo(d,0);c.lineTo(d+S,S);c.stroke();}c.restore();
   _eStroke(c,S,S*0.012,col);}],
 ["Chevron",(c,S,col)=>{c.strokeStyle=col;c.lineWidth=S*0.014;const m=S*0.025,b=S-m,z=S*0.035,step=S*0.05;
   const zig=(x0,y0,x1,y1)=>{const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),n=Math.max(1,Math.round(len/step)),ux=dx/len,uy=dy/len,px=-uy,py=ux;c.beginPath();
     for(let k=0;k<=n;k++){const t=k/n,bx=x0+dx*t,by=y0+dy*t,o=(k%2?1:-1)*z;c.lineTo(bx+px*o,by+py*o);}c.stroke();};
   zig(m,m,b,m);zig(b,m,b,b);zig(b,b,m,b);zig(m,b,m,m);}],
];

/* ---------------- corner-accent borders ---------------- */
// Selectable decorative accents that sit on the centerpiece's bounding-box CORNERS
// (so they frame/accent the object). Built as a child of centerMesh → they inherit
// its spin + scale automatically. All glow additively so scene bloom lights them.
let borderObj=null;
const _BADD={blending:THREE.AdditiveBlending,transparent:true,depthWrite:false};
const _Y=new THREE.Vector3(0,1,0),_Z=new THREE.Vector3(0,0,1);
function _blineMat(col,op){return new THREE.LineBasicMaterial(Object.assign({color:col,opacity:op==null?0.95:op},_BADD));}
// black-body material that only shows its EMISSIVE colour (pushes >1 → bloom glow)
function _bemMat(col,inten){return new THREE.MeshStandardMaterial({color:0x000000,emissive:col,
  emissiveIntensity:inten==null?1.5:inten,metalness:0.2,roughness:0.45,toneMapped:true});}
// the 8 corners of a Box3, with inward-sign for each axis
function _corners(bb){const c=[];for(const sx of[-1,1])for(const sy of[-1,1])for(const sz of[-1,1])
  c.push({x:sx<0?bb.min.x:bb.max.x,y:sy<0?bb.min.y:bb.max.y,z:sz<0?bb.min.z:bb.max.z,sx,sy,sz});return c;}
function _pushSeg(a,ax,ay,az,bx,by,bz){a.push(ax,ay,az,bx,by,bz);}
function _addBar(g,col,ax,ay,az,bx,by,bz,r){const A=new THREE.Vector3(ax,ay,az),B=new THREE.Vector3(bx,by,bz),
  d=new THREE.Vector3().subVectors(B,A),len=d.length();if(len<1e-5)return;
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r||0.04,r||0.04,len,8),_bemMat(col,1.6));
  m.position.copy(A).addScaledVector(d,0.5);m.quaternion.setFromUnitVectors(_Y,d.normalize());g.add(m);}
// L-shaped corner brackets along the three edges meeting at each corner
function bBrackets(bb,col,frac,thick){const g=new THREE.Group();
  const lx=(bb.max.x-bb.min.x)*frac,ly=(bb.max.y-bb.min.y)*frac,lz=(bb.max.z-bb.min.z)*frac;
  if(thick){for(const c of _corners(bb)){
    _addBar(g,col,c.x,c.y,c.z,c.x-c.sx*lx,c.y,c.z);_addBar(g,col,c.x,c.y,c.z,c.x,c.y-c.sy*ly,c.z);
    _addBar(g,col,c.x,c.y,c.z,c.x,c.y,c.z-c.sz*lz);}}
  else{const pos=[];for(const c of _corners(bb)){
    _pushSeg(pos,c.x,c.y,c.z,c.x-c.sx*lx,c.y,c.z);_pushSeg(pos,c.x,c.y,c.z,c.x,c.y-c.sy*ly,c.z);
    _pushSeg(pos,c.x,c.y,c.z,c.x,c.y,c.z-c.sz*lz);}
    const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    g.add(new THREE.LineSegments(geo,_blineMat(col)));}
  return g;}
// full bounding-box wireframe outline
function bEdges(bb,col){const sz=new THREE.Vector3(),ce=new THREE.Vector3();bb.getSize(sz);bb.getCenter(ce);
  const ls=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x,sz.y,sz.z)),_blineMat(col));
  ls.position.copy(ce);const g=new THREE.Group();g.add(ls);return g;}
// soft glowing sprite dots at the corners
function bDots(bb,col,size){const g=new THREE.Group();for(const c of _corners(bb)){
  const m=new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({map:SPRITE,color:col},_BADD)));
  m.position.set(c.x,c.y,c.z);m.scale.setScalar(size);g.add(m);}return g;}
// small solid emissive cubes (studs) at the corners
function bStuds(bb,col,size){const g=new THREE.Group(),geo=new THREE.BoxGeometry(size,size,size);
  for(const c of _corners(bb)){const m=new THREE.Mesh(geo,_bemMat(col,1.6));m.position.set(c.x,c.y,c.z);g.add(m);}return g;}
// elongated octahedra pointing outward along the corner diagonal
function bSpikes(bb,col,size){const g=new THREE.Group(),geo=new THREE.OctahedronGeometry(size,0);
  for(const c of _corners(bb)){const m=new THREE.Mesh(geo,_bemMat(col,1.5));m.position.set(c.x,c.y,c.z);
    m.scale.set(0.65,1.5,0.65);m.quaternion.setFromUnitVectors(_Y,new THREE.Vector3(c.sx,c.sy,c.sz).normalize());g.add(m);}return g;}
// small torus rings facing outward at each corner
function bRings(bb,col,r){const g=new THREE.Group(),geo=new THREE.TorusGeometry(r,r*0.2,8,20);
  for(const c of _corners(bb)){const m=new THREE.Mesh(geo,_bemMat(col,1.4));m.position.set(c.x,c.y,c.z);
    m.quaternion.setFromUnitVectors(_Z,new THREE.Vector3(c.sx,c.sy,c.sz).normalize());g.add(m);}return g;}
// parse a "#rrggbb" string to a 0xRRGGBB int for the THREE colour APIs
const _hex=s=>{const v=parseInt(String(s||"").replace("#",""),16);return isFinite(v)?v:0xffcf6b;};
// Borders are now a TYPE list (builder shape only); colour comes from one free wheel
// (state.borderColor), mirroring the backdrop/visualizer decouple. [name, builder(bb,col)].
// index 0 is "None". 9 entries — the old 20 name×colour rows collapsed to 8 shapes + wheel.
const BORDERS=[
  ["None",null],
  ["Brackets",(bb,col)=>bBrackets(bb,col,0.26,false)],
  ["Brackets Bold",(bb,col)=>bBrackets(bb,col,0.3,true)],
  ["Wireframe",(bb,col)=>bEdges(bb,col)],
  ["Dots",(bb,col)=>bDots(bb,col,0.42)],
  ["Studs",(bb,col)=>bStuds(bb,col,0.17)],
  ["Spikes",(bb,col)=>bSpikes(bb,col,0.16)],
  ["Rings",(bb,col)=>bRings(bb,col,0.2)],
  ["Deluxe",(bb,col)=>{const g=new THREE.Group();g.add(bBrackets(bb,col,0.28,true));g.add(bStuds(bb,col,0.12));return g;}],
];
function buildBorder(){
  if(borderObj){if(borderObj.parent)borderObj.parent.remove(borderObj);disposeObj(borderObj);borderObj=null;}
  const def=BORDERS[state.border|0];
  if(!def||!def[1]||!centerMesh)return;
  const geo=centerMesh.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
  // pad outward a touch so accents sit just OUTSIDE the surface
  const bb=geo.boundingBox.clone();const pad=0.07;bb.min.subScalar(pad);bb.max.addScalar(pad);
  borderObj=def[1](bb,_hex(state.borderColor));borderObj.renderOrder=3;
  centerMesh.add(borderObj);
}

/* ----- particles (highs) ----- */
const MAXP=240, pPos=new Float32Array(MAXP*3), pCol=new Float32Array(MAXP*3),
      pLife=new Float32Array(MAXP), pSize=new Float32Array(MAXP), pVel=new Float32Array(MAXP*3);
const pGeo=new THREE.BufferGeometry();
pGeo.setAttribute("position",new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute("aColor",new THREE.BufferAttribute(pCol,3));
pGeo.setAttribute("aLife",new THREE.BufferAttribute(pLife,1));
pGeo.setAttribute("aSize",new THREE.BufferAttribute(pSize,1));
const pMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute vec3 aColor;attribute float aLife;attribute float aSize;varying vec3 vC;varying float vL;
   void main(){vC=aColor;vL=aLife;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*vL*(260.0/-mv.z);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec3 vC;varying float vL;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float a=smoothstep(0.5,0.0,d)*vL;gl_FragColor=vec4(vC*a,a);}`});
const points=new THREE.Points(pGeo,pMat); points.frustumCulled=false; scene.add(points);
let pHead=0;
function spawnParticle(col,style){
  const i=pHead;pHead=(pHead+1)%MAXP;const a=Math.random()*7,b=Math.acos(2*Math.random()-1),r=1.4;
  const dx=Math.sin(b)*Math.cos(a),dy=Math.cos(b),dz=Math.sin(b)*Math.sin(a);
  pPos[i*3]=dx*r;pPos[i*3+1]=dy*r;pPos[i*3+2]=dz*r;
  const sp=style==="ember"?0.4:1.0;
  pVel[i*3]=dx*sp*(0.6+Math.random());pVel[i*3+1]=dy*sp*(0.6+Math.random())+(style==="ember"?0.6:0);pVel[i*3+2]=dz*sp*(0.6+Math.random());
  pCol[i*3]=col.r;pCol[i*3+1]=col.g;pCol[i*3+2]=col.b;pLife[i]=1;pSize[i]=18+Math.random()*26;
}

/* ================= VISUALIZERS (foreground reactive elements) ================= */
// vizGroup sits at the origin facing the camera; visualizers are additive glow overlays.
const vizGroup=new THREE.Group(); scene.add(vizGroup);

/* ---- beat shock-rings (Round 1 · C11): pooled flat rings that bloom outward on each kick ---- */
const ringGroup=new THREE.Group(); ringGroup.position.z=-0.4; scene.add(ringGroup);
const RING_POOL=[]; const RING_N=8;
for(let i=0;i<RING_N;i++){
  const g=new THREE.RingGeometry(1,1.06,64);
  const m=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,
    side:THREE.DoubleSide,depthWrite:false});
  const mesh=new THREE.Mesh(g,m); mesh.visible=false; ringGroup.add(mesh);
  RING_POOL.push({mesh,mat:m,life:0,max:1,hue:0});
}
function spawnBeatRing(hue,power){
  const r=RING_POOL.find(x=>x.life<=0); if(!r)return;
  r.life=r.max=0.7; r.hue=hue; r.power=Math.min(1.4,0.5+power);
  r.mesh.visible=true; r.mesh.scale.setScalar(0.6);
  r.mat.color.setHSL(((hue%1)+1)%1,0.75,0.62); r.mat.opacity=0.55;
}
function updateBeatRings(dt){
  for(const r of RING_POOL){ if(r.life<=0)continue;
    r.life-=dt; const t=1-r.life/r.max;            // 0→1 over lifetime
    const s=0.6+t*(2.4+r.power*1.6);
    r.mesh.scale.setScalar(s);
    r.mat.opacity=Math.max(0,(1-t)*0.55*r.power);
    if(r.life<=0)r.mesh.visible=false;
  }
}
// soft round sprite for point-based visualizers
const _sprC=document.createElement("canvas");_sprC.width=_sprC.height=64;
{const g=_sprC.getContext("2d");const grd=g.createRadialGradient(32,32,0,32,32,32);
 grd.addColorStop(0,"rgba(255,255,255,1)");grd.addColorStop(0.35,"rgba(255,255,255,0.6)");grd.addColorStop(1,"rgba(255,255,255,0)");
 g.fillStyle=grd;g.fillRect(0,0,64,64);}
const SPRITE=new THREE.CanvasTexture(_sprC);SPRITE.colorSpace=SRGB;
const vHSL=(h,s,l)=>new THREE.Color().setHSL(((h%1)+1)%1,s,l);
function disposeObj(o){o.traverse(n=>{if(n.geometry)n.geometry.dispose();
  if(n.material){(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose());}});}
// per-bin reactive level: real FFT when available, else synthesized from smoothed bands
function vizSpectrum(i,n){
  if(audioReady&&freq&&mode==="real"){
    const lo=30*Math.pow(420,i/n),hi=30*Math.pow(420,(i+1)/n);
    return Math.min(1,bandAvg(lo,Math.max(lo+1,hi))*1.55);
  }
  const f=i/n,band=f<0.34?A.bass:(f<0.67?A.mid:A.high);
  return Math.min(1,band*(0.55+0.45*Math.sin(i*1.7+performance.now()*0.0045)));
}
const _ADD={blending:THREE.AdditiveBlending,depthWrite:false,transparent:true};
function lineMat(h){return new THREE.LineBasicMaterial(Object.assign({color:vHSL(h,0.85,0.6),opacity:0.92},_ADD));}
function ptMat(h,size){return new THREE.PointsMaterial(Object.assign({color:vHSL(h,0.85,0.62),size:size||0.12,map:SPRITE,sizeAttenuation:true,opacity:0.95},_ADD));}
function segGeo(n){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));return g;}
function setSeg(pos,i,ax,ay,az,bx,by,bz){const o=i*6;pos[o]=ax;pos[o+1]=ay;pos[o+2]=az;pos[o+3]=bx;pos[o+4]=by;pos[o+5]=bz;}

// ---- 14 visualizer factories. Each returns {root, update(time,dt)} reading global A. ----
function ringBars(p){const n=40+(p.variant%4)*16,rad=1.95,geo=segGeo(n),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2,m=vizSpectrum(i,n),r1=rad+0.12+m*1.7;
    setSeg(pos,i,Math.cos(a)*rad,Math.sin(a)*rad,0,Math.cos(a)*r1,Math.sin(a)*r1,0);}
    geo.attributes.position.needsUpdate=true;root.rotation.z+=dt*0.12;root.material.opacity=0.55+0.45*Math.min(1,A.energy);}};}
function barsBottom(p){const n=28+(p.variant%4)*12,W=4.2,geo=segGeo(n),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;root.position.set(0,-1.7,0);
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const x=(i/(n-1)-0.5)*W,m=vizSpectrum(i,n);
    setSeg(pos,i,x,0,0,x,0.08+m*2.4,0);}geo.attributes.position.needsUpdate=true;
    root.material.color.setHSL(((p.hue%1)+1)%1,p.sat,p.light);}};}
function waveform(p){const n=96,W=4.6,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Line(geo,lineMat(p.hue));root.frustumCulled=false;
  const off=(p.variant%4)*0.5;
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const x=(i/(n-1)-0.5)*W,m=vizSpectrum(i,n)-0.4;
    pos[i*3]=x;pos[i*3+1]=Math.sin(i*0.4+t*2+off)*0.3+m*1.6;pos[i*3+2]=0;}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.6+0.4*Math.min(1,A.energy);}};}
function orbitDots(p){const n=80+(p.variant%3)*40,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Points(geo,ptMat(p.hue,0.1));root.frustumCulled=false;
  const seed=[];for(let i=0;i<n;i++)seed.push({r:1.6+Math.random()*1.6,a:Math.random()*7,s:0.2+Math.random()*0.8,b:i%3});
  return {root,update:(t,dt)=>{const bands=[A.bass,A.mid,A.high];for(let i=0;i<n;i++){const o=seed[i];o.a+=dt*o.s*(0.4+bands[o.b]);
    const r=o.r*(1+bands[o.b]*0.4);pos[i*3]=Math.cos(o.a)*r;pos[i*3+1]=Math.sin(o.a)*r;pos[i*3+2]=Math.sin(o.a*2+i)*0.4;}
    geo.attributes.position.needsUpdate=true;root.material.size=0.08+A.high*0.12;}};}
function pulseRings(p){const rings=3+(p.variant%3),segs=64,geo=segGeo(rings*segs),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;const phase=[];for(let r=0;r<rings;r++)phase.push(r/rings);
  return {root,update:(t,dt)=>{let idx=0;for(let r=0;r<rings;r++){phase[r]+=dt*(0.25+A.energy*0.5);if(phase[r]>1)phase[r]-=1;
    const rad=0.4+phase[r]*2.8;for(let s=0;s<segs;s++){const a0=s/segs*Math.PI*2,a1=(s+1)/segs*Math.PI*2;
      setSeg(pos,idx++,Math.cos(a0)*rad,Math.sin(a0)*rad,0,Math.cos(a1)*rad,Math.sin(a1)*rad,0);}}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.4+0.5*Math.min(1,A.beat+A.energy*0.5);}};}
function starburst(p){const n=60+(p.variant%4)*24,geo=segGeo(n),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2,m=vizSpectrum(i,n),r1=0.3+m*2.6+A.beat*0.6;
    setSeg(pos,i,0,0,0,Math.cos(a)*r1,Math.sin(a)*r1,0);}geo.attributes.position.needsUpdate=true;
    root.rotation.z-=dt*0.08;root.material.color.setHSL(((p.hue%1)+1)%1,p.sat,p.light);}};}
function lissajous(p){const n=180,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Line(geo,lineMat(p.hue));root.frustumCulled=false;
  const fa=2+(p.variant%3),fb=3+((p.variant>>1)%3);
  return {root,update:(t,dt)=>{const A1=1.6+A.bass*0.8;for(let i=0;i<n;i++){const u=i/(n-1)*Math.PI*2;
    pos[i*3]=Math.sin(u*fa+t*0.6)*A1;pos[i*3+1]=Math.sin(u*fb)*A1;pos[i*3+2]=Math.cos(u*2)*0.3;}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.6+0.4*Math.min(1,A.energy);}};}
function helix(p){const n=120,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*2*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Points(geo,ptMat(p.hue,0.09));root.frustumCulled=false;
  const turns=2+(p.variant%3);
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const u=i/n,y=(u-0.5)*3.4,ang=u*Math.PI*2*turns+t*1.2;
    const r=1.3+A.mid*0.5;pos[i*6]=Math.cos(ang)*r;pos[i*6+1]=y;pos[i*6+2]=Math.sin(ang)*r;
    pos[i*6+3]=Math.cos(ang+Math.PI)*r;pos[i*6+4]=y;pos[i*6+5]=Math.sin(ang+Math.PI)*r;}
    geo.attributes.position.needsUpdate=true;root.rotation.y+=dt*0.3;root.material.size=0.07+A.high*0.1;}};}
function spiralViz(p){const n=160,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Line(geo,lineMat(p.hue));root.frustumCulled=false;
  const arms=1+(p.variant%3);
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const u=i/n,ang=u*Math.PI*2*4*arms+t*0.8,r=u*3*(1+A.bass*0.3);
    pos[i*3]=Math.cos(ang)*r;pos[i*3+1]=Math.sin(ang)*r;pos[i*3+2]=0;}geo.attributes.position.needsUpdate=true;
    root.material.opacity=0.55+0.45*Math.min(1,A.energy);}};}
function gridViz(p){const N=8+(p.variant%4)*2,geo=new THREE.BufferGeometry();const cells=N*N;const pos=new Float32Array(cells*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Points(geo,ptMat(p.hue,0.12));root.frustumCulled=false;
  return {root,update:(t,dt)=>{let i=0;for(let x=0;x<N;x++)for(let y=0;y<N;y++){const fx=(x/(N-1)-0.5)*4,fy=(y/(N-1)-0.5)*4;
    const m=vizSpectrum((x+y)%N,N);pos[i*3]=fx;pos[i*3+1]=fy;pos[i*3+2]=Math.sin(t*2+x*0.6+y*0.6)*0.3+m*0.8;i++;}
    geo.attributes.position.needsUpdate=true;root.material.size=0.08+A.energy*0.12;}};}
function sphereWire(p){const rings=6+(p.variant%3)*2,segs=40,geo=segGeo(rings*segs),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{let idx=0;const R=1.7*(1+A.bass*0.25);for(let r=0;r<rings;r++){const lat=(r/(rings-1)-0.5)*Math.PI,y=Math.sin(lat)*R,rr=Math.cos(lat)*R;
    for(let s=0;s<segs;s++){const a0=s/segs*Math.PI*2,a1=(s+1)/segs*Math.PI*2;
      setSeg(pos,idx++,Math.cos(a0)*rr,y,Math.sin(a0)*rr,Math.cos(a1)*rr,y,Math.sin(a1)*rr);}}
    geo.attributes.position.needsUpdate=true;root.rotation.y+=dt*0.25;root.rotation.x=Math.sin(t*0.3)*0.3;
    root.material.opacity=0.4+0.5*Math.min(1,A.energy);}};}
function tunnelRings(p){const rings=10+(p.variant%3)*4,segs=32,geo=segGeo(rings*segs),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;const z=[];for(let r=0;r<rings;r++)z.push(r/rings);
  return {root,update:(t,dt)=>{let idx=0;for(let r=0;r<rings;r++){z[r]+=dt*(0.3+A.energy*0.7);if(z[r]>1)z[r]-=1;
    const zz=-4+z[r]*8,rad=1.0+z[r]*1.8;for(let s=0;s<segs;s++){const a0=s/segs*Math.PI*2,a1=(s+1)/segs*Math.PI*2;
      setSeg(pos,idx++,Math.cos(a0)*rad,Math.sin(a0)*rad,zz,Math.cos(a1)*rad,Math.sin(a1)*rad,zz);}}
    geo.attributes.position.needsUpdate=true;root.material.color.setHSL(((p.hue%1)+1)%1,p.sat,p.light);}};}
function ribbonViz(p){const n=120,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Line(geo,lineMat(p.hue));root.frustumCulled=false;
  const w=(p.variant%3)+1;
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const u=i/(n-1),x=(u-0.5)*4.6;
    pos[i*3]=x;pos[i*3+1]=Math.sin(u*Math.PI*2*w+t*1.5)*(0.8+A.mid)+Math.sin(t*0.7)*0.2;pos[i*3+2]=Math.cos(u*Math.PI*3+t)*0.6;}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.6+0.4*Math.min(1,A.energy);}};}
function confettiViz(p){const n=140,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);const col=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const mat=new THREE.PointsMaterial(Object.assign({size:0.12,map:SPRITE,vertexColors:true,sizeAttenuation:true,opacity:0.95},_ADD));
  const root=new THREE.Points(geo,mat);root.frustumCulled=false;const st=[];
  for(let i=0;i<n;i++){st.push({x:(Math.random()-0.5)*5,y:Math.random()*4-2,z:(Math.random()-0.5)*2,v:0.3+Math.random()*0.7,h:Math.random()});}
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const o=st[i];o.y-=dt*o.v*(0.5+A.energy);if(o.y<-2.2){o.y=2.2;o.x=(Math.random()-0.5)*5;}
    pos[i*3]=o.x+Math.sin(t+i)*0.1;pos[i*3+1]=o.y;pos[i*3+2]=o.z;const c=vHSL(p.hue+o.h*0.25,p.sat==null?0.85:p.sat,p.light==null?0.6:p.light);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
    geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;root.material.size=0.09+A.high*0.14;}};}

// ---- Round 2 (C): three new visualizer factories ----
function cometViz(p){const n=70+(p.variant%3)*30,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Points(geo,ptMat(p.hue,0.11));root.frustumCulled=false;
  const st=[];for(let i=0;i<n;i++)st.push({a:Math.random()*7,r:Math.random()*3.2,s:0.6+Math.random()*1.2});
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const o=st[i];o.r+=dt*o.s*(0.6+A.energy*2.2+A.beat*1.5);
    if(o.r>3.5){o.r=0.2;o.a=Math.random()*7;}pos[i*3]=Math.cos(o.a)*o.r;pos[i*3+1]=Math.sin(o.a)*o.r;pos[i*3+2]=0;}
    geo.attributes.position.needsUpdate=true;root.material.size=0.07+A.high*0.13;root.material.color.setHSL(((p.hue%1)+1)%1,p.sat,p.light);}};}
function hexPulse(p){const sides=6,layers=3+(p.variant%3),geo=segGeo(sides*layers),pos=geo.attributes.position.array;
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{let idx=0;for(let l=0;l<layers;l++){const base=0.7+l*0.7,m=vizSpectrum(l,layers),rad=base*(1+m*0.6+A.beat*0.3);
    for(let s=0;s<sides;s++){const a0=s/sides*6.28318530718+t*0.2,a1=(s+1)/sides*6.28318530718+t*0.2;
      setSeg(pos,idx++,Math.cos(a0)*rad,Math.sin(a0)*rad,0,Math.cos(a1)*rad,Math.sin(a1)*rad,0);}}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.45+0.5*Math.min(1,A.energy);}};}
function vortexViz(p){const n=160,geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Points(geo,ptMat(p.hue,0.09));root.frustumCulled=false;
  const arms=2+(p.variant%3);let rot=0;
  return {root,update:(t,dt)=>{rot+=dt*(0.3+A.energy*1.6);for(let i=0;i<n;i++){const u=i/n,ang=u*6.28318530718*3*arms+rot,r=u*3*(1+A.bass*0.3);
    pos[i*3]=Math.cos(ang)*r;pos[i*3+1]=Math.sin(ang)*r;pos[i*3+2]=(u-0.5)*2.0;}
    geo.attributes.position.needsUpdate=true;root.rotation.x=Math.sin(t*0.3)*0.4;root.material.size=0.06+A.high*0.12;}};}

// ---- Round (variety): 10 new visualizer styles, distinct from the glow-line/micro-bar set ----
const _setHSL=(mat,p)=>mat.color.setHSL(((p.hue%1)+1)%1,p.sat==null?0.85:p.sat,p.light==null?0.6:p.light);
function latticeViz(p){const N=9,geo=segGeo(N*(N-1)*2),pos=geo.attributes.position.array;     // waving wireframe net
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;root.rotation.x=-0.55;
  const W=4.4,px=x=>(x/(N-1)-0.5)*W,Z=(x,y,t)=>Math.sin(x*1.1+t*1.5)*0.3+Math.cos(y*1.1+t)*0.3+vizSpectrum((x+y)%N,N)*0.9;
  return {root,update:(t,dt)=>{let i=0;
    for(let y=0;y<N;y++)for(let x=0;x<N-1;x++)setSeg(pos,i++,px(x),px(y),Z(x,y,t),px(x+1),px(y),Z(x+1,y,t));
    for(let x=0;x<N;x++)for(let y=0;y<N-1;y++)setSeg(pos,i++,px(x),px(y),Z(x,y,t),px(x),px(y+1),Z(x,y+1,t));
    geo.attributes.position.needsUpdate=true;root.rotation.z+=dt*0.02;_setHSL(root.material,p);}};}
function constellationViz(p){const n=22,geo=segGeo(n*2),pos=geo.attributes.position.array;       // network graph
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  const nd=[];for(let i=0;i<n;i++)nd.push({a:Math.random()*7,r:0.8+Math.random()*2.2,s:0.1+Math.random()*0.4,z:(Math.random()-0.5)*1.5});
  const pg=new THREE.BufferGeometry(),pp=new Float32Array(n*3);pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const pts=new THREE.Points(pg,ptMat(p.hue,0.13));root.add(pts);
  return {root,update:(t,dt)=>{const P=[];for(let i=0;i<n;i++){const o=nd[i];o.a+=dt*o.s;const r=o.r*(1+A.bass*0.2);
    const x=Math.cos(o.a)*r,y=Math.sin(o.a)*r;P.push([x,y,o.z]);pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=o.z;}
    for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],c=P[(i+5)%n];setSeg(pos,i,a[0],a[1],a[2],b[0],b[1],b[2]);setSeg(pos,n+i,a[0],a[1],a[2],c[0],c[1],c[2]);}
    geo.attributes.position.needsUpdate=true;pg.attributes.position.needsUpdate=true;
    root.material.opacity=0.3+0.6*Math.min(1,A.energy);_setHSL(root.material,p);_setHSL(pts.material,p);}};}
function eqWallViz(p){const cols=16,rows=10,n=cols*rows;const geo=new THREE.BufferGeometry();     // matrix EQ wall
  const pos=new Float32Array(n*3),col=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const mat=new THREE.PointsMaterial(Object.assign({size:0.15,map:SPRITE,vertexColors:true,sizeAttenuation:true,opacity:0.95},_ADD));
  const root=new THREE.Points(geo,mat);root.frustumCulled=false;const W=4.6,H=3.4;
  for(let x=0;x<cols;x++)for(let y=0;y<rows;y++){const i=x*rows+y;pos[i*3]=(x/(cols-1)-0.5)*W;pos[i*3+1]=(y/(rows-1)-0.5)*H;pos[i*3+2]=0;}
  geo.attributes.position.needsUpdate=true;
  return {root,update:(t,dt)=>{for(let x=0;x<cols;x++){const lvl=vizSpectrum(x,cols)*rows;
    for(let y=0;y<rows;y++){const i=x*rows+y,on=y<=lvl?1:0.04,c=vHSL(p.hue,p.sat==null?0.85:p.sat,Math.min(0.9,(p.light==null?0.6:p.light)*on+0.02));
      col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}}geo.attributes.color.needsUpdate=true;}};}
function dnaViz(p){const n=60,geo=new THREE.BufferGeometry(),pos=new Float32Array(n*2*3);          // double helix + rungs
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const strands=new THREE.Points(geo,ptMat(p.hue,0.1));strands.frustumCulled=false;
  const rg=segGeo(Math.floor(n/3)+1),rp=rg.attributes.position.array;const rungs=new THREE.LineSegments(rg,lineMat(p.hue));rungs.frustumCulled=false;
  const root=new THREE.Group();root.add(strands);root.add(rungs);root.frustumCulled=false;
  return {root,update:(t,dt)=>{const R=1.2+A.mid*0.4;let ri=0;for(let i=0;i<n;i++){const u=i/n,y=(u-0.5)*3.6,ang=u*Math.PI*2*3+t*1.2;
    const x1=Math.cos(ang)*R,z1=Math.sin(ang)*R,x2=Math.cos(ang+Math.PI)*R,z2=Math.sin(ang+Math.PI)*R;
    pos[i*6]=x1;pos[i*6+1]=y;pos[i*6+2]=z1;pos[i*6+3]=x2;pos[i*6+4]=y;pos[i*6+5]=z2;
    if(i%3===0)setSeg(rp,ri++,x1,y,z1,x2,y,z2);}
    geo.attributes.position.needsUpdate=true;rg.attributes.position.needsUpdate=true;root.rotation.y+=dt*0.4;
    _setHSL(strands.material,p);_setHSL(rungs.material,p);}};}
function mirrorWave(p){const n=72,geo=segGeo(n),pos=geo.attributes.position.array;                  // centered oscilloscope
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;const W=4.8;
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const x=(i/(n-1)-0.5)*W,m=vizSpectrum(i,n),h=0.08+m*1.9;setSeg(pos,i,x,h,0,x,-h,0);}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.6+0.4*Math.min(1,A.energy);_setHSL(root.material,p);}};}
function starfieldViz(p){const n=160,geo=new THREE.BufferGeometry(),pos=new Float32Array(n*3);      // warp starfield
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const root=new THREE.Points(geo,ptMat(p.hue,0.08));root.frustumCulled=false;
  const st=[];for(let i=0;i<n;i++)st.push({a:Math.random()*7,r:Math.random()*3.4,s:0.3+Math.random()*0.7});
  return {root,update:(t,dt)=>{const spd=0.6+A.energy*3+A.beat*2;for(let i=0;i<n;i++){const o=st[i];o.r+=dt*o.s*spd;
    if(o.r>3.6){o.r=0.1;o.a=Math.random()*7;}pos[i*3]=Math.cos(o.a)*o.r;pos[i*3+1]=Math.sin(o.a)*o.r;pos[i*3+2]=(3.6-o.r)*-0.3;}
    geo.attributes.position.needsUpdate=true;root.material.size=0.05+A.energy*0.12;_setHSL(root.material,p);}};}
function mandalaViz(p){const petals=12,seg=22,geo=segGeo(petals*seg),pos=geo.attributes.position.array; // symmetric petals
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{let idx=0;const amp=1.0+A.bass*0.6;
    for(let pI=0;pI<petals;pI++){const base=pI/petals*Math.PI*2+t*0.15;
      for(let s=0;s<seg;s++){const u0=s/seg,u1=(s+1)/seg,r0=Math.abs(Math.sin(u0*Math.PI))*amp,r1=Math.abs(Math.sin(u1*Math.PI))*amp,a0=base+(u0-0.5)*0.5,a1=base+(u1-0.5)*0.5;
        setSeg(pos,idx++,Math.cos(a0)*r0*1.6,Math.sin(a0)*r0*1.6,0,Math.cos(a1)*r1*1.6,Math.sin(a1)*r1*1.6,0);}}
    geo.attributes.position.needsUpdate=true;_setHSL(root.material,p);}};}
function terrainViz(p){const cols=60,rowsN=5,geo=segGeo(cols*rowsN),pos=geo.attributes.position.array; // scrolling ridges
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;root.rotation.x=-0.7;
  const hist=[];for(let r=0;r<rowsN;r++)hist.push(new Float32Array(cols));let acc=0;
  return {root,update:(t,dt)=>{acc+=dt;if(acc>0.08){acc=0;for(let r=rowsN-1;r>0;r--)hist[r].set(hist[r-1]);for(let x=0;x<cols;x++)hist[0][x]=vizSpectrum(x,cols);}
    let idx=0;const W=4.8,D=3.2;for(let r=0;r<rowsN;r++){const z=(r/(rowsN-1)-0.5)*D;
      for(let x=0;x<cols-1;x++){const x0=(x/(cols-1)-0.5)*W,x1=((x+1)/(cols-1)-0.5)*W;setSeg(pos,idx++,x0,hist[r][x]*1.4,z,x1,hist[r][x+1]*1.4,z);}}
    geo.attributes.position.needsUpdate=true;_setHSL(root.material,p);}};}
function orbsViz(p){const n=5,geo=new THREE.BufferGeometry(),pos=new Float32Array(n*3);             // big soft blobs
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const mat=ptMat(p.hue,0.8);mat.opacity=0.55;
  const root=new THREE.Points(geo,mat);root.frustumCulled=false;const st=[];for(let i=0;i<n;i++)st.push({a:i/n*7,r:1.5});
  return {root,update:(t,dt)=>{for(let i=0;i<n;i++){const o=st[i];o.a+=dt*0.3;pos[i*3]=Math.cos(o.a+i)*o.r;pos[i*3+1]=Math.sin(o.a*1.3+i)*o.r*0.7;pos[i*3+2]=Math.sin(o.a)*0.5;}
    geo.attributes.position.needsUpdate=true;mat.size=0.6+A.energy*1.4+A.beat*0.6;_setHSL(mat,p);}};}
function saturnViz(p){const rings=4,segs=64,geo=segGeo(rings*segs),pos=geo.attributes.position.array; // tilted rings
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;root.rotation.x=1.1;
  return {root,update:(t,dt)=>{let idx=0;for(let r=0;r<rings;r++){const m=vizSpectrum(r,rings),rad=1.0+r*0.5+m*0.5+A.bass*0.3;
    for(let s=0;s<segs;s++){const a0=s/segs*Math.PI*2,a1=(s+1)/segs*Math.PI*2;setSeg(pos,idx++,Math.cos(a0)*rad,0,Math.sin(a0)*rad,Math.cos(a1)*rad,0,Math.sin(a1)*rad);}}
    geo.attributes.position.needsUpdate=true;root.rotation.z+=dt*0.1;_setHSL(root.material,p);}};}
// ---- flowing ribbon family ----
function silkViz(p){const strands=4,n=50,geo=segGeo(strands*(n-1)),pos=geo.attributes.position.array; // parallel rippling ribbons
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;const W=4.8;
  return {root,update:(t,dt)=>{let idx=0;const amp=0.3+A.mid*0.7;
    for(let s=0;s<strands;s++){const yb=(s/(strands-1)-0.5)*2.4,ph=s*0.7;
      for(let i=0;i<n-1;i++){const u0=i/(n-1),u1=(i+1)/(n-1),x0=(u0-0.5)*W,x1=(u1-0.5)*W;
        const y0=yb+Math.sin(u0*9.4+t*1.3+ph)*amp,y1=yb+Math.sin(u1*9.4+t*1.3+ph)*amp;
        const z0=Math.cos(u0*6.28+t+ph)*0.5,z1=Math.cos(u1*6.28+t+ph)*0.5;
        setSeg(pos,idx++,x0,y0,z0,x1,y1,z1);}}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.6+0.4*Math.min(1,A.energy);_setHSL(root.material,p);}};}
function streamersViz(p){const arms=6,n=24,geo=segGeo(arms*(n-1)),pos=geo.attributes.position.array;  // ribbons trailing from centre
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{let idx=0;const len=2.6+A.bass*0.9;
    for(let a=0;a<arms;a++){const base=a/arms*6.28318+t*0.3;
      for(let i=0;i<n-1;i++){const u0=i/(n-1),u1=(i+1)/(n-1);
        const a0=base+Math.sin(u0*4+t*2)*0.45*u0,a1=base+Math.sin(u1*4+t*2)*0.45*u1,r0=u0*len,r1=u1*len;
        setSeg(pos,idx++,Math.cos(a0)*r0,Math.sin(a0)*r0,0,Math.cos(a1)*r1,Math.sin(a1)*r1,0);}}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.5+0.5*Math.min(1,A.energy);_setHSL(root.material,p);}};}
function auroraViz(p){const cols=44,bands=3,geo=segGeo(cols*bands),pos=geo.attributes.position.array;  // soft drifting curtains
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;const W=5.0;
  return {root,update:(t,dt)=>{let idx=0;const wav=0.5+A.high*0.9;
    for(let b=0;b<bands;b++){const yb=(b/(bands-1)-0.5)*1.0;
      for(let x=0;x<cols;x++){const u=x/(cols-1),px=(u-0.5)*W;
        const y=yb+Math.sin(u*12.56+t*0.8+b)*wav+Math.sin(u*9+t*0.3)*0.2;
        setSeg(pos,idx++,px,y-0.85,0,px,y+0.85,0);}}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.4+0.5*Math.min(1,A.energy);_setHSL(root.material,p);}};}
// ---- sharp / angular geometric family (NetHunter-style hard edges) ----
function shardsViz(p){const n=11,geo=segGeo(n*3),pos=geo.attributes.position.array;     // radiating triangle shards
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  const seed=[];for(let i=0;i<n;i++)seed.push({a:i/n*6.28318,w:0.18+Math.random()*0.22});
  return {root,update:(t,dt)=>{let idx=0;for(let i=0;i<n;i++){const o=seed[i],a=o.a+t*0.12,m=vizSpectrum(i,n),r=1.0+m*2.1;
    const tx=Math.cos(a)*r,ty=Math.sin(a)*r,b1x=Math.cos(a-o.w)*0.9,b1y=Math.sin(a-o.w)*0.9,b2x=Math.cos(a+o.w)*0.9,b2y=Math.sin(a+o.w)*0.9;
    setSeg(pos,idx++,b1x,b1y,0,tx,ty,0);setSeg(pos,idx++,tx,ty,0,b2x,b2y,0);setSeg(pos,idx++,b2x,b2y,0,b1x,b1y,0);}
    geo.attributes.position.needsUpdate=true;root.rotation.z-=dt*0.05;_setHSL(root.material,p);}};}
function chevronViz(p){const rows=8,geo=segGeo(rows*2),pos=geo.attributes.position.array;  // stacked angular arrows (NetHunter vibe)
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;const W=3.0;
  return {root,update:(t,dt)=>{let idx=0;for(let r=0;r<rows;r++){const y=(r/(rows-1)-0.5)*3.2,m=vizSpectrum(r,rows),dx=W*(0.25+m*0.85),off=Math.sin(t*1.4+r*0.5)*0.15;
    setSeg(pos,idx++,-dx,y+0.32+off,0,0,y-0.32+off,0);setSeg(pos,idx++,0,y-0.32+off,0,dx,y+0.32+off,0);}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.55+0.45*Math.min(1,A.energy);_setHSL(root.material,p);}};}
function prismViz(p){const n=4,geo=segGeo(n*6),pos=geo.attributes.position.array;          // nested rotating angular diamonds w/ depth
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  return {root,update:(t,dt)=>{let idx=0;for(let i=0;i<n;i++){const R=0.7+i*0.55+vizSpectrum(i,n)*0.6,z=R*0.5;
    setSeg(pos,idx++,0,R,0,R,0,0);setSeg(pos,idx++,R,0,0,0,-R,0);setSeg(pos,idx++,0,-R,0,-R,0,0);setSeg(pos,idx++,-R,0,0,0,R,0);
    setSeg(pos,idx++,0,0,-z,0,R,0);setSeg(pos,idx++,0,0,z,0,-R,0);}
    geo.attributes.position.needsUpdate=true;root.rotation.z+=dt*0.18;root.rotation.x=Math.sin(t*0.4)*0.5;_setHSL(root.material,p);}};}
function techRingsViz(p){const rings=4,segs=48,ticks=16,geo=segGeo(rings*(segs+ticks)),pos=geo.attributes.position.array; // HUD/sci-fi segmented rings
  const root=new THREE.LineSegments(geo,lineMat(p.hue));root.frustumCulled=false;
  const dir=[1,-1,1,-1],arc=[1.0,0.72,1.0,0.55];   // some rings are partial arcs (gaps) for the HUD feel
  return {root,update:(t,dt)=>{let idx=0;
    for(let r=0;r<rings;r++){const m=vizSpectrum(r,rings),rad=0.7+r*0.52+m*0.4,rot=t*dir[r]*(0.3+r*0.1),span=arc[r]*6.28318;
      for(let s=0;s<segs;s++){const a0=rot+s/segs*span;
        if(s%2===0){const a1=rot+(s+1)/segs*span;setSeg(pos,idx++,Math.cos(a0)*rad,Math.sin(a0)*rad,0,Math.cos(a1)*rad,Math.sin(a1)*rad,0);}
        else setSeg(pos,idx++,Math.cos(a0)*rad,Math.sin(a0)*rad,0,Math.cos(a0)*rad,Math.sin(a0)*rad,0);}  // degenerate = gap (dashed)
      for(let k=0;k<ticks;k++){const a=rot+k/ticks*6.28318,r0=rad+0.04,r1=rad+0.04+(0.06+m*0.14);
        setSeg(pos,idx++,Math.cos(a)*r0,Math.sin(a)*r0,0,Math.cos(a)*r1,Math.sin(a)*r1,0);}}
    geo.attributes.position.needsUpdate=true;root.material.opacity=0.5+0.5*Math.min(1,A.energy);_setHSL(root.material,p);}};}

const VFAC=[["Ring Bars",ringBars],["Spectrum Bars",barsBottom],["Waveform",waveform],["Orbit Dots",orbitDots],
  ["Pulse Rings",pulseRings],["Starburst",starburst],["Lissajous",lissajous],["Helix",helix],["Spiral",spiralViz],
  ["Grid Field",gridViz],["Sphere Wire",sphereWire],["Tunnel",tunnelRings],["Ribbon",ribbonViz],["Confetti",confettiViz],
  ["Comets",cometViz],["Hex Pulse",hexPulse],["Vortex",vortexViz],
  ["Lattice",latticeViz],["Constellation",constellationViz],["EQ Wall",eqWallViz],["DNA Helix",dnaViz],
  ["Mirror Wave",mirrorWave],["Starfield",starfieldViz],["Mandala",mandalaViz],["Terrain",terrainViz],
  ["Orbs",orbsViz],["Saturn",saturnViz],
  ["Silk Ribbons",silkViz],["Streamers",streamersViz],["Aurora Bands",auroraViz],
  ["Shards",shardsViz],["Chevrons",chevronViz],["Prisms",prismViz],["Tech Rings",techRingsViz]];
const VHUE=[["Gold",0.11],["Amber",0.07],["Rose",0.93],["Violet",0.76],["Indigo",0.66],["Cyan",0.52],["Aqua",0.46],
  ["Emerald",0.38],["Lime",0.28],["Ice",0.58],["Crimson",0.99],["Magenta",0.86]];
// DECOUPLED like the backdrop stack: pick a visualizer TYPE (one entry per factory),
// and colour comes from a single free wheel (state.vizColor) shared by all active viz —
// instead of 60 near-duplicate presets that only differed by hue.
const VIZ_TYPES=VFAC.map((f,i)=>({id:i,fac:f[1],name:f[0],variant:i}));
// drop any persisted viz id that points past the current factory list (safety after the migrate)
state.viz=state.viz.filter(id=>id>=0&&id<VIZ_TYPES.length);
let vizActive=[]; // [{id, inst, prm}]   prm.hue is mutated live by the wheel / bass-shift
let vizHuePhase=0; // accumulates bass energy → rotating hue when vizBassHue is on
let hueCyclePhase=0; // accumulates time → smooth looping backdrop hue cycle (state.bgHueSpeed)
// Pull FULL hue+sat+light from the picked wheel colour so visualizers honour EXACTLY what
// you choose — not just the hue snapped back to a fixed saturation/lightness (the old bug:
// white→red, and every same-hue pick looked identical). Lightness clamped so pure white/
// black still read as a glow under additive blending.
function vizHSL(){const o={h:0,s:1,l:0.6};new THREE.Color(state.vizColor||"#ffcf6b").getHSL(o);
  return {h:o.h, s:o.s, l:Math.min(0.85,Math.max(0.22,o.l))};}
function vizBaseHue(){return vizHSL().h;}            // kept for the bottom ribbon + bass-hue base
// retint every material on a visualizer (skips per-vertex confetti, which colours itself)
function tintViz(root,h,s,l){const col=new THREE.Color().setHSL(((h%1)+1)%1,s,l);
  root.traverse(o=>{const m=o.material;if(!m)return;(Array.isArray(m)?m:[m]).forEach(mm=>{
    if(mm&&mm.color&&!mm.vertexColors)mm.color.copy(col);});});}
function rebuildViz(){
  vizActive.forEach(v=>{vizGroup.remove(v.inst.root);disposeObj(v.inst.root);});
  vizActive=[];
  const c=vizHSL();
  state.viz.forEach(id=>{const ty=VIZ_TYPES[id];if(!ty)return;
    const prm={hue:c.h,sat:c.s,light:c.l,variant:ty.variant};   // shared, mutable → live recolour
    const inst=ty.fac(prm);vizGroup.add(inst.root);vizActive.push({id,inst,prm});});
  applyVizColor();                                   // paint the exact picked colour on frame 0
}
// push the current wheel colour onto every active visualizer (used on wheel change)
function applyVizColor(){const c=vizHSL();for(const v of vizActive){v.prm.hue=c.h;v.prm.sat=c.s;v.prm.light=c.l;tintViz(v.inst.root,c.h,c.s,c.l);}}
function toggleViz(id){
  const i=state.viz.indexOf(id);
  if(i>=0)state.viz.splice(i,1);
  else{if(state.viz.length>=3){flash("Max 3 visualizers");return;}state.viz.push(id);}
  rebuildViz();save();updateVizPills();
  flash(state.viz.length?"Visualizers · "+state.viz.length+"/3":"Visualizers off");
}
function updateViz(t,dt){
  // "Bass hue": rotate the whole stack's hue, accelerated by bass — a cool live effect.
  if(state.vizBassHue){
    vizHuePhase=(vizHuePhase+dt*(0.03+A.bass*1.25))%1;
    const c=vizHSL(),h=c.h+vizHuePhase;
    for(const v of vizActive){v.prm.hue=h;tintViz(v.inst.root,h,c.s,c.l);}
  }
  // global beat punch — every visualizer pops a touch on the beat — combined with the
  // user's width (X) + height (Y) multipliers so they control the visualizer's spread/reach.
  const s=1+Math.min(0.5,A.beat*0.12+A.energy*0.04);
  const wW=state.vizWidth||1, wH=state.vizHeight||1;
  vizGroup.scale.set(s*wW, s*wH, s*Math.min(wW,wH));
  for(const v of vizActive)v.inst.update(t,dt);
}

/* ================= PARTY MODES ================= */
const MODES=[
 {name:"Speakeasy",shape:"disc",spin:"record",bg:"nebula",exposure:1.0,bloom:{s:0.7,r:0.5,t:0.85},
  mat:{metalness:1,roughness:0.3,clearcoat:0.6,clearcoatRoughness:0.2,emissiveBoost:0.4,env:1.4},
  palette:"gold",orbitCount:3,strobe:false,particle:"spark",colA:0x2a1c08,colB:0x0a0712,colC:0xd9a441},
 {name:"Nebula",shape:"sphere",spin:"wobble",bg:"nebula",exposure:1.0,bloom:{s:1.1,r:0.7,t:0.7},
  mat:{metalness:0.1,roughness:0.4,clearcoat:0.3,emissiveBoost:0.9,env:1.0},
  palette:"cycle",orbitCount:4,strobe:false,particle:"spark",colA:0x20104a,colB:0x04060f,colC:0xb060ff},
 {name:"Strobe",shape:"cube",spin:"turntable",bg:"void",exposure:1.05,bloom:{s:1.0,r:0.5,t:0.8},
  mat:{metalness:0.6,roughness:0.15,clearcoat:0.8,emissiveBoost:0.6,env:1.2},
  palette:"duo",orbitCount:4,strobe:true,particle:"spark",colA:0xff2a6d,colB:0x050507,colC:0x05d9e8},
 {name:"Crystal",shape:"diamond",spin:"tumble",bg:"void",exposure:1.0,bloom:{s:0.9,r:0.6,t:0.75},
  mat:{metalness:0,roughness:0.05,clearcoat:1,transmission:1,ior:2.2,iridescence:0.4,emissiveBoost:0.3,env:1.6},
  palette:"ice",orbitCount:3,strobe:false,particle:"prism",colA:0xbfe9ff,colB:0x060912,colC:0xffffff},
 {name:"Vapor",shape:"cube",spin:"turntable",bg:"grid",exposure:1.05,bloom:{s:0.9,r:0.6,t:0.8},
  mat:{metalness:0.4,roughness:0.2,clearcoat:0.7,emissiveBoost:0.7,env:1.1},
  palette:"duotone",orbitCount:3,strobe:false,particle:"spark",colA:0xff5bd0,colB:0x2a0f4a,colC:0x00eaff},
 {name:"Inferno",shape:"poly",spin:"wobble",bg:"nebula",exposure:1.0,bloom:{s:1.2,r:0.7,t:0.6},
  mat:{metalness:0.3,roughness:0.35,clearcoat:0.4,emissiveBoost:1.3,env:1.0,flat:true},
  palette:"fire",orbitCount:4,strobe:false,particle:"ember",colA:0xff5510,colB:0x1a0400,colC:0xffb030},
 {name:"Aurora",shape:"sphere",spin:"orbit",bg:"aurora",exposure:1.0,bloom:{s:1.0,r:0.7,t:0.7},
  mat:{metalness:0.2,roughness:0.3,clearcoat:0.9,iridescence:0.6,emissiveBoost:0.6,env:1.2},
  palette:"aurora",orbitCount:4,strobe:false,particle:"spark",colA:0x25ff9a,colB:0x041018,colC:0x7a5bff},
 {name:"Gold Rush",shape:"disc",spin:"record",bg:"nebula",exposure:1.0,bloom:{s:0.85,r:0.5,t:0.8},
  mat:{metalness:1,roughness:0.18,clearcoat:0.7,clearcoatRoughness:0.1,emissiveBoost:0.5,env:1.7},
  palette:"gold",orbitCount:3,strobe:false,particle:"spark",colA:0x3a2606,colB:0x0a0712,colC:0xffd56a},
 {name:"Noir",shape:"cube",spin:"wobble",bg:"void",exposure:0.92,bloom:{s:0.4,r:0.4,t:0.9},
  mat:{metalness:0.2,roughness:0.5,clearcoat:0.2,emissiveBoost:0.2,env:0.8},
  palette:"mono",orbitCount:2,strobe:false,particle:"none",colA:0xcfd2d8,colB:0x050507,colC:0xffffff},
 {name:"Rave Prism",shape:"poly",spin:"tumble",bg:"aurora",exposure:1.1,bloom:{s:1.4,r:0.8,t:0.55},
  mat:{metalness:0.4,roughness:0.15,clearcoat:1,iridescence:0.9,emissiveBoost:0.9,env:1.3,flat:true},
  palette:"prism",orbitCount:5,strobe:true,particle:"prism",colA:0xff004c,colB:0x050010,colC:0x00ffd5},
];
MODES.forEach(m=>{m._a=new THREE.Color(m.colA);m._b=new THREE.Color(m.colB);m._c=new THREE.Color(m.colC);});

const _scratch=new THREE.Color();
function colorFor(mp,i,t){
  const p=mp.palette;
  switch(p){
    case"gold":return _scratch.setHSL((0.11+Math.sin(t*0.3+i)*0.015),0.7,0.55);
    case"cycle":return _scratch.setHSL((t*0.05+i*0.13)%1,0.8,0.6);
    case"duo":return i%2?mp._c:mp._a;
    case"duotone":return _scratch.setHSL(i%2?0.5:0.85,1,0.58);
    case"fire":return _scratch.setHSL(0.02+0.05*(0.5+0.5*Math.sin(t*2+i)),1,0.5);
    case"ice":return _scratch.setHSL(0.56+0.04*Math.sin(t+i),0.5,0.72);
    case"aurora":{const h=[0.42,0.5,0.78][i%3];return _scratch.setHSL(h,0.8,0.55);}
    case"prism":return _scratch.setHSL((i/mp.orbitCount+t*0.12)%1,0.95,0.55);
    case"mono":return _scratch.setHSL(0.1,0.04,0.82);
    default:return _scratch.setHSL(0.11,0.6,0.55);
  }
}
function emissiveColor(mp,t,out){
  if(mp.palette==="gold"){const acc=state.queue[state.current];out.setHSL(((acc?acc.accent:45)/360),0.6,0.45);}
  else out.copy(colorFor(mp,0,t));
  return out;
}

/* apply mode / shape / spin / bg */
function setBgMode(name){
  state.bg=name;
  if(name==="image"||name==="video")return; // handled by setUserBg
  scene.background=null; backdrop.visible=true;
  bgUniforms.uMode.value=BGIDX[name]??1;
  const mp=MODES[state.mode];
  bgUniforms.uColA.value.copy(mp._a);bgUniforms.uColB.value.copy(mp._b);bgUniforms.uColC.value.copy(mp._c);
}
function setBg2(name){state.bg2=name;bgUniforms.uMode2.value=BGIDX[name]??0;}
function setBg3(name){state.bg3=name;bgUniforms.uMode3.value=BGIDX[name]??0;}
function setBg4(name){state.bg4=name;bgUniforms.uMode4.value=BGIDX[name]??0;}
const BGS=[["void","Void"],["nebula","Nebula"],["aurora","Aurora"],["grid","Grid"],
  ["starfield","Starfield"],["plasma","Plasma"],["tunnel","Tunnel"],["ribbons","Ribbons"],
  ["quilt","Quilt ∞"],["kaleido","Kaleido"],["lava","Lava"],["rings","Rings"],
  ["spectrum","Spectrum"],["caustics","Caustics"],["honeycomb","Honeycomb"],["waves","Waves"],
  ["galaxy","Galaxy"],["wormhole","Wormhole"],["matrix","Matrix"],["embers","Embers"],
  ["liquid","Liquid"],["synthwave","Synthwave"],["mandala","Mandala"],["smoke","Smoke"],
  ["constellation","Stars+"],["chroma","Chroma"],["vortex","Vortex"],["petals","Petals"],
  ["circuit","Circuit"],["ocean","Ocean"],
  ["aurora2","Aurora II"],["nebula2","Nebula II"],["starflow","Starflow"],["dunes","Dunes"],
  ["bokeh","Bokeh"],["fireflies","Fireflies"],["ribbons2","Ribbons II"],["voronoi","Voronoi"],
  ["lattice","Lattice"],["meteor","Meteors"],["plasma2","Plasma II"],["tunnel2","Tunnel II"],
  ["solar","Solar"],["inkwell","Inkwell"],["prism","Prism"],["spiral2","Spiral"],
  ["bloom","Bloomfield"],["scanlines","Scanlines"],["clouds","Clouds"],["abyss","Abyss"],
  ["slabs","Slabs ◢"],["facets","Low-poly ▲"],["isogrid","Iso Grid ⬡"],["shards","Shards ✦"]];
const BGIDX=Object.fromEntries(BGS.map(([v],i)=>[v,i]));
// ---- 240 backdrops = shader pattern × colour palette, ONE active at a time (cheap: one branch/pixel) ----
// tuple = [name, colA(mid), colB(dark base), colC(accent)]
const PALETTES=[
  ["Gold",0x2a1c08,0x0a0712,0xd9a441],["Violet",0x20104a,0x04060f,0xb060ff],["Ice",0x0a2433,0x060912,0xbfe9ff],
  ["Ember",0x2a0a00,0x120300,0xff7a1a],["Aurora",0x06281c,0x041018,0x39ffb0],["Rose",0x2a0a22,0x100410,0xff6ad5],
  ["Mono",0x1a1a1f,0x050507,0xe8e8f0],["Emerald",0x07240f,0x03100a,0x4dff6a],["Sunset",0x2a0f12,0x140414,0xff8a3a],
  ["Ocean",0x07203a,0x030a14,0x35d2ff],["Magma",0x2a0700,0x140200,0xff3030],["Cyber",0x0a0030,0x05000f,0x00ffd5]];
const BG_PRESETS=[];
for(let i=0;i<240;i++){const pattern=i%BGS.length,pal=(i/BGS.length|0)%PALETTES.length;
  BG_PRESETS.push({id:i,pattern,pal,name:BGS[pattern][1]+" · "+PALETTES[pal][0]});}
// --- Backdrop is now PATTERN (shape) + free COLOUR (wheels), decoupled. ---
function setBgPattern(idx){
  idx=((idx%BGS.length)+BGS.length)%BGS.length;
  state.bgPattern=idx;
  scene.background=null;backdrop.visible=true;
  bgUniforms.uMode.value=idx;
  bgUniforms.uMix.value=0;bgUniforms.uMix2.value=0;bgUniforms.uMix3.value=0;
  state.bg=BGS[idx][0];
}
function applyBgColors(){
  bgUniforms.uColA.value.set(state.bgColA);
  bgUniforms.uColB.value.set(state.bgColB);
  // accent boost brightens the highlight colour without touching the wheel value
  bgUniforms.uColC.value.set(state.bgColC).multiplyScalar(Math.max(0,state.accentBoost||1));
  bgUniforms.uBgInt.value=Math.max(0,state.bgIntensity||1);
}
function setBgColor(which,hex){ state["bgCol"+which]=hex; applyBgColors(); save(); }
function syncColorInputs(){const a=$("#colA"),b=$("#colB"),c=$("#colC");
  if(a)a.value=state.bgColA;if(b)b.value=state.bgColB;if(c)c.value=state.bgColC;}
function applyPalette(pal){ // pal=[name,a,b,c] from PALETTES
  state.bgColA="#"+pal[1].toString(16).padStart(6,"0");
  state.bgColB="#"+pal[2].toString(16).padStart(6,"0");
  state.bgColC="#"+pal[3].toString(16).padStart(6,"0");
  applyBgColors();syncColorInputs();save();
  if($("#bgSearch"))buildBgPicker($("#bgSearch").value); // refresh swatch tint
}
function migrateBg(){ if(needBgMigrate){ // convert an old palette×pattern bgPreset into pattern + colours
    const idx=(((state.bgPreset|0)%BG_PRESETS.length)+BG_PRESETS.length)%BG_PRESETS.length;
    const pr=BG_PRESETS[idx],pal=PALETTES[pr.pal];
    state.bgPattern=pr.pattern;
    state.bgColA="#"+pal[1].toString(16).padStart(6,"0");
    state.bgColB="#"+pal[2].toString(16).padStart(6,"0");
    state.bgColC="#"+pal[3].toString(16).padStart(6,"0");
    needBgMigrate=false; } }
const QUALITIES=[["hq","High"],["balanced","Balanced"],["perf","Performance"]];
function applyQuality(){ renderer.setPixelRatio(qualityPR()); onResize(); }
function mkSetMix(key,uni,slId,valId){return v=>{const x=Math.max(0,Math.min(1,Math.round(v*100)/100));
  state[key]=x;bgUniforms[uni].value=x;
  const l=$(valId);if(l)l.textContent=Math.round(x*100)+"%";
  const sl=$(slId);if(sl)sl.value=x;save();};}
const setMix=mkSetMix("mix","uMix","#mix","#mixVal");
const setMix2=mkSetMix("mix2","uMix2","#mix2","#mix2Val");
const setMix3=mkSetMix("mix3","uMix3","#mix3","#mix3Val");
let _mediaVid=null; // keep a handle so we can stop/replace a piped-in video
function _setMediaTex(tex,aspect){
  bgUniforms.uMedia.value=tex;
  bgUniforms.uMediaAspect.value=aspect||1.777;
  bgUniforms.uMediaOn.value=1;
  scene.background=null; backdrop.visible=true; // media now drawn by the shader (hue+flare)
}
function _stopMediaVid(){ if(_mediaVid){try{_mediaVid.pause();}catch(e){} _mediaVid.src=""; _mediaVid=null; } }
function setUserBg(src,type){
  _stopMediaVid();
  if(type==="image"){
    texLoader.load(src,tx=>{tx.colorSpace=SRGB;tx.anisotropy=MAXANISO;
      const a=(tx.image&&tx.image.width)?tx.image.width/tx.image.height:1.777;
      _setMediaTex(tx,a);},undefined,()=>flash("Could not load image"));
  }else{
    const v=document.createElement("video");
    v.src=src;v.loop=true;v.muted=true;v.playsInline=true;v.crossOrigin="anonymous";
    _mediaVid=v;
    const vt=new THREE.VideoTexture(v);vt.colorSpace=SRGB;
    v.addEventListener("loadedmetadata",()=>{
      _setMediaTex(vt,(v.videoWidth||16)/(v.videoHeight||9));},{once:true});
    v.play().catch(()=>{});
    _setMediaTex(vt,1.777);
  }
  state.bg=type; state.bgMedia=src; state.bgMediaType=type; save(); updatePills(); flash("Backdrop set · hue+flare live");
}
function clearMediaBg(){
  _stopMediaVid();
  bgUniforms.uMediaOn.value=0; bgUniforms.uMedia.value=null;
  state.bgMedia=null; state.bgMediaType=null;
  setBgPattern(state.bgPattern); applyBgColors(); save(); updatePills(); flash("Backdrop cleared");
}
function applyMode(i){
  state.mode=((i%MODES.length)+MODES.length)%MODES.length;const mp=MODES[state.mode];
  state.shape=mp.shape;state.spin=mp.spin;
  renderer.toneMappingExposure=Math.min(1.0,mp.exposure);
  bloom.radius=mp.bloom.r;bloom.threshold=Math.max(0.82,mp.bloom.t);
  buildLights(mp); buildCenter(); setBgMode(mp.bg);
  updatePills(); updateNowPlaying(); save(); flash("Party mode · "+mp.name);
}

/* ================= RENDER LOOP ================= */
let last=performance.now();
const _em=new THREE.Color();
// A10 — always-on bottom spectrum ribbon (2D canvas overlay, fed by vizSpectrum)
const ribbonCv=$("#ribbon"),ribbonCtx=ribbonCv?ribbonCv.getContext("2d"):null;
function sizeRibbon(){if(!ribbonCv)return;ribbonCv.width=Math.max(1,window.innerWidth);ribbonCv.height=46;}
function drawRibbon(){if(!ribbonCtx)return;const W=ribbonCv.width,H=ribbonCv.height,n=64;
  ribbonCtx.clearRect(0,0,W,H);const bw=W/n,baseH=vizBaseHue();
  for(let i=0;i<n;i++){const m=vizSpectrum(i,n),h=Math.max(1,m*H*0.92);
    const col=vHSL(baseH+i/n*0.12+(state.vizBassHue?vizHuePhase:0),0.85,0.55+0.1*m);
    ribbonCtx.fillStyle="#"+col.getHexString();
    ribbonCtx.fillRect(i*bw+0.5,H-h,Math.max(1,bw-1.5),h);}}
function render(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now; requestAnimationFrame(render);
  const time=now/1000, playing=(isPlaying&&started)||listenMode, mp=MODES[state.mode], cfg=state.cfg;

  let raw;
  if(audioReady&&listenMode){raw=analyseReal();}                       // ambient: external audio drives it
  else if(audioReady&&mode==="real"&&playing){raw=analyseReal();if(raw.bass+raw.mid+raw.high<0.001)raw=analyseSim(dt,true);}
  else raw=analyseSim(dt,playing);
  const k=1-Math.pow(0.001,dt);
  // ---- auto-gain (AGC) + manual sensitivity ----
  let g=state.sensitivity;
  if(state.autoGain&&(listenMode||(mode==="real"&&playing))){
    const Ld=raw.bass*0.5+raw.mid*0.3+raw.high*0.2;
    if(Ld>A.peak)A.peak=Ld; else A.peak=lerp(A.peak,Ld,1-Math.pow(0.5,dt)); // slow decay
    const want=Math.max(0.5,Math.min(3,0.42/(A.peak+0.05)));
    A.agc=lerp(A.agc,want,k*0.5);
    g*=A.agc;
  }
  raw.bass=Math.min(2.2,raw.bass*g);raw.mid=Math.min(2.2,raw.mid*g);raw.high=Math.min(2.2,raw.high*g);
  if(meterLvl)meterLvl.style.width=Math.min(100,A.energy*100).toFixed(0)+"%";
  const atk=(c,t,up,dn)=>lerp(c,t,t>c?up:dn); // fast attack, slow release
  A.bass=atk(A.bass,raw.bass,k*7,k*3.0);A.mid=atk(A.mid,raw.mid,k*7,k*3.4);A.high=atk(A.high,raw.high,k*8,k*4.2);
  A.energy=A.bass*0.55+A.mid*0.3+A.high*0.15;
  A.slow=lerp(A.slow,A.energy,k*0.35);
  A.warmth=raw.bass>A.warmth?lerp(A.warmth,A.energy,k*4):lerp(A.warmth,A.energy,k*0.6);
  A.beatAvg=lerp(A.beatAvg,A.bass,k*1.2);
  let beatHit=false;
  if(playing&&A.bass>A.beatAvg*1.32&&A.bass>0.22&&now-A.lastBeat>180){A.lastBeat=now;A.beat=1;beatHit=true;}
  A.beat=lerp(A.beat,0,k*2.2);
  // A1 — expose live beat to CSS so the UI can pulse with the kick
  if(beatPulseEl)beatPulseEl.style.setProperty("--beat",A.beat.toFixed(3));

  // gated dynamics: respond to sound ABOVE a noise floor so quiet passages go dark
  const NF=0.08;
  const gB=Math.max(0,A.bass-NF), gM=Math.max(0,A.mid-NF), gH=Math.max(0,A.high-NF);
  const drive=gB*0.55+gM*0.3+gH*0.15;

  // spin
  const spd=(0.18+A.mid*1.6+A.beat*1.2)*dt*cfg.spin;
  if(state.spin==="record")center.rotation.z-=spd;
  else if(state.spin==="turntable")center.rotation.y+=spd;
  else if(state.spin==="tumble"){center.rotation.y+=spd;center.rotation.x+=spd*0.6;}
  else if(state.spin==="wobble"){center.rotation.y+=spd*0.7;center.rotation.x=Math.sin(time*0.6)*0.35;center.position.y=0;}
  else if(state.spin==="orbit"){center.rotation.y+=spd;center.position.y=Math.sin(time*1.2)*0.12;}
  else if(state.spin==="beatsnap"){if(beatHit)snapTarget+=Math.PI/2;center.rotation.y=lerp(center.rotation.y,snapTarget,Math.min(1,dt*9));center.position.y=Math.sin(time*0.9)*0.05+gB*0.10;} // D28
  // D15 — gentle bass-driven float bob (only when the spin mode isn't already driving Y)
  if(state.spin==="record"||state.spin==="turntable"||state.spin==="tumble")
    center.position.y=Math.sin(time*0.9)*0.05+gB*0.10;
  // C11 — emit a shock-ring on the kick, tinted to the playing track's accent
  if(beatHit&&playing){const t=state.queue[state.current];spawnBeatRing(((t&&t.accent)||0)/360,A.beat+A.energy*0.4);}
  updateBeatRings(dt);
  // breathe (× user art-size)
  const s=(1+gB*0.13)*cfg.artSize; centerMesh&&centerMesh.scale.set(s,(state.shape==="diamond"?1.35:1)*s,s);
  // corner accents punch a touch on the beat (relative to centerMesh's breathe)
  if(borderObj)borderObj.scale.setScalar(1+Math.min(0.16,A.beat*0.12+A.energy*0.04));

  // reactive intensity, CLAMPED so loud passages glow instead of blowing out to white
  const bHot=Math.min(1,gB), mHot=Math.min(1,gM), hHot=Math.min(1,gH);
  const react=Math.min(1,drive);

  // material emissive + reflections (× user glow / reflect tweaks)
  if(artMat){
    artMat.envMapIntensity=(mp.mat.env||1.0)*ENV*cfg.reflect*(state.matReflect==null?1:state.matReflect);
    if(state.shape==="relief"&&state.reliefSolid){ // solid logo glows its OWN chosen colour, gentle pulse
      artMat.emissive.set(state.centerColor||"#ffffff");
      artMat.emissiveIntensity=(0.08+react*0.22)*cfg.glow;
    }else if(artMat.emissiveMap){ // art present: self-lit in TRUE colour, gentle music pulse
      artMat.emissive.setRGB(1,1,1);
      artMat.emissiveIntensity=Math.min(1.6,(0.32+react*0.5)*cfg.glow)*(1-(+state.matTransparency||0)*0.7);
    }else{
      artMat.emissive.copy(emissiveColor(mp,time,_em));
      artMat.emissiveIntensity=Math.min(1.8,mp.mat.emissiveBoost*(0.06+react*0.6)*cfg.glow);
    }
  }

  // lights — modest base, gentle pulse (× user light power)
  if(L.key){
    L.key.color.copy(colorFor(mp,0,time));L.key.intensity=(1.8+bHot*2.6)*cfg.lights;
    L.key.position.set(Math.cos(time*0.3)*3.2,2.4,Math.sin(time*0.3)*3.2+2);
    L.rim.color.copy(colorFor(mp,1,time));L.rim.intensity=(1.0+mHot*2.0)*cfg.lights;
    const bands=[bHot,mHot,hHot];
    L.orbits.forEach((o,i)=>{const ang=time*(0.5+i*0.15)+i*2.39,rad=2.8;
      o.light.position.set(Math.cos(ang)*rad,Math.sin(time*0.8+i)*1.4,Math.sin(ang)*rad);
      o.light.color.copy(colorFor(mp,i,time));
      let inten=0.35+bands[o.band]*1.7;
      if(mp.strobe)inten*= (A.beat>0.35?1.0:0.15);
      o.light.intensity=inten*cfg.lights;});
  }

  // particles
  if(beatHit&&mp.particle!=="none"&&A.high>0.10){
    const col=mp.particle==="prism"?new THREE.Color().setHSL(Math.random(),0.9,0.6):
      (mp.particle==="ember"?new THREE.Color().setHSL(0.04+Math.random()*0.05,1,0.55):colorFor(mp,0,time).clone());
    const n=(mp.particle==="spark"&&state.mode===7)?8:4; // gold rush extra sparkle
    const cnt=Math.round((n+A.high*8)*cfg.particles);
    for(let j=0;j<cnt;j++)spawnParticle(col,mp.particle);
  }
  for(let i=0;i<MAXP;i++){ if(pLife[i]<=0)continue;
    pPos[i*3]+=pVel[i*3]*dt;pPos[i*3+1]+=pVel[i*3+1]*dt;pPos[i*3+2]+=pVel[i*3+2]*dt;
    pVel[i*3+1]-=(mp.particle==="ember"?-0.1:0.6)*dt; pLife[i]-=dt*0.6; if(pLife[i]<0)pLife[i]=0; }
  pGeo.attributes.position.needsUpdate=true;pGeo.attributes.aLife.needsUpdate=true;
  pGeo.attributes.aColor.needsUpdate=true;pGeo.attributes.aSize.needsUpdate=true;

  // record-swap flip
  if(swap.active){swap.t+=dt/0.6; if(swap.t>=1){swap.active=false;center.scale.x=1;}
    else{const f=Math.abs(Math.cos(swap.t*Math.PI));center.scale.x=0.15+0.85*f;}}

  // backdrop + bloom (base hard-cap × user bloom tweak), ambient × user fill
  bgUniforms.uTime.value=time; bgUniforms.uEnergy.value=Math.min(1,A.energy*0.85);
  // make the backdrop react: gated bass = a sustained lift, beat = a soft pulse. Both SMOOTHED
  // (slower lerps, less amplification) so the backdrop breathes consistently instead of strobing.
  bgUniforms.uBass.value=lerp(bgUniforms.uBass.value, Math.min(1,gB*1.1), k*1.8);
  bgUniforms.uBeat.value=lerp(bgUniforms.uBeat.value, A.beat, k*6.0);
  bgUniforms.uReact.value=(state.bgReact==null?0.6:state.bgReact);   // user "Backdrop pulse" amount
  if((state.bgHueSpeed||0)>0){ // smooth looping backdrop hue cycle (speed = state.bgHueSpeed, 0=off)
    hueCyclePhase=(hueCyclePhase+dt*state.bgHueSpeed*0.8)%6.28318530718; bgUniforms.uHueCycle.value=hueCyclePhase; }
  // Trippy FX uniforms (B1/B3/B4) — smoothed so toggles don't snap
  bgUniforms.uKaleido.value=state.fxKaleido||0;
  bgUniforms.uWarp.value=lerp(bgUniforms.uWarp.value, state.fxWarp?(0.25+A.bass*0.9):0, k*2.0);
  bgUniforms.uPulse.value=lerp(bgUniforms.uPulse.value, state.fxZoom?Math.min(0.5,A.beat*0.42+A.energy*0.06):0, k*4.0);
  bloom.strength=Math.min(1.25, (Math.min(0.9, mp.bloom.s*0.4 + react*0.34 + A.beat*0.1))*cfg.bloom);
  ambient.intensity=(0.14+react*0.12)*cfg.ambient;
  renderer.toneMappingExposure=Math.min(1.6,Math.min(1.0,mp.exposure)*cfg.exposure);

  // foreground visualizers (up to 3 layered)
  if(vizActive.length)updateViz(time,dt);

  // camera drift (× user drift)
  camera.position.x=Math.sin(time*0.13)*0.25*cfg.drift; camera.position.y=Math.cos(time*0.17)*0.18*cfg.drift;
  camera.lookAt(0,0,0);

  composer.render();

  if(activeEl.duration){const f=activeEl.currentTime/activeEl.duration;
    $("#seekFill").style.width=(f*100)+"%";$("#seekKnob").style.left=(f*100)+"%";
    $("#time").textContent=fmt(activeEl.currentTime);$("#dur").textContent=fmt(activeEl.duration);}
  drawRibbon(); // A10
}
function onResize(){const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setSize(w,h,false);composer.setSize(w,h);bloom.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  bgUniforms.uRes.value.set(Math.max(1,w*renderer.getPixelRatio()),Math.max(1,h*renderer.getPixelRatio()));
  sizeRibbon();}
window.addEventListener("resize",onResize);

/* ================= CONTROLS UI ================= */
const SHAPES=[["disc","Disc"],["card","Card"],["sphere","Sphere"],["cube","Cube"],["diamond","Diamond"],["poly","Poly"],["ufo","UFO"],["relief","Relief"]];
const SPINS=[["record","Record"],["turntable","Turntable"],["tumble","Tumble"],["wobble","Wobble"],["orbit","Orbit"],["beatsnap","Beat-snap"]];
let snapTarget=0;
function buildPills(){
  const mP=$("#modePills");mP.innerHTML="";
  MODES.forEach((m,i)=>{const p=document.createElement("div");p.className="pill mode";p.textContent=(i+1)%10;
    p.title=m.name;p.dataset.mode=i;p.addEventListener("click",()=>applyMode(i));mP.appendChild(p);});
  const fill=(el,arr,key,fn)=>{el.innerHTML="";arr.forEach(([v,label])=>{const p=document.createElement("div");
    p.className="pill";p.textContent=label;p.dataset[key]=v;p.addEventListener("click",()=>fn(v));el.appendChild(p);});};
  fill($("#shapePills"),SHAPES,"shape",v=>{state.shape=v;buildCenter();save();updatePills();flash("Shape · "+v);});
  fill($("#spinPills"),SPINS,"spin",v=>{state.spin=v;center.rotation.set(0,0,0);center.position.y=0;save();updatePills();flash("Spin · "+v);});
  buildBgPicker();buildVizPicker();buildBorderPicker();buildPalettePicker();buildQualityPicker();buildVibePicker();wireFX();
  // colour wheels → live backdrop colours
  const ca=$("#colA"),cb=$("#colB"),cc=$("#colC");
  if(ca)ca.addEventListener("input",()=>{setBgColor("A",ca.value);buildBgPicker($("#bgSearch")?$("#bgSearch").value:"");});
  if(cb)cb.addEventListener("input",()=>setBgColor("B",cb.value));
  if(cc)cc.addEventListener("input",()=>{setBgColor("C",cc.value);buildBgPicker($("#bgSearch")?$("#bgSearch").value:"");});
  syncColorInputs();
  const bi=$("#bgInt"),biV=$("#bgIntVal");
  if(bi){bi.value=state.bgIntensity;if(biV)biV.textContent=Math.round(state.bgIntensity*100)+"%";
    bi.addEventListener("input",()=>{state.bgIntensity=+bi.value;if(biV)biV.textContent=Math.round(state.bgIntensity*100)+"%";applyBgColors();save();});}
  const br=$("#bgReact"),brV=$("#bgReactVal");
  if(br){const v=state.bgReact==null?0.6:state.bgReact; br.value=v;if(brV)brV.textContent=Math.round(v*100)+"%";
    br.addEventListener("input",()=>{state.bgReact=+br.value;if(brV)brV.textContent=Math.round(state.bgReact*100)+"%";save();});}
  const hs=$("#bgHueSpeed"),hsV=$("#bgHueSpeedVal");
  const hsLabel=v=>v<=0?"off":Math.round(6.28318/(v*0.8))+"s/loop";   // seconds per full colour loop
  if(hs){const v=state.bgHueSpeed||0; hs.value=v;if(hsV)hsV.textContent=hsLabel(v);
    hs.addEventListener("input",()=>{state.bgHueSpeed=+hs.value;if(hsV)hsV.textContent=hsLabel(state.bgHueSpeed);save();});}
  const ab=$("#accentB"),abV=$("#accentVal");
  if(ab){ab.value=state.accentBoost;if(abV)abV.textContent=Math.round(state.accentBoost*100)+"%";
    ab.addEventListener("input",()=>{state.accentBoost=+ab.value;if(abV)abV.textContent=Math.round(state.accentBoost*100)+"%";applyBgColors();save();});}
  // hue-shift slider (degrees) — recolours a piped-in image/video backdrop
  const hu=$("#bgHue"),huV=$("#bgHueVal");
  if(hu){hu.value=state.bgHue||0;if(huV)huV.textContent=Math.round(state.bgHue||0)+"°";
    hu.addEventListener("input",()=>{state.bgHue=+hu.value;if(huV)huV.textContent=Math.round(state.bgHue)+"°";
      bgUniforms.uHue.value=state.bgHue*Math.PI/180;save();});}
  // pipe-in: image or video URL → shader backdrop
  const pu=$("#bgPipeUrl"),pb=$("#bgPipeBtn");
  const pipeIn=()=>{const u=(pu&&pu.value||"").trim();if(!u){flash("Paste an image or video URL");return;}
    const type=/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(u)?"video":"image";setUserBg(u,type);updateBgPills();};
  if(pb)pb.addEventListener("click",pipeIn);
  if(pu)pu.addEventListener("keydown",e=>{if(e.key==="Enter")pipeIn();});
  // ---- visualizer colour wheel + bass-hue toggle + quick hue pills ----
  const vc=$("#vizColor");
  if(vc){vc.value=state.vizColor||"#ffcf6b";
    vc.addEventListener("input",()=>{state.vizColor=vc.value;applyVizColor();buildVizPicker($("#vizSearch")?$("#vizSearch").value:"");save();});}
  // ---- visualizer height (Y reach) + width (X spread) sliders ----
  const vhS=$("#vizHeight"),vhV=$("#vizHeightVal");
  if(vhS){vhS.value=state.vizHeight!=null?state.vizHeight:1;
    if(vhV)vhV.textContent=Math.round((state.vizHeight||1)*100)+"%";
    vhS.addEventListener("input",()=>{state.vizHeight=parseFloat(vhS.value)||1;
      if(vhV)vhV.textContent=Math.round(state.vizHeight*100)+"%";save();});}
  const vwS=$("#vizWidth"),vwV=$("#vizWidthVal");
  if(vwS){vwS.value=state.vizWidth!=null?state.vizWidth:1;
    if(vwV)vwV.textContent=Math.round((state.vizWidth||1)*100)+"%";
    vwS.addEventListener("input",()=>{state.vizWidth=parseFloat(vwS.value)||1;
      if(vwV)vwV.textContent=Math.round(state.vizWidth*100)+"%";save();});}
  const vb=$("#vizBassHue");
  if(vb){vb.classList.toggle("on",!!state.vizBassHue);
    vb.addEventListener("click",()=>{state.vizBassHue=!state.vizBassHue;vb.classList.toggle("on",state.vizBassHue);
      if(!state.vizBassHue)applyVizColor(); // settle back to the wheel colour
      save();flash("Bass hue-shift "+(state.vizBassHue?"on":"off"));});}
  const vh=$("#vizHuePills");
  if(vh){vh.innerHTML="";VHUE.forEach(([name,hue])=>{const hex="#"+vHSL(hue,0.85,0.6).getHexString();
    const p=document.createElement("div");p.className="pill";
    p.innerHTML='<span class="sw" style="color:'+hex+'"></span>'+name;
    p.addEventListener("click",()=>{state.vizColor=hex;if(vc)vc.value=hex;applyVizColor();
      buildVizPicker($("#vizSearch")?$("#vizSearch").value:"");save();flash("Viz colour · "+name);});
    vh.appendChild(p);});}
  // ---- border colour wheel (shared by all border TYPES) ----
  const bc=$("#borderColor");
  if(bc){bc.value=state.borderColor||"#ffcf6b";
    bc.addEventListener("input",()=>{state.borderColor=bc.value;buildBorder();buildBorderPicker($("#borderSearch")?$("#borderSearch").value:"");save();});}
  // ---- per-face frame picker + colour wheel ----
  buildFramePicker();
  const fc=$("#frameColor");
  if(fc){fc.value=state.faceFrameColor||"#ffcf6b";
    fc.addEventListener("input",()=>{state.faceFrameColor=fc.value;refreshFaceFrame();buildFramePicker($("#frameSearch")?$("#frameSearch").value:"");save();});}
  // ---- centerpiece material sliders (reflectiveness / transparency / album-art bump) ----
  const mrS=$("#matReflect"),mrV=$("#matReflectVal");
  if(mrS){mrS.value=state.matReflect!=null?state.matReflect:1;
    if(mrV)mrV.textContent=Math.round((state.matReflect==null?1:state.matReflect)*100)+"%";
    mrS.addEventListener("input",()=>{state.matReflect=parseFloat(mrS.value);if(isNaN(state.matReflect))state.matReflect=1;
      if(mrV)mrV.textContent=Math.round(state.matReflect*100)+"%";applyMatOverrides();save();});}
  const mtS=$("#matTransparency"),mtV=$("#matTransparencyVal");
  if(mtS){mtS.value=state.matTransparency!=null?state.matTransparency:0;
    if(mtV)mtV.textContent=Math.round((state.matTransparency||0)*100)+"%";
    mtS.addEventListener("input",()=>{state.matTransparency=parseFloat(mtS.value)||0;
      // transparency is baked into the texture alpha → rebuild it (refreshFaceFrame → applyTex → applyMatOverrides)
      if(mtV)mtV.textContent=Math.round(state.matTransparency*100)+"%";refreshFaceFrame();save();});}
  const mbS=$("#matBump"),mbV=$("#matBumpVal");
  if(mbS){mbS.value=state.matBump!=null?state.matBump:0;
    if(mbV)mbV.textContent=Math.round((state.matBump||0)*100)+"%";
    mbS.addEventListener("input",()=>{state.matBump=parseFloat(mbS.value)||0;
      if(mbV)mbV.textContent=Math.round(state.matBump*100)+"%";applyMatOverrides();save();});}
  // ---- face-frame opacity (keep the frame solid while the face goes glass → "enclosed") ----
  const foS=$("#frameOpacity"),foV=$("#frameOpacityVal");
  if(foS){const v=state.faceFrameOpacity==null?1:state.faceFrameOpacity; foS.value=v;
    if(foV)foV.textContent=Math.round(v*100)+"%";
    foS.addEventListener("input",()=>{state.faceFrameOpacity=parseFloat(foS.value);if(isNaN(state.faceFrameOpacity))state.faceFrameOpacity=1;
      if(foV)foV.textContent=Math.round(state.faceFrameOpacity*100)+"%";refreshFaceFrame();save();});}
}
function buildBgPicker(filter){
  const host=$("#bgPresetPills");if(!host)return;host.innerHTML="";
  const f=(filter||"").trim().toLowerCase();
  BGS.forEach((b,i)=>{
    if(f&&!b[1].toLowerCase().includes(f))return;
    const p=document.createElement("div");p.className="pill";p.dataset.bgp=i;
    p.innerHTML='<span class="sw" style="color:'+state.bgColC+'"></span>'+b[1];
    p.classList.toggle("on",i===state.bgPattern);
    p.addEventListener("click",()=>{setBgPattern(i);save();updateBgPills();updatePills();flash("Backdrop · "+b[1]);});
    host.appendChild(p);});
}
function updateBgPills(){document.querySelectorAll("#bgPresetPills .pill").forEach(p=>p.classList.toggle("on",+p.dataset.bgp===state.bgPattern));}
function buildPalettePicker(){
  const host=$("#palettePills");if(!host)return;host.innerHTML="";
  PALETTES.forEach(pal=>{
    const hex="#"+pal[3].toString(16).padStart(6,"0");
    const p=document.createElement("div");p.className="pill";
    p.innerHTML='<span class="sw" style="color:'+hex+'"></span>'+pal[0];
    p.addEventListener("click",()=>{applyPalette(pal);flash("Palette · "+pal[0]);});
    host.appendChild(p);});
}
function buildQualityPicker(){
  const host=$("#qualityPills");if(!host)return;host.innerHTML="";
  QUALITIES.forEach(([v,label])=>{const p=document.createElement("div");p.className="pill";p.textContent=label;p.dataset.q=v;
    p.addEventListener("click",()=>{state.quality=v;applyQuality();save();updatePills();flash("Quality · "+label);});
    host.appendChild(p);});
}
/* ---- R2: Trippy FX toggles (B1/B3/B4) ---- */
const KAL_STEPS=[0,4,6,8];
function updateFXPills(){
  const kp=$("#fxKaleido");if(kp)kp.textContent="Kaleidoscope: "+(state.fxKaleido?state.fxKaleido+"-fold":"Off");
  const wp=$("#fxWarp");if(wp)wp.classList.toggle("on",!!state.fxWarp);
  const zp=$("#fxZoom");if(zp)zp.classList.toggle("on",!!state.fxZoom);
  if($("#fxKaleido"))$("#fxKaleido").classList.toggle("on",!!state.fxKaleido);
}
function wireFX(){
  const kp=$("#fxKaleido");if(kp)kp.addEventListener("click",()=>{
    const i=(KAL_STEPS.indexOf(state.fxKaleido)+1)%KAL_STEPS.length;state.fxKaleido=KAL_STEPS[i];
    save();updateFXPills();flash("Kaleidoscope "+(state.fxKaleido?state.fxKaleido+"-fold":"off"));});
  const wp=$("#fxWarp");if(wp)wp.addEventListener("click",()=>{state.fxWarp=!state.fxWarp;save();updateFXPills();flash("Bass warp "+(state.fxWarp?"on":"off"));});
  const zp=$("#fxZoom");if(zp)zp.addEventListener("click",()=>{state.fxZoom=!state.fxZoom;save();updateFXPills();flash("Beat zoom "+(state.fxZoom?"on":"off"));});
  updateFXPills();
}
/* ---- R2: Vibe presets (A13) — one tap sets a whole coordinated look ---- */
const VIBES=[
  ["Speakeasy",{mode:0,shape:"disc",spin:"record",border:1,borderColor:"#ffcf6b",bgPattern:1,fxKaleido:0,fxWarp:false,fxZoom:false,vizColor:"#ffcf6b",viz:[2]}],
  ["Nebula Drift",{mode:1,shape:"sphere",spin:"turntable",border:2,borderColor:"#9fd8ff",bgPattern:1,fxKaleido:0,fxWarp:true,fxZoom:false,vizColor:"#9b6bff",viz:[4,8]}],
  ["Kaleido Rave",{mode:9,shape:"diamond",spin:"beatsnap",border:4,borderColor:"#ff5cf0",bgPattern:6,fxKaleido:6,fxWarp:true,fxZoom:true,vizColor:"#ff5c93",viz:[5,16]}],
  ["Vapor",{mode:4,shape:"cube",spin:"tumble",border:1,borderColor:"#ff6bbf",bgPattern:3,fxKaleido:0,fxWarp:false,fxZoom:true,vizColor:"#7be0ff",viz:[2,15]}],
  ["Inferno",{mode:5,shape:"poly",spin:"tumble",border:3,borderColor:"#ffb24d",bgPattern:7,fxKaleido:0,fxWarp:true,fxZoom:true,vizColor:"#ff8a3a",viz:[14,5]}],
  ["Noir",{mode:8,shape:"card",spin:"turntable",border:2,borderColor:"#fff4d8",bgPattern:0,fxKaleido:0,fxWarp:false,fxZoom:false,vizColor:"#eaf2ff",viz:[2]}],
  ["Crystal Cave",{mode:3,shape:"diamond",spin:"wobble",border:4,borderColor:"#66e0ff",bgPattern:4,fxKaleido:8,fxWarp:false,fxZoom:false,vizColor:"#7be0ff",viz:[10,8]}],
  ["Gold Rush",{mode:7,shape:"disc",spin:"record",border:8,borderColor:"#ffcf6b",bgPattern:1,fxKaleido:0,fxWarp:false,fxZoom:true,vizColor:"#ffcf6b",viz:[0,5]}],
  ["NetHunter",{mode:3,shape:"cube",spin:"tumble",border:3,borderColor:"#19e6ff",bgPattern:50,bgColA:"#0e4a66",bgColB:"#02060f",bgColC:"#19e6ff",faceFrame:25,faceFrameColor:"#19e6ff",glass:0.35,fxKaleido:0,fxWarp:false,fxZoom:false,vizColor:"#19e6ff",viz:[33,31]}]];
function applyVibe(v){
  if(v.mode!=null)applyMode(v.mode);                         // sets mode look (may set shape/spin defaults)
  if(v.shape){state.shape=v.shape;}
  if(v.spin){state.spin=v.spin;center.rotation.set(0,0,0);center.position.y=0;snapTarget=0;}
  buildCenter();                                             // rebuild for shape/border
  if(v.border!=null&&v.border>=0&&v.border<BORDERS.length){state.border=v.border;
    if(v.borderColor){state.borderColor=v.borderColor;const bc=$("#borderColor");if(bc)bc.value=v.borderColor;}
    buildBorder();}
  if(v.bgPattern!=null){setBgPattern(v.bgPattern);}
  if(v.bgColA){state.bgColA=v.bgColA;if(v.bgColB)state.bgColB=v.bgColB;if(v.bgColC)state.bgColC=v.bgColC;applyBgColors();syncColorInputs();}
  if(v.faceFrame!=null){state.faceFrame=v.faceFrame;if(v.faceFrameColor){state.faceFrameColor=v.faceFrameColor;const fc=$("#frameColor");if(fc)fc.value=v.faceFrameColor;}}
  // material sliders: a vibe RESETS the ones it doesn't specify to defaults (glass 0 / reflect 1 / bump 0)
  // so a previous vibe's glass/bump never drags into this one.
  {const g=v.glass!=null?v.glass:0; state.matTransparency=g;
   const mt=$("#matTransparency");if(mt)mt.value=g; const mtv=$("#matTransparencyVal");if(mtv)mtv.textContent=Math.round(g*100)+"%";}
  {const rf=v.reflect!=null?v.reflect:1; state.matReflect=rf;
   const m=$("#matReflect");if(m)m.value=rf; const mv=$("#matReflectVal");if(mv)mv.textContent=Math.round(rf*100)+"%";}
  {const bm=v.bump!=null?v.bump:0; state.matBump=bm;
   const m=$("#matBump");if(m)m.value=bm; const mv=$("#matBumpVal");if(mv)mv.textContent=Math.round(bm*100)+"%";}
  refreshFaceFrame(); applyMatOverrides();   // frame/glass live in the texture → recomposite; reflect/bump on the material
  if(v.fxKaleido!=null)state.fxKaleido=v.fxKaleido;
  if(v.fxWarp!=null)state.fxWarp=v.fxWarp;
  if(v.fxZoom!=null)state.fxZoom=v.fxZoom;
  if(v.vizColor){state.vizColor=v.vizColor;const vc=$("#vizColor");if(vc)vc.value=v.vizColor;}
  if(Array.isArray(v.viz)){state.viz=v.viz.filter(id=>id>=0&&id<VIZ_TYPES.length).slice(0,3);rebuildViz();}
  applyVizColor&&applyVizColor();
  save();updatePills();updateBgPills&&updateBgPills();updateVizPills&&updateVizPills();
  buildBorderPicker&&buildBorderPicker();updateFXPills();updateFramePills&&updateFramePills();
}
function buildVibePicker(){
  const host=$("#vibePills");if(!host)return;host.innerHTML="";
  VIBES.forEach(([name,v])=>{const p=document.createElement("div");p.className="pill";p.textContent=name;
    p.addEventListener("click",()=>{applyVibe(v);flash("Vibe · "+name);});host.appendChild(p);});
}
// ---- Surprise mode: a brand-new RANDOM loadout (shape/corners/frame/bg/viz/colours) every track ----
const _rIdx=n=>Math.random()*n|0;
const _rHex=()=>"#"+("000000"+(Math.random()*0xffffff|0).toString(16)).slice(-6);
function _rViz(){const k=1+_rIdx(3),ids=[];let g=0;while(ids.length<k&&g++<40){const id=_rIdx(VIZ_TYPES.length);if(!ids.includes(id))ids.push(id);}return ids;}
function randomLook(){
  // build a random "vibe" and reuse applyVibe for mode/shape/spin/border/bg-pattern/fx/viz
  applyVibe({mode:_rIdx(MODES.length),shape:SHAPES[_rIdx(SHAPES.length)][0],spin:SPINS[_rIdx(SPINS.length)][0],
    border:_rIdx(BORDERS.length),borderColor:_rHex(),bgPattern:_rIdx(BGS.length),
    fxKaleido:[0,0,0,4,6,8][_rIdx(6)],fxWarp:Math.random()<0.4,fxZoom:Math.random()<0.4,
    vizColor:_rHex(),viz:_rViz()});
  // extras applyVibe doesn't cover: per-face frame + the three backdrop colours
  state.faceFrame=_rIdx(FRAMES.length); state.faceFrameColor=_rHex();
  {const fcw=$("#frameColor");if(fcw)fcw.value=state.faceFrameColor;} refreshFaceFrame();
  state.bgColA=_rHex();state.bgColB=_rHex();state.bgColC=_rHex(); applyBgColors(); syncColorInputs();
  updateBorderPills&&updateBorderPills(); updateFramePills&&updateFramePills(); save();
}
function updateSurpriseBtn(){const b=$("#surpriseBtn");if(b)b.classList.toggle("on",!!state.surprise);}
function toggleSurprise(){state.surprise=!state.surprise;save();updateSurpriseBtn();
  if(state.surprise){flash("🎲 Surprise mode ON — fresh random look every track");randomLook();}
  else flash("Surprise mode off");}
function buildVizPicker(filter){
  const host=$("#vizPills");if(!host)return;host.innerHTML="";
  const f=(filter||"").trim().toLowerCase();
  const hex=state.vizColor||"#ffcf6b"; // swatch shows the exact picked wheel colour
  VIZ_TYPES.forEach(ty=>{
    if(f&&!ty.name.toLowerCase().includes(f))return;
    const p=document.createElement("div");p.className="pill";p.dataset.vizp=ty.id;
    p.innerHTML='<span class="sw" style="color:'+hex+'"></span>'+ty.name;
    p.classList.toggle("on",state.viz.includes(ty.id));
    p.addEventListener("click",()=>toggleViz(ty.id));
    host.appendChild(p);});
}
function updateVizPills(){document.querySelectorAll("#vizPills .pill").forEach(p=>p.classList.toggle("on",state.viz.includes(+p.dataset.vizp)));
  const c=$("#vizCount");if(c)c.textContent=state.viz.length;}
function buildBorderPicker(filter){
  const host=$("#borderPills");if(!host)return;host.innerHTML="";
  const f=(filter||"").trim().toLowerCase();
  const sw=state.borderColor||"#ffcf6b";
  BORDERS.forEach((b,i)=>{
    if(f&&!b[0].toLowerCase().includes(f))return;
    const p=document.createElement("div");p.className="pill";p.dataset.bd=i;
    p.innerHTML=(b[1]?'<span class="sw" style="color:'+sw+'"></span>':'')+b[0];
    p.classList.toggle("on",i===(state.border|0));
    p.addEventListener("click",()=>{state.border=i;buildBorder();save();updateBorderPills();flash("Border · "+b[0]);});
    host.appendChild(p);});
}
function updateBorderPills(){document.querySelectorAll("#borderPills .pill").forEach(p=>p.classList.toggle("on",+p.dataset.bd===(state.border|0)));}
function buildFramePicker(filter){
  const host=$("#framePills");if(!host)return;host.innerHTML="";
  const f=(filter||"").trim().toLowerCase();
  const sw=state.faceFrameColor||"#ffcf6b";
  FRAMES.forEach((fr,i)=>{
    if(f&&!fr[0].toLowerCase().includes(f))return;
    const p=document.createElement("div");p.className="pill";p.dataset.fr=i;
    p.innerHTML=(fr[1]?'<span class="sw" style="color:'+sw+'"></span>':'')+fr[0];
    p.classList.toggle("on",i===(state.faceFrame|0));
    p.addEventListener("click",()=>{state.faceFrame=i;refreshFaceFrame();save();updateFramePills();flash("Face frame · "+fr[0]);});
    host.appendChild(p);});
}
function updateFramePills(){document.querySelectorAll("#framePills .pill").forEach(p=>p.classList.toggle("on",+p.dataset.fr===(state.faceFrame|0)));}

/* ---- Discord DJ panel rendering ---- */
function updateDJToggle(){
  const t=$("#djToggle");if(t)t.classList.toggle("on",!!state.djMode);
  const wrap=$("#djBox");if(wrap)wrap.classList.toggle("active",!!state.djMode);
  const cap=$("#djCapture");if(cap){const watching=!!djCapStream;
    cap.classList.toggle("on",watching);cap.textContent=watching?"◉ Watching window — click to stop":"Share a Discord window";}
}
function updateDJBoard(){
  const host=$("#djBoard");if(!host)return;host.innerHTML="";
  const cur=state.queue[state.current];
  if(!dj.users.length&&!djFiller.length){host.innerHTML='<div class="djEmpty">No DJs yet. Toggle DJ mode on, then share a Discord window or paste “Name: link” lines below. With no requests, fresh Suno tracks fill the floor automatically.</div>';
    const c=$("#djCount");if(c)c.textContent="0";const cc=$("#djCatCount");if(cc)cc.textContent="0";return;}
  let total=0;
  dj.users.forEach(u=>{total+=u.items.length;
    const card=document.createElement("div");card.className="djUser";
    const hx="hsl("+((u.hue|0)%360)+",70%,60%)";
    const head=document.createElement("div");head.className="djUserHead";
    head.innerHTML='<span class="djChip" style="background:'+hx+'"></span><span class="djName">'+esc(u.name)+'</span><span class="djNum">'+u.items.length+'</span>';
    card.appendChild(head);
    u.items.forEach(t=>{const row=document.createElement("div");
      row.className="djItem"+(t===cur?" playing":"");
      row.textContent=(t===cur?"▶ ":"")+ (t.title||"Track");
      card.appendChild(row);});
    host.appendChild(card);});
  // Separate "fresh from Suno" filler queue — plays only when no request is waiting.
  if(djFiller.length){
    const card=document.createElement("div");card.className="djUser djFillerCard";
    const head=document.createElement("div");head.className="djUserHead";
    head.innerHTML='<span class="djChip" style="background:hsl(42,80%,58%)"></span><span class="djName">★ Fresh from Suno</span><span class="djNum">'+djFiller.length+'</span>';
    card.appendChild(head);
    djFiller.forEach(t=>{const row=document.createElement("div");
      row.className="djItem"+(t===cur?" playing":"");
      row.textContent=(t===cur?"▶ ":"")+ (t.title||"Track");
      card.appendChild(row);});
    host.appendChild(card);
  }
  const c=$("#djCount");if(c)c.textContent=total;const cc=$("#djCatCount");if(cc)cc.textContent=total;
}

function updatePills(){
  document.querySelectorAll("#modePills .pill").forEach(p=>p.classList.toggle("on",+p.dataset.mode===state.mode));
  document.querySelectorAll("#shapePills .pill").forEach(p=>p.classList.toggle("on",p.dataset.shape===state.shape));
  document.querySelectorAll("#spinPills .pill").forEach(p=>p.classList.toggle("on",p.dataset.spin===state.spin));
  document.querySelectorAll("#agcPills .pill").forEach(p=>p.classList.toggle("on",(p.dataset.agc==="auto")===state.autoGain));
  document.querySelectorAll("#qualityPills .pill").forEach(p=>p.classList.toggle("on",p.dataset.q===(state.quality||"hq")));
}
const AGC=[["auto","Auto"],["manual","Manual"]];
function setSensitivity(v){state.sensitivity=Math.max(0.3,Math.min(3,Math.round(v*20)/20));
  const sl=$("#sens");if(sl)sl.value=state.sensitivity;
  const lab=$("#sensVal");if(lab)lab.innerHTML=state.sensitivity.toFixed(2)+"&times;";
  save();}
function buildReactivity(){
  meterLvl=$("#meterLvl");
  const ap=$("#agcPills");if(ap){ap.innerHTML="";
    AGC.forEach(([v,label])=>{const p=document.createElement("div");p.className="pill";p.textContent=label;p.dataset.agc=v;
      p.addEventListener("click",()=>{state.autoGain=(v==="auto");save();updatePills();flash("Auto-gain "+(state.autoGain?"on":"off"));});
      ap.appendChild(p);});}
  const sl=$("#sens");if(sl)sl.addEventListener("input",()=>setSensitivity(+sl.value));
  setSensitivity(state.sensitivity);
  const bs=$("#bgSearch");if(bs)bs.addEventListener("input",()=>buildBgPicker(bs.value));
  const vs=$("#vizSearch");if(vs)vs.addEventListener("input",()=>buildVizPicker(vs.value));
  const frs=$("#frameSearch");if(frs)frs.addEventListener("input",()=>buildFramePicker(frs.value));
  buildCustomize();
}
// Live customization sliders — each multiplies a render-loop gain (see state.cfg). 0..max, 1 = default.
const CUSTOM=[
  ["bloom","Bloom",0,2.5],["glow","Art glow",0,2.5],["lights","Lights",0,2.5],
  ["ambient","Ambient fill",0,3],["reflect","Reflections",0,3],["exposure","Exposure",0.4,1.6],
  ["spin","Spin speed",0,3],["drift","Camera drift",0,3],["particles","Particles",0,3],["artSize","Art size",0.6,1.6]];
function buildCustomize(){
  const host=$("#customSliders");if(!host)return;host.innerHTML="";
  CUSTOM.forEach(([key,label,min,max])=>{
    const wrap=document.createElement("div");wrap.className="cust";
    const head=document.createElement("div");head.className="custHead";
    const nm=document.createElement("span");nm.textContent=label;
    const val=document.createElement("span");val.className="custVal";
    const sl=document.createElement("input");sl.type="range";sl.min=min;sl.max=max;sl.step=0.05;
    sl.value=state.cfg[key];
    const show=()=>val.textContent=Number(state.cfg[key]).toFixed(2)+"×";
    sl.addEventListener("input",()=>{state.cfg[key]=+sl.value;show();save();});
    head.appendChild(nm);head.appendChild(val);wrap.appendChild(head);wrap.appendChild(sl);host.appendChild(wrap);show();
  });
  const rb=$("#resetCustom");if(rb)rb.onclick=()=>{state.cfg=Object.assign({},defaultCfg);buildCustomize();save();flash("Customization reset");};
}

/* ================= GATE / WIRING ================= */
function gateOpen(){$("#gate").classList.add("hidden");initAudio();audioCtx.resume();
  if(state.queue.length)playTrack(state.current||0);
  else{flash("Paste a Suno link to begin");$("#lobby").classList.remove("collapsed");$("#lobby").classList.add("open");}}
$("#gate").addEventListener("click",gateOpen);

/* ---------------- listen / ambient mode: drive visuals from EXTERNAL audio ---------------- */
function updateListenBtn(){const b=$("#listenBtn");if(b){b.classList.toggle("on",!!listenMode);
  b.textContent=listenMode?"■ Stop listening":"🎧 Listen to other audio";}}
function _listenReady(){ initAudio(); try{const r=audioCtx.resume();if(r&&r.catch)r.catch(()=>{});}catch(e){}
  if(!listenAnalyser){listenAnalyser=audioCtx.createAnalyser();listenAnalyser.fftSize=4096;listenAnalyser.smoothingTimeConstant=0.6;
    // Chrome won't pull a MediaStreamSource through a dead-end analyser → route analyser → 0-gain → out,
    // so the graph reaches the destination (data flows) but emits SILENCE (no echo).
    listenSink=audioCtx.createGain();listenSink.gain.value=0;listenAnalyser.connect(listenSink);listenSink.connect(audioCtx.destination);} }
// wire ANY captured stream into the listen analyser (analysis only → no echo). Returns true on success.
function _attachListen(stream,label){
  const aud=stream.getAudioTracks();
  if(!aud.length){flash("No audio in that source. For the Discord DESKTOP app: share your WHOLE SCREEN and tick 'Share system audio'.");
    stream.getTracks().forEach(t=>t.stop());return false;}
  stream.getVideoTracks().forEach(t=>t.stop());          // we only want the audio
  if(listenSrc){try{listenSrc.disconnect();}catch(e){}listenSrc=null;}
  if(listenStream){listenStream.getTracks().forEach(t=>t.stop());}
  listenStream=stream; listenSrc=audioCtx.createMediaStreamSource(stream);
  listenSrc.connect(listenAnalyser);
  aud[0].addEventListener("ended",stopListen);
  try{if(activeEl)activeEl.pause();}catch(e){} isPlaying=false; updatePlayIcon();
  listenMode=true; started=true; $("#gate").classList.add("hidden");
  updateListenBtn(); flash("Listen mode on ("+label+") — visuals react, your tracks paused");
  return true;
}
// (1) capture a screen/tab WITH audio. Window-share has NO audio in Chrome → guide to screen/tab.
const _isFirefox=/firefox/i.test(navigator.userAgent||"");
async function startListen(){
  _listenReady();
  if(_isFirefox){
    // Firefox getDisplayMedia has NO audio. But a hidden flag enables getUserMedia 'audioCapture',
    // which grabs audio playing THROUGH Firefox (browser tabs). Needs about:config:
    //   media.getusermedia.audiocapture.enabled = true   (then reload).
    let stream;
    try{ stream=await navigator.mediaDevices.getUserMedia({audio:{mediaSource:"audioCapture"}}); }
    catch(e){
      flash("Firefox: open about:config → set media.getusermedia.audiocapture.enabled = true → reload → retry. (Captures audio playing IN Firefox tabs; the Discord DESKTOP app needs Edge or VB-CABLE.)");
      return; }
    if(_attachListen(stream,"Firefox tab audio"))
      flash("Listening to Firefox audio. NOTE: this only hears browser TABS — desktop apps (Discord app) need Edge or VB-CABLE.");
    return; }
  flash("In the popup: choose ENTIRE SCREEN → tick 'Share system audio' → Share. Captures everything you hear (headphones too) — no Stereo Mix needed.");
  let stream;
  try{ stream=await navigator.mediaDevices.getDisplayMedia({
      video:{displaySurface:"monitor"},   // default the picker to whole-screen (where 'system audio' lives)
      audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},
      systemAudio:"include", selfBrowserSurface:"exclude"}); }   // Chrome hints (ignored elsewhere)
  catch(e){ flash("Screen-audio share cancelled — re-open and tick 'Share system audio'."); return; }
  _attachListen(stream,"system audio");
}
// (2) capture an audio INPUT device — the reliable "general audio" path: pick a loopback like
// 'Stereo Mix' / 'CABLE Output' (or a real mic). Works regardless of how Discord is running.
async function startListenInput(deviceId){
  _listenReady();
  let stream; const base={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
  try{ stream=await navigator.mediaDevices.getUserMedia({audio:deviceId?Object.assign({deviceId:{exact:deviceId}},base):base}); }
  catch(e){ flash("Couldn't open that input — allow microphone access in the browser"); return; }
  if(_attachListen(stream,"input")) listenPopulateInputs();   // device labels appear after permission
}
async function listenPopulateInputs(){
  const sel=$("#listenInput"); if(!sel||!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices)return;
  try{ const devs=await navigator.mediaDevices.enumerateDevices(); const cur=sel.value;
    const ins=devs.filter(d=>d.kind==="audioinput");
    sel.innerHTML='<option value="">Default input</option>'+ins.map(d=>'<option value="'+d.deviceId+'">'+esc(d.label||("Input "+(d.deviceId||"").slice(0,6)))+'</option>').join("");
    if(cur)sel.value=cur;
  }catch(e){}
}
function stopListen(){
  if(listenSrc){try{listenSrc.disconnect();}catch(e){}listenSrc=null;}
  if(listenStream){listenStream.getTracks().forEach(t=>t.stop());listenStream=null;}
  listenMode=false; updateListenBtn(); flash("Listen mode off");
}
function toggleListen(){ if(listenMode)stopListen(); else startListen(); }
// Live "is audio actually coming in?" indicator — so any capture route is instantly confirmable.
let _listenPeak=0;
setInterval(()=>{const el=$("#listenStatus");if(!el)return;
  if(!listenMode){if(el.textContent){el.textContent="";el.className="listenStat";}return;}
  const lvl=Math.max(A.energy||0,A.bass||0,A.high||0);
  _listenPeak=Math.max(lvl,_listenPeak*0.55);          // hold + decay so quiet gaps don't flicker
  if(_listenPeak>0.02){el.textContent="● audio detected — visuals are reacting";el.className="listenStat live";}
  else{el.textContent="○ no audio yet — tick 'Share system audio' in the popup, or pick a live input";el.className="listenStat dead";}
},250);
$("#play").addEventListener("click",togglePlay);
$("#next").addEventListener("click",nextTrack);
$("#prev").addEventListener("click",prevTrack);
$("#addBtn").addEventListener("click",()=>addLinks($("#links").value));
$("#links").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))addLinks($("#links").value);});
$("#fileBtn").addEventListener("click",()=>$("#fileInput").click());
$("#fileInput").addEventListener("change",e=>addFiles(e.target.files));
// custom centre image: file picker, clear, or paste a URL
{const cib=$("#centerImgBtn");if(cib)cib.addEventListener("click",()=>$("#centerImgInput").click());
 const cii=$("#centerImgInput");if(cii)cii.addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];
   if(f)setCenterImage(URL.createObjectURL(f)); e.target.value="";});
 const cic=$("#centerImgClear");if(cic)cic.addEventListener("click",clearCenterImage);
 const ciu=$("#centerImgUrl");if(ciu)ciu.addEventListener("keydown",e=>{if(e.key==="Enter"){const v=ciu.value.trim();if(v){setCenterImage(v);ciu.value="";}}});
 const rd=$("#reliefDepth"),rdV=$("#reliefDepthVal");
 if(rd){const v=state.reliefDepth==null?0.6:state.reliefDepth; rd.value=v;if(rdV)rdV.textContent=Math.round(v/1.5*100)+"%";
   rd.addEventListener("input",()=>{state.reliefDepth=+rd.value;if(rdV)rdV.textContent=Math.round(state.reliefDepth/1.5*100)+"%";
     if(artMat&&state.shape==="relief"&&!state.reliefSolid)artMat.displacementScale=state.reliefDepth; save();});
   rd.addEventListener("change",()=>{if(state.shape==="relief"&&state.reliefSolid)buildCenter();});}  // solid: re-extrude on release
 const rs=$("#reliefSolid");
 if(rs){rs.classList.toggle("on",!!state.reliefSolid);
   rs.addEventListener("click",()=>{state.reliefSolid=!state.reliefSolid;rs.classList.toggle("on",state.reliefSolid);save();
     if(state.shape==="relief")buildCenter(); flash(state.reliefSolid?"Solid extrude on (traces the image outline)":"Solid extrude off (fast relief)");});}
 const cco=$("#centerColor");
 if(cco){cco.value=state.centerColor||"#ffffff";
   cco.addEventListener("input",()=>{state.centerColor=cco.value;applyCenterColor();save();});}}
$("#exportBtn").addEventListener("click",exportQueue);
$("#importBtn").addEventListener("click",()=>$("#importInput").click());
$("#importInput").addEventListener("change",e=>{if(e.target.files[0])importQueue(e.target.files[0]);});
$("#setBgBtn").addEventListener("click",()=>$("#bgFileInput").click());
$("#bgFileInput").addEventListener("change",e=>{const f=e.target.files[0];if(!f)return;
  const u=URL.createObjectURL(f);setUserBg(u,f.type.startsWith("video/")?"video":"image");e.target.value="";});
$("#clearBgBtn").addEventListener("click",()=>{clearMediaBg();updateBgPills();});
$("#shuffleQ").addEventListener("click",()=>{for(let i=state.queue.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[state.queue[i],state.queue[j]]=[state.queue[j],state.queue[i]];}renderRows();save();flash("Set shuffled");});
// Clear queue — arm-then-confirm so one stray tap can't wipe the set.
let clearArmed=0;
function clearQueue(){
  if(!state.queue.length){flash("Queue already empty");return;}
  if(Date.now()-clearArmed>2600){clearArmed=Date.now();flash("Tap Clear again to wipe the queue");return;}
  clearArmed=0;
  try{activeEl.pause();}catch(e){}
  state.queue=[];state.current=0;
  renderRows();save();updateNowPlaying();updateFavBtn();
  $("#nowp").classList.remove("show");
  flash("Queue cleared");
}
const cq=$("#clearQueue");if(cq)cq.addEventListener("click",clearQueue);
$("#discoverBtn").addEventListener("click",discoverNew);
$("#radioBtn").addEventListener("click",toggleRadio);
{const vb=$("#vatBtn");if(vb)vb.addEventListener("click",toggleVat);}
{const sb=$("#surpriseBtn");if(sb)sb.addEventListener("click",toggleSurprise);updateSurpriseBtn();}
{const lb=$("#listenBtn");if(lb)lb.addEventListener("click",toggleListen);updateListenBtn();
 const li=$("#listenInputBtn");if(li)li.addEventListener("click",()=>{const s=$("#listenInput");startListenInput(s?s.value:"");});
 const ls=$("#listenInput");if(ls){ls.addEventListener("focus",listenPopulateInputs);
   ls.addEventListener("change",()=>{if(listenMode)startListenInput(ls.value);});}}
// Discord DJ mode wiring
{const dt=$("#djToggle");if(dt)dt.addEventListener("click",()=>setDJMode(!state.djMode));
 const dc=$("#djCapture");if(dc)dc.addEventListener("click",()=>{if(djCapStream)djStopCapture();else djStartCapture();});
 const dp=$("#djPasteBtn");if(dp)dp.addEventListener("click",djPaste);
 const dcl=$("#djClear");if(dcl)dcl.addEventListener("click",djClear);
 const dmr=$("#djMemReset");if(dmr)dmr.addEventListener("click",djResetMemory);
 const dpb=$("#djPaste");if(dpb)dpb.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))djPaste();});}
updateDJMem();
$("#favLoadBtn").addEventListener("click",loadFavs);
$("#favBtn").addEventListener("click",()=>toggleFav(state.queue[state.current]));
$("#shuffle").addEventListener("click",()=>{state.shuffle=!state.shuffle;$("#shuffle").classList.toggle("on",state.shuffle);save();flash("Shuffle "+(state.shuffle?"on":"off"));});
$("#loop").addEventListener("click",()=>{state.loop=!state.loop;$("#loop").classList.toggle("on",state.loop);save();flash("Loop "+(state.loop?"on":"off"));});
const lobby=$("#lobby"),panel=$("#panel");
$("#toggleLobby").addEventListener("click",()=>{if(window.innerWidth<=760)lobby.classList.toggle("open");else lobby.classList.toggle("collapsed");});
$("#togglePanel").addEventListener("click",()=>{if(window.innerWidth<=760)panel.classList.toggle("open");else panel.classList.toggle("collapsed");});
// Collapsible category accordions (panel + lobby) — fold/unfold per box, persisted per category
(function initCats(){const CK="jukebox4.cat.";
  document.querySelectorAll(".cat").forEach(cat=>{const key=CK+(cat.dataset.cat||"");
    const saved=localStorage.getItem(key);
    if(saved==="1")cat.classList.add("folded");else if(saved==="0")cat.classList.remove("folded");
    const head=cat.querySelector(".cathead");
    if(head)head.addEventListener("click",()=>{cat.classList.toggle("folded");
      try{localStorage.setItem(key,cat.classList.contains("folded")?"1":"0");}catch(e){}});});})();

function barFromEvent(bar,e){const r=bar.getBoundingClientRect(),x=(e.touches?e.touches[0].clientX:e.clientX)-r.left;return Math.max(0,Math.min(1,x/r.width));}
function bindBar(bar,onSet){let drag=false;const move=e=>{if(drag){onSet(barFromEvent(bar,e));e.preventDefault();}};
  bar.addEventListener("mousedown",e=>{drag=true;onSet(barFromEvent(bar,e));});
  bar.addEventListener("touchstart",e=>{drag=true;onSet(barFromEvent(bar,e));},{passive:false});
  window.addEventListener("mousemove",move);window.addEventListener("touchmove",move,{passive:false});
  window.addEventListener("mouseup",()=>drag=false);window.addEventListener("touchend",()=>drag=false);}
bindBar($("#seek"),f=>{if(activeEl.duration)activeEl.currentTime=f*activeEl.duration;});
bindBar($("#vol"),f=>setVolume(f));

const dz=$("#drop");let dragDepth=0;
// Only show the full-screen file-drop overlay for EXTERNAL file drags. Internal
// row-reorder drags carry "id"/no Files, so we let those fall through to each
// row's own drop handler instead of stealing the drop with the overlay.
const isFileDrag=e=>Array.from((e.dataTransfer&&e.dataTransfer.types)||[]).includes("Files");
window.addEventListener("dragenter",e=>{if(!isFileDrag(e))return;e.preventDefault();dragDepth++;dz.classList.add("show");});
window.addEventListener("dragover",e=>{if(isFileDrag(e))e.preventDefault();});
window.addEventListener("dragleave",e=>{if(!isFileDrag(e))return;dragDepth--;if(dragDepth<=0)dz.classList.remove("show");});
window.addEventListener("drop",e=>{dragDepth=0;dz.classList.remove("show");
  if(e.dataTransfer.files&&e.dataTransfer.files.length){e.preventDefault();addFiles(e.dataTransfer.files);}
  else{const t=e.dataTransfer.getData("text");if(t){e.preventDefault();addLinks(t);}}});

window.addEventListener("keydown",e=>{if(e.target.tagName==="TEXTAREA"||e.target.tagName==="INPUT")return;
  if(e.code==="Space"){e.preventDefault();started?togglePlay():gateOpen();}
  else if(e.code==="ArrowRight")nextTrack();
  else if(e.code==="ArrowLeft")prevTrack();
  else if(e.code==="ArrowUp"){e.preventDefault();setVolume(state.volume+.05);}
  else if(e.code==="ArrowDown"){e.preventDefault();setVolume(state.volume-.05);}
  else if(e.code==="BracketLeft"){e.preventDefault();setSensitivity(state.sensitivity-0.1);flash("Sensitivity "+state.sensitivity.toFixed(2)+"×");}
  else if(e.code==="BracketRight"){e.preventDefault();setSensitivity(state.sensitivity+0.1);flash("Sensitivity "+state.sensitivity.toFixed(2)+"×");}
  else if(e.code==="KeyH"){e.preventDefault();const hidden=document.body.classList.toggle("uihidden");flash(hidden?"UI hidden — press H to show":"UI shown");}
  else if(e.code==="KeyF"){e.preventDefault();toggleFullscreen();}              // A11
  else if(e.code==="KeyT"){e.preventDefault();cycleSleepTimer();}               // A29
  else if(e.code==="Slash"&&e.shiftKey){e.preventDefault();toggleCheatSheet();} // A9  (?)
  else if(e.code==="Escape"){const cs=$("#cheat");if(cs&&cs.classList.contains("show")){cs.classList.remove("show");}}
  else if(/^Digit[0-9]$/.test(e.code)){const d=+e.code.slice(5);applyMode(d===0?9:d-1);}});

// A11 — fullscreen + screen wake-lock so a party set never dims/sleeps
let wakeLock=null;
async function toggleFullscreen(){
  try{
    if(!document.fullscreenElement){await document.documentElement.requestFullscreen();
      flash("Fullscreen — press F to exit");
      try{if(navigator.wakeLock)wakeLock=await navigator.wakeLock.request("screen");}catch(e){}
    }else{await document.exitFullscreen();flash("Exited fullscreen");
      try{if(wakeLock){await wakeLock.release();wakeLock=null;}}catch(e){}}
  }catch(e){flash("Fullscreen unavailable");}
}
document.addEventListener("fullscreenchange",()=>{ // re-acquire wake-lock if the OS dropped it
  if(document.fullscreenElement&&navigator.wakeLock&&!wakeLock)
    navigator.wakeLock.request("screen").then(w=>wakeLock=w).catch(()=>{});});

// A29 — sleep timer: cycle off → 15 → 30 → 60 min, fade-out then pause
let sleepMin=0,sleepAt=0,sleepRAF=0;
const SLEEP_STEPS=[0,15,30,60];
function cycleSleepTimer(){
  const i=(SLEEP_STEPS.indexOf(sleepMin)+1)%SLEEP_STEPS.length; sleepMin=SLEEP_STEPS[i];
  if(sleepMin){sleepAt=Date.now()+sleepMin*60000;flash("Sleep timer · "+sleepMin+" min");}
  else{sleepAt=0;flash("Sleep timer off");}
}
setInterval(()=>{ if(!sleepAt)return; const left=sleepAt-Date.now();
  if(left<=0){sleepAt=0;sleepMin=0;
    const v0=state.volume,t0=Date.now(); // 4s fade then pause (restores volume)
    cancelAnimationFrame(sleepRAF);(function fade(){const p=Math.min(1,(Date.now()-t0)/4000);
      if(audioReady)masterGain.gain.value=v0*(1-p);elSim.volume=v0*(1-p);
      if(p<1)sleepRAF=requestAnimationFrame(fade);
      else{try{activeEl.pause();}catch(e){}isPlaying=false;updatePlayIcon();
        if(audioReady)masterGain.gain.value=v0;elSim.volume=v0;flash("Sleep timer — paused");}})();
  }else if(left<=10000&&Math.round(left/1000)%5===0){/* quiet near the end */}
},1000);

// A9 — keyboard cheat-sheet overlay
function toggleCheatSheet(){const cs=$("#cheat");if(!cs)return;cs.classList.toggle("show");}

const tp=$("#transport");let hideH;const beatPulseEl=document.documentElement;
let curHideH;function hideCursorSoon(){document.body.style.cursor="";clearTimeout(curHideH);
  curHideH=setTimeout(()=>{document.body.style.cursor="none";},2600);} // A28
function poke(){tp.classList.add("show");clearTimeout(hideH);hideH=setTimeout(()=>tp.classList.remove("show"),2600);hideCursorSoon();}
window.addEventListener("mousemove",poke);window.addEventListener("touchstart",poke);

/* ================= INIT ================= */
function init(){
  state.queue.forEach(t=>{t.id=t.id||uid();if(t.missing){t.kind="file";t.src=null;}});
  // Mark tracks already in the queue as "heard" so the Suno feed won't re-pour them next fetch.
  state.queue.forEach(t=>{if(t&&t.src)feedSeen.add(t.src);}); saveFeedState();
  $("#shuffle").classList.toggle("on",state.shuffle);$("#loop").classList.toggle("on",state.loop);
  drawVol(); buildPills(); buildReactivity();
  // apply persisted look without overriding shape/spin/bg with mode defaults
  const mp=MODES[state.mode];renderer.toneMappingExposure=mp.exposure;bloom.radius=mp.bloom.r;bloom.threshold=mp.bloom.t;
  migrateBg();buildLights(mp);buildCenter();setBgPattern(state.bgPattern);applyBgColors();applyQuality();rebuildViz();
  bgUniforms.uHue.value=(state.bgHue||0)*Math.PI/180;
  // restore a piped-in backdrop if it's a re-fetchable http(s) URL (blob: URLs don't survive reload)
  if(state.bgMedia&&/^https?:/i.test(state.bgMedia))setUserBg(state.bgMedia,state.bgMediaType||"image");
  // restore a custom centre image if it was a real URL; a file-based one (blob:) can't survive reload
  if(state.centerImg&&/^https?:/i.test(state.centerImg))setCenterImage(state.centerImg);
  else if(state.centerImg)state.centerImg=null;
  updatePills();updateBgPills();updateVizPills();updateBorderPills();updateFramePills(); renderRows(); updateNowPlaying();
  updateFavCount();updateFavBtn();updateRadioBtn();updateDJToggle();updateDJBoard();
  // restore the auto-fresh vat: underscore flags don't persist, so re-adopt the loaded queue
  // as the vat (songs before the current pointer count as already heard).
  if(state.vatMode)state.queue.forEach((t,i)=>{t._vat=true;t._vplayed=(i<state.current);});
  updateVatUI();
  if(state.djMode){djSync();djStartInbox();}  // resume the Discord-web inbox bridge on reload
  if(state.queue.length)$("#lobby").classList.remove("collapsed");
  onResize(); requestAnimationFrame(render);
  try{window.__jukeboxBooted=true;}catch(e){}
}
init();
