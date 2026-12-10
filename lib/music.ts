// Background Christmas music: plays /music/christmas.mp3 on loop; if that file is missing, plays a built-in "Jingle Bells" instead.
let a:HTMLAudioElement|null=null,muted=false,duck=false,ctx:AudioContext|null=null,g:GainNode|null=null,synth=false,started=false,timer:ReturnType<typeof setTimeout>|undefined;
const vol=()=>muted?0:duck?.05:.22;
const N:Record<string,number>={C:523.25,D:587.33,E:659.25,F:698.46,G:783.99};
const TUNE='E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'.split(' ');
function sync(){if(a){a.volume=vol();}if(g&&ctx)g.gain.setTargetAtTime(vol()*.5,ctx.currentTime,.15)}
function playSynth(){
 if(synth)return;
 const AC=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!AC)return;
 ctx??=new AC();g??=ctx.createGain();g.connect(ctx.destination);synth=true;sync();ctx.resume();
 const loop=()=>{let t=ctx!.currentTime+.1;for(const s of TUNE){const f=N[s[0]],d=parseFloat(s.slice(1))*.34,o=ctx!.createOscillator(),e=ctx!.createGain();o.type='triangle';o.frequency.value=f;o.connect(e);e.connect(g!);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+.02);e.gain.exponentialRampToValueAtTime(.001,t+d*.95);o.start(t);o.stop(t+d);t+=d}
  timer=setTimeout(loop,(t-ctx!.currentTime+1.2)*1000)};
 loop();
}
function go(){
 if(started||!a)return;started=true;
 a.play().then(()=>off()).catch(e=>{if(e&&e.name==='NotAllowedError'){started=false}else{off();onGesture(playSynth)}});
}
function onGesture(f:()=>void){const s=()=>{if(synth)return;f();['pointerdown','keydown','touchstart'].forEach(e=>document.removeEventListener(e,s))};['pointerdown','keydown','touchstart'].forEach(e=>document.addEventListener(e,s))}
function off(){['pointerdown','keydown','touchstart'].forEach(e=>document.removeEventListener(e,go))}
export function musicInit(defaultMuted:boolean){
 if(a||typeof window==='undefined')return;
 try{const s=localStorage.getItem('musicMuted');muted=s===null?defaultMuted:s==='1'}catch{muted=defaultMuted}
 a=new Audio('/music/christmas.mp3');a.loop=true;a.preload='auto';a.volume=vol();
 a.addEventListener('error',()=>{if(!synth){off();started=true;onGesture(playSynth)}});
 ['pointerdown','keydown','touchstart'].forEach(e=>document.addEventListener(e,go));go();
}
export const isMuted=()=>muted;
export function setDuck(d:boolean){duck=d;sync()}
export function toggleMute(){muted=!muted;try{localStorage.setItem('musicMuted',muted?'1':'0')}catch{}if(a)a.muted=muted;sync();return muted}
export function musicStop(){clearTimeout(timer);a?.pause()}


