import {neon} from '@neondatabase/serverless';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {cookies} from 'next/headers';
import rounds from './rounds.json';
export type Item={kind:'color'|'brush'|'guide'|'stamp';label:string;colors?:{n:string;h:string}[];sizes?:number[];stamps?:string[];q:string;a:string;hint:string};
export type Round={name:string;prompt:string;guide:string;points:number;items:Item[]};
export const ROUNDS=rounds as Round[];
export const COOKIE='workshop_session';
export const W=900,H=600,BASE_COLOR='#111111',BASE_SIZE=4,STAMP_SIZES=[44,72,110];
export function db(){if(!process.env.DATABASE_URL)throw Error('DATABASE_URL missing');return neon(process.env.DATABASE_URL)}
export function sign(role:string,name:string){const msg=Buffer.from(JSON.stringify({role,name,exp:Date.now()+1000*60*60*8})).toString('base64url'); const sig=createHmac('sha256',process.env.SESSION_SECRET||'').update(msg).digest('base64url');return `${msg}.${sig}`;}
export function verify(token:string|undefined){try{if(!token||!process.env.SESSION_SECRET)return null;const [m,s]=token.split('.');const expected=createHmac('sha256',process.env.SESSION_SECRET).update(m).digest('base64url');if(!s||s.length!==expected.length||!timingSafeEqual(Buffer.from(s),Buffer.from(expected)))return null;const p=JSON.parse(Buffer.from(m,'base64url').toString());return p.exp>Date.now()&&['host','player'].includes(p.role)?p:null;}catch{return null}}
export async function actor(){return verify((await cookies()).get(COOKIE)?.value)}
export const bad=(message:string,status=400)=>Response.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
export const json=(x:unknown)=>Response.json(x,{headers:{'Cache-Control':'no-store'}});
// What a team may use once it has unlocked its first n items of a round.
export function kit(rnd:number,n:number){const items=ROUNDS[rnd].items.slice(0,n);return{
 colors:[BASE_COLOR,...items.flatMap(i=>i.colors?.map(c=>c.h)||[])],
 sizes:[BASE_SIZE,...items.flatMap(i=>i.sizes||[])],
 stamps:items.flatMap(i=>i.stamps||[]),
 guide:items.some(i=>i.kind==='guide')}}
export async function teamOf(name:string){const sql=db();const rows=await sql`SELECT team FROM players WHERE name=${name}`;return rows.length?Number(rows[0].team):0}
