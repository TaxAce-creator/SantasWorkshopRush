import {actor,db,bad,json,teamOf} from '../../../lib/server';
export async function POST(req:Request){try{const a=await actor();if(a?.role!=='player')return bad('Participant login required',403);const {team}=await req.json();const t=Number(team);if(![1,2,3].includes(t))return bad('Unknown team');
 const sql=db();const [g]=await sql`SELECT rnd,phase FROM game_state WHERE id=1`;if(g.phase!=='voting')return bad('Voting is not open',409);
 if(t===await teamOf(a.name))return bad('You cannot vote for your own team',403);
 await sql`INSERT INTO votes(rnd,voter,team) VALUES(${g.rnd},${a.name},${t}) ON CONFLICT(rnd,voter) DO UPDATE SET team=excluded.team`;return json({ok:true});
 }catch(e){console.error('VOTE_ERROR',e);return bad('Vote failed, please retry',500)}}
