import {actor,db,bad,json,ROUNDS,kit,teamOf} from '../../../lib/server';
export const dynamic='force-dynamic';
export async function GET(){try{const a=await actor();if(!a)return bad('Please sign in',401);const sql=db();
 const [state]=await sql`SELECT rnd,phase,round_seconds,opened_at,expires_at,awarded FROM game_state WHERE id=1`;
 const rnd=Number(state.rnd),round=ROUNDS[rnd],total=round.items.length,host=a.role==='host';
 const team=host?0:await teamOf(a.name);
 const progress=await sql`SELECT team,unlocked FROM team_progress WHERE rnd=${rnd}`;
 const done=(t:number)=>Number(progress.find(p=>Number(p.team)===t)?.unlocked||0);
 const scoreRows=await sql`SELECT team,COALESCE(SUM(points),0)::int AS points FROM awards GROUP BY team`;
 const awards=await sql`SELECT rnd,team,points FROM awards ORDER BY rnd,team`;
 const players=await sql`SELECT name,team FROM players ORDER BY team,name`;
 const solved=await sql`SELECT team,idx,name FROM unlock_log WHERE rnd=${rnd} AND correct ORDER BY id`;
 const voteRows=await sql`SELECT team,COUNT(*)::int AS n FROM votes WHERE rnd=${rnd} GROUP BY team`;
 const mine=team?await sql`SELECT team FROM votes WHERE rnd=${rnd} AND voter=${a.name}`:[];
 const showCounts=host||['results','ended'].includes(String(state.phase));
 const feed=host?await sql`SELECT team,idx,name,answer,correct,at FROM unlock_log WHERE rnd=${rnd} ORDER BY id DESC LIMIT 30`:[];
 const unlockedN=team?done(team):0;
 const items=round.items.map((it,i)=>{const open=i<unlockedN;return{i,kind:it.kind,label:it.label,open,by:solved.find(s=>Number(s.team)===team&&Number(s.idx)===i)?.name,colors:open?it.colors:undefined,sizes:open?it.sizes:undefined,stamps:open?it.stamps:undefined}});
 const question=(t:number)=>{const n=done(t);return n<total?{idx:n,text:round.items[n].q}:null};
 const hostInfo=(t:number)=>{const n=done(t);return n<total?{answer:round.items[n].a.split('|')[0],hint:round.items[n].hint}:{answer:'',hint:''}};
 return json({role:a.role,name:a.name,team,serverNow:new Date().toISOString(),state,totalRounds:ROUNDS.length,
  round:{name:round.name,prompt:round.prompt,guide:round.guide,points:round.points,total},
  items:host?[]:items,
  my:team?{unlocked:unlockedN,question:question(team),kit:kit(rnd,unlockedN)}:null,
  teams:[1,2,3].map(t=>({team:t,unlocked:done(t),total,...(host?{question:question(t),...hostInfo(t)}:{})})),
  scores:[1,2,3].map(t=>({team:t,points:Number(scoreRows.find(s=>Number(s.team)===t)?.points||0)})),
  awards,players,feed,
  votes:{counts:showCounts?[1,2,3].map(t=>({team:t,n:Number(voteRows.find(v=>Number(v.team)===t)?.n||0)})):null,mine:mine.length?Number(mine[0].team):null}});
 }catch(e){console.error('STATE_ERROR',e);return bad('Database is not initialized or temporarily unavailable',500)}}
