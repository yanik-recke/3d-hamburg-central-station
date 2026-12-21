import * as T from 'three'
import {surface,board,dial,display,exhibition,printArt,networkPrint,stationBar,machine} from '../core/finishes.js'

const pi=Math.PI, steel=0x5b6468, black=0x24282c, aluminium=0xb3b6b4
const white='#fbfaf1'
const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry()
const lamp=new T.MeshBasicMaterial({color:0xfffef3})
// Local room coordinates in metres, looking down -Z. The map uses the same
// platform axes, but keeps roofs and dense interior fittings out of overhead views.
export const rooms=[
 {id:'nord',title:'Hbf Nord · U2 / U4',line:'U2 U4',station:'Hauptbahnhof Nord',train:'U2  Mümmelmannsberg',via:'über Berliner Tor',feed:{stop:'Hauptbahnhof Nord',track:'1'},x:1.55,span:138},
 {id:'sued',title:'Hbf Süd · Ticket hall',hall:true,span:40,x:0},
 {id:'u3',title:'Hbf Süd · U3',line:'U3',station:'Hauptbahnhof Süd',train:'U3  Barmbek',via:'über Rathaus · St. Pauli',feed:{stop:'Hauptbahnhof Süd',track:'4'},span:94,x:1.6},
 {id:'u1',title:'Hbf Süd · U1',line:'U1',station:'Hauptbahnhof Süd',train:'U1  Farmsen',via:'über Lübecker Straße',feed:{stop:'Hauptbahnhof Süd',track:'2'},span:106,x:-2.3},
 {id:'sb',title:'S-Bahn · Gleis 1 / 2',line:'S',station:'Hamburg Hbf',train:'S1  Wedel',via:'über Jungfernstieg',span:160,x:-2.3},
 {id:'pass',title:'S-Bahn · South tunnel',hall:true,span:34,x:0},
 {id:'halleA',title:'Hbf Nord · Halle A',hall:true,span:38,x:0},
 {id:'east',title:'Hbf Nord · East ticket hall',hall:true,span:34,x:0}
]
export function buildRoom(room,joined=false){
 const root=new T.Group(),batch=[],dummy=new T.Object3D()
 const {id,span}=room
 const nord=id==='nord',u3=id==='u3',sb=id==='sb',island=sb||id==='u1'
 const half=span/2
 function box(x,y,z,w,h,d,color,rz=0,rx=0,ry=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
   dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
   if(color===lamp){
     const m=new T.Mesh(cube,lamp);m.applyMatrix4(dummy.matrix);root.add(m)
   }else batch.push([dummy.matrix.clone(),new T.Color(color)])
 }
 function panel(x,y,z,w,h,mat,ry=0,rx=0,u=1,v=1){
   const geo=u===1&&v===1?plane:plane.clone()
   if(geo!==plane){
     const uv=geo.attributes.uv
     for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v)
   }
   const m=new T.Mesh(geo,mat)
   m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');m.scale.set(w,h,1)
   root.add(m)
 }
 function floor(x,y,z,w,d,color,size=.36){
   panel(x,y,z,w,d,surface(color,Math.round(w/size),8,'floor'),0,-pi/2,1,d/(size*8))
 }
 function suspended(x,z,y,w,h,mat,ceiling){
   box(x,y,z,w+.08,h+.08,.16,black)
   for(const s of [-1,1]){
     box(x+s*w*.33,(ceiling+y)/2,z,.05,ceiling-y,.05,steel)
     panel(x,y,z+s*.082,w,h,mat,s===1?0:pi)
   }
 }
 function lighting(x,y,z,len){
   box(x,y+.07,z,.36,.15,len,black)
   box(x,y-.025,z,.29,.052,len-.04,lamp)
   for(let p=-len/2;p<len/2;p+=2.4)box(x,y-.045,z+p,.33,.06,.035,steel)
 }
 function poster(x,z,sign,i){
   box(x,1.42,z,.1,2.1,1.4,black)
   panel(x+.056*sign,1.42,z,1.32,2.02,printArt(i),sign*pi/2)
 }
 function bench(x,z,sign){
   for(const d of [-1,1]){
     box(x,.24,z+d,.3,.48,.12,steel)
     box(x,.04,z+d,.67,.06,.21,black)
   }
   for(let i=0;i<6;i++){
     box(x+sign*(i-2.5)*.1,.48,z,.082,.08,3.2,0xa06a46)
     box(x-sign*(.24+i*.013),.63+i*.09,z,.075,.075,3.2,0xb47c50)
   }
   for(const d of [-1.56,0,1.56]){
     box(x,.63,z+d,.05,.33,.06,steel)
     box(x,.8,z+d,.5,.055,.06,steel)
   }
   box(x,.008,z,.52,.014,3.15,0x645d56)
 }
 function tactile(x,d){
   box(x,.013,0,.39,.025,d,0xdedacc)
   for(let i=-3;i<=3;i++)box(x+i*.05,.03,0,.022,.014,d,0xebe6d3)
 }
 function ticket(x,z,side){
   const facing=side*pi/2
   box(x,1,z,.7,2,1.02,0x44484b)
   box(x,1,z,.73,1.95,.93,0xd8d8d1)
   box(x+side*.38,1.28,z,.08,.75,.75,black)
   panel(x+side*.43,1.28,z,.62,.47,machine(),facing)
   for(const d of [-.24,.24])box(x+side*.385,.85,z+d,.05,.08,.25,black)
   box(x+side*.385,.52,z,.05,.23,.7,0x253035)
   box(x+side*.39,1.82,z,.06,.28,.96,0xc52932)
   panel(x+side*.43,1.82,z,.86,.17,board('Fahrkarten','','#c52932'),facing)
 }
 function platform(){
   const width=island?11:6.8,side=width/2,wall=side+3.45,roof=nord?5.3:u3?5.95:4.15
   if(!joined||!sb)floor(0,0,0,width,span,u3?'#9c583e':'#d6d1c7',u3?.24:.36)
   const tiles=sb?surface('#c9a157',5,1):u3?surface('#aab04b',12,16):nord?surface('#eae4df',14,17):surface('#adced4',13,17)
   for(const s of island?[-1,1]:[-1]){
     const edge=s*side
     box(edge-s*.21,.014,0,.42,.028,span,0xf2eee3)
     box(edge-s*.53,.01,0,.22,.02,span,0x6a6561)
     tactile(edge-s*.85,span)
     box(edge-s*.1,-.48,0,.2,.96,span,steel)
     box(edge+s*1.72,-1.13,0,3.5,.4,span,0x322c27)
     for(let z=-half;z<half;z+=.69)box(edge+s*1.72,-.87,z,2.7,.12,.19,0x50453e)
     for(const a of [1,2.44]){
       box(edge+s*a,-.775,0,.13,.18,span,0x494848)
       box(edge+s*a,-.675,0,.105,.025,span,aluminium)
     }
     box(s*wall,-.43,0,.12,1.2,span,black)
     panel(s*wall,1.64,0,span,3.34,tiles,-s*pi/2,0,span/(sb?6:3))
     const y=nord?1.95:1.85
     if(nord)for(const h of [.9,2.8])box(s*(wall-.022),h,0,.05,.055,span,0x947b46)
     for(let z=-half+5,j=0;z<half-2;z+=10,j++){
       panel(s*(wall-.012),y,z,u3?2.9:4,u3?.24:.47,board(room.station,'',sb?'#142e67':white,sb?'white':'#14191b'),-s*pi/2)
       if(u3){
         const x=s*(wall-.075)
         box(x,1.35,z+4,.12,2.24,2.99,black)
         panel(x-s*.066,1.35,z+4,2.9,2.16,networkPrint(),-s*pi/2)
       }else poster(s*(wall-.05),z+3.3,-s,j)
       if(!nord&&!u3)poster(s*(wall-.05),z-3.1,-s,j+1)
     }
     if(u3){
       for(let z=-half;z<half;z+=.4)box(-wall+.12,.07,z,.08,.105,.15,0xdec99d)
       for(const start of [-29,4])for(let i=0;i<10;i++)for(let j=0;j<4;j++)
         box(-side+1.15+.56*i,.006,start+.56*j,.55,.009,.55,(i+j)%2?0xe1d7bc:0x5d5043)
     }else lighting(edge-s*1.24,3.32,0,span)
   }
   if(!island){
     panel(side,1.76,0,span,3.56,surface(nord?'#e1dcd4':'#e9dfc9',13,15),-pi/2,0,span/3)
     box(side-.03,.1,0,.08,.2,span,steel)
     for(let z=-half+7;z<half;z+=12){
       if(u3){
         if(z<-half+14)continue
         box(side-.065,1.45,z,.13,1.94,3.63,steel)
         panel(side-.14,1.45,z,3.51,1.85,networkPrint(true),-pi/2)
         panel(side-.055,2.7,z,4.76,.49,stationBar(),-pi/2)
         continue
       }
       bench(side-.55,z,-1)
       panel(side-.035,1.95,z,3.9,.51,board(room.station,'',white,'#111923'),-pi/2)
       poster(side-.1,z+4,-1,2)
       box(side-.18,1.23,z-3,.34,.82,.6,0xc5281a)
       panel(side-.36,1.31,z-3,.52,.18,board('SOS','','#bc201a'),-pi/2)
     }
   }else if(!joined){
     for(let z=-half+5;z<half;z+=8){
       box(0,2,z,.81,4,.78,steel)
       for(const s of [-1,1]){
         panel(.415*s,1.9,z,.8,3.8,surface(sb?'#dfd9cf':'#acd3d9',4,19),s*pi/2)
         panel(.43*s,1.9,z,.8,.28,board(s<0?'1':'2','','#173561'),s*pi/2)
       }
       bench(0,z+3.8,1)
     }
   }
   // Faceted tunnel vault and recessed ceiling bays.
   const right=island?wall:side,mid=(right-wall)/2,r=(right+wall)/2
   const bays=nord?16:u3?12:8
   const vault=surface(nord?'#ece7db':'#ece9e2',1,3,nord?'vault':'plain')
   for(let i=0;i<bays;i++){
     const profile=j=>{
       const a=pi*(j/bays-.5)
       return [mid+r*Math.sin(a),3.29+(roof-3.29)*Math.cos(a)]
     }
     const [a,b]=profile(i),[c,d]=profile(i+1)
     const x=(a+c)/2,y=(b+d)/2,l=Math.hypot(c-a,d-b),rot=Math.atan2(d-b,c-a)
     box(x,y,0,l+.025,.09,span,u3?0xe6ddc9:sb?0x494c50:0xd9d3c7,rot)
     if(nord){
       const m=new T.Group()
       m.position.set(x,y,0);m.rotation.z=rot
       panel(0,-.05,0,l+.01,span,vault,0,pi/2,1,span/2.5)
       m.add(root.children.at(-1));root.add(m)
     }else for(let z=-half;z<=half;z+=u3?3.6:5)box(x,y-.04,z,l+.03,.17,.22,u3?0x445850:0x363736,rot)
   }
   if(u3){
     lighting(3.13,3.2,0,span)
     const shade=new T.CylinderGeometry(.13,.25,.32,20)
     for(let z=-half+2;z<half-.3;z+=3.6)for(const x of [-2.7,1.1]){
       for(const s of [-1,1])box(x+s*.36,4.95,z,.014,1.98,.014,black,-s*.386)
       box(x,4.1,z,.23,.27,.23,black)
       const light=new T.Mesh(shade,lamp)
       light.position.set(x,3.83,z)
       root.add(light)
     }
     if(!room.reverse){
     // Eastern exit with a stair and adjacent escalator.
     const landing=-half+6
     box(.77,2.9,landing-5.8,5.25,5.8,.18,black)
     box(.77,4.31,landing-.1,5.25,2.75,.28,0xb5ab96)
     panel(.77,3.64,landing+.05,3.7,.54,board('Ausgang ZOB','',white,'#191919'))
     panel(.77,3.13,landing+.06,5.22,.37,board('Adenauerallee   ↑        Steindamm   ↑','',white,'#242622'))
     
     for(let i=0;i<19;i++){
       const z=landing-i*.29,y=i*.166
       box(-.22,y,z,3.1,.19,.3,0x76747a)
       box(-.22,y+.085,z+.144,3.1,.026,.018,aluminium)
       box(2.25,y,z,1.52,.19,.3,0x313236)
       for(const x of [-1.77,1.4,3.13]){
         box(x,y+.4,z,.15,1.01,.31,aluminium)
         box(x,y+.94,z,.16,.09,.31,black)
       }
     }
     for(const dx of [-1,0,1])box(.7+dx,.033,landing+1,1,.04,.45,0xf3ebd2)
     }
   }else if(!island)lighting(1.75,3.34,0,span)
   if(!u3)for(const x of island?[-side+1.24,side-1.24]:[-side+1.24,1.75]){
     for(let z=-half+2;z<half;z+=6)box(x,(roof+3.4)/2,z,.05,roof-3.4,.05,steel)
   }
   for(const s of [-1,1]){
     const open=joined&&(nord||sb||s===(room.reverse?-1:1))
     if(!open)box(mid,1.9,s*half,2*r,8,.1,0x13181c)
     else if(!sb)box(-side-1.72,1.5,s*half,3.44,6,.1,0x13181c)
   }
   const x=island?-2.55:u3?-1.35:-.38
   // Joined rooms are shorter than the standalone examples. Keep both
   // displays and their hangers inside the actual length of the vault.
   for(const z of u3?[-24,0,25]:sb?[-18,9]:[-32,-8,17,38]){
     if(Math.abs(z)>half-1)continue
     suspended(x,z,2.83,2.94,.76,display(room.train,room.via,u3||sb,room.feed),roof)
     box(x+1.93,2.83,z,.88,.79,.18,black)
     for(const s of [-1,1])panel(x+1.93,2.83,z+s*.096,.71,.71,dial(),s===1?0:pi)
     if(!u3&&z-12>-half+.5)suspended(x,z-12,2.85,3.4,.51,board(sb?'Ausgang · U-Bahn ↑':'Ausgang · Hauptbahnhof ↑','S',white,'#171c1e'),roof)
   }
 }
 function hall(){
   const pass=id==='pass',south=id==='sued',a=id==='halleA',r=pass?2.36:south?7:4.9,h=pass?3.12:3.85
   const finish=surface(south?'#d8d4c8':a?'#e7e1d5':pass?'#c5d2ce':'#ddd8ca',south?4:12,south?6:15)
   floor(0,0,0,2*r,span,south?'#a8a5a0':'#c5c1b7',.51)
   panel(0,h,0,2*r,span,surface('#5b5c5b',48,4,'plain'),0,pi/2,1,span/4)
   for(const s of [-1,1]){
     // Branch passages for the platform approaches. Keep the centre clear.
     const branch=!pass&&(south||s===(a?1:-1))
     const door=-12.9
     if(branch){
       const gap=3.55
       for(const [lo,hi] of [[-half,door-gap/2],[door+gap/2,half]]){
         panel(s*r,h/2,(lo+hi)/2,hi-lo,h,finish,-s*pi/2,0,(hi-lo)/3)
         box(s*(r-.04),.13,(lo+hi)/2,.1,.26,hi-lo,0x393e41)
       }
       box(s*(r+3),-.12,door,6,.24,gap,0x9c9b95)
       box(s*(r+3),3.1,door,6,.2,gap,steel)
       box(s*(r+6),1.5,door,.12,3,gap,black)
       for(const d of [-1,1])panel(s*(r+3),1.5,door+d*gap/2,6,3,finish,d===1?pi:0,2)
       box(s*r,3.4,door,.2,.9,gap,black)
       panel(s*(r-.105),3.36,door,gap-.05,.51,board('Bahnsteig',south?(s===1?'U3':'U1'):'U2 U4'),-s*pi/2)
     }else{
       panel(s*r,h/2,0,span,h,finish,-s*pi/2,0,span/3)
       box(s*(r-.04),.13,0,.1,.26,span,0x393e41)
     }
     lighting(s*r*.53,h-.19,0,span)
     for(let z=-half+1;z<half;z+=4)box(0,h-.05,z,r*2,.1,.18,black)
     if(pass){
       for(let z=-half+4;z<half;z+=8)poster(s*(r-.07),z,-s,s>0?0:3)
     }else{
       for(let z=-half+5;z<half;z+=8){
         const x=s*(r-2.1)
         box(x,h/2,z,.55,h,.55,aluminium)
         box(x,.15,z,.62,.3,.62,steel)
         for(const d of [-1,1])panel(x,1.6,z+.28*d,.54,2.63,finish,d===1?0:pi)
       }
     }
   }
   if(!pass){
     const positions=a?[-4]:south?[-4,-5.22]:[-4,-5.22,-6.44]
     for(const z of positions)ticket(r-.55,z,-1)
     panel(r-.13,2.5,a?-4:-5.2,3.7,.49,board('Fahrkarten · Tickets'),-pi/2)
     bench(r-.62,3,-1)
     if(south){
       panel(-r+.09,1.69,-5.8,10,2.83,exhibition(),pi/2)
       for(let i=0;i<11;i++)box(-r+.115,1.69,-10.8+i,.07,2.92,.025,black)
       lighting(-r+.43,3.26,-5.8,10)
       for(const z of [6,12]){
         box(-r+.13,1.5,z,.28,3,5.7,0x284151)
         panel(-r+.29,2.95,z,5.6,.47,board(z===6?'hvv   Kundencenter':'Kiosk'),pi/2)
         for(let j=-2;j<=2;j++){
           box(-r+.31,1.4,z+j,.06,2.6,.055,aluminium)
           box(-r+.35,1.6,z+j,.1,.12,.97,0xd0dee3)
         }
       }
     }else{
       const storefronts=a?['Kiosk']:['Backwerk','U-Store']
       for(const [i,name] of storefronts.entries()){
         const center=-9+i*5.1
         box(-r+.1,1.43,center,.26,2.86,5,0x283942)
         panel(-r+.252,2.66,center,4.92,.51,board(name,'',i?'#006a8c':'#594129'),pi/2)
         for(let j=0;j<6;j++){
           const p=center-2.25+j*.79
           box(-r+.24,1.19,p,.08,2.4,.046,aluminium)
           for(let k=0;k<4;k++){
             box(-r+.236,.5+k*.39,p+.38,.015,.04,.74,0xcacbc6)
             box(-r+.235,.61+k*.39,p+.38,.014,.15,.55,[0xb88b4d,0xbc6042,0xe5b86b][(j+k)%3])
           }
         }
       }
       poster(-r+.08,7,1,1)
       bench(-r+.58,3,1)
     }
   }
   const line=pass||south?'U1 U3':'U2 U4'
   if(!pass){
     const x=-r+.05
     const near=south?-16.6:-.6
     box(x,1.42,near,.18,2,3.75,steel)
     panel(x+.098,1.42,near,3.65,1.92,networkPrint(true),pi/2)
     box(x+.025,2.54,near,.25,.17,3.8,lamp)
     if(!south){
       const from=a?'Glockengießerwall':'Kirchenallee'
       panel(r-.08,2.57,5,4.2,.6,board(from+'  →','',white, '#182023'),-pi/2)
       for(let j=0;j<6;j++){
         box(-r+.072,1.32,10+j*.43,.14,2.58,.22,a?0x8c7555:0x228077)
       }
     }
   }
   suspended(0,-6,pass?2.55:2.86,pass?3.6:5,.64,board(south?'Bahnsteige · ZOB':pass?'Hauptbahnhof Süd  ↑':a?'Bahnsteige  →':'Bahnsteige  ←',line),h)
   suspended(0,5,pass?2.55:2.86,pass?3.4:5,.6,board(a?'Spitalerstraße':'Hauptbahnhof','S DB',white,'#16202a'),h)
   for(const s of [-1,1]){
     const end=s*half
     box(0,h/2,end,2*r,h,.3,0x162129)
     for(const side of [-1,1]){
       const w=r-1.85
       box(side*(r-w/2),h/2,end-s*.22,w,h,.25,0x8e9190)
       if(!pass)panel(side*(r-w/2),1.6,end-s*.36,1.45,2.2,printArt(side+2),s===1?pi:0)
     }
     suspended(0,end-s*4.3,2.67,3.5,.45,board(s===1?'Ausgang':pass?'Hauptbahnhof Süd':'Ausgang',s===1?'S':pass?line:'',white,'#161c20'),h)
     for(let i=0;i<14;i++){
       const z=end-s*(3.92-i*.27)
       box(0,i*.16,z,3.64,.18,.28,0x858585)
       box(0,i*.16+.095,z-s*.115,3.64,.015,.04,0xd1d2c8)
       for(const side of [-1,0,1])box(side*1.77,i*.16+1.08,z,.09,.08,.28,black)
       for(const side of [-1,0,1])box(side*1.77,i*.16+.56,z,.1,1,.28,steel)
     }
   }
 }
 if(room.hall)hall()
 else platform()
 const mesh=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),batch.length)
 batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 root.add(mesh)
 return root
}
