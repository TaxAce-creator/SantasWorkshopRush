'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {W,H,paint,type Stroke,type Data,type Pt} from '../lib/draw';
import {prop,PROPS,startBed} from '../lib/sfx';
import {musicInit,isMuted,setDuck,toggleMute} from '../lib/music';
function MusicBtn({host,duck}:{host:boolean,duck:boolean}){const [m,setM]=useState(true);useEffect(()=>{musicInit(!host);setM(isMuted())},[host]);useEffect(()=>{setDuck(duck)},[duck]);return <button className="musicBtn" onClick={()=>setM(toggleMute())} aria-label="Toggle background music" title="Background music">{m?'🔇 Music off':'🎵 Music on'}</button>}
type Kit={colors:string[];sizes:number[];stamps:string[];guide:boolean};
type Q={idx:number;text:string}|null;
type Game={role:'host'|'player';name:string;team:number;serverNow:string;
 state:{rnd:number;phase:string;round_seconds:number;opened_at:string|null;expires_at:string|null;awarded:boolean};totalRounds:number;
 round:{name:string;prompt:string;guide:string;points:number;total:number};
 items:{i:number;kind:string;label:string;open:boolean;by?:string}[];
 my:{unlocked:number;question:Q;kit:Kit}|null;
 teams:{team:number;unlocked:number;total:number;question?:Q;answer?:string;hint?:string}[];
 scores:{team:number;points:number}[];awards:{rnd:number;team:number;points:number}[];players:{name:string;team:number}[];
 feed:{team:number;idx:number;name:string;answer:string;correct:boolean;at:string}[];
 votes:{counts:{team:number;n:number}[]|null;mine:number|null}};
type Tool={mode:'pen'|'stamp';color:string;size:number;stamp:string;stampSize:number};
const NAMES=['Ms Ivy','Ericka','Ms Joyce','Skylar','Fayne','Ms Nat','Sir Lyndon','Gabe','Alliah','Yesenia','Rachel','Ms Jessel','Sir Joe','Ms Carissa','Ms Cassandra','Melvin','Annalyn','Lyka','Amber'];
const WELCOME="Ho ho ho! Welcome, merry makers, to Santa's Workshop Rush! Six rounds of festive fast drawing await. Each team shares one canvas, but your toolbox starts almost empty. Answer Santa's questions to unlock new colors, brushes, stamps and guides for your whole team. When the timer ends, everyone votes for their favorite drawing, but never for your own team. The two best drawings earn points, and the final round is worth double. Only the Game Master starts each round. Now grab your device, work together, and make Santa proud!";
const fmt=(s:number)=>`${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;
const post=async(url:string,body:unknown)=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error);return d};

// Polls one team's strokes and keeps them in a ref so the canvas can repaint without re-rendering the page.
function useStrokes(team:number,rnd:number,on:boolean,ms:number){
 const list=useRef<Stroke[]>([]),after=useRef(0),[ver,setVer]=useState(0);
 const bump=useCallback(()=>setVer(v=>v+1),[]);
 useEffect(()=>{list.current=[];after.current=0;bump()},[team,rnd,bump]);
 useEffect(()=>{if(!on||!team)return;let stop=false,busy=false;
  const poll=async()=>{if(busy)return;busy=true;try{const r=await fetch(`/api/draw?team=${team}&after=${after.current}`,{cache:'no-store'});if(!r.ok)return;const d=await r.json();if(stop||d.rnd!==rnd)return;let changed=false;
   for(const s of d.strokes as Stroke[]){const have=list.current.find(x=>x.cid===s.cid);if(have){if(have.id===null){have.id=s.id;changed=true}}else{list.current.push(s);changed=true}after.current=Math.max(after.current,s.id as number)}
   const gone=new Set<number>(d.deleted),before=list.current.length;list.current=list.current.filter(x=>x.id===null||!gone.has(x.id));if(list.current.length!==before)changed=true;
   if(changed)bump()}catch{}finally{busy=false}};
  poll();const t=setInterval(poll,ms);return()=>{stop=true;clearInterval(t)}},[team,rnd,on,ms,bump]);
 return {list,ver,bump};
}
function Board({list,ver,guide,canDraw,tool,onCommit}:{list:React.MutableRefObject<Stroke[]>;ver:number;guide:string|null;canDraw:boolean;tool?:Tool;onCommit?:(d:Data)=>void}){
 const ref=useRef<HTMLCanvasElement>(null),cur=useRef<Pt[]|null>(null);
 const redraw=useCallback((live?:Data|null)=>{const ctx=ref.current?.getContext('2d');if(ctx)paint(ctx,list.current,guide,live)},[guide,list]);
 useEffect(()=>{redraw()},[ver,redraw]);
 const pt=(e:React.PointerEvent):Pt=>{const r=ref.current!.getBoundingClientRect();return[Math.max(0,Math.min(W,Math.round((e.clientX-r.left)/r.width*W))),Math.max(0,Math.min(H,Math.round((e.clientY-r.top)/r.height*H)))]};
 const liveData=():Data=>({t:'line',c:tool!.color,w:tool!.size,p:cur.current||[]});
 const down=(e:React.PointerEvent<HTMLCanvasElement>)=>{if(!canDraw||!tool)return;e.currentTarget.setPointerCapture(e.pointerId);const p=pt(e);
  if(tool.mode==='stamp'){if(tool.stamp)onCommit?.({t:'stamp',e:tool.stamp,x:p[0],y:p[1],s:tool.stampSize});return}
  cur.current=[p];redraw(liveData())};
 const move=(e:React.PointerEvent)=>{if(!cur.current)return;const p=pt(e),l=cur.current[cur.current.length-1];if(Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])<3)return;if(cur.current.length<790)cur.current.push(p);redraw(liveData())};
 const up=()=>{if(!cur.current||!tool)return;const p=cur.current;cur.current=null;onCommit?.({t:'line',c:tool.color,w:tool.size,p})};
 return <canvas ref={ref} width={W} height={H} className={canDraw?'board live':'board'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}/>;
}
function Preview({team,rnd,on,ms,title,badge,footer}:{team:number;rnd:number;on:boolean;ms:number;title:string;badge?:React.ReactNode;footer?:React.ReactNode}){
 const s=useStrokes(team,rnd,on,ms);
 return <div className={`preview t${team}`}><div className="pvHead"><b>{title}</b>{badge}</div><Board list={s.list} ver={s.ver} guide={null} canDraw={false}/>{footer}</div>;
}
function Props(){return <div className="props"><span>Festive sounds</span>{PROPS.map(([k,l])=><button key={k} onClick={()=>prop(k)}>{l}</button>)}</div>}

function DrawScreen({game,remaining,refresh}:{game:Game;remaining:number;refresh:()=>void}){
 const my=game.my!,rnd=game.state.rnd,open=game.state.phase==='drawing'&&remaining>0;
 const s=useStrokes(game.team,rnd,true,1200);
 const [tool,setTool]=useState<Tool>({mode:'pen',color:'#111111',size:4,stamp:'',stampSize:72});
 const [showGuide,setShowGuide]=useState(true),[answer,setAnswer]=useState(''),[msg,setMsg]=useState(''),[banner,setBanner]=useState(''),[busy,setBusy]=useState(false);
 const prev=useRef(my.unlocked);
 useEffect(()=>{if(my.unlocked>prev.current){const it=game.items[my.unlocked-1];setBanner(`🔓 ${it?.label||'New tool'} unlocked${it?.by?` by ${it.by}`:''}!`);prop('chime');const t=setTimeout(()=>setBanner(''),5000);prev.current=my.unlocked;return()=>clearTimeout(t)}prev.current=my.unlocked},[my.unlocked,game.items]);
 const commit=(d:Data)=>{if(!open)return;const cid=Math.random().toString(36).slice(2,12)+Date.now().toString(36);const st:Stroke={id:null,cid,name:game.name,data:d};s.list.current.push(st);s.bump();
  const drop=(m?:string)=>{s.list.current=s.list.current.filter(x=>x!==st);s.bump();if(m)setMsg(m)};
  post('/api/draw',{...d,cid}).then(j=>{if(j.id)st.id=j.id;else drop()}).catch(e=>drop((e as Error).message))};
 const undo=async()=>{try{const j=await post('/api/draw',{undo:true});if(j.deleted_id){s.list.current=s.list.current.filter(x=>x.id!==j.deleted_id);s.bump()}}catch(e){setMsg((e as Error).message)}};
 async function submit(e:React.FormEvent){e.preventDefault();if(!my.question)return;setBusy(true);setMsg('');try{const j=await post('/api/answer',{idx:my.question.idx,answer});setMsg(j.message);if(j.ok)setAnswer('');await refresh()}catch(er){setMsg((er as Error).message)}finally{setBusy(false)}}
 const k=my.kit,guide=k.guide&&showGuide?game.round.guide:null;
 return <section className="drawGrid"><div className="drawMain">
  {banner&&<div className="unlockBanner">{banner}</div>}
  <div className="boardWrap"><Board list={s.list} ver={s.ver} guide={guide} canDraw={open} tool={tool} onCommit={commit}/>{!open&&<div className="lockedMsg">{remaining<=0?"Time's up! The Game Master will start voting.":'Waiting for the Game Master to open the workshop.'}</div>}</div>
  <div className="toolbar">
   <div className="tgroup"><button className={tool.mode==='pen'?'on':''} onClick={()=>setTool({...tool,mode:'pen'})}>✏️ Pen</button>
    {k.colors.map(c=><button key={c} className={`sw${tool.mode==='pen'&&tool.color===c?' on':''}`} style={{background:c}} aria-label={`Color ${c}`} onClick={()=>setTool({...tool,mode:'pen',color:c})}/>)}</div>
   <div className="tgroup">{[...k.sizes].sort((a,b)=>a-b).map(z=><button key={z} className={`sz${tool.mode==='pen'&&tool.size===z?' on':''}`} onClick={()=>setTool({...tool,mode:'pen',size:z})}><i style={{width:Math.min(z,20),height:Math.min(z,20)}}/></button>)}</div>
   {k.stamps.length>0&&<div className="tgroup">{k.stamps.map(e=><button key={e} className={`st${tool.mode==='stamp'&&tool.stamp===e?' on':''}`} onClick={()=>setTool({...tool,mode:'stamp',stamp:e})}>{e}</button>)}
    {[44,72,110].map((z,i)=><button key={z} className={tool.stampSize===z?'on':''} onClick={()=>setTool({...tool,mode:'stamp',stampSize:z,stamp:tool.stamp||k.stamps[0]})}>{['S','M','L'][i]}</button>)}</div>}
   <div className="tgroup"><button onClick={undo} disabled={!open}>↩ Undo mine</button>{k.guide&&<button className={showGuide?'on':''} onClick={()=>setShowGuide(v=>!v)}>Guide {showGuide?'on':'off'}</button>}</div>
  </div></div>
  <aside className="side">
   <div className="quiz"><h2>Santa's Quiz</h2>
    {my.question?<><p className="qText">{my.question.text}</p><p className="muted">Any teammate can answer. The first correct answer unlocks <b>{game.items[my.question.idx]?.label}</b> for the whole team.</p>
     <form onSubmit={submit}><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Type your answer" maxLength={100} disabled={!open||busy} autoComplete="off"/><button className="primary" disabled={!open||busy||!answer.trim()}>Unlock it</button></form></>
     :<p className="qText">🎉 Everything is unlocked! Keep drawing.</p>}
    {msg&&<p className="result">{msg}</p>}</div>
   <div className="kit"><h3>Your team's toolbox</h3><ul>{game.items.map(it=><li key={it.i} className={it.open?'open':'locked'}>{it.open?'🔓':'🔒'} {it.label}{it.by&&<small> · {it.by}</small>}</li>)}</ul></div>
   <div className="kit"><h3>Other teams</h3>{game.teams.filter(t=>t.team!==game.team).map(t=><p key={t.team} className="muted">Team {t.team}: {t.unlocked}/{t.total} unlocked</p>)}</div>
  </aside></section>;
}

export default function Home(){
 const [game,setGame]=useState<Game|null>(null),[role,setRole]=useState<'host'|'player'>('player'),[name,setName]=useState(''),[pin,setPin]=useState(''),[pwd,setPwd]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[now,setNow]=useState(Date.now()),[playing,setPlaying]=useState(false),[pickA,setPickA]=useState(0),[pickB,setPickB]=useState(0);
 const skew=useRef(0),stopBed=useRef<(()=>void)|null>(null),speechId=useRef(0);
 const refresh=useCallback(async()=>{try{const r=await fetch('/api/state',{cache:'no-store'});if(r.status===401){setGame(null);return}if(r.ok){const d=await r.json();skew.current=Date.parse(d.serverNow)-Date.now();setGame(d)}}catch{}},[]);
 useEffect(()=>{refresh();const p=setInterval(refresh,1600),c=setInterval(()=>setNow(Date.now()),250);return()=>{clearInterval(p);clearInterval(c)}},[refresh]);
 async function login(e:React.FormEvent){e.preventDefault();setBusy(true);setErr('');try{await post('/api/auth',role==='host'?{role,password:pwd}:{role,name,pin});await refresh()}catch(er){setErr((er as Error).message)}finally{setBusy(false)}}
 async function act(action:string,extra?:object){setBusy(true);setErr('');try{await post('/api/host',{action,...extra});await refresh()}catch(er){setErr((er as Error).message)}finally{setBusy(false)}}
 async function logout(){stopIntro();await fetch('/api/auth',{method:'DELETE'});setGame(null)}
 function stopIntro(){speechId.current++;try{window.speechSynthesis?.cancel()}catch{}stopBed.current?.();stopBed.current=null;setPlaying(false)}
 function startIntro(){stopIntro();setPlaying(true);stopBed.current=startBed();if(!('speechSynthesis'in window))return;const id=++speechId.current,x=new SpeechSynthesisUtterance(WELCOME);x.pitch=.7;x.rate=.9;x.onend=x.onerror=()=>{if(speechId.current===id)setTimeout(()=>{if(speechId.current===id)stopIntro()},2500)};window.speechSynthesis.speak(x)}
 useEffect(()=>()=>{speechId.current++;try{window.speechSynthesis?.cancel()}catch{}stopBed.current?.()},[]);
 const phase=game?.state.phase||'intro',rnd=game?.state.rnd||0;
 useEffect(()=>{if(phase!=='intro')stopIntro()},[phase]);
 useEffect(()=>{setPickA(0);setPickB(0)},[rnd]);
 const remaining=game?.state.expires_at?Math.max(0,Math.ceil((new Date(game.state.expires_at).getTime()-(now+skew.current))/1000)):game?.state.round_seconds||300;

 if(!game)return <main className="login"><div className="brand">🎄 SANTA'S WORKSHOP RUSH</div><h1>Enter the Workshop</h1><p>Join the live Christmas drawing challenge.</p><div className="tabs"><button className={role==='player'?'selected':''} onClick={()=>setRole('player')}>Participant</button><button className={role==='host'?'selected':''} onClick={()=>setRole('host')}>Game Master</button></div><form onSubmit={login}>{role==='player'?<><label>Participant name</label><select value={name} onChange={e=>setName(e.target.value)} required><option value="">Select your name</option>{NAMES.map(n=><option key={n}>{n}</option>)}</select><label>Your private access PIN</label><input type="password" value={pin} onChange={e=>setPin(e.target.value)} required placeholder="Access PIN"/></>:<><label>Game Master password</label><input type="password" value={pwd} onChange={e=>setPwd(e.target.value)} required placeholder="Host password"/></>}<button className="primary" disabled={busy}>Enter the Workshop</button></form>{err&&<p className="error">{err}</p>}</main>;
 const isHost=game.role==='host',myTeam=game.team,counts=game.votes.counts;
 const ranked=counts?[...counts].sort((a,b)=>b.n-a.n||a.team-b.team):[];
 const a=pickA||ranked[0]?.team||1,b=pickB||ranked[1]?.team||2,tie=ranked.length===3&&ranked[1].n===ranked[2].n;
 const roundAwards=game.awards.filter(x=>x.rnd===rnd);
 const last=rnd===game.totalRounds-1;

 if(phase==='intro')return <div className="intro"><MusicBtn host={isHost} duck={playing}/>
  <div className="stars"/><div className="moon"/>
  <div className="lights">{[...Array(26)].map((_,i)=><i key={i} className={`bulb c${i%4}`}/>)}</div>
  {[...Array(46)].map((_,i)=>{const z=2+(i*5)%5;return <span key={i} className="flake" style={{left:`${(i*29)%100}%`,width:z,height:z,animationDuration:`${10+(i*5)%10}s`,animationDelay:`-${(i*3)%16}s`}}/>})}
  <svg className="shopSvg" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
   <path d="M0 250 Q220 190 450 245 T900 230 T1200 215 V420 H0Z" fill="#8fa8c8"/>
   {[[90,250,60],[170,262,44],[330,262,50],[400,270,36]].map(([x,y,h],i)=><g key={i}><polygon points={`${x-h*.45},${y+h} ${x},${y-h} ${x+h*.45},${y+h}`} fill="#13294a"/><polygon points={`${x-h*.2},${y-h*.4} ${x},${y-h} ${x+h*.2},${y-h*.4}`} fill="#eef4fb"/></g>)}
   <path d="M0 330 Q250 270 520 325 T1000 305 T1200 300 V420 H0Z" fill="#cfdceb"/>
   <g transform="translate(522 91) scale(.75)">
   <rect x="400" y="215" width="400" height="150" fill="#4a2c28"/>
   <polygon points="370,222 600,98 830,222" fill="#2a1a1c"/><polygon points="370,222 600,98 830,222 806,222 600,114 394,222" fill="#f5f9fd"/>
   <rect x="690" y="108" width="40" height="70" fill="#5a3732"/><rect x="684" y="102" width="52" height="12" rx="4" fill="#f5f9fd"/>
   <rect x="575" y="290" width="50" height="75" rx="2" fill="#1d1012"/><circle cx="612" cy="330" r="3" fill="#e9cf93"/>
   {[[430,255],[490,255],[700,255],[760,255]].map(([x,y],i)=><g key={i}><rect className={`win w${i%3}`} x={x} y={y} width="42" height="50" rx="2"/><path d={`M${x+21} ${y}V${y+50}M${x} ${y+25}H${x+42}`} stroke="#4a2c28" strokeWidth="3"/></g>)}</g>
   <path d="M0 365 Q300 335 620 360 T1200 350 V420 H0Z" fill="#f6f9fd"/>
   {[[250,360,54],[330,368,38],[560,364,44],[640,368,34]].map(([x,y,h],i)=><g key={i}><polygon points={`${x-h*.45},${y} ${x},${y-h*1.5} ${x+h*.45},${y}`} fill="#0f2a2a"/><polygon points={`${x-h*.22},${y-h*.9} ${x},${y-h*1.5} ${x+h*.22},${y-h*.9}`} fill="#eef4fb"/></g>)}
  </svg>
  <div className="smoke s1"/><div className="smoke s2"/><div className="smoke s3"/>
  <div className="introTop"><span>{isHost?'GAME MASTER':'PARTICIPANT'} · {game.name}{myTeam?` · Team ${myTeam}`:''}</span><button onClick={logout}>Exit</button></div>
  <div className="introContent">
   <div className="eyebrow">The North Pole presents</div>
   <h1 className="title"><span className="script">Santa's Workshop</span><span className="rush">RUSH</span></h1><div className="orn">&#10022;</div>
   <p className="tagline">Answer. Unlock. Draw. Six rounds of snowy-night fast drawing for the whole team.</p>
   {isHost?<><div className="buttonRow introBtns"><button className={playing?'stopBtn':''} onClick={playing?stopIntro:startIntro}>{playing?'■ Stop Welcome':'▶ Play Christmas Welcome'}</button><button className="primary" disabled={busy} onClick={()=>{stopIntro();act('start')}}>Begin game</button></div><Props/></>
    :<p className="waitIntro">The Game Master will open the workshop soon&hellip;</p>}
   {err&&<p className="error">{err}</p>}
  </div></div>;

 return <div className="shell"><MusicBtn host={isHost} duck={playing}/>
  <header><div><div className="brand">🎄 SANTA'S WORKSHOP RUSH</div><span className="muted">{isHost?'GAME MASTER':'PARTICIPANT'} · {game.name}{myTeam?` · Team ${myTeam}`:''}</span></div>
   <div className="headRight"><strong>ROUND {rnd+1} / {game.totalRounds}</strong><strong className="timer">{phase==='drawing'?fmt(remaining):'--:--'}</strong><button onClick={logout}>Exit</button></div></header>
  <div className="leaderboard">{game.scores.map(s=><div key={s.team} className={`team t${s.team}${s.team===myTeam?' mine':''}`}><span>TEAM {s.team}{s.team===myTeam?' (you)':''}</span><b>{s.points} pts</b></div>)}</div>

  {isHost&&<div className="hostbar"><div className="hostMain">
   {phase==='ready'&&<><label>Drawing time</label><select defaultValue={String(game.state.round_seconds)} onChange={e=>act('duration',{seconds:Number(e.target.value)})}>{[[120,'2 minutes'],[180,'3 minutes'],[240,'4 minutes'],[300,'5 minutes'],[360,'6 minutes'],[480,'8 minutes'],[600,'10 minutes']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button className="primary" disabled={busy} onClick={()=>act('open')}>Open the workshop (start timer)</button></>}
   {phase==='drawing'&&<><span className="count">Drawing in progress</span><button className="primary" disabled={busy} onClick={()=>act('voting')}>End drawing, start voting</button></>}
   {phase==='voting'&&<><span className="count">Votes in: {counts?counts.reduce((n,c)=>n+c.n,0):0} of {game.players.length}</span><button className="primary" disabled={busy} onClick={()=>act('results')}>Close voting, show results</button></>}
   {phase==='results'&&!game.state.awarded&&<><label>1st</label><select value={a} onChange={e=>setPickA(Number(e.target.value))}>{[1,2,3].map(t=><option key={t} value={t}>Team {t}</option>)}</select><label>2nd</label><select value={b} onChange={e=>setPickB(Number(e.target.value))}>{[1,2,3].map(t=><option key={t} value={t}>Team {t}</option>)}</select><button className="primary" disabled={busy||a===b} onClick={()=>act('award',{first:a,second:b})}>Award {game.round.points} points each</button>{tie&&<span className="warn">Tie for 2nd place: choose who earns the points.</span>}</>}
   {phase==='results'&&game.state.awarded&&<button className="primary" disabled={busy} onClick={()=>act(last?'end':'next')}>{last?'Finish game':'Next round'}</button>}
   {phase==='ready'&&<span className="muted">Next up: {game.round.name}</span>}
  </div><Props/><button className="danger" onClick={()=>{if(confirm('Reset the ENTIRE game and erase ALL scores, drawings and votes?'))act('reset')}}>Reset game</button></div>}
  {err&&<p className="error">{err}</p>}

  {phase==='ready'&&<section className="card readyCard"><div className="eyebrow">ROUND {rnd+1} OF {game.totalRounds}{last?' · DOUBLE POINTS':''}</div><h1>{game.round.name}</h1><p className="story">{game.round.prompt}</p>
   <ul className="rules"><li>Your team shares one canvas. Everyone draws at the same time.</li><li>Your toolbox starts nearly empty: black pen only.</li><li>Answer Santa's Quiz to unlock colors, brushes, guides and stamps for the whole team.</li><li>When time is up, everyone votes, but never for their own team.</li></ul>
   <p className="phase">{isHost?'Press Open the workshop when everyone is ready.':'Waiting for the Game Master to open the workshop.'}</p></section>}

  {phase==='drawing'&&!isHost&&game.my&&<><div className="promptBar"><b>{game.round.name}:</b> {game.round.prompt}</div><DrawScreen game={game} remaining={remaining} refresh={refresh}/></>}
  {phase==='drawing'&&isHost&&<><div className="promptBar"><b>{game.round.name}:</b> {game.round.prompt}</div>
   <section className="gallery">{game.teams.map(t=><Preview key={t.team} team={t.team} rnd={rnd} on ms={1500} title={`Team ${t.team}`} badge={<span className="pill">{t.unlocked}/{t.total} unlocked</span>} footer={<div className="hostInfo">{t.question?<><p><b>Q{t.question.idx+1}:</b> {t.question.text}</p><p className="ans">Answer: <b>{t.answer}</b> <small>· Hint: {t.hint}</small></p></>:<p className="ans">All unlocked.</p>}</div>}/>)}</section>
   <section className="card feed"><h3>Recent answers</h3>{game.feed.length===0?<p className="muted">No answers yet.</p>:game.feed.slice(0,12).map((f,i)=><p key={i}><span className={f.correct?'correct':'incorrect'}>{f.correct?'Correct':'Wrong'}</span> · <b>{f.name}</b> (Team {f.team}, Q{f.idx+1}): {f.answer}</p>)}</section></>}

  {(phase==='voting'||phase==='results')&&<><div className="promptBar"><b>{game.round.name}:</b> {phase==='voting'?'Vote for your favorite drawing. You cannot vote for your own team.':'Results are in!'}</div>
   <section className="gallery">{[1,2,3].map(t=>{const n=counts?.find(c=>c.team===t)?.n;const won=roundAwards.some(x=>x.team===t);
    return <Preview key={t} team={t} rnd={rnd} on ms={4000} title={t===myTeam?`Team ${t} (your drawing)`:`Team ${t}`} badge={<>{won&&<span className="pill gold">+{game.round.points} pts</span>}{n!==undefined&&<span className="pill">{n} vote{n===1?'':'s'}</span>}</>}
     footer={!isHost&&phase==='voting'?<button className={game.votes.mine===t?'primary':''} disabled={t===myTeam} onClick={()=>post('/api/vote',{team:t}).then(refresh).catch(e=>setErr((e as Error).message))}>{t===myTeam?'Your team':game.votes.mine===t?'✓ Your vote':`Vote for Team ${t}`}</button>:undefined}/>})}</section>
   {phase==='results'&&game.state.awarded&&<section className="card"><h2>Round result</h2><p>{roundAwards.length?`${roundAwards.map(x=>`Team ${x.team}`).join(' and ')} earn${roundAwards.length===1?'s':''} ${game.round.points} points each!`:'No points awarded this round.'}</p></section>}</>}

  {phase==='ended'&&<section className="card finale"><div className="eyebrow">MERRY CHRISTMAS</div><h1>🎄 The workshop is closed!</h1>
   {(()=>{const top=Math.max(...game.scores.map(s=>s.points)),win=game.scores.filter(s=>s.points===top);return <p className="story">{win.length>1?`It's a tie between ${win.map(s=>`Team ${s.team}`).join(' and ')}`:`Team ${win[0].team} wins`} with {top} points! Thank you for playing.</p>})()}
   <div className="leaderboard big">{[...game.scores].sort((x,y)=>y.points-x.points).map(s=><div key={s.team} className={`team t${s.team}`}><span>TEAM {s.team}</span><b>{s.points} pts</b></div>)}</div></section>}
  <footer>One Game Master runs every round · Shared team canvas · Votes decide the winners · Santa's Workshop Rush</footer>
 </div>;
}




