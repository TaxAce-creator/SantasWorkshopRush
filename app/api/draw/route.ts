import {actor,db,bad,json,kit,teamOf,W,H,STAMP_SIZES} from '../../../lib/server';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{const a=await actor();if(!a)return bad('Please sign in',401);const u=new URL(req.url);const team=Number(u.searchParams.get('team'));const after=Number(u.searchParams.get('after')||0)||0;if(![1,2,3].includes(team))return bad('Unknown team');
 const sql=db();const [g]=await sql`SELECT rnd,phase FROM game_state WHERE id=1`;
 if(a.role==='player'){const open=['voting','results','ended'].includes(String(g.phase));if(team!==await teamOf(a.name)&&!open)return bad('Not your team canvas',403)}
 const strokes=await sql`SELECT id,cid,name,data FROM strokes WHERE rnd=${g.rnd} AND team=${team} AND NOT deleted AND id>${after} ORDER BY id LIMIT 2000`;
 const deleted=await sql`SELECT id FROM strokes WHERE rnd=${g.rnd} AND team=${team} AND deleted`;
 return json({rnd:g.rnd,strokes:strokes.map(s=>({id:Number(s.id),cid:s.cid,name:s.name,data:s.data})),deleted:deleted.map(d=>Number(d.id))});
 }catch(e){console.error('DRAW_GET_ERROR',e);return bad('Unable to load drawing',500)}}
export async function POST(req:Request){try{const a=await actor();if(a?.role!=='player')return bad('Participant login required',403);const b=await req.json();const sql=db();
 const [g]=await sql`SELECT rnd,phase,(expires_at+interval '2 seconds'>clock_timestamp()) AS live FROM game_state WHERE id=1`;
 if(g.phase!=='drawing'||!g.live)return bad('Drawing is closed',409);
 const team=await teamOf(a.name);if(!team)return bad('Unknown participant',403);
 if(b.undo){const r=await sql`UPDATE strokes SET deleted=TRUE WHERE id=(SELECT id FROM strokes WHERE rnd=${g.rnd} AND team=${team} AND name=${a.name} AND NOT deleted ORDER BY id DESC LIMIT 1) RETURNING id`;return json({ok:true,deleted_id:r.length?Number(r[0].id):null})}
 const prog=await sql`SELECT unlocked FROM team_progress WHERE rnd=${g.rnd} AND team=${team}`;const k=kit(Number(g.rnd),Number(prog[0]?.unlocked||0));
 const cid=String(b.cid||'');if(!/^[a-z0-9]{6,40}$/.test(cid))return bad('Bad stroke');
 const inside=(x:number,y:number)=>x>=0&&x<=W&&y>=0&&y<=H;let data;
 if(b.t==='line'){const pts=Array.isArray(b.p)?b.p:[];if(pts.length<1||pts.length>800)return bad('Bad stroke');
  if(!k.colors.includes(b.c)||!k.sizes.includes(b.w))return bad('That tool is still locked',403);
  const p:number[][]=pts.map((q:unknown[])=>[Math.round(Number(q[0])),Math.round(Number(q[1]))]);if(p.some((q:number[])=>!inside(q[0],q[1])))return bad('Bad stroke');
  data={t:'line',c:b.c,w:b.w,p};
 }else if(b.t==='stamp'){const x=Math.round(Number(b.x)),y=Math.round(Number(b.y));
  if(!k.stamps.includes(b.e)||!STAMP_SIZES.includes(b.s))return bad('That stamp is still locked',403);if(!inside(x,y))return bad('Bad stroke');
  data={t:'stamp',e:b.e,x,y,s:b.s};
 }else return bad('Bad stroke');
 const [{n}]=await sql`SELECT COUNT(*)::int AS n FROM strokes WHERE rnd=${g.rnd} AND team=${team}`;if(n>4000)return bad('Canvas is full',409);
 const r=await sql`INSERT INTO strokes(rnd,team,name,cid,data) VALUES(${g.rnd},${team},${a.name},${cid},${JSON.stringify(data)}::jsonb) RETURNING id`;
 return json({ok:true,id:Number(r[0].id)});
 }catch(e){console.error('DRAW_POST_ERROR',e);return bad('Stroke not saved, please retry',500)}}
