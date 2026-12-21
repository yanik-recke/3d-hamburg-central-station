// Live departures for the station boards, from the community-run Transitous API
// (no key, CORS open): https://transitous.org/api/. Without data the boards keep
// their abstract placeholder rows. See "Live departures" in docs/DATA-SOURCES.md.
const url='https://api.transitous.org/api/v6/stoptimes?'+new URLSearchParams({
 stopId:'de-DELFI_de:02000:10950',
 radius:350, // includes the U-Bahn stops Hauptbahnhof Nord and Süd
 mode:'HIGHSPEED_RAIL,LONG_DISTANCE,NIGHT_RAIL,REGIONAL_RAIL,SUBURBAN,SUBWAY',
 n:160
})
export const refresh=60000,maxAge=5*refresh

// The feed has no platforms for the S-Bahn here. They are fixed by line and
// direction (compared with db.info on 21 December 2026): 1 and 3 are S1/S3,
// 2 and 4 are S2/S5; 1 and 2 run west.
const westbound=/Wedel|Blankenese|Altona|Elbgaustraße|Pinneberg/
function suburbanTrack(line,headsign){
 const track={S1:1,S3:1,S2:2,S5:2}[line]
 return track&&String(westbound.test(headsign)?track:track+2)
}

function destination(name){
 if(name==='S Südkreuz Bhf (Berlin)')return 'Berlin Südkreuz'
 return name.replace('Hauptbahnhof','Hbf').replace('Hamburg Airport (Flughafen)','Airport')
}

export function parse(json){
 const list=[]
 for(const s of json.stopTimes??[]){
   const p=s.place,planned=Date.parse(p.scheduledDeparture),time=Date.parse(p.departure??p.scheduledDeparture)
   const underground=s.mode==='SUBWAY',suburban=s.mode==='SUBURBAN'
   // The radius also finds neighbouring stations such as Mönckebergstraße.
   const here=underground?/^Hauptbahnhof (Nord|Süd)$/.test(p.name):p.name==='Hamburg Hbf'
   if(!here||!s.headsign||!Number.isFinite(planned)||s.pickupDropoffType==='NOT_ALLOWED')continue
   const long=s.mode==='HIGHSPEED_RAIL'||s.mode==='LONG_DISTANCE'||s.mode==='NIGHT_RAIL'
   const line=(long?s.displayName:s.routeShortName)||s.displayName||''
   list.push({
     kind:underground?'u':suburban?'s':long?'long':'regional',
     stop:p.name,line,dest:destination(s.headsign),planned,time,
     delay:Math.round((time-planned)/60000),
     cancelled:Boolean(s.cancelled||s.tripCancelled),
     track:suburban?suburbanTrack(line,s.headsign):p.track??p.scheduledTrack??null
   })
 }
 return list.sort((a,b)=>a.time-b.time)
}

let current=null,fetched=0,started=false,busy=false
const listeners=new Set()

// Listeners get the list, or null when there is no recent data.
export function onDepartures(listener){
 listeners.add(listener)
 if(current)listener(current)
}
function publish(){
 for(const listener of listeners)listener(current)
}
async function load(){
 if(busy||document.hidden)return
 busy=true
 try{
   const response=await fetch(url,{signal:AbortSignal.timeout(15000)})
   if(!response.ok)throw new Error('HTTP '+response.status)
   current=parse(await response.json())
   fetched=Date.now()
   publish()
 }catch(error){
   console.warn('Live departures unavailable',error)
   if(Date.now()-fetched>maxAge)current=null
   // Publish anyway, so departed trains leave the boards.
   publish()
 }finally{busy=false}
}
export function startDepartures(){
 if(started)return
 started=true
 load()
 setInterval(load,refresh)
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden&&Date.now()-fetched>=refresh)load()
 })
}
