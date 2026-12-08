// Festive sound effects, synthesized in the browser (no audio files needed).
type Ctx=AudioContext;
const noiseBuf=(c:Ctx,sec:number)=>{const b=c.createBuffer(1,Math.floor(c.sampleRate*sec),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b};
function bell(c:Ctx,out:AudioNode,f:number,t:number,len=2.2,peak=.12){[1,2.76,5.4].forEach((m,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(peak/(i+1),t+.012);g.gain.exponentialRampToValueAtTime(.001,t+len/(i*.7+1));o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.1)})}
function shake(c:Ctx,out:AudioNode,t:number,count=14,gap=.055){for(let i=0;i<count;i++){const s=c.createBufferSource();s.buffer=noiseBuf(c,.08);const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=5000+Math.random()*2500;const g=c.createGain(),at=t+i*gap+Math.random()*.012;g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.12+Math.random()*.08,at+.006);g.gain.exponentialRampToValueAtTime(.001,at+.07);s.connect(hp);hp.connect(g);g.connect(out);s.start(at);s.stop(at+.09);
 [3520,4435].forEach(f=>{const o=c.createOscillator(),og=c.createGain();o.type='sine';o.frequency.value=f*(1+Math.random()*.02);og.gain.setValueAtTime(.001,at);og.gain.linearRampToValueAtTime(.025,at+.004);og.gain.exponentialRampToValueAtTime(.001,at+.09);o.connect(og);og.connect(out);o.start(at);o.stop(at+.1)})}}
const NOTE={C4:261.63,D4:293.66,E4:329.63,G4:392,C5:523.25,E5:659.25,G5:783.99,C6:1046.5,A4:440,F4:349.23,B4:493.88};
function withCtx(len:number,fn:(c:Ctx,out:GainNode)=>void){try{const c=new AudioContext(),out=c.createGain();out.gain.value=.9;out.connect(c.destination);fn(c,out);setTimeout(()=>c.close(),len*1000+500)}catch{}}
export function speak(text:string,pitch:number,rate:number){try{if(!('speechSynthesis'in window))return;const x=new SpeechSynthesisUtterance(text);x.pitch=pitch;x.rate=rate;window.speechSynthesis.speak(x)}catch{}}
export function prop(kind:string){
 if(kind==='bells')withCtx(1.6,(c,o)=>shake(c,o,c.currentTime,16));
 else if(kind==='hohoho'){withCtx(2.5,(c,o)=>{bell(c,o,NOTE.G5,c.currentTime,1.6,.08);bell(c,o,NOTE.C6,c.currentTime+.15,1.6,.06)});speak('Ho ho ho! Merry Christmas!',.25,.65)}
 else if(kind==='jingle')withCtx(9,(c,o)=>{const q=.3;let t=c.currentTime+.05;const S:[number,number][]=[[NOTE.E4,1],[NOTE.E4,1],[NOTE.E4,2],[NOTE.E4,1],[NOTE.E4,1],[NOTE.E4,2],[NOTE.E4,1],[NOTE.G4,1],[NOTE.C4,1.5],[NOTE.D4,.5],[NOTE.E4,4]];for(const [f,b] of S){bell(c,o,f*2,t,1.1,.16);t+=b*q}shake(c,o,c.currentTime+.05,8,.3)});
 else if(kind==='chime')withCtx(3,(c,o)=>{[NOTE.C5,NOTE.E5,NOTE.G5,NOTE.C6].forEach((f,i)=>bell(c,o,f,c.currentTime+i*.14,2,.12))});
 else if(kind==='fanfare')withCtx(4,(c,o)=>{const t=c.currentTime;[NOTE.C5,NOTE.E5,NOTE.G5,NOTE.C6].forEach((f,i)=>bell(c,o,f,t+i*.1,1.8,.14));[NOTE.C5,NOTE.E5,NOTE.G5].forEach(f=>{const x=c.createOscillator(),g=c.createGain();x.type='triangle';x.frequency.value=f;g.gain.setValueAtTime(.001,t+.45);g.gain.linearRampToValueAtTime(.1,t+.5);g.gain.exponentialRampToValueAtTime(.001,t+2);x.connect(g);g.connect(o);x.start(t+.45);x.stop(t+2.1)});shake(c,o,t+.45,20,.05)});
 else if(kind==='sleigh')withCtx(4.5,(c,o)=>{const t=c.currentTime,s=c.createBufferSource();s.buffer=noiseBuf(c,4);const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(300,t);bp.frequency.exponentialRampToValueAtTime(1800,t+2);bp.frequency.exponentialRampToValueAtTime(250,t+4);bp.Q.value=2;const g=c.createGain();g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.35,t+1.6);g.gain.exponentialRampToValueAtTime(.001,t+4);s.connect(bp);bp.connect(g);g.connect(o);s.start(t);shake(c,o,t,40,.1)});
 else withCtx(4,(c,o)=>{const t=c.currentTime,s=c.createBufferSource();s.buffer=noiseBuf(c,3.5);const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=.7;const g=c.createGain();g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.4,t+1);g.gain.exponentialRampToValueAtTime(.001,t+3.4);s.connect(bp);bp.connect(g);g.connect(o);s.start(t)});
}
export const PROPS:[string,string][]=[['bells','🔔 Sleigh bells'],['hohoho','🎅 Ho ho ho'],['jingle','🎶 Jingle'],['chime','✨ Chime'],['fanfare','🎉 Fanfare'],['sleigh','🛷 Sleigh fly-by'],['wind','❄️ Snowstorm']];
// Welcome-music bed: warm pad, soft wind, random chimes and sleigh bells until stop() is called.
export function startBed():(()=>void)|null{try{
 const c=new AudioContext(),m=c.createGain();m.gain.value=.9;m.connect(c.destination);
 const pad=c.createGain();pad.gain.value=.05;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;lp.connect(pad);pad.connect(m);
 const osc:AudioScheduledSourceNode[]=[];[130.8,196,261.6,329.6].forEach((f,i)=>{const o=c.createOscillator();o.type='sine';o.frequency.value=f;const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.1+i*.04;lg.gain.value=3;l.connect(lg);lg.connect(o.frequency);o.connect(lp);o.start();l.start();osc.push(o,l)});
 const w=c.createBufferSource();w.buffer=noiseBuf(c,3);w.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=450;bp.Q.value=.7;const wg=c.createGain();wg.gain.value=.03;w.connect(bp);bp.connect(wg);wg.connect(m);w.start();osc.push(w);
 const pent=[NOTE.C5,NOTE.E5,NOTE.G5,NOTE.A4*2,NOTE.C6];
 const ids=[setInterval(()=>bell(c,m,pent[Math.floor(Math.random()*pent.length)],c.currentTime,2.4,.09),2600),setInterval(()=>shake(c,m,c.currentTime,12),7500)];
 setTimeout(()=>shake(c,m,c.currentTime,12),900);
 return()=>{ids.forEach(clearInterval);m.gain.setTargetAtTime(0,c.currentTime,.2);setTimeout(()=>{osc.forEach(n=>{try{n.stop()}catch{}});c.close()},800)};
}catch{return null}}
