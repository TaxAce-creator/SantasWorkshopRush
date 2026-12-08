import {actor,db,bad,json} from '../../../lib/server';
export async function POST(req:Request){try{const a=await actor();if(a?.role!=='player')return bad('Participant login required',403);const b=await req.json();const idx=Number(b.idx);const answer=String(b.answer||'').slice(0,100).trim();if(!answer||!Number.isInteger(idx))return bad('Enter an answer');
 const sql=db();const [r]=await sql`SELECT submit_unlock(${a.name},${idx},${answer}) AS result`;return json(r.result);
 }catch(e){console.error('ANSWER_ERROR',e);return bad('Submission failed, please retry',500)}}
