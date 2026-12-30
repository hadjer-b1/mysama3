import {pipeline} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
let asr;
onmessage=async({data:{audio,language}})=>{
  try{
    asr??=await pipeline("automatic-speech-recognition","Xenova/whisper-tiny",{dtype:"q8"});
    const {text}=await asr(audio,{language,task:"transcribe"});
    postMessage({text:text.trim()});
  }catch(e){postMessage({error:String(e)})}
};
