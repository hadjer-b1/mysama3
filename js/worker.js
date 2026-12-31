import {pipeline} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
let asr;
onmessage=async({data:{audio,language,warm}})=>{
  try{
    asr??=pipeline("automatic-speech-recognition","Xenova/whisper-tiny",{dtype:"q8"});
    const run=await asr;
    if(warm) return postMessage({ready:true});
    const {text}=await run(audio,{language,task:"transcribe"});
    postMessage({text:text.trim()});
  }catch(e){asr=null;postMessage({error:String(e)})}
};
