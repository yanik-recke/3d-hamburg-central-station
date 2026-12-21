import {trackHighlight} from './platforms/platforms.js'
import {platformFor} from './plans/platform-plan.js'
import {welcome} from './ui/welcome.js'
import {localize,t} from './ui/language.js'
import {sunset} from './core/sunset.js'
import {motionFrames} from './ui/motion.js'
import {inspection} from './ui/inspection.js'
import {cityView} from './city/lod3.js'
import {streetViews} from './walk/free-walk.js'
import {frameCutaway,transitLabels} from './ui/cutaway.js'
import {walkthrough} from './walk/walkthrough.js'
import {startDepartures,onDepartures} from './core/departures.js'
import {mapFinishes} from './interior/interiors.js'
import {setup,plan,overlay,inspecting,selectedJourney,loadJourney} from './ui/transfers.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {station,rails,islands,paths} from './model.js'

await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))

const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2400)
// Keep centimetre-scale road markings distinct from pavement even hundreds
// of metres away, without clipping nearby surfaces in Fly and Free walk.
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,logarithmicDepthBuffer:true})
document.body.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const controls=new OrbitControls(camera,renderer.domElement)
controls.maxPolarAngle=Math.PI*.48
controls.minZoom=.55
controls.maxZoom=10
controls.screenSpacePanning=true
controls.zoomToCursor=true
const setSunset=sunset(scene)
const ground=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.ShadowMaterial({opacity:.16}))
ground.rotation.x=-Math.PI/2;ground.position.y=-7.05;ground.receiveShadow=true
scene.add(ground)
const grid=new T.GridHelper(1800,180,0x829caf,0x829caf)
grid.position.y=-7.04;grid.material.transparent=true;grid.material.opacity=.15
scene.add(grid)
const model=new T.Group()
scene.add(model)
const groups=station(model)
groups.metro.add(mapFinishes(paths))
const marker=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x006aff}))
scene.add(marker)
const $=s=>document.querySelector(s)
let focus=0
let view='Cutaway',selected=0
const buttons=new Map()
let returnView='Transfers'
const motion=motionFrames(renderer,draw)
const walk=walkthrough(renderer,motion,()=>setView(returnView))
// Production builds leave out the CityGML view (see vite.config.js).
const citygml=import.meta.env.CITYGML!==false
const city=citygml?cityView(scene,model,camera,controls,renderer,draw):{show(){},fit(){},labels(){}}
const inspect=inspection(camera,controls,renderer.domElement,draw,model,motion)
const linePins=transitLabels(explore)
// Exterior camera framing, deep links and walking entry points.
const exteriorViews={
 northeast:['canopy',[83,25,-88],[137,36,74],72,59],
 east:['eastfront',[65,18,-20],[172,67,70],115,61],
 southeast:['setower',[78,20,58],[105,50,87],65,57],
 southside:['wallGlass',[-1,21,77],[24,54,208],143,53],
 west:['westCornerView',[-61,20,-13],[-232,62,47],201,77],
 northwest:['nwArcade',[-71,24,-99],[-128,46,-96],79,59],
 northside:['northFence',[-1,23,-115],[-39,63,-223],160,67],
 northeastcorner:['neClock',[59,24,-116],[67,34,-101],85,62],
 lod3:[]
}
if(!citygml){delete exteriorViews.lod3;$('#cityView').hidden=true}
function streetFocus(id){
 if(id==='canopy')return 'northeast'
 const areas={ne:'northeastcorner',north:'northside',nw:'northwest',west:'west',wall:'southside',se:'southeast'}
 return Object.entries(areas).find(([prefix])=>id.startsWith(prefix))?.[1]||'east'
}
function settings(open){
 $('#settingsMenu').hidden=!open
 $('#settings').setAttribute('aria-expanded',open)
}
$('#settings').onclick=()=>settings($('#settingsMenu').hidden)
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#exteriorTools'))settings(false)
 if(e.target.closest('#exteriorTools'))$('details').open=false
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('#settingsMenu').hidden){
   settings(false)
   $('#settings').focus()
   e.stopImmediatePropagation()
 }
},true)
function explore(id){
 settings(false)
 returnView=['Platforms','Exterior'].includes(view)?view:'Cutaway'
 if(Object.hasOwn(streetViews,id)){returnView='Exterior';focus=streetFocus(id)}
 inspect.configure(false)
 view='Walk';controls.enabled=false
 plan(false)
 walk.explore(id)
}
$('#walkTrack').onclick=()=>explore('p'+(selected%2?selected:selected-1))
function startWalk(){
 const ids=selectedJourney()
 if(ids.length<2)return
 returnView='Transfers'
 inspect.configure(false)
 view='Walk';controls.enabled=false
 plan(false)
 history.replaceState(null,'','#walk/'+ids[0]+'/'+ids.at(-1)+($('#lift').getAttribute('aria-pressed')==='true'?'/lift':''))
 walk.start(ids)
}
$('#follow').onclick=startWalk
for(const [n] of islands)for(const number of [n,n+1]){
 const btn=document.createElement('button')
 btn.textContent=number;btn.title='Gleis '+number
 btn.onclick=()=>{focus=0;selected=selected===number?0:number;setView(selected?'Platforms':view)}
 buttons.set(number,btn)
}
const pins=islands.map(([n])=>{
 const pin=document.createElement('div')
 pin.className='pin trackPin'
 pin.append(buttons.get(n),buttons.get(n+1))
 document.body.append(pin)
 return {pin,n}
})
// Use the very same ground positions as Free walk, including the street presets.
const entrances=['east','west','city','damm','eastfront'].map(id=>{
 const street=streetViews[id]
 const anchor=street?new T.Vector3(street.x,8,street.z):new T.Vector3(...paths.nodes[id])
 const pin=document.createElement('button')
 pin.className='pin entrance'
 pin.dataset.entrance=id
 pin.title='Walk from '+(street?.title||paths.places[id])
 pin.setAttribute('aria-label',pin.title)
 pin.append($('#entryWalk svg').cloneNode(true))
 pin.onclick=()=>explore(id)
 pin.hidden=true
 document.body.append(pin)
 return {anchor,pin}
})
function drawEntrances(camera){
 const used=[]
 for(const {anchor,pin} of entrances){
   pin.hidden=true
   if(view!=='Exterior'||focus==='lod3')continue
   const pt=anchor.clone().project(camera)
   const x=(1+pt.x)*innerWidth/2,y=(1-pt.y)*innerHeight/2
   if(Math.abs(pt.z)>1||x<20||x>innerWidth-20||y<(innerWidth<=850?164:112)||y>innerHeight-12)continue
   if(used.some(([a,b])=>Math.hypot(x-a,y-b)<38))continue
   pin.style.left=x+'px';pin.style.top=y+'px'
   pin.hidden=false
   used.push([x,y])
 }
}
function draw(){
 if(view==='Walk')return walk.draw()
 const current=inspect.current
 inspect.orient()
 renderer.render(scene,current)
 overlay(current)
 drawEntrances(current)
 const used=[]
 linePins(current,view==='Cutaway',focus,used)
 for(const {pin,n} of pins){
   pin.hidden=true
   if(view==='Transfers'||view==='Exterior'||typeof focus==='string'||(view==='Cutaway'&&!focus&&n<5)||(n===1&&!focus&&view!=='Platforms')||(selected&&selected!==n&&selected!==n+1))continue
   const stagger=view==='Platforms'?34:18
   const z=focus?(focus<0?-58:40):selected?0:([1,5,11].includes(n)?-stagger:stagger)
   const pt=new T.Vector3(selected?rails.get(selected):platformFor(n).axis(z),focus?10:5,z).project(current)
   if(Math.abs(pt.z)>1||Math.abs(pt.x)>1)continue
   const left=(1+pt.x)*innerWidth/2,top=(1-pt.y)*innerHeight/2
   if(top<145||top>innerHeight-115||used.some(([a,b])=>Math.abs(a-left)<49&&Math.abs(b-top)<35))continue
   used.push([left,top])
   pin.style.left=left+'px';pin.style.top=top+'px'
   pin.hidden=false
 }
}
controls.addEventListener('change',motion.request)
// The boards repaint themselves. Show the new textures.
onDepartures(motion.request)
startDepartures()
function setView(mode,keepPose=false,opening=false){
 if(view==='Walk'){
   walk.stop()
   if(/^#(walk|free)\//.test(location.hash))history.replaceState(null,'',location.pathname+location.search)
 }
 view=mode
 const routing=view==='Transfers',flat=view==='Platforms'||routing,full=view==='Exterior'
 const cut=view==='Cutaway',metro=full||cut||routing
 const lod=full&&focus==='lod3'
 const detail=full&&Object.hasOwn(exteriorViews,focus)
 $('#exteriorTools').dataset.preset=detail?focus:''
 $('#cityView').setAttribute('aria-pressed',lod)
 $('#lodBar').hidden=!lod
 settings(lod)
 $('#entryWalk').hidden=lod||!(full||cut||view==='Platforms')
 $('#exteriorTools').hidden=!full
 $('#worksToggle').hidden=lod
 if(lod){
   if(!location.hash.startsWith('#exterior/lod3'))history.replaceState(null,'','#exterior/lod3')
 }else if(detail)history.replaceState(null,'','#exterior/'+focus)
 else if(location.hash.startsWith('#exterior/'))history.replaceState(null,'',location.pathname+location.search)
 const bounds=plan(routing)
 const slice=routing&&$('#slice').getAttribute('aria-pressed')==='true'
 inspect.configure(!routing&&!lod)
 controls.enabled=!inspect.active
 $('footer').hidden=routing||detail
 setSunset(!lod&&!routing)
 ground.position.y=lod?-8:metro?-23:-7.05
 ground.material.depthWrite=!lod
 ground.material.opacity=cut ? .055 : .16
 grid.position.y=ground.position.y+.01
 // The roof and street context change with the view. Keep the actual
 // entrances, shafts, islands, trains and transfer network together.
 const layers={
   streets:full,canopy:full,gateway:full,forecourt:full,eastFront:full,
   eastWorks:full&&$('#works').checked,westFront:full,northwest:full,
   northeastCorner:full,northFront:full,southFront:full,street:full,
   roof:full,ribs:full,north:full,
   southeast:full||cut,eastPortal:full||cut,
   southCut:cut,facade:cut,exteriorPath:cut||routing&&!slice,
   bridgeRim:!full&&!slice,bridges:!slice,shops:!slice,trains:!slice,base:!slice,sub:!slice,
   sFlights:!slice,metro,uFlights:metro,southFlights:metro,cutBed:!slice
 }
 for(const [name,group] of Object.entries(groups))group.visible=layers[name]
 $('#walkTrack').hidden=!selected
 marker.visible=!!selected
 if(selected&&marker.userData.track!==selected){
   marker.geometry.dispose()
   marker.geometry=trackHighlight(selected)
   marker.userData.track=selected
 }
 const platform=islands.find(([n])=>n===selected||n+1===selected)
 $('#info').textContent=selected?'Gleis '+selected+' · '+(selected<5?'S-Bahn':t('Regional / long-distance'))+' · '+platform[2]+' m':''
 for(const [n,b] of buttons){
   b.hidden=!!selected&&selected!==n
   b.textContent=selected===n?'Gleis '+n:n
   b.setAttribute('aria-pressed',selected===n)
 }
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view))
 city.show(lod,location.hash.split('/')[2]||'station')
 if(!lod){
   controls.minZoom=routing ? .55 : .08
   controls.maxZoom=routing?10:60
 }
 if(keepPose||lod){
   renderer.shadowMap.needsUpdate=true
   draw()
   return
 }
 controls.target.set(selected?rails.get(selected):6,6,0)
 camera.position.copy(controls.target).add(flat?new T.Vector3(-110,410,25):new T.Vector3(-270,215,205))
 camera.zoom=selected?2.45:1
 if(full){
   controls.target.set(14,9,-8)
   camera.position.copy(controls.target).add(new T.Vector3(270,228,190))
   camera.zoom=.93
 }
 if(opening){
   // Look southeast past the Steintorwall clock tower. Pull back on narrow screens.
   const distance=Math.max(128,105*innerHeight/innerWidth)
   controls.target.set(-34,13,-40)
   camera.position.copy(controls.target).add(new T.Vector3(-98,27,-77))
   camera.zoom=camera.top/(distance*Math.tan(T.MathUtils.degToRad(28)))
 }
 if(detail&&!lod){
   const [,target,offset,w,h]=exteriorViews[focus]
   controls.target.fromArray(target)
   camera.position.fromArray(offset).add(controls.target)
   const scale=Math.min((innerWidth-46)/w,Math.max(145,innerHeight-152)/h)
   camera.zoom=Math.min(10,scale*camera.right*2/innerWidth)
 }
 if(cut)frameCutaway(camera,controls,focus)
 if(routing){
   bounds.getCenter(controls.target)
   camera.position.copy(controls.target).add(inspecting()?new T.Vector3(-125,240,330):new T.Vector3(0,430,155))
   const size=bounds.getSize(new T.Vector3())
   const available=Math.max(100,innerHeight-415)
   camera.zoom=Math.min(camera.right*2/Math.max(42,size.x+(inspecting()?22:58)),camera.top*2*available/innerHeight/(size.z+(inspecting()?24:44)),10)
   controls.target.z-=58*camera.top*2/innerHeight/camera.zoom
   camera.position.z-=58*camera.top*2/innerHeight/camera.zoom
 }
 camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
 controls.update()
 if(inspect.active)inspect.match()
 draw()
}
function resize(){
 inspect.resize()
 const w=innerWidth,h=innerHeight
 motion.resize(w,h)
 const scale=Math.min(w/308,Math.max(h*.58,h-202)/195)
 camera.left=-w/2/scale;camera.right=-camera.left
 camera.top=h/2/scale;camera.bottom=-camera.top
 camera.updateProjectionMatrix();draw()
}
window.onresize=()=>{
 resize()
 if(inspect.active)return
 if(view==='Exterior'&&focus==='lod3')city.fit()
 else if(view==='Cutaway'||view==='Transfers'||view==='Exterior')setView(view)
}
setup(()=>setView('Transfers'))
$('#cityView').onclick=()=>{focus=focus==='lod3'?0:'lod3';setView('Exterior')}
$('#works').onchange=()=>{
 groups.eastWorks.visible=$('#works').checked
 walk.showWorks(groups.eastWorks.visible)
 renderer.shadowMap.needsUpdate=true
 draw()
}
$('#entryWalk').onclick=()=>explore(view==='Exterior'?exteriorViews[focus]?.[0]||'canopy':'hall')
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 if(selected&&b.dataset.view==='Transfers')loadJourney('p'+(selected%2?selected:selected-1),selected<5?'u3b':'p1',false)
 const next=b.dataset.view
 const swap=(view==='Exterior'&&next==='Cutaway')||(view==='Cutaway'&&next==='Exterior')
 const keep=swap||inspect.active&&['Exterior','Cutaway','Platforms'].includes(next)
 focus=0;selected=0;setView(next,keep)
})
$('#home').onclick=()=>{if(view==='Transfers')return $('#overview').click();if(focus==='lod3')return city.fit();focus=0;selected=0;setView(view)}
for(const [id,f] of [['#plus',1.3],['#minus',1/1.3]])$(id).onclick=()=>{
 if(inspect.active)return inspect.dolly(Math.log(f))
 camera.zoom=T.MathUtils.clamp(camera.zoom*f,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();draw()
}
function followLink(){
 if(!location.hash){
   focus=selected=0
   setView('Exterior',false,true)
 }else if(location.hash.startsWith('#exterior/')&&Object.hasOwn(exteriorViews,location.hash.split('/')[1])){
   selected=0;focus=location.hash.split('/')[1];setView('Exterior')
 }else if(location.hash.startsWith('#free/')){
   walk.stop();focus=selected=0
   const id=location.hash.split('/')[1]
   explore(Object.hasOwn(streetViews,id)||Object.hasOwn(paths.places,id)?id:'hall')
 }else if(location.hash.startsWith('#walk/')){
   const [,a,b,m]=location.hash.split('/')
   walk.stop()
   focus=selected=0
   if(loadJourney(a,b,m==='lift'))startWalk()
   else setView('Transfers')
 }else{
   // Interior close-ups are reached only through the transfer walk now.
   if(location.hash.startsWith('#interiors/'))history.replaceState(null,'',location.pathname+location.search)
   setView('Cutaway')
 }
}
window.addEventListener('hashchange',followLink)
// On phones the side tools fold away to the left behind a tab.
const tools=document.getElementById('tools'),toolsTab=document.getElementById('toolsTab')
function foldTools(folded){
 tools.classList.toggle('folded',folded)
 toolsTab.setAttribute('aria-expanded',String(!folded))
 try{localStorage.setItem('hbf.tools',folded?'folded':'open')}catch{}
}
try{if(localStorage.getItem('hbf.tools')==='folded')foldTools(true)}catch{}
toolsTab.addEventListener('click',()=>foldTools(!tools.classList.contains('folded')))
// Fullscreen where the browser allows it for the page (not iPhone Safari).
const fullscreen=document.getElementById('fullscreen'),root=document.documentElement
const fullscreenElement=()=>document.fullscreenElement??document.webkitFullscreenElement
if(document.fullscreenEnabled||document.webkitFullscreenEnabled){
 fullscreen.hidden=false
 fullscreen.addEventListener('click',()=>{
   if(fullscreenElement())(document.exitFullscreen??document.webkitExitFullscreen).call(document)
   else (root.requestFullscreen??root.webkitRequestFullscreen).call(root,{navigationUI:'hide'})?.catch?.(()=>{})
 })
 for(const type of ['fullscreenchange','webkitfullscreenchange'])
   document.addEventListener(type,()=>fullscreen.setAttribute('aria-pressed',String(!!fullscreenElement())))
}
localize()
resize();followLink()
welcome(()=>{
 city.labels()
 inspect.labels()
 draw()
},()=>settings(false))
