export let language='de'
try{if(typeof window!=='undefined'&&localStorage.getItem('hbf.language')==='en')language='en'}catch{}

const de={
 Northwest:'Nordwesten',Southeast:'Südosten','Station hall':'Bahnhofshalle','Kirchenallee canopies':'Vordächer Kirchenallee','Small east structure':'Kleines Ostgebäude','West U-Bahn canopy':'Westliches U-Bahn-Vordach','Southeast tower':'Südostturm','Southeast arcade':'Südostarkade',
 ground:'Boden',wall:'Wand',base:'Sockel',roof:'Dach','Pick endpoint':'Endpunkt wählen','m rise':'m Höhenunterschied',
 'Photo model · approximate dimensions':'Fotomodell · Ungefähre Maße',
 'Blue lines · CityGML over the photo model · approximate alignment':'Blaue Linien · CityGML über dem Fotomodell · Ungefähre Ausrichtung',
 'DGM1 · Ground masked under station · Tan bridges are estimates':'DGM1 · Gelände unter dem Bahnhof ausgeblendet · Beige Brücken sind geschätzt',
 'Click two points to measure · Heights in DHHN2016':'Zwei Punkte zum Messen anklicken · Höhen in DHHN2016',
 'Loading station geometry…':'Bahnhofsgeometrie wird geladen…','Model bridge · No DGM1 measurement here':'Modellbrücke · Hier keine DGM1-Messung',
 'Could not load the station. Reload to try again.':'Der Bahnhof konnte nicht geladen werden. Bitte lade die Seite erneut.',
 'Could not load DGM1. Run npm run terrain and reload.':'DGM1 konnte nicht geladen werden. Bitte npm run terrain ausführen und neu laden.',
 'STATION EXPLORER':'BAHNHOFSERKUNDUNG','LOADING STATION…':'BAHNHOF WIRD GELADEN…',
 Exterior:'Außen',Cutaway:'Schnitt',Platforms:'Gleise',Transfers:'Umstieg',
 'Exterior settings':'Einstellungen',Introduction:'Einführung',Works:'Baustellen',
 'Show all':'Alles anzeigen',Explore:'Erkunden',
 'CityGML viewpoint':'CityGML-Ansicht','Whole station':'Gesamter Bahnhof','Northeast entrance':'Nordosteingang',
 'East façade':'Ostfassade','South end':'Südseite','West side':'Westseite','Northwest corner':'Nordwestecke',
 'North façade':'Nordfassade','Northeast corner':'Nordostecke','Roof plan':'Dachaufsicht',
 'Streets & terrain':'Straßen und Gelände',District:'Stadtviertel',Overlay:'Vergleich','Photo model':'Fotomodell',
 Terrain:'Gelände',Surroundings:'Umgebung',
 'A · From':'A · Von','B · To':'B · Nach','Reverse route':'Route umkehren','Lifts only':'Nur Aufzüge',
 Underground:'Untergrund','Fit route':'Route zeigen','Walk route →':'Ablaufen →',
 '← Map':'← Karte','EYE LEVEL · MODEL':'AUGENHÖHE · MODELL','Free walk':'Frei gehen','Face route':'Zur Route ausrichten',
 'Distance along route':'Strecke auf der Route','Previous level change':'Voriger Ebenenwechsel','Next level change':'Nächster Ebenenwechsel',
 'Playback speed':'Geschwindigkeit',Play:'Start',Replay:'Nochmal',
 'FREE WALK · START AT':'FREI GEHEN · START','Start at':'Startpunkt','Return to starting point':'Zurück zum Startpunkt',
 Reset:'Zurück','Return to route':'Zurück zur Route','Movement controls':'Bewegung',
 Forward:'Vorwärts',Left:'Links',Back:'Rückwärts',Right:'Rechts',
 'Drag to walk':'Zum Gehen ziehen','Align to grid north':'Nach Gitternord ausrichten',Facing:'Blickrichtung',NE:'NO',E:'O',SE:'SO',
 Fly:'Flug',View:'Ansicht','Switch to View (F)':'Zur Ansicht wechseln (F)','Switch to Fly (F)':'Zum Flug wechseln (F)',
 'Street level':'Straßenebene','Reset view':'Ansicht zurücksetzen','Zoom in':'Vergrößern','Zoom out':'Verkleinern','Map tools':'Kartenwerkzeuge',Fullscreen:'Vollbild',
 'Drag to fly':'Zum Fliegen ziehen',Ascend:'Aufsteigen',Descend:'Absteigen',
 'About this model':'Über das Modell',
 'Unofficial model, not affiliated with DB, HVV or Philips. No guarantee of 100% accuracy.':'Inoffizielles Modell, nicht verbunden mit DB, HVV oder Philips. Keine Garantie auf 100%ige Korrektheit.',Imprint:'Impressum',
 'Building geometry:':'Gebäudegeometrie:','data modified':'Daten geändert',
 'Live departures: Transitous, without guarantee ↗':'Live-Abfahrten: Transitous, ohne Gewähr ↗',
 'DB station plan ↗':'DB-Bahnhofsplan ↗','DB lift status ↗':'DB-Aufzugstatus ↗',
 'Regional / long-distance':'Regional- und Fernverkehr','No lift-only connection mapped here':'Keine reine Aufzugsverbindung erfasst',
 'Choose another stop or turn off Lifts only.':'Anderes Ziel wählen oder „Nur Aufzüge“ ausschalten.',
 'Already there':'Schon am Ziel','Same level':'Gleiche Ebene','Focus on':'Fokus auf','Lift reference':'Aufzugsnummer','Lift ref.':'Aufzugsnr.','OSM way':'OSM-Weg',
 'Dashed outdoor links are approximate':'Gestrichelte Außenwege sind geschätzt','Model only · No live equipment status':'Nur Modell · Keine Live-Betriebsdaten',
 'South tunnel':'Südtunnel','East ticket hall':'Östliche Schalterhalle','Ticket hall':'Schalterhalle',Street:'Straße','U1 lift':'Aufzug U1',
 'Lift A':'Aufzug A','Lift B':'Aufzug B','Street / concourse':'Straße / Halle','Rail platform':'Bahnsteig',
 Lift:'Aufzug',Stairs:'Treppe',Escalator:'Rolltreppe',Ramp:'Rampe',up:'aufwärts',down:'abwärts',
 'Street · approximate':'Straße · geschätzt','East hall':'Osthalle',Interchange:'Umstieg',Platform:'Bahnsteig',
 '← Turn left':'← Links abbiegen','Turn right →':'Rechts abbiegen →',Arrived:'Ziel erreicht','End of modelled route':'Ende der modellierten Route',
 'Free walk from':'Frei gehen ab','Walk from':'Gehen ab','S-Bahn entrance':'S-Bahn-Eingang',Canopy:'Vordach',
 'Glass lift':'Glasaufzug',Shopfronts:'Ladenfronten','Hall windows':'Hallenfenster','South along Kirchenallee':'Kirchenallee nach Süden',
 'Taxi approach':'Taxizufahrt',Arcade:'Arkade','Octagonal tower':'Achteckiger Turm','U-Bahn approach':'U-Bahn-Zugang',Crossing:'Kreuzung',
 'Bicycle stands':'Fahrradständer','Flower kiosk':'Blumenkiosk','South passage':'Südpassage','East wing':'Ostflügel',
 'Arch and skylight':'Bogen und Oberlicht','Train shed':'Gleishalle',Steelwork:'Stahlbau','West wing':'Westflügel',
 'South bend':'Südkurve','Southwest corner':'Südwestecke','Clock tower':'Uhrturm','Looking north':'Blick nach Norden',
 'Glass vaults':'Glasgewölbe','Café terraces':'Caféterrassen','Bus stop':'Bushaltestelle','Copper dome':'Kupferkuppel',
 'West portal':'Westportal','North side':'Nordseite','Service yard':'Betriebshof','Looking east':'Blick nach Osten',
 'Roof lantern':'Dachlaterne','Roof lanterns':'Dachlaternen','Gable windows':'Giebelfenster'
}
export function t(key){return language==='de'?de[key]??key:key}
export function place(name){return Object.hasOwn(de,name)?t(name):name.split(' · ').map(t).join(' · ')}

// Capture the original labels once. Keep controls, icons and selections intact.
const bindings=[]
export function localize(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){
   const node=walker.currentNode,key=node.data.trim()
   if(node.parentElement.closest('#loading'))continue
   if(!Object.hasOwn(de,key)&&!node.parentElement.matches('option'))continue
   const original=node.data
   bindings.push(()=>node.data=original.replace(key,place(key)))
 }
 for(const el of document.querySelectorAll('[title],[aria-label]')){
   if(el.id==='fly')continue
   for(const attr of ['title','aria-label']){
     const key=el.getAttribute(attr)
     const prefix=['Walk from','Free walk from'].find(p=>key?.startsWith(p+' '))
     if(prefix)bindings.push(()=>el.setAttribute(attr,t(prefix)+' '+t(key.slice(prefix.length+1))))
     else if(Object.hasOwn(de,key))bindings.push(()=>el.setAttribute(attr,t(key)))
   }
 }
 apply()
}
export function loadingLanguage(){
 document.documentElement.lang=language
 document.title='Hamburg Hbf · '+(language==='de'?'Bahnhofserkundung':'Station Explorer')
 document.querySelector('#loading small').textContent=t('LOADING STATION…')
}
function apply(){
 loadingLanguage()
 for(const bind of bindings)bind()
}
export function setLanguage(next){
 language=next
 try{localStorage.setItem('hbf.language',next)}catch{}
 apply()
}
