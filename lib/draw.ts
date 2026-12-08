// Shared canvas helpers: stroke painting and the faint guide outlines teams can unlock.
export const W=900,H=600,BG='#fbf6ea';
export type Pt=[number,number];
export type Data={t:'line';c:string;w:number;p:Pt[]}|{t:'stamp';e:string;x:number;y:number;s:number};
export type Stroke={id:number|null;cid:string;name:string;data:Data};
type Shape={k:'poly';p:Pt[];close?:boolean}|{k:'circle';x:number;y:number;r:number}|{k:'rect';x:number;y:number;w:number;h:number};
const poly=(p:Pt[],close=false):Shape=>({k:'poly',p,close});
const circle=(x:number,y:number,r:number):Shape=>({k:'circle',x,y,r});
const rect=(x:number,y:number,w:number,h:number):Shape=>({k:'rect',x,y,w,h});
const GUIDES:Record<string,Shape[]>={
 tree:[poly([[450,70],[340,220],[560,220]],true),poly([[450,170],[300,360],[600,360]],true),poly([[450,290],[260,490],[640,490]],true),rect(415,490,70,70),poly([[450,30],[458,55],[484,58],[464,74],[470,98],[450,85],[430,98],[436,74],[416,58],[442,55]],true)],
 snowman:[circle(450,455,115),circle(450,290,82),circle(450,165,56),rect(405,70,90,40),rect(385,108,130,14),poly([[368,285],[250,230]]),poly([[532,285],[650,230]]),circle(432,152,5),circle(468,152,5),poly([[450,168],[500,178],[450,184]],true)],
 sleigh:[poly([[210,300],[250,420],[640,420],[700,300]],true),poly([[210,300],[200,230],[300,230],[300,300]]),poly([[130,490],[720,490],[770,470],[780,430]]),poly([[260,420],[250,490]]),poly([[620,420],[630,490]]),circle(450,330,60),circle(540,340,48),circle(360,345,44)],
 reindeer:[circle(450,370,130),circle(450,455,30),circle(398,335,11),circle(502,335,11),poly([[375,265],[335,160],[285,115]]),poly([[350,185],[398,125]]),poly([[525,265],[565,160],[615,115]]),poly([[550,185],[502,125]]),circle(335,300,32),circle(565,300,32)],
 gift:[rect(250,270,400,260),rect(225,210,450,70),rect(430,210,40,320),poly([[450,210],[350,130],[400,95],[450,210]],true),poly([[450,210],[550,130],[500,95],[450,210]],true)],
 workshop:[rect(200,270,500,280),poly([[165,270],[450,100],[735,270]],true),rect(410,390,80,160),rect(235,320,110,90),rect(555,320,110,90),rect(600,130,48,100),poly([[300,100],[300,60],[400,60]])]
};
export function paintStroke(ctx:CanvasRenderingContext2D,s:Data){
 if(s.t==='stamp'){ctx.font=`${s.s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#000';ctx.fillText(s.e,s.x,s.y);return}
 ctx.strokeStyle=s.c;ctx.fillStyle=s.c;ctx.lineWidth=s.w;ctx.lineCap='round';ctx.lineJoin='round';
 if(s.p.length===1){ctx.beginPath();ctx.arc(s.p[0][0],s.p[0][1],s.w/2,0,Math.PI*2);ctx.fill();return}
 ctx.beginPath();ctx.moveTo(s.p[0][0],s.p[0][1]);for(const q of s.p.slice(1))ctx.lineTo(q[0],q[1]);ctx.stroke();
}
function paintGuide(ctx:CanvasRenderingContext2D,key:string){
 ctx.save();ctx.strokeStyle='rgba(60,90,140,.38)';ctx.lineWidth=4;ctx.setLineDash([14,10]);ctx.lineCap='round';ctx.lineJoin='round';
 for(const s of GUIDES[key]||[]){ctx.beginPath();
  if(s.k==='circle')ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
  else if(s.k==='rect')ctx.rect(s.x,s.y,s.w,s.h);
  else{ctx.moveTo(s.p[0][0],s.p[0][1]);for(const q of s.p.slice(1))ctx.lineTo(q[0],q[1]);if(s.close)ctx.closePath()}
  ctx.stroke()}
 ctx.restore();
}
export function paint(ctx:CanvasRenderingContext2D,strokes:Stroke[],guide:string|null,live?:Data|null){
 ctx.fillStyle=BG;ctx.fillRect(0,0,W,H);
 if(guide)paintGuide(ctx,guide);
 for(const s of [...strokes].sort((a,b)=>(a.id??Infinity)-(b.id??Infinity)))paintStroke(ctx,s.data);
 if(live)paintStroke(ctx,live);
}
