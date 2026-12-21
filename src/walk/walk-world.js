import {platformFlight} from '../platforms/platform-access.js'
import {bridgeFloors} from '../interior/concourses.js'
import {platformFor} from '../plans/platform-plan.js'
import {platformFloor} from '../platforms/platforms.js'
import {moe,southBanks,southAisle,southSlab,dammBanks,dammStair} from '../plans/suedsteg-plan.js'
import {northeastTiles} from '../exterior/northeast-entry.js'
import {sunset} from '../core/sunset.js'
import {flightWidth} from '../plans/paths.js'
import {approaches} from '../city/streets.js'
import {northDeck} from '../exterior/north.js'
import {southDeck} from '../exterior/south.js'
import {stairwells} from '../plans/stairwells.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import clip from 'polygon-clipping'
import {hallLifts,nordsteg,northBank,nordDeck,frontage,rear,passages,hallAngle,hallPoint,flights,galleryY,galleryFloor,galleryLink,balcony,eastSteps} from '../plans/wandelhalle-plan.js'
import {station,paths,islands} from '../model.js'
import {rooms,buildRoom} from '../interior/rooms.js'
import {board,departures,surface,exhibition,networkPrint} from '../core/finishes.js'
import {hallMap} from '../plans/hall-map.js'
import {accessPlan,undergroundLevels,rect,strip,mix} from '../plans/access-plan.js'

const {nodes,edges}=paths
const wells=stairwells(paths)
const pi=Math.PI
const {vertical,holes,underground}=accessPlan(paths,wells)
export function walkWorld(){
 const scene=new T.Scene(),surfaces=[]
 scene.fog=new T.FogExp2(0xffd5b6,.012)
 const setLight=sunset(scene,true)
 const {eastWorks}=station(scene,true)
 hallMap(scene)
 const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry()
 const solids=new Map()
 function solid(color){
   if(!solids.has(color))solids.set(color,new T.MeshLambertMaterial({color}))
   return solids.get(color)
 }
 function box(x,y,z,w,h,d,col,angle=0,parent=scene){
   const m=new T.Mesh(cube,col.isMaterial?col:solid(col))
   m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=angle;parent.add(m)
   return m
 }
 function panel(x,y,z,w,h,angle,mat,repeat=1){
   const g=repeat===1?plane:plane.clone()
   if(g!==plane){
     const uv=g.attributes.uv
     for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)*repeat)
   }
   const m=new T.Mesh(g,mat)
   m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=angle;scene.add(m)
   return m
 }
 function sign(x,y,z,angle,text,lines='',w=3.45){
   box(x,y,z,w+.08,.56,.11,0x1b2b40,angle)
   panel(x+.06*Math.sin(angle),y,z+.06*Math.cos(angle),w,.49,angle,board(text,lines))
 }
 const lamp=new T.MeshBasicMaterial({color:0xfffbed})
 const tile=surface('#c8c3b9',8,8,'plain')
 const wall=surface('#dedad0',12,13)
 const ceiling=surface('#76797a',28,4,'plain')
 const toPath=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
 function slab(polys,y,mat,down=false,level=y){
   const result=clip.difference(polys,...holes(y,level))
   if(!down&&level!==null)surfaces.push({level,polys:result})
   for(const [outer,...inner] of result){
     const shape=new T.Shape(toPath(outer))
     for(const hole of inner)shape.holes.push(new T.Path(toPath(hole)))
     const geo=new T.ShapeGeometry(shape),uv=geo.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3,uv.getY(i)/3)
     const m=new T.Mesh(geo,mat)
     m.rotation.x=-pi/2;m.position.y=y
     if(down){m.material=mat.clone();m.material.side=T.BackSide}
     else mat.side=T.DoubleSide
     scene.add(m)
   }
 }
 // Street, bridge decks and island surfaces. Keep the tracks visible from above.
 const terrace=[nordDeck(islands).outline]
 const decks=[...bridgeFloors(islands),...approaches,northDeck,southDeck,
   rect(-100,-54,86,330),rect(134,-10,111,330),rect(69,0,23,224)]
 for(const {a,b,type} of edges)if(type==='outside')decks.push(strip(nodes[a],nodes[b],4,2))
 slab(clip.union(...decks),8,tile)
 // The Südsteg has a darker aggregate finish with pale longitudinal
 // inlays. Clip the finish at every flight just like the structural deck.
 slab([[southSlab]],8.018,surface('#938d84',5,5,'plain'),false,8)
 const skew=-Math.atan(.085)
 for(const dz of [-3.45,3.55])
   box(1.5,8.024,southAisle(1.5)+dz,109,.012,.16,0xe6dac4,skew)
 for(const {x} of southBanks)box(x,8.024,southAisle(x)+1,.16,.012,9.8,0xe6dac4)
 // Keep lift apertures cut through the terracotta finish as well.
 const arcade=clip.union(terrace,...northeastTiles,...hallFloors([[-69,68,-10,frontage],[-58,43,rear,26],
   ...passages.map(([a,b])=>[a,b,frontage,rear])]))
 const terracotta=surface('#b16950',10,10,'plain')
 slab(arcade,8.018,terracotta,false,8)
 for(const [id,,,h] of islands)surfaces.push({level:h,polys:platformFloor(platformFor(id),wells)})
 for(const s of [-1,1]){
   for(const z of [southAisle(s*34)-1.25,southAisle(s*34)+1.25])box(s*34,11.86,z,.062,1.36,.062,0x32383e)
   box(s*34,12.58,southAisle(s*34)+2.1,.14,.18,4.8,0x32383e)
   for(const facing of [-1,1])
     sign(s*34+facing*.08,10.94,southAisle(s*34),facing*pi/2,facing<0?'Steindamm  ↑':'City  ↑',facing<0?'U1 U3':'',3.4)
   sign(s*33,11,nordsteg(s*33),hallAngle-s*pi/2,s>0?'Kirchenallee  ↑':'Spitalerstraße  ↑','U2 U4',3.8)
   for(const aisle of [-4.3,4.3]){
     const [x,,z]=hallPoint(s*31.15,aisle)
     sign(x,11.67,z,-s*pi/2+hallAngle,s>0?'Kirchenallee  ↑':'Spitalerstraße  ↑','U2 U4',3.35)
   }
 }
 // Suspension beam carried back to the storefront fascia.
 box(-4,12.58,southAisle(-4),102,.18,.28,0x32383e,skew)
 for(let x=-52;x<45;x+=6){
   box(x,12.58,southAisle(x)+2.25,.13,.18,4.5,0x32383e)
   box(x,12.45,southAisle(x),5.75,.11,.26,lamp,skew)
 }
 // Double-sided departure boards between the 11/12 and 7/8 banks.
 // The crossbar reaches back to the lighting beam above the aisle.
 box(-10,12.58,southAisle(-10),.15,.18,5.8,0x32383e)
 for(const z of [southAisle(-10)-1.4,southAisle(-10)+1.4]){
   for(const dz of [-1,1])box(-10,12.26,z+dz,.055,.56,.055,0x32383e)
   box(-10,11.1,z,.22,1.8,2.8,0x1b2b40)
   for(const side of [-1,1])panel(-10+side*.115,11.1,z,2.7,1.69,side*pi/2,departures())
 }
 sign(moe.lintel+.15,9.58,moe.z,pi/2,'Mö-Passage  ↑','',3.24)
 sign(moe.head+.16,11.24,moe.z,pi/2,'Mö-Passage  ↓','',3.65)
 sign(moe.foot,7.21,moe.z,-pi/2,'Südsteg  ↑','',3.2)
 // Connect the detailed platform rooms using their actual axis and elevation.
 const portals=[]
 function platform(id,a,b,reverse=false){
   const dx=b[0]-a[0],dz=b[2]-a[2],span=Math.hypot(dx,dz)
   const config={...rooms.find(r=>r.id===id),span,reverse}
   if(reverse&&id==='u3'){config.train='U3  Wandsbek-Gartenstadt';config.via='über Berliner Tor';config.feed={...config.feed,track:'3'}}
   if(reverse&&id==='nord'){config.train='U2  Niendorf Nord';config.via='über Jungfernstieg';config.feed={...config.feed,track:'2'}}
   const group=buildRoom(config,true)
   group.position.fromArray(mix(a,b,.5))
   group.rotation.y=Math.atan2(-dx,-dz)+(reverse?pi:0)
   scene.add(group)
   surfaces.push({level:a[1],polys:[strip(a,b,id==='u1'?5.4:3.3)]})
   portals.push({y:a[1],poly:strip(a,b,id==='u1'?5.4:3.3,1)})
 }
 platform('nord',mix(nodes.uEastEnd,nodes.eastboundEntry,.055),mix(nodes.uEastEnd,nodes.eastboundEntry,.95))
 platform('nord',mix(nodes.uWestEnd,nodes.westboundEntry,.06),mix(nodes.uWestEnd,nodes.westboundEntry,.95),true)
 platform('u3',[135,-1.3,87.71],[221,-1.3,103])
 platform('u3',[135,-1.3,97.72],[220,-1.3,113],true)
 platform('u1',[147,-2.2,129.47],[220,-2.2,142])
 // Build one continuous shell per underground level from aisle buffers, room
 // footprints and the bottom/top landings of each connecting flight.
 for(const y of undergroundLevels){
   const height=3.05
   const {shell,openings}=underground(y)
   openings.push(...portals.filter(p=>p.y===y).map(p=>p.poly))
   slab(shell,y+.022,tile,false,y)
   slab(shell,y+height,ceiling,true)
   // Crop side walls at platform and stair openings.
   for(const polygon of shell)for(const ring of polygon)for(let i=1;i<ring.length;i++){
     const [x,z]=ring[i-1],[u,v]=ring[i]
     const len=Math.hypot(x-u,z-v),angle=Math.atan2(z-v,u-x)
     if(len<.04)continue
     const count=Math.ceil(len/.25)
     let start=0
     for(let j=0;j<=count;j++){
       const t=(j+.5)/count
       if(j<count&&!openings.some(([r])=>contains(r,x+(u-x)*t,z+(v-z)*t)))continue
       if(j>start){
         const f=(start+j)/(2*count),w=(j-start)*len/count
         const px=x+(u-x)*f,pz=z+(v-z)*f
         panel(px,y+height/2,pz,w,height,angle,wall,w/3)
         box(px,y+.11,pz,w,.21,.065,0x384551,angle)
       }
       start=j+1
     }
   }
   for(const {a,b,type} of edges){
     const p=nodes[a],q=nodes[b]
     if(p[1]!==y||q[1]!==y||!['landing','passage'].includes(type))continue
     const len=Math.hypot(p[0]-q[0],p[2]-q[2])
     if(len>2.6)box((p[0]+q[0])/2,y+3.022,(p[2]+q[2])/2,.26,.06,len-.9,lamp,Math.atan2(q[0]-p[0],q[2]-p[2]))
   }
 }
 for(const {lanes,at,profile,halfWidth} of dammBanks){
   for(const offset of lanes)for(const i of [1,3]){
     const [a,y]=profile[i],[b]=profile[i+1]
     surfaces.push({level:y,polys:[strip(at(offset,y,a),at(offset,y,b),halfWidth,.04)]})
   }
 }
 // Handrails follow the incline rather than the individual treads.
 for(const {lo,hi,type,ref,halfWidth} of vertical){
   if(platformFlight(lo[1],hi[1],type,ref)||dammStair(ref)||type==='lift'||type==='ramp')continue
   const dx=hi[0]-lo[0],dz=hi[2]-lo[2],dy=hi[1]-lo[1]
   const mid=mix(lo,hi,.5),len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz)
   const moving=type==='escalator'||type==='reversible'
   const width=halfWidth??flightWidth(ref,type)/2
   for(const s of [-1,1]){
     for(const [h,t,col] of [[.33,1.05,moving?0x83aeb6:0x85939d],[.94,.09,0x263645]]){
       const rail=box(mid[0]+s*width*Math.cos(angle),mid[1]+h,mid[2]-s*width*Math.sin(angle),.114,t,Math.hypot(len,dy)-.58,col)
       rail.rotation.set(-Math.atan2(dy,len),angle,0,'YXZ')
     }
   }
 }
 // A sloping soffit over long flights keeps the two landings in sight.
 for(const {lo,hi,type,ref} of vertical){
   if(dammStair(ref)||type==='lift'||type==='ramp'||lo[1]===-3.6&&hi[1]===.96||lo[1]>0&&lo[0]<80&&lo[2]>-110&&lo[0]>-55)continue
   const dx=hi[0]-lo[0],dz=hi[2]-lo[2],dy=hi[1]-lo[1]
   const len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz)
   // Outside at Steindamm the glass arcade is the roof. End the
   // underground ceiling and its light strips at the underside of the deck.
   const open=[343244072,41891870,43317352,409697004,343656012,43317359].includes(ref)
   const half=Math.min(1.03,flightWidth(ref,type)/2+.14)
   const end=open?(hi[1]-3.15-lo[1])/dy:1
   const mid=mix(lo,hi,end/2),run=Math.hypot(len,dy)
   for(const s of [-1,1]){
     const start=.8/len,finish=1-start
     if(finish<=start)continue
     const points=[],uv=[]
     const section=(a,b)=>{
       for(const [f,h] of [[a,0],[b,0],[b,3.05],[a,3.05]]){
         const y=lo[1]+dy*f+h
         points.push(lo[0]+dx*f+s*half*Math.cos(angle),open?Math.min(y,hi[1]):y,lo[2]+dz*f-s*half*Math.sin(angle))
         uv.push(f*run/3,h/3)
       }
     }
     if(open){
       const cut=1-3.05/dy
       section(start,cut);section(cut,finish)
     }else section(start,finish)
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(points,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     g.setIndex(open?[0,1,2,0,2,3,4,5,6,4,6,7]:[0,1,2,0,2,3])
     const mat=wall.clone();mat.side=T.DoubleSide
     scene.add(new T.Mesh(g,mat))
   }
   const m=box(mid[0],mid[1]+3.05,mid[2],2.4,.09,run*end,0x6a7377)
   m.rotation.set(-Math.atan2(dy,len),angle,0,'YXZ')
   for(const s of [-1,1]){
     const rail=box(mid[0]+s*.96*Math.cos(angle),mid[1]+2.98,mid[2]-s*.96*Math.sin(angle),.08,.06,run*end,lamp)
     rail.rotation.copy(m.rotation)
   }
 }
 // The underground signs hang from the local ceiling, including the
 // lower transfer tunnel. Keep their lower edge above the route.
 function wayfinder(x,y,z,angle,text,lines=''){
   sign(x,y,z,angle,text,lines)
   const top=y< -3?-3.95:y<0?-.55:5.05
   for(const d of [-1,1])box(x+d*Math.cos(angle),(top+y)/2,z-d*Math.sin(angle),.05,top-y,.05,0x354854)
 }
 wayfinder(109,4.52,71,pi,'Hauptbahnhof Süd ↑','U1 U3')
 wayfinder(108,4.52,88,pi,'← U3     U1 ↑')
 wayfinder(112,4.52,94,-pi/2,'Berliner Tor ↑','U3')
 wayfinder(90.5,4.52,-123,0,'Hauptbahnhof Nord ↑','U2 U4')
 wayfinder(-97,-4.43,-147,0,'Bahnsteige ↑','U2 U4')
 wayfinder(59,-1.1,85.7,-pi/2,'Hauptbahnhof Süd ↑','U1 U3')
 panel(107,3.48,69,7,2.35,pi/2,exhibition())
 panel(94,3.46,-119,2.8,1.68,-pi/2,networkPrint(true))
 // The station forecourts are approximated beyond the mapped paths.
 for(const [x,z,rot,name,lines] of [[88.75,54,-pi/2,'Hauptbahnhof Süd','U1 U3'],[86,-96.8,0,'Hauptbahnhof Nord','U2 U4']]){
   const w=4.2
   box(x,10.94,z,4.76,.11,.09,0x34485e,rot)
   sign(x,10.94,z,rot,name,lines,w)
   for(const d of [-1,1]){
     const px=x+d*2.35*Math.cos(rot),pz=z-d*2.35*Math.sin(rot)
     box(px,9.5,pz,.14,3,.14,0x34485e)
   }
 }
 wayfinder(86,4.46,-137,pi/2,'Berliner Tor ↑','U2 U4')
 wayfinder(94,4.46,-149,0,'Jungfernstieg ↑','U2 U4')
 wayfinder(104,4.5,107,pi,'U1 · Steintorplatz ↑')
 wayfinder(109,4.51,84,-pi/2,'Mönckebergstraße ↑','U3')
 for(const [x,n] of [[67,1],[45,3]]){
   const z=n===1?67:southAisle(x)
   if(n===3)box(x,12.58,z,.13,.18,5,0x32383e)
   else box(x,12.65,z,.13,.22,2.34,0x32383e)
   for(const q of [-1,1])box(x,11.86,z+q,.06,1.45,.06,0x32383e)
   for(const facing of [-1,1])sign(x+facing*.08,10.9,z,facing*pi/2,'Gleis '+n+' / '+(n+1)+'  ↕','S',3)
 }

 // Suspended boards at both mouths of each cross-passage.
 for(const [i,[,,u]] of passages.entries()){
   const n=hallLifts[i].n
   const [x,,z]=hallPoint(u,frontage-.12)
   sign(x,10.89,z,hallAngle+pi,'↑ Gleis '+n+' / '+(n+1),'',3.8)
   const [a,,b]=hallPoint(u,rear+.12)
   sign(a,10.89,b,hallAngle,'↑ Wandelhalle','',3.8)
 }
 for(const {n,u} of hallLifts){
   const [sx,,sz]=hallPoint(u,rear+.19)
   sign(sx,11.1,sz,hallAngle,'Aufzug · Gleis '+n+' / '+(n+1),'',3.3)
   const frame=0x3e505b
   // Continue the dark platform-edge inlay and overhead light strips
   // along both sides of the stairs, clear of the landing piers.
   const {center:cx,top:edge}=northBank(n)
   for(const side of [-1,1]){
     for(let i=0;i<5;i++){
       const v=edge-2.95-i*4
       box(cx+side*3,6.46,v,.09,.48,.11,frame)
       box(cx+side*3,6.19,v,.32,.14,3.94,frame)
       box(cx+side*3,6.1,v,.15,.06,2.9,lamp)
     }
   }
 }
 // Open glass lift frames and vertical guide rails. Floor moves with the rider.
 batchStatic(scene)
 const cars=[],shafts=new Map()
 for(const {lo,hi,type,ref} of vertical){
   if(type!=='lift')continue
   const shaft=shafts.get(ref)
   if(!shaft)shafts.set(ref,{lo,hi})
   else{
     if(lo[1]<shaft.lo[1])shaft.lo=lo
     if(hi[1]>shaft.hi[1])shaft.hi=hi
   }
 }
 for(const [ref,{lo,hi}] of shafts){
   const [x,y,z]=lo,dy=hi[1]-y
   if(y!==.76&&y!==.96)for(const s of [-1,1])for(const t of [-1,1]){
     if((ref===1000963||ref===1000964)&&s===-1)continue
     box(x+s*1.03,y+dy/2+1.35,z+t*1.03,.095,dy+2.7,.095,0x52667c)
   }
   const car=new T.Group()
   car.position.set(x,y,z);scene.add(car)
   box(0,-.045,0,2.17,.09,2.17,0x67696b,0,car)
   box(0,2.42,0,2.16,.11,2.16,0x425263,0,car)
   box(0,2.34,0,1.5,.04,.45,lamp,0,car)
   const gates=new T.Group()
   const glass=new T.MeshBasicMaterial({color:0x5ca6c8,transparent:true,opacity:.22,depthWrite:false})
   for(const r of [0,pi/2,pi,-pi/2]){
     const side=new T.Group()
     side.rotation.y=r;gates.add(side)
     box(0,1.16,.99,1.94,2.31,.03,glass,0,side)
     box(0,.27,.99,1.94,.54,.06,0x6a7579,0,side)
     box(0,1.02,.92,1.9,.05,.05,0xb1babc,0,side)
     box(.89,1.32,.93,.12,1.15,.09,0x324663,0,side)
     for(const h of [1.22,1.42,1.62])box(.89,h,.865,.075,.075,.035,lamp,0,side)
   }
   car.add(gates)
   cars.push({car,gates,lo,hi})
 }
 // Union rectangles before rotation to keep shared edges exact.
 function hallFloors(rects,...extra){
   const plan=clip.union(...rects.map(([a,b,l,r])=>[[[a,l],[b,l],[b,r],[a,r]]]),...extra)
   return plan.map(poly=>poly.map(ring=>ring.map(([x,z])=>{
     const [u,,v]=hallPoint(x,z)
     return [u,v]
   })))
 }
 const polys=hallFloors([galleryLink],galleryFloor,[balcony])
 slab(polys,galleryY+.012,terracotta,false,galleryY)
 const {head,back,z,width,level}=eastSteps
 slab(hallFloors([[head,back,z-width/2,z+width/2]]),level+.01,tile,false,level)
 const gallery=[...flights,eastSteps].map(({foot,head,z,width,level=galleryY})=>({
   lo:hallPoint(foot,z),hi:hallPoint(head,z,level),type:'gallery',halfWidth:width/2
 }))
 return {scene,setLight,cars,surfaces,eastWorks,vertical:[...vertical,...gallery]}
}
export function contains(r,x,z){
 let yes=false
 for(let i=0,j=r.length-1;i<r.length;j=i++){
   const [a,b]=r[i],[c,d]=r[j]
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
 }
 return yes
}

// Bake repeated static signs, wall panels and fittings into material batches.
// Leave the already-instanced station structure and moving lifts alone.
function batchStatic(scene){
 scene.updateMatrixWorld()
 const groups=new Map()
 scene.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||Array.isArray(m.material)||m.geometry.type==='ShapeGeometry')return
   if(!groups.has(m.material))groups.set(m.material,[])
   groups.get(m.material).push(m)
 })
 for(const [mat,meshes] of groups){
   if(meshes.length<2)continue
   const geo=mergeGeometries(meshes.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld)))
   if(!geo)continue
   for(const m of meshes)m.removeFromParent()
   scene.add(new T.Mesh(geo,mat))
 }
}
