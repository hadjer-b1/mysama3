import {dict} from "./i18n.js";
import {makeSmoother} from "./sounds.js";
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const CDN="https://cdn.jsdelivr.net/npm/@mediapipe/", MODELS="https://storage.googleapis.com/mediapipe-models/";
let lang="en", mic, cam, classifier, detector, worker, recording=null, listening=false, lastHit="", lastAt=0;
const events=[];
let alertUntil=0;
const common={Speech:"heardSpeech",Silence:"heardSilence",Music:"heardMusic"};
try{if(localStorage.getItem("lang")==="ar")lang="ar"}catch{}
const t=k=>dict[lang][k]??k;

function render(){
  document.documentElement.lang=lang; document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  all("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
  all("#languageBtn,#settingsLanguageBtn").forEach(b=>b.textContent=lang==="ar"?"English":"العربية");
  $("cameraStatusText").textContent=t(cam?"cameraActive":"cameraInactive");
  if(events[0]) $("alert").textContent=t(events[0].key);
  $("events").replaceChildren(...events.map(e=>Object.assign(document.createElement("li"),{textContent:`${e.time}  ${t(e.key)}. ${t("unknownSource")}.`})));
}
all("#languageBtn,#settingsLanguageBtn").forEach(b=>b.onclick=()=>{lang=lang==="ar"?"en":"ar";try{localStorage.setItem("lang",lang)}catch{}render()});
all("[data-page]").forEach(b=>b.onclick=()=>{
  all(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+b.dataset.page));
  all(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.page===b.dataset.page));
});
const fail=e=>{console.error(e);$("permissionStatus").textContent=$("talkStatus").textContent=`${t("failed")} ${e.message??e}`};

async function mediaPipe(kind,options){
  const lib=await import(`${CDN}tasks-${kind}@1.4.0/+esm`);
  const files=await lib.FilesetResolver[kind==="audio"?"forAudioTasks":"forVisionTasks"](`${CDN}tasks-${kind}@1.4.0/wasm`);
  return lib[kind==="audio"?"AudioClassifier":"ObjectDetector"].createFromOptions(files,options);
}

// One microphone stream feeds both sound alerts and recording.
async function openMic(){
  if(mic) return;
  const ctx=new AudioContext({sampleRate:16000});
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  await ctx.audioWorklet.addModule("js/capture.js");
  const node=new AudioWorkletNode(ctx,"capture"), smooth=makeSmoother(), buf=new Float32Array(15600); let n=0;
  node.port.onmessage=({data})=>{
    if(recording){recording.push(data); if(recording.length>=300) finishTalk()}
    for(const s of data){
      // overlapping windows: a short knock is not split between two of them
      buf[n++]=s; if(n<buf.length) continue;
      if(!listening||!classifier){n=0;continue}
      const cats=classifier.classify(buf,ctx.sampleRate)[0]?.classifications[0].categories??[];
      $("raw").textContent=cats[0]?`${cats[0].categoryName} ${cats[0].score.toFixed(2)}`:"";
      const hit=smooth(cats);
      if(Date.now()>alertUntil) $("heard").textContent=cats[0]?t(common[cats[0].categoryName]??cats[0].categoryName):"";
      buf.copyWithin(0,4000); n=11600;
      if(hit&&(hit!==lastHit||Date.now()-lastAt>5000)){
        lastHit=hit;lastAt=Date.now();
        events.unshift({key:hit,time:new Date().toLocaleTimeString()});events.length=Math.min(events.length,5);
        render();alertUntil=Date.now()+4000;$("heard").textContent=t(hit);bigAlert(hit);
      }
    }
  };
  ctx.createMediaStreamSource(stream).connect(node); await ctx.resume();
  mic={ctx,stream};
}
function closeMic(){mic?.stream.getTracks().forEach(x=>x.stop());mic?.ctx.close();mic=null}

let soundLoad, visionLoad, readyWait;
const loadSound=()=>soundLoad??=mediaPipe("audio",{baseOptions:{modelAssetPath:MODELS+"audio_classifier/yamnet/float32/1/yamnet.tflite"}}).then(m=>classifier=m).catch(e=>{soundLoad=null;throw e});
const loadVision=()=>visionLoad??=mediaPipe("vision",{baseOptions:{modelAssetPath:MODELS+"object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite"},runningMode:"VIDEO",scoreThreshold:.4,maxResults:5}).then(m=>detector=m).catch(e=>{visionLoad=null;throw e});
function speechWorker(){
  if(worker) return worker;
  worker=new Worker("js/worker.js",{type:"module"});
  const done=()=>$("talk").disabled=false;
  const broke=e=>{done();if(readyWait){readyWait.reject(e);readyWait=null}else fail(e)};
  worker.onerror=e=>{worker=null;broke(e)};
  worker.onmessage=({data})=>{
    if(data.error) return broke(data.error);
    if(data.ready){readyWait?.resolve();readyWait=null;return}
    done(); $("talkStatus").textContent=data.text?"":t("empty");
    $("caption").textContent=data.text||t("empty");
    if(data.text) $("transcripts").prepend(Object.assign(document.createElement("li"),{dir:"auto",textContent:data.text}));
  };
  return worker;
}
const loadSpeech=()=>new Promise((resolve,reject)=>{readyWait={resolve,reject};speechWorker().postMessage({warm:true})});

$("ready").onclick=async()=>{
  const out=$("readyStatus"); $("ready").disabled=true; let step=0;
  try{
    for(const load of [loadSound,loadVision,loadSpeech]){out.textContent=`${t("loading")} ${++step}/3`;await load()}
    out.textContent=t("allReady");
  }catch(e){out.textContent=`${t("failed")} ${step}/3`;fail(e)}
  $("ready").disabled=false;
};

let bigTimer;
function bigAlert(key){
  $("bigText").dataset.i18n=key; $("bigText").textContent=t(key); $("big").hidden=false;
  clearTimeout(bigTimer); bigTimer=setTimeout(()=>$("big").hidden=true,6000);
  navigator.vibrate?.([400,150,400]);
}
$("bigClose").onclick=()=>$("big").hidden=true;

$("micBtn").onclick=async()=>{
  const btn=$("micBtn"), label=btn.querySelector("[data-i18n]");
  const set=k=>{label.dataset.i18n=k;label.textContent=t(k)};
  if(listening){listening=false;if(!recording)closeMic();set("micBtn");$("raw").textContent="";return}
  btn.disabled=true; set("loading");
  try{await openMic();await loadSound();listening=true;set("micOn")}
  catch(e){closeMic();set("micBtn");fail(e)}
  btn.disabled=false;
};

async function finishTalk(){
  const parts=recording; recording=null; $("talk").textContent=t("talk"); $("talk").dataset.i18n="talk";
  if(!listening) closeMic();
  const audio=new Float32Array(parts.length*1600); parts.forEach((p,i)=>audio.set(p,i*1600));
  if(!audio.length) return;
  $("talk").disabled=true; $("talkStatus").textContent=$("caption").textContent=t("working");
  setCap("capStart");
  speechWorker().postMessage({audio,language:$("speech").value},[audio.buffer]);
}
$("talk").onclick=async()=>{
  if(recording) return finishTalk();
  try{await openMic();recording=[];$("talk").dataset.i18n="stopTalk";$("talk").textContent=t("stopTalk");$("talkStatus").textContent=$("caption").textContent="●";setCap("capStop")}catch(e){fail(e)}
};

function draw(){
  if(!cam) return;
  const v=$("camera"), c=$("boxes"), g=c.getContext("2d");
  if(v.videoWidth&&detector) try{
    c.width=v.videoWidth;c.height=v.videoHeight;
    const found=detector.detectForVideo(v,performance.now()).detections;
    g.lineWidth=4;g.strokeStyle=g.fillStyle="#ffb45c";g.font=`${Math.round(c.width/22)}px sans-serif`;g.direction=document.documentElement.dir;
    for(const {boundingBox:b,categories:[k]} of found){
      g.strokeRect(b.originX,b.originY,b.width,b.height);
      g.fillText(t(k.categoryName),b.originX+(lang==="ar"?b.width-8:8),b.originY+c.width/18);
    }
    $("seen").textContent=found.map(d=>t(d.categories[0].categoryName)).join(", ")||t("noObject");
  } catch(e){$("seen").textContent=`${t("failed")} ${e.message}`}
  setTimeout(draw,300);
}
$("cameraBtn").onclick=async()=>{
  const v=$("camera"), show=on=>{v.classList.toggle("active",on);$("cameraPlaceholder").hidden=on;$("cameraOverlayLabel").hidden=!on;$("boxes").hidden=!on;render()};
  if(cam){cam.getTracks().forEach(x=>x.stop());cam=null;return show(false)}
  try{
    cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
    v.srcObject=cam;await v.play();show(true);
    await loadVision();
    draw();
  }catch(e){fail(e)}
};
const setCap=k=>{$("cap").dataset.i18n=k;$("cap").textContent=t(k)};
$("cap").onclick=()=>$("talk").onclick();
$("live").onclick=async()=>{
  const on=!(listening||cam); $("live").disabled=true;
  if(listening!==on) await $("micBtn").onclick();
  if(!!cam!==on) await $("cameraBtn").onclick();
  const k=listening||cam?"stopLive":"startLive"; $("live").dataset.i18n=k; $("live").textContent=t(k);
  if(!on) $("heard").textContent=$("caption").textContent="";
  $("live").disabled=false;
};
render();
