import {dict} from "./i18n.js";
import {makeSmoother} from "./sounds.js";
const $=id=>document.getElementById(id), CDN="https://cdn.jsdelivr.net/npm/@mediapipe/";
let lang="en", alertKey=null, statusKey=null, classifier, stream, ctx, camStream;
try{if(localStorage.getItem("lang")==="ar")lang="ar"}catch{}
const t=k=>dict[lang][k];
function render(){
  document.documentElement.lang=lang; document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  document.querySelectorAll("[data-i]").forEach(el=>el.textContent=t(el.dataset.i));
  $("lang").textContent=lang==="ar"?"English":"العربية"; $("lang").lang=lang==="ar"?"en":"ar";
  $("alert").textContent=alertKey?`${t(alertKey)}. ${t("unknownSource")}.`:"";
  $("status").textContent=statusKey?t(statusKey):"";
}
const status=k=>{statusKey=k;render()};
const log=s=>$("log").textContent+=s+"\n";
$("lang").onclick=()=>{lang=lang==="ar"?"en":"ar";try{localStorage.setItem("lang",lang)}catch{}render()};

async function loadMediaPipe(kind){
  const lib=await import(`${CDN}tasks-${kind}@1.4.0/+esm`);
  const files=await lib.FilesetResolver[kind==="audio"?"forAudioTasks":"forVisionTasks"](`${CDN}tasks-${kind}@1.4.0/wasm`);
  const base="https://storage.googleapis.com/mediapipe-models/";
  return kind==="audio"
    ?lib.AudioClassifier.createFromOptions(files,{baseOptions:{modelAssetPath:base+"audio_classifier/yamnet/float32/1/yamnet.tflite"}})
    :lib.ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:base+"object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite"},scoreThreshold:.4});
}
function stop(){
  stream?.getTracks().forEach(x=>x.stop()); ctx?.close(); stream=ctx=null;
  $("rec").hidden=true; $("start").disabled=false; $("stop").disabled=true;
}
$("stop").onclick=stop;
$("start").onclick=async()=>{
  $("start").disabled=true; alertKey=null; status("loading");
  try{
    ctx=new AudioContext({sampleRate:16000});
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    classifier??=await loadMediaPipe("audio");
    await ctx.audioWorklet.addModule("js/capture.js");
    const node=new AudioWorkletNode(ctx,"capture"), smooth=makeSmoother();
    node.port.onmessage=({data})=>{
      const cats=classifier.classify(data,ctx.sampleRate)[0]?.classifications[0].categories??[];
      $("raw").textContent=cats.slice(0,3).map(c=>`${c.categoryName} ${c.score.toFixed(2)}`).join(" | ");
      const hit=smooth(cats);
      if(hit&&hit!==alertKey){alertKey=hit;render();navigator.vibrate?.(300)}
    };
    ctx.createMediaStreamSource(stream).connect(node); await ctx.resume();
    $("rec").hidden=false; $("stop").disabled=false; status("done");
  }catch(e){stop();log(String(e));status(e.name==="NotAllowedError"||e.name==="NotFoundError"?"denied":"failed")}
};
$("cam").onclick=async()=>{
  const v=$("video");
  if(camStream){camStream.getTracks().forEach(x=>x.stop());camStream=null;v.hidden=true;return}
  try{
    camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
    v.srcObject=camStream;v.hidden=false;await v.play();
  }catch(e){log(String(e));status("denied")}
};
const buttons=[...document.querySelectorAll("[data-m]")];
buttons.forEach(b=>b.onclick=async()=>{
  const name=b.dataset.m; buttons.forEach(x=>x.disabled=true); status("loading");
  try{
    let r;
    if(name==="yamnet"||name==="detector"){
      const t0=performance.now(); const m=await loadMediaPipe(name==="yamnet"?"audio":"vision");
      r={load:Math.round(performance.now()-t0)}; m.close();
    }else r=await new Promise((res,rej)=>{
      const w=new Worker("js/worker.js",{type:"module"});
      w.onmessage=({data})=>{w.terminate();data.ok?res(data):rej(data.error)};
      w.onerror=e=>{w.terminate();rej(e.message||"worker failed")};
      w.postMessage(name);
    });
    log(`${name}: load ${r.load} ms${r.infer?`, 3 s test ${r.infer} ms`:""}`);status("done");
  }catch(e){log(`${name}: ${e}`);status("failed")}
  buttons.forEach(x=>x.disabled=false);
});
render();
