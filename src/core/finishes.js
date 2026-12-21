import * as T from 'three'
import {onDepartures} from './departures.js'

// Opal glass for lit fixtures. Batch them separately so they stay bright under the roof.
export const opal=new T.MeshStandardMaterial({color:0xffe6b2,emissive:0xffcd80,emissiveIntensity:.88})

// All textures are drawn locally. The photographs are visual references only.
const cache=new Map()
function paint(key,w,h,fn,Material=T.MeshBasicMaterial){
 if(cache.has(key))return cache.get(key)
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d')
 // Repainting starts from the same context state as the first drawing.
 g.save();fn(g,w,h);g.restore()
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=4
 const mat=new Material({map})
 cache.set(key,mat)
 return mat
}
const ink='#14202b'

// Boards that repaint with live departures. `rows` returns false to keep the
// placeholder drawing, e.g. when there is nothing to show for this board.
const screens=new Map()
let departed=null
function repaint({map,base,rows}){
 const c=map.image,g=c.getContext('2d')
 const due=departed?.filter(d=>d.time>Date.now()-30000)
 g.save();base(g,c.width,c.height);g.restore()
 if(due){
   g.save()
   if(rows(g,c.width,c.height,due)===false){g.restore();g.save();base(g,c.width,c.height)}
   g.restore()
 }
 map.needsUpdate=true
}
function live(mat,base,rows){
 if(screens.has(mat))return mat
 const screen={map:mat.map,base,rows}
 screens.set(mat,screen)
 if(departed)repaint(screen)
 return mat
}
onDepartures(list=>{
 departed=list
 for(const screen of screens.values())repaint(screen)
})
const clock=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})
// Planned time, destination and delay in fixed columns.
function row(g,d,y,{time,line,dest,width,note,size=24}){
 g.textAlign='left';g.textBaseline='alphabetic';g.font='bold '+size+'px Arial'
 g.fillStyle='#fff';g.fillText(clock.format(d.planned),time,y)
 g.fillText(d.line,line,y,dest-line-10)
 g.font=size+'px Arial';g.fillText(d.dest,dest,y,width)
 if(d.cancelled||d.delay>0){
   g.fillStyle='#ffd35a';g.font='bold '+Math.round(size*.85)+'px Arial'
   g.fillText(d.cancelled?'fällt aus':'+'+d.delay,note,y)
 }
}
const until=d=>d.cancelled?'fällt aus':d.time-Date.now()<60000?'sofort':Math.round((d.time-Date.now())/60000)+' min'
const colors={U1:'#1063a6',U2:'#d2254e',U3:'#ffcd19',U4:'#008e8f',S:'#008846',S1:'#008946',S3:'#70268b',DB:'#d52a29'}
export function board(label,lines='',bg=ink,fg='white'){
 return paint([label,lines,bg,fg].join('|'),1024,144,(g,w,h)=>{
   g.fillStyle=bg;g.fillRect(0,0,w,h)
   let x=22
   g.textBaseline='middle'
   for(const id of lines.split(' ').filter(Boolean)){
     const size=id==='S'?112:145
     g.fillStyle=colors[id]
     g.beginPath();g.roundRect(x,16,size,112,id==='S'?60:7);g.fill()
     g.fillStyle=id==='U3'?'#161c20':'white'
     g.font='bold 83px Arial';g.textAlign='center'
     g.fillText(id,x+size/2,77)
     x+=size+16
   }
   g.fillStyle=fg;g.textAlign='center';g.font='bold 82px Arial'
   if(/^\d+$/.test(label)){
     g.save();g.translate(w/2,80);g.scale(4.5,1.15);g.fillText(label,0,0,175);g.restore()
   }else g.fillText(label,(w+x-15)/2,77,w-x-34)
 })
}
// IMG_8279. Long-distance and regional trains. Without live data, suggest
// the columns without publishing a fictitious timetable.
export function departures(){
 function frame(g,w){
   g.fillStyle='#133e89';g.fillRect(0,0,w,480)
   g.textAlign='left';g.textBaseline='alphabetic'
   g.fillStyle='white';g.font='bold 34px Arial'
   g.fillText('Abfahrt / Departure',22,46)
   g.fillText('Gleis',656,46)
   g.fillStyle='#97bae2'
   for(let i=0;i<10;i++)g.fillRect(0,70+i*40,w,2)
 }
 function base(g,w){
   frame(g,w)
   g.fillStyle='#d8edff'
   for(let i=0;i<10;i++)
     for(const [x,length] of [[22,72],[116,52],[196,180+i*53%210],[680,34]])
       g.fillRect(x,84+i*40,length,12)
 }
 return live(paint('south-departures',768,480,base),base,(g,w,h,list)=>{
   // Like the station boards, list by planned time.
   const trains=list.filter(d=>d.kind==='long'||d.kind==='regional')
     .sort((a,b)=>a.planned-b.planned).slice(0,10)
   if(!trains.length)return false
   frame(g,w)
   trains.forEach((d,i)=>{
     const y=99+i*40
     row(g,d,y,{time:22,line:106,dest:232,width:300,note:546})
     g.fillStyle='#fff';g.font='bold 24px Arial';g.fillText(d.track??'–',668,y,88)
   })
 })
}
// U-Bahn indicator. `feed` names the stop and track whose next two departures
// replace the fixed destination.
export function display(line,via,blue=false,feed){
 function draw(g,w,h,line,via){
   g.textAlign='left';g.textBaseline='alphabetic'
   g.fillStyle=blue?'#133e89':'#11161a';g.fillRect(0,0,w,h)
   g.font='bold 79px monospace';g.fillStyle=blue?'#ffffff':'#fed15a';g.fillText(line,30,94,952)
   g.font='bold 53px monospace';g.fillStyle=blue?'#d8edff':'#ff923e';g.fillText(via,33,185,950)
   if(blue)return
   g.fillStyle='#131b2390'
   for(let i=0;i<w;i+=6)g.fillRect(i,0,1.3,h)
   for(let i=0;i<h;i+=6)g.fillRect(0,i,w,1.3)
 }
 const base=(g,w,h)=>draw(g,w,h,line,via)
 const mat=paint([line,via,blue,feed?.stop,feed?.track].join('|'),1024,256,base)
 if(!feed)return mat
 return live(mat,base,(g,w,h,list)=>{
   const next=list.filter(d=>d.kind==='u'&&d.stop===feed.stop&&d.track===feed.track)
   if(!next.length)return false
   const text=d=>d?d.line+'  '+d.dest+'   '+until(d):''
   draw(g,w,h,text(next[0]),text(next[1]))
 })
}
export function surface(color,nx=8,ny=8,finish='wall'){
 return paint([color,nx,ny,finish].join(),512,512,(g,w,h)=>{
   let seed=179
   function rand(){seed=seed*16807%2147483647;return seed/2147483647}
   const a=w/nx,b=h/ny
   g.fillStyle=finish==='floor'?'#807971':'#675f56';g.fillRect(0,0,w,h)
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
     const x=i*a,y=j*b
     g.fillStyle=color;g.fillRect(x+1,y+1,a-1.6,b-1.6)
     g.fillStyle='rgba(20,18,16,'+rand()*.085+')';g.fillRect(x,y,a,b)
     g.fillStyle='#ffffff65';g.fillRect(x+1,y+1,a-2,1.4)
     if(finish==='vault'){
       g.fillStyle='#3d3d3c';g.fillRect(x+4,y+4,a-8,b-8)
       g.fillStyle='#a5a29b';g.fillRect(x+7,y+8,a-12,b-13)
       g.fillStyle='#696865'
       for(let n=10;n<b-6;n+=3)g.fillRect(x+7,y+n,a-12,1)
     }
   }
   if(finish==='wall'||finish==='floor'){
     const floor=finish==='floor'
     const fade=g.createLinearGradient(0,0,floor?w:0,floor?0:h)
     for(const [p,o] of [[0,.39],[.045,.16],[.27,0],[.73,0],[.965,.15],[1,.46]]){
       fade.addColorStop(p,'rgba(24,18,14,'+o+')')
     }
     g.fillStyle=fade;g.fillRect(0,0,w,h)
     if(floor){
       for(const center of [.23,.77]){
         const glow=g.createLinearGradient(0,0,w,0)
         glow.addColorStop(center-.19,'#fff9e900')
         glow.addColorStop(center,'#fff9e929')
         glow.addColorStop(center+.19,'#fff9e900')
         g.fillStyle=glow;g.fillRect(0,0,w,h)
       }
     }
   }
   for(let i=0;i<18000;i++){
     g.fillStyle=i%2?'#ffffff10':'#100d0b10'
     g.fillRect(rand()*512,rand()*512,1,1)
   }
 })
}
export function dial(){
 return paint('clock',256,256,(g,w,h)=>{
   g.translate(w/2,h/2)
   g.fillStyle='#f6f5e8';g.fillRect(-128,-128,256,256)
   g.fillStyle='#202326'
   for(let i=0;i<60;i++){
     g.fillRect(-2,-119,i%5?3:7,i%5?9:24)
     g.rotate(Math.PI/30)
   }
   g.rotate(-1.03);g.fillRect(-6,-71,12,83)
   g.rotate(2.07);g.fillRect(-4,-102,8,113)
   g.rotate(1.7);g.fillStyle='#e53129';g.fillRect(-2,-109,4,125)
 })
}
export function printArt(i){
 return paint('art'+i,384,600,g=>{
   const palette=['#0f6176','#c34231','#252e58','#cea249']
   g.fillStyle=palette[i%4];g.fillRect(0,0,384,600)
   g.fillStyle='#f9d078';g.beginPath();g.arc(229,264,112,0,7);g.fill()
   for(let j=0;j<3;j++){
     g.fillStyle=palette[(i+j+1)%4]
     g.beginPath();g.moveTo(0,600)
     for(let k=0;k<385;k++)g.lineTo(k,330+55*j+45*Math.sin(k*.013+j*3))
     g.lineTo(384,600);g.fill()
   }
   g.fillStyle='white';g.font='bold 60px Arial'
   g.fillText(['HAMBURG','KUNST','ELBE','MUSIK'][i%4],23,81,340)
 })
}
// Original graphic evoking the backlit exhibition wall at Hauptbahnhof Süd.
export function exhibition(){
 return paint('museum',1536,512,g=>{
   g.fillStyle='#ecd8ae';g.fillRect(0,0,1536,512)
   g.fillStyle='#483633';g.font='bold 68px Georgia';g.fillText('Museum für Kunst und Gewerbe',55,98)
   for(let i=0;i<33;i++){
     const x=i*47,h=160+Math.cos(i*.39)*30
     g.fillRect(x,512-h,46,h)
     g.strokeStyle='#483633';g.lineWidth=7;g.strokeRect(x,498-h,46,16)
     g.fillStyle='#e7c894'
     for(let y=0;y<3;y++)g.fillRect(x+11,524-h+y*49,23,34)
     g.fillStyle='#483633'
   }
   for(const x of [140,724,1320]){
     g.fillRect(x,207,98,220)
     g.beginPath();g.moveTo(x-25,215);g.lineTo(x+49,131);g.lineTo(x+123,215);g.fill()
     g.fillStyle='#dfbd82';g.fillRect(x+26,233,46,59);g.fillStyle='#483633'
   }
 })
}

// Stylized network and timetable graphics, deliberately unsuitable as route data.
export function networkPrint(info=false){
 return paint('network'+info,1024,info?540:768,(g,w,h)=>{
   g.fillStyle='#efece3';g.fillRect(0,0,w,h)
   g.fillStyle='#c92228';g.fillRect(0,0,w,64)
   g.fillStyle=whiteInk;g.font='bold 39px Arial';g.fillText('hvv',21,45)
   g.fillText(info?'Information':'Schnellbahnnetz',350,45)
   if(info)for(const x of [0,765]){
     g.fillStyle='#968c7e';g.fillRect(x,64,259,h-64)
     g.fillStyle='#faf9f5';g.fillRect(x+12,82,233,h-96)
     g.fillStyle='#bd1e28';g.fillRect(x+13,83,232,26)
     g.fillStyle='#8c8a83'
     for(let i=0;i<34;i++)for(let j=0;j<4;j++)g.fillRect(x+20+55*j,125+11*i,45,2)
   }
   g.save();g.translate(512,(h+64)/2)
   if(info)g.scale(.49,.62)
   g.lineWidth=7
   Object.values(colors).forEach((col,i)=>{
     g.rotate(Math.PI*.31);g.strokeStyle=col
     const pts=[[-302,70],[-194,70],[-87,-37],[112,-37],[163,14],[296,14]]
     g.beginPath()
     for(const p of pts)g.lineTo(...p)
     g.stroke()
     for(const [x,y] of pts){
       g.fillStyle='#151a1d';g.fillRect(x-7,y-7,14,14)
       g.fillStyle=whiteInk;g.fillRect(x-5,y-5,10,10)
     }
   })
   g.restore()
 })
}
const whiteInk='#fffcf4'
export function stationBar(){
 return paint('U3board',1536,156,(g,w,h)=>{
   g.fillStyle=whiteInk;g.fillRect(0,0,w,h)
   g.fillStyle='#1b222a';g.textAlign='center';g.font='bold 74px Arial'
   g.fillText('Hauptbahnhof Süd',768,103,715)
   g.font='32px Arial'
   g.fillText('Kirchenallee',243,67);g.fillText('Steintordamm',243,109)
   g.fillText('Adenauerallee',1290,67);g.fillText('Steindamm',1290,109)
   for(const [x,label] of [[0,'←'],[1416,'→']]){
     g.fillStyle='#017543';g.fillRect(x,0,120,156)
     g.fillStyle=whiteInk;g.font='bold 94px Arial';g.fillText(label,x+60,105)
   }
 })
}
export function machine(){
 return paint('machine',384,300,g=>{
   g.fillStyle='#eef1ed';g.fillRect(0,0,384,300)
   g.fillStyle='#c42134';g.fillRect(0,0,384,46)
   g.fillStyle='white';g.font='bold 27px Arial';g.fillText('hvv    Fahrkarten',20,32)
   for(let i=0;i<6;i++){
     g.fillStyle=i<2?'#185d94':'#9dbccb';g.fillRect(12+i%2*184,62+Math.floor(i/2)*67,174,56)
     g.fillStyle='#fff';g.fillRect(25+i%2*184,80+Math.floor(i/2)*67,89,6)
   }
 })
}

// Square enamel section signs and the two-line electronic indicators at
// platform level. Indicators show live departures when there are some.
export function sectorTile(text){
 return paint('section-'+text,192,192,(g,w,h)=>{
   g.fillStyle='#182e60';g.fillRect(0,0,w,h)
   g.fillStyle='#f9fbff';g.font='bold 142px Arial'
   g.textAlign='center';g.textBaseline='middle'
   g.fillText(text,w/2,h*.54,174)
 })
}
export function railDisplay(track,reverse=false){
 const sb=track<5
 function base(g,w,h){
   g.textBaseline='alphabetic'
   if(!sb){
     // Keep the large number on the track side when seen from either
     // end. Abstract rows below the blue header stand in for arrivals.
     g.fillStyle='#0a2871';g.fillRect(0,0,w,h)
     g.fillStyle='#1045a3';g.fillRect(0,0,w,124)
     const right=Boolean(track%2)!==reverse
     g.fillStyle='white';g.textAlign='center';g.font='92px Arial'
     g.fillText(track,right?w-65:65,100,116)
     const x=right?24:143
     g.fillStyle='#cfebff';g.textAlign='left';g.font='25px Arial'
     g.fillText('Abfahrt / Departure',x,38)
     g.fillStyle='white';g.font='59px Arial';g.fillText('Hamburg Hbf',x,104)
     g.fillStyle='#bddaff'
     for(const y of [162,213,264])for(const [x,w] of [[24,87],[145,73],[265,224],[635,96]]){
       g.fillRect(x,y,w-(x===265?y%60:0),12)
       g.fillRect(x,y+18,w*.56,5)
     }
     return
   }
   g.scale(.8,.8)
   g.fillStyle='#171a20';g.fillRect(0,0,960,240)
   const numberAt=Boolean(track%2)!==reverse?804:0
   g.fillStyle='#162d5e';g.fillRect(numberAt,0,156,240)
   g.fillStyle='#f5fbff';g.font='bold 138px Arial';g.textAlign='center'
   g.fillText(track,numberAt+78,168,141)
   g.save();g.translate(numberAt?0:156,0)
   g.textAlign='left';g.fillStyle='#ffcd68'
   g.font='bold 76px Arial'
   g.fillText('S-Bahn',23,91)
   g.fillStyle='#efaa56'
   g.fillRect(20,119,756,4)
   for(const [x,w] of [[22,91],[140,204],[371,230],[696,77]]){
     g.fillRect(x,151,w,11);g.fillRect(x,183,w*.74,9)
   }
   g.restore()
 }
 const mat=paint('track-'+track+'-'+reverse,768,sb?192:300,base)
 return live(mat,base,(g,w,h,list)=>{
   const next=list.filter(d=>d.kind!=='u'&&parseInt(d.track)===track)
   // Regional trains come without a platform, so an empty mainline
   // indicator does not mean that no train is due.
   if(!next.length)return false
   const right=Boolean(track%2)!==reverse
   if(!sb){
     g.fillStyle='#0a2871';g.fillRect(0,124,w,h-124)
     next.slice(0,3).forEach((d,i)=>row(g,d,170+i*51,{time:24,line:128,dest:290,width:340,note:652,size:30}))
     return
   }
   g.scale(.8,.8)
   const numberAt=right?804:0,x=numberAt?0:156
   g.fillStyle='#171a20';g.fillRect(x,0,804,240)
   g.textAlign='left';g.textBaseline='alphabetic'
   g.fillStyle='#ffcd68';g.font='bold 68px Arial'
   g.fillText(next[0].line+'  '+next[0].dest,x+23,91,760)
   g.fillStyle='#efaa56';g.fillRect(x+20,119,756,4)
   g.font='bold 46px Arial'
   g.fillText(clock.format(next[0].planned)+'   '+until(next[0]),x+23,176,760)
   if(next[1]){
     g.font='34px Arial'
     g.fillText('danach  '+next[1].line+'  '+next[1].dest+'   '+until(next[1]),x+23,224,760)
   }
 })
}

// Small suspended yellow plates on both sides of the lighting carrier.
export function warningPlate(){
 const mat=paint('platform-warning',192,168,(g,w,h)=>{
   g.lineJoin='round'
   g.beginPath();g.moveTo(w/2,10);g.lineTo(10,h-10);g.lineTo(w-10,h-10);g.closePath()
   g.fillStyle='#ffc137';g.fill()
   for(const [color,width] of [['#f7bd4c',18],['#251e16',10]]){
     g.strokeStyle=color;g.lineWidth=width;g.stroke()
   }
   g.fillStyle='#2c241c';g.strokeStyle=g.fillStyle
   g.beginPath();g.roundRect(60,85,40,41,7);g.fill()
   g.fillStyle='#ffb229';g.fillRect(65,92,30,15)
   for(const x of [70,90]){
     g.beginPath();g.arc(x,117,4,0,2*Math.PI);g.fill()
   }
   g.lineWidth=5
   g.beginPath();g.moveTo(63,136);g.lineTo(72,125);g.moveTo(97,136);g.lineTo(88,125)
   g.moveTo(113,102);g.lineTo(133,125);g.lineTo(144,125)
   g.moveTo(124,114);g.lineTo(109,120);g.moveTo(132,125);g.lineTo(127,136);g.stroke()
   g.fillStyle='#2c241c';g.beginPath();g.arc(110,95,6,0,2*Math.PI);g.fill()
 })
 mat.alphaTest=.45
 return mat
}

// Deterministic chipped stone, tiled in track-bed coordinates.
export function ballast(){
 return paint('ballast',384,384,(g,w,h)=>{
   let seed=287
   function rand(){seed=seed*16807%2147483647;return seed/2147483647}
   g.fillStyle='#50483f';g.fillRect(0,0,w,h)
   for(let i=0;i<5800;i++){
     const x=rand()*w,y=rand()*h,r=rand()*4+2
     const value=Math.round(75+rand()*74)
     g.fillStyle='rgb('+(value+8)+','+value+','+(value-9)+')'
     g.beginPath()
     for(let j=0;j<5;j++){
       const a=(j+rand()*.64)*Math.PI*2/5
       g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a)*.76)
     }
     g.closePath();g.fill()
     g.strokeStyle='#241f1950';g.stroke()
   }
 },T.MeshStandardMaterial)
}

// Light masonry behind the two outer tracks. Arcades use a relief
// moulding in front of this face. The joints follow the half-bond.
export function platformBrick(){
 return paint('platform-brick',1024,1024,(g,w,h)=>{
   const a=w/17,b=h/49
   g.fillStyle='#85715c';g.fillRect(0,0,w,h)
   for(let j=0;j<49;j++)for(let i=-1;i<17;i++){
     const x=(i+(j%2)*.5)*a,y=j*b
     const v=Math.floor(179+Math.sin(i*139+j*17)*5+Math.cos(i*211+j*222)*6)
     g.fillStyle='rgb('+(v+26)+','+v+','+(v-27)+')'
     g.fillRect(x+.6,y+.6,a-1.6,b-1.55)
     g.fillStyle='#fff4cc66'
     g.fillRect(x+1,y+1,a-2,1.56)
   }
 },T.MeshStandardMaterial)
}

// Coach elevations in local metres. The platform side and the far side
// share the same texture. No advertisements, timetables or line branding.
export function coachSide(kind){
 const express=kind==='express',double=kind==='regional'
 const red='#d73135',white='#efeee7',rubber='#24292b',edge='#868e92'
 return paint('coach-'+kind,2048,384,(g,w,h)=>{
   const top=double?4.15:3.37
   g.scale(w/20,h/(top-.8))
   g.translate(10,top)
   function rect(x,y,width,height,color,r=0){
     g.fillStyle=color
     g.beginPath();g.roundRect(x-width/2,-y-height/2,width,height,r);g.fill()
   }
   function fade(a,b,pairs){
     const f=g.createLinearGradient(0,-a,0,-b)
     for(const [k,col] of pairs)f.addColorStop(k,col)
     return f
   }
   rect(0,2.4,20,4.4,express?white:red)
   rect(0,1.22,20,express?.26:.13,express?red:'#ebe8e3')
   rect(0,.875,20,.15,'#636d70')
   function window(x,y,width,height,door=false){
     const r=door?.064:.1
     rect(x,y,width+.036,height+.038,door?edge:rubber,r+.021)
     rect(x,y,width,height,'#0e1319',r)
     const glass=fade(y+height/2,y-height/2,[[0,'#1d2933'],[.11,'#3b4c56'],[.46,'#172732'],[1,'#21313a']])
     rect(x,y,width-.08,height-.09,glass,r)
     rect(x,y+height*.31,width-.17,.018,'#d7dbc290')
     g.save()
     g.beginPath()
     g.roundRect(x-width/2+.043,-y-height/2+.04,width-.085,height-.08,r);g.clip()
     for(let i=0;i<width/.58;i++){
       const u=x-width/2+.25+i*.58
       rect(u,y-height*.4,.26,.29,'#142029',.047)
       rect(u,y-height*.24,.21,.045,'#51616a',.017)
     }
     g.transform(1,0,-.29,1,-.29*y,0)
     rect(x-.11,y,width*.28,height,'#cfeaff0c')
     rect(x+.14,y,.054,height,'#ffffff14')
     g.restore()
   }
   if(express){
     rect(0,2.47,16.5,1.06,'#202930',.12)
     for(let j=-5;j<=5;j++)window(j*1.48,2.47,1.31,.91)
   }else if(double){
     for(let j=-4;j<=4;j++){
       window(1.47*j,1.77,1.27,.85)
       window(1.47*j,3.54,1.27,.83)
     }
   }else{
     for(const side of [-1,1])for(const x of [1.73,3.48,5.23,9.03])
       window(side*x,2.52,1.42,1.06)
   }
   for(const x of express?[-8.91,8.91]:double?[-7.95,7.95]:[-7.08,0,7.08]){
     const width=express?1.02:1.55
     rect(x,1.99,width+.087,2.19,rubber,.067)
     rect(x,1.99,width,2.13,express?'#deded9':white,.041)
     if(express){
       rect(x,1.22,width,.26,red)
       window(x,2.45,.54,.91,true)
     }else{
       for(const side of [-1,1])window(x+side*width*.25,2.34,.55,1.08,true)
       rect(x,1.99,.045,2.12,rubber)
     }
     rect(x,1.01,width,.076,edge)
     rect(x,3.05,.23,.034,'#eadcac')
     rect(x+width/2-.138,1.69,.105,.23,rubber,.05)
     rect(x+width/2-.138,1.73,.073,.073,'#70b868',.04)
     const label=x<0?x+width/2+.32:x-width/2-.32
     g.font='bold .32px Arial';g.textAlign='center'
     g.fillStyle=express?'#323b43':white
     g.fillText('2',label,-2.79)
     for(let i=0;i<3;i++)rect(label,1.55+i*.04,.17,.012,edge)
   }
   rect(0,top-.11,20,.035,'#ffffff70')
   rect(0,(top+.8)/2,20,top-.8,fade(top,.8,[[0,'#090d1460'],[.08,'#fff2eb0d'],[.7,'#23151400'],[1,'#07101766']]))
 },T.MeshStandardMaterial)
}

// Staggered concrete slabs with a fine aggregate. Three sizes/finishes
// for the S-Bahn tunnel, side hall and mainline islands. Keep the joints
// subdued at a distance and let the roof and the train cast shadows.
export function paving(n){
 const kind=n<5?n:5
 return paint('platform-'+kind,768,576,(g,w,h)=>{
   let seed=kind+71
   const rand=()=>((seed=seed*16807%2147483647)/2147483647)
   const nx=kind===3?16:kind===1?13:10,ny=kind===3?12:kind===1?14:10,dx=w/nx,dy=h/ny
   g.fillStyle='#726f68';g.fillRect(0,0,w,h)
   for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){
     const x=(i+(j%2?.5:0))*dx,y=j*dy
     const b=(kind===1?166:kind===3?162:181)+Math.round((rand()-.5)*(kind===1?30:18))
     if(kind===1)g.fillStyle=rand()<.065?'#979790':'rgb('+(b+31)+','+(b-1)+','+(b-14)+')'
     else g.fillStyle='rgb('+(b+7)+','+(b+4)+','+(b-1)+')'
     g.fillRect(x+.74,y+.74,dx-1.42,dy-1.42)
     g.fillStyle='#ffffff4d';g.fillRect(x+1.2,y+1.3,dx-2.4,1.4)
     g.fillStyle='#292a3018';g.fillRect(x+1.3,y+1.1,1.24,dy-2.2)
   }
   const data=g.getImageData(0,0,w,h)
   for(let i=0;i<data.data.length;i+=4){
     const d=(rand()+rand()-1)*31
     for(let c=0;c<3;c++)data.data[i+c]+=d
   }
   g.putImageData(data,0,0)
 },T.MeshStandardMaterial)
}

// Alternate diagonal warning marks on the exposed approaches. The
// perpendicular slab seams continue around the platform bends.
export function edgeStone(diagonal){
 return paint('edge-stone-'+diagonal,192,512,(g,w,h)=>{
   g.fillStyle='#e7e2d7';g.fillRect(0,0,w,h)
   if(diagonal){
     g.fillStyle='#77736e'
     for(let i=-1;i<5;i++){
       const y=i*h/4
       g.beginPath()
       g.moveTo(0,y);g.lineTo(w,y+98);g.lineTo(w,y+145);g.lineTo(0,y+47)
       g.closePath();g.fill()
     }
   }
   for(let i=0;i<4;i++){
     g.fillStyle='#605e57';g.fillRect(0,i*h/4,w,2)
     g.fillStyle='#ffffff6c';g.fillRect(0,i*h/4+2,w,2)
   }
 },T.MeshStandardMaterial)
}

// Small relief patterns for the fields at an access and for the
// steel treads of the outdoor stairs. Both are local procedural textures.
export function studdedTile(){
 return paint('studded-tile',256,256,(g,w,h)=>{
   g.fillStyle='#504f49';g.fillRect(0,0,w,h)
   for(let j=0;j<12;j++)for(let i=0;i<12;i++){
     const x=(i+.5)*w/12,y=(j+.5)*h/12
     for(const [dy,col] of [[2,'#262727'],[-1,'#918f84'],[0,'#676660']]){
       g.fillStyle=col;g.beginPath();g.arc(x,y+dy,5,0,Math.PI*2);g.fill()
     }
   }
 },T.MeshStandardMaterial)
}
export function chequerPlate(){
 return paint('tread-plate',1024,128,(g,w,h)=>{
   g.fillStyle='#93938e';g.fillRect(0,0,w,h)
   for(let i=0;i<64;i++)for(let j=0;j<8;j++){
     g.save();g.translate(i*16+8,j*16+8);g.rotate((i+j)%2?Math.PI/4:-Math.PI/4)
     g.fillStyle='#5e605e';g.fillRect(-6,-1,12,4)
     g.fillStyle='#d5d7cf';g.fillRect(-6,-2,12,2)
     g.restore()
   }
 },T.MeshStandardMaterial)
}

// Outside board on the stair enclosure. The inner face carries the
// two track numbers, in the order seen on the way down from the bridge.
export function dammBoard(n,outside){
 return paint('steintordamm-'+n+'-'+outside,1024,166,(g,w,h)=>{
   g.fillStyle='#172c57';g.fillRect(0,0,w,h)
   g.fillStyle='#f6f7fb';g.textAlign='left'
   if(!outside){
     g.font='78px Arial';g.fillText(n,45,91)
     g.textAlign='right';g.fillText(n+1,w-45,91)
     g.fillStyle='#798dad';g.fillRect(w/2-2,0,4,h)
     return
   }
   g.font='bold 54px Arial';g.fillText('3 – 8   11 – 14',41,60)
   g.font='bold 48px Arial'
   for(const [i,id] of ['S','U'].entries()){
     const x=452+i*65
     g.fillStyle=id==='S'?'#168654':'#2673ac'
     g.beginPath();g.roundRect(x,8,56,56,id==='S'?28:5);g.fill()
     g.fillStyle='white';g.fillText(id,x+10,53)
   }
   g.font='bold 42px Arial';g.fillText('↑',41,137)
   g.font='36px Arial';g.fillText('Ausgang   Steintordamm',94,135)
   g.font='bold 39px Arial';g.textAlign='right';g.fillText('Gleis  '+n+' / '+(n+1),966,135)
 })
}

// A soft footprint under fixtures keeps their feet readable in the
// diffuse shade of the shed, including where the sun map ends.
export function contactShade(){
 const material=paint('platform-shadow',128,128,(g,w,h)=>{
   const data=g.createImageData(w,h)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const x=Math.abs((2*i+1)/w-1),y=Math.abs((2*j+1)/h-1)
     const d=Math.hypot(x*x,y*y)
     data.data[(j*w+i)*4+3]=Math.round(155*Math.max(0,1-d)**2)
   }
   g.putImageData(data,0,0)
 })
 material.transparent=true
 material.depthWrite=false
 return material
}

// Brushed sheet panels at Hbf tief. Long scored diagonals change pitch
// at the joints. The lit band reflects the continuous platform lights.
export function goldPanels(named){
 return paint('gold-panels-'+named,1152,704,(g,w,h)=>{
   const panel=w/6
   for(let i=0;i<6;i++){
     const x=i*panel,y=.216+.004*Math.sin(i*3)
     const grad=g.createLinearGradient(x,0,x+(i%2?7:-5),h)
     for(const [offset,color] of [[0,'#383423'],[.11,'#817351'],[y-.04,'#b1a171'],
       [y-.012,'#e5d79d'],[y,'#fff2c2'],[y+.009,'#f5e1a2'],[y+.041,'#bb9e56'],
       [.36,'#cfb26e'],[.52,'#c7ab73'],[.63,'#b1935c'],[.71,'#a58149'],
       [.796,'#453a22'],[.86,'#302d1f'],[1,'#151616']])grad.addColorStop(offset,color)
     g.fillStyle=grad;g.fillRect(x,0,panel,h)
     g.fillStyle=i%3?'#d7cba308':'#53311413';g.fillRect(x,0,panel,h)
     for(let j=0;j<h;j+=3){
       g.fillStyle=j%9?'#645c4406':'#fff7dd0d';g.fillRect(x,j,panel,1)
     }
     g.fillStyle='#16171b';g.fillRect(x,0,2,h)
     g.fillStyle='#ffe9ad88';g.fillRect(x+2,0,1.4,h)
   }
   for(const [a,b,c,d] of [[0,.61,2.38,0],[.12,0,1.93,1],[.79,1,2.94,0],
     [1.71,0,4.75,.97],[2.65,1,6,.29],[4.12,0,6,.44],[5.16,0,5.84,1]]){
     for(const [shift,color] of [[2.3,'#ffecb78c'],[-1.3,'#342b19b0'],[0,'#635331']]){
       g.strokeStyle=color;g.lineWidth=1.6
       g.beginPath();g.moveTo(a*panel+shift,b*h);g.lineTo(c*panel+shift,d*h);g.stroke()
     }
   }
   if(named){
     g.textAlign='center';g.textBaseline='middle'
     g.fillStyle='#211e17';g.font='23px Arial'
     g.fillText('HAUPTBAHNHOF',3.5*panel,h*.49,panel-14)
   }
 })
}
