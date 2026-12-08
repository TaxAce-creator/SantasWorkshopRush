import {actor,db,bad,json,ROUNDS} from '../../../lib/server';
export async function POST(req:Request){try{const a=await actor();if(a?.role!=='host')return bad('Host only',403);const {action,seconds,first,second}=await req.json();const sql=db();let rows;
 if(action==='start')rows=await sql`UPDATE game_state SET phase='ready',rnd=0,awarded=FALSE,opened_at=NULL,expires_at=NULL,updated_at=NOW() WHERE id=1 AND phase='intro' RETURNING phase`;
 else if(action==='open'){rows=await sql`UPDATE game_state SET phase='drawing',opened_at=clock_timestamp(),expires_at=clock_timestamp()+(round_seconds||' seconds')::interval,updated_at=NOW() WHERE id=1 AND phase='ready' RETURNING rnd`;
  if(rows.length)await sql`INSERT INTO team_progress(rnd,team) SELECT ${rows[0].rnd}::int,t FROM generate_series(1,3) t ON CONFLICT DO NOTHING`}
 else if(action==='voting')rows=await sql`UPDATE game_state SET phase='voting',updated_at=NOW() WHERE id=1 AND phase='drawing' RETURNING phase`;
 else if(action==='results')rows=await sql`UPDATE game_state SET phase='results',updated_at=NOW() WHERE id=1 AND phase='voting' RETURNING phase`;
 else if(action==='award'){const picks=[...new Set([first,second].map(Number).filter(t=>[1,2,3].includes(t)))];
  rows=await sql`UPDATE game_state SET awarded=TRUE,updated_at=NOW() WHERE id=1 AND phase='results' AND awarded=FALSE RETURNING rnd`;
  if(rows.length){const pts=ROUNDS[Number(rows[0].rnd)].points;for(const t of picks)await sql`INSERT INTO awards(rnd,team,points) VALUES(${rows[0].rnd},${t},${pts}) ON CONFLICT(rnd,team) DO NOTHING`}}
 else if(action==='next')rows=await sql`UPDATE game_state SET rnd=rnd+1,phase='ready',awarded=FALSE,opened_at=NULL,expires_at=NULL,updated_at=NOW() WHERE id=1 AND phase='results' AND awarded AND rnd<5 RETURNING phase`;
 else if(action==='end')rows=await sql`UPDATE game_state SET phase='ended',updated_at=NOW() WHERE id=1 AND phase='results' AND awarded AND rnd=5 RETURNING phase`;
 else if(action==='duration'){const n=Number(seconds);if(!Number.isInteger(n)||n<60||n>900)return bad('Choose 60 to 900 seconds');rows=await sql`UPDATE game_state SET round_seconds=${n},updated_at=NOW() WHERE id=1 AND phase IN ('intro','ready') RETURNING phase`}
 else if(action==='reset'){await sql`SELECT reset_workshop()`;return json({ok:true})}
 else return bad('Unknown action');
 if(!rows.length)return bad('Action not available right now. Refresh and try again.',409);return json({ok:true});
 }catch(e){console.error('HOST_ERROR',e);return bad('Unable to update the game',500)}}
