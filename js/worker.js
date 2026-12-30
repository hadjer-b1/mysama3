import {pipeline,AutoProcessor,AutoModel} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
onmessage=async({data:name})=>{
  try{
    const audio=Float32Array.from({length:48000},()=>(Math.random()-.5)*.1);
    const t0=performance.now(); let run;
    if(name==="whisper"){
      const asr=await pipeline("automatic-speech-recognition","Xenova/whisper-tiny",{dtype:"q8"});
      run=()=>asr(audio,{language:"english",task:"transcribe"});
    }else{
      const id="Xenova/wavlm-base-plus-sv";
      const proc=await AutoProcessor.from_pretrained(id), model=await AutoModel.from_pretrained(id,{dtype:"q8"});
      run=async()=>model(await proc(audio));
    }
    const t1=performance.now(); await run();
    postMessage({ok:true,load:Math.round(t1-t0),infer:Math.round(performance.now()-t1)});
  }catch(e){postMessage({ok:false,error:String(e)})}
};
