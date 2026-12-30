class Capture extends AudioWorkletProcessor{
  constructor(){super();this.buf=new Float32Array(15600);this.n=0}
  process(inputs){
    for(const s of inputs[0][0]||[]){
      this.buf[this.n++]=s;
      if(this.n===this.buf.length){this.port.postMessage(this.buf.slice());this.n=0}
    }
    return true;
  }
}
registerProcessor("capture",Capture);
