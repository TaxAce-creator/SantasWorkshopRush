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
 workshop:[rect(330,300,240,200),poly([[305,300],[450,190],[595,300]],true),rect(425,410,50,90),rect(350,330,55,50),rect(495,330,55,50),rect(515,215,30,55),rect(395,262,110,26),rect(70,380,130,110),poly([[55,380],[135,320],[215,380]],true),rect(115,430,35,60),rect(210,420,90,70),poly([[198,420],[255,375],[312,420]],true),rect(700,370,140,120),poly([[685,370],[770,305],[855,370]],true),rect(755,435,35,55),rect(590,430,80,60),poly([[580,430],[630,390],[680,430]],true),rect(745,215,50,90),poly([[735,215],[770,170],[805,215]],true),circle(770,245,14),circle(100,90,38),poly([[848,490],[872,415],[896,490]],true),circle(200,555,30),circle(200,510,22),poly([[0,500],[900,500]]),poly([[425,500],[330,590]]),poly([[475,500],[570,590]])]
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
function bauble(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string,top:number){c.strokeStyle='#b9a37a';c.lineWidth=1.5;c.beginPath();c.moveTo(x,top);c.lineTo(x,y-r);c.stroke();c.fillStyle='#d9b45e';c.fillRect(x-4,y-r-5,8,6);c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='#ffffffaa';c.beginPath();c.ellipse(x-r*.35,y-r*.35,r*.22,r*.14,-.7,0,7);c.fill()}
function star(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string){c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.fill()}
function flake(c:CanvasRenderingContext2D,x:number,y:number,r:number){c.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI/3;c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x-Math.cos(a)*r,y-Math.sin(a)*r)}c.stroke()}
function holly(c:CanvasRenderingContext2D,x:number,y:number,s:number){c.fillStyle='#2f8f5b';for(const a of[-.6,.6,0]){c.save();c.translate(x,y);c.rotate(a-Math.PI/2);c.beginPath();c.ellipse(s,0,s,s*.38,0,0,7);c.fill();c.restore()}c.fillStyle='#c8283c';for(const[dx,dy]of[[-4,2],[4,2],[0,-4]]){c.beginPath();c.arc(x+dx*s/6,y+dy*s/6,s*.2,0,7);c.fill()}}
function bow(c:CanvasRenderingContext2D,x:number,y:number,s:number,col:string){c.fillStyle=col;for(const k of[-1,1]){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+k*s,y-s*.9,x+k*s*1.2,y);c.quadraticCurveTo(x+k*s,y+s*.9,x,y);c.fill()}c.beginPath();c.arc(x,y,s*.22,0,7);c.fill()}
const BULB=['#d94a5a','#e2b53f','#3f9d6b','#4a7fd0'];
export function scene(c:CanvasRenderingContext2D,rnd:number){
 c.save();c.globalAlpha=.55;
 // snowy ground + hills
 c.fillStyle='#e9f1f9';c.beginPath();c.moveTo(0,545);c.quadraticCurveTo(220,505,460,538);c.quadraticCurveTo(700,566,900,520);c.lineTo(900,600);c.lineTo(0,600);c.fill();
 c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,575);c.quadraticCurveTo(300,545,600,578);c.quadraticCurveTo(780,592,900,570);c.lineTo(900,600);c.lineTo(0,600);c.fill();
 // faint snowflakes
 c.strokeStyle='#9fb6d3';c.lineWidth=1.4;for(let i=0;i<22;i++)flake(c,(i*173+40)%880+10,((i*97)%360)+90,5+(i%3)*2);
 // garland swags with bulbs
 c.lineCap='round';for(let s=0;s<3;s++){const x0=s*300,x1=x0+300;c.strokeStyle='#2f7f55';c.lineWidth=9;c.beginPath();c.moveTo(x0,6);c.quadraticCurveTo((x0+x1)/2,70,x1,6);c.stroke();c.strokeStyle='#58b383';c.lineWidth=3;c.setLineDash([2,9]);c.beginPath();c.moveTo(x0,6);c.quadraticCurveTo((x0+x1)/2,70,x1,6);c.stroke();c.setLineDash([]);
  for(let i=1;i<6;i++){const t=i/6,x=(1-t)*(1-t)*x0+2*t*(1-t)*((x0+x1)/2)+t*t*x1,y=(1-t)*(1-t)*6+2*t*(1-t)*70+t*t*6;c.fillStyle=BULB[(i+s)%4];c.beginPath();c.arc(x,y+7,6,0,7);c.fill()}}
 // corner holly
 holly(c,38,128,22);holly(c,862,128,22);
 // round-specific hanging decor
 const sets:[number,number,number,string][][]=[
  [[110,170,26,'#d94a5a'],[210,215,22,'#e2b53f'],[320,185,28,'#4a7fd0'],[450,225,24,'#d94a5a'],[580,190,27,'#3f9d6b'],[690,220,23,'#e2b53f'],[790,175,26,'#d94a5a']],
  [[130,190,22,'#bfe0f5'],[260,230,25,'#ffffff'],[400,180,22,'#bfe0f5'],[540,235,24,'#ffffff'],[670,190,26,'#bfe0f5'],[790,225,22,'#ffffff']],
  [[120,200,20,'#e2b53f'],[250,175,26,'#4a7fd0'],[390,230,22,'#e2b53f'],[520,185,27,'#d94a5a'],[650,225,21,'#e2b53f'],[780,190,25,'#4a7fd0']],
  [[110,185,26,'#c8283c'],[240,225,22,'#3f9d6b'],[370,185,26,'#c8283c'],[500,230,22,'#e2b53f'],[630,190,26,'#c8283c'],[760,225,22,'#3f9d6b']],
  [[120,215,22,'#9a6ad0'],[250,185,26,'#d94a5a'],[390,230,22,'#e2b53f'],[520,190,27,'#3f9d6b'],[660,225,22,'#9a6ad0'],[790,190,25,'#d94a5a']],
  [[110,180,25,'#d94a5a'],[230,225,22,'#e2b53f'],[360,185,27,'#3f9d6b'],[490,230,22,'#4a7fd0'],[620,190,27,'#d94a5a'],[750,228,23,'#e2b53f'],[840,185,20,'#3f9d6b']]];
 const mode=Math.max(0,Math.min(5,rnd));
 sets[mode].forEach(([x,y,r,col],i)=>{const top=40+Math.round(18*Math.sin(x/95));if(mode===1&&i%2){c.strokeStyle='#b9a37a';c.lineWidth=1.5;c.beginPath();c.moveTo(x,top);c.lineTo(x,y-r);c.stroke();c.strokeStyle='#9fb6d3';c.lineWidth=2.5;flake(c,x,y,r)}else if(mode===2&&i%2){c.strokeStyle='#b9a37a';c.lineWidth=1.5;c.beginPath();c.moveTo(x,top);c.lineTo(x,y-r);c.stroke();star(c,x,y,r+4,'#e2b53f')}else bauble(c,x,y,r,col,top)});
 if(mode===0||mode===5)for(const[x,y]of[[70,470],[830,470]]){c.fillStyle='#0f5d3f';c.beginPath();c.moveTo(x-34,y+60);c.lineTo(x,y-60);c.lineTo(x+34,y+60);c.fill();star(c,x,y-64,10,'#e2b53f')}
 if(mode===4){bow(c,450,555,34,'#d94a5a');bow(c,80,520,22,'#e2b53f');bow(c,820,520,22,'#e2b53f')}
 if(mode===3)for(const[x,y]of[[70,480],[830,480]])star(c,x,y,22,'#e2b53f');
 c.restore();
}export function paint(ctx:CanvasRenderingContext2D,strokes:Stroke[],guide:string|null,live?:Data|null,rnd=0){
 ctx.fillStyle=BG;ctx.fillRect(0,0,W,H);scene(ctx,rnd);
 if(guide)paintGuide(ctx,guide);
 for(const s of [...strokes].sort((a,b)=>(a.id??Infinity)-(b.id??Infinity)))paintStroke(ctx,s.data);
 if(live)paintStroke(ctx,live);
}

