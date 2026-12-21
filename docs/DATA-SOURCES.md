# Live data sources for Hamburg Hbf

Researched on 15 December 2026. **Tested** means a request was sent from this machine and the response was checked on that date. Everything else comes from the provider's documentation or from third-party reports, as noted.

## Station identifiers

| Scheme | Value | Used by |
|---|---|---|
| EVA / IBNR | `8002549` | OpenBoards, db.info, HAFAS/vendo clients |
| Station number (StaDa) | `2514` | FaSta `/stations/2514`, db.info, OpenStation `PrivateCode` |
| DHID (Germany-wide stop ID) | `de:02000:10950` | OpenStation NeTEx `StopPlace dhid:de:02000:10950:EdB`, DELFI GTFS |
| HVV U-Bahn Hauptbahnhof Nord | `de:02000:10905` | DELFI / Transitous |
| HVV changing node | "Hauptbahnhof" (contains Hbf. Nord, Hbf. Süd, Hbf. ZOB) | Geofox GTI `allStationsInChangingNode` |

## Recommendations

| Need | First choice | Fallback / complement |
|---|---|---|
| Departures and arrivals | **DB OpenBoards** (official, free, key required, heavy rail incl. S-Bahn) | **Transitous** (no key, CORS open, all modes incl. U-Bahn/bus); **HVV GTI** for HVV lines |
| Lift and escalator status (DB platforms) | **OpenStation SIRI FM via Mobilithek** (no key, lifts *and* escalators) | DB FaSta API (key), db.info page data |
| Lift status (U-Bahn Hbf Nord/Süd, HOCHBAHN) | **HVV GTI `getStationInformation`** (credentials on request) | HVV Aufzugsplan web page, NAHVERKEHR HAMBURG Aufzugradar (view only) |
| News | **Google News RSS** search + **Bundespolizei Hamburg RSS** | DB regional press page (HTML), HVV/Geofox announcements, DB OpenBoards disruption texts |

The app is a static Vite front end. Three of these sources need a small server-side proxy: OpenBoards and FaSta (secret keys), GTI (HMAC signing with a password), and the SIRI FM file (no CORS header). Vite's `server.proxy` covers local development.

---

## Live departures (implemented)

`src/core/departures.js` asks Transitous (`/api/v6/stoptimes`) once a minute while the page is visible. Visitors' browsers call it directly, so their IP addresses reach Transitous; mention this in the privacy notice. Checked on 21 December 2026:

- **Platforms:** long-distance and U-Bahn departures carry a track. **Regional trains carry none**, so the hall board shows “–” and the platform indicators leave them out. S-Bahn tracks are derived from line and direction.
- **U1 eastbound** did not appear at Hauptbahnhof Süd, so that indicator keeps its fixed text.
- **Terms** (<https://transitous.org/api/>): only for open-source, non-commercial projects, with a visible link to <https://transitous.org/sources/> and contact details on the website. This repository has no licence file yet.

DB OpenBoards (below) would add the regional platforms, but needs a key and a server-side proxy.

## 1. Train departures and arrivals

### DB OpenBoards (official, recommended)
- Catalogue page: <https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-boards>
- Product 1.0.213, API v1.0.3. **Free** plan, 10 requests/s, 24/7.
- Endpoints: `POST /departures` and `POST /arrivals`, each for a list of stations and a time window.
- Coverage is heavy rail only (ICE/IC, RE/RB, S-Bahn). It does not include U-Bahn or buses. Data includes planned and forecast times, planned and forecast platforms, past and remaining route, cancelled and extra stops, replacement and relief trains, coupled trains, delay reasons, customer texts and disruption information.
- Auth: create an app on the DB API Marketplace, subscribe it to OpenBoards and send the `DB-Client-ID` and `DB-Api-Key` headers. The base URL and header names follow the marketplace convention used by OpenStation, `https://apis.deutschebahn.com/db-api-marketplace/apis/...`. **Check them in the OpenBoards spec**, which I did not read.
- Station-name lookup requires a separate **OpenStation** subscription, according to a third-party guide.
- Not tested: requires a key.

### DB Timetables API (legacy, do not start on it)
- The old IRIS-based plan/fchg API. Its catalogue page now returns 404. Third-party reports quoting DB say it is closed to new subscriptions and that OpenBoards launched in November 2026, with Timetables shutting down around mid-2027 ([deutsche_bahn_api#18](https://github.com/Tutorialwork/deutsche_bahn_api/issues/18), [openhab-addons#22492](https://github.com/openhab/openhab-addons/issues/22492)).

### Transitous / MOTIS (no key, tested)
- API: `https://api.transitous.org/api/v1/` (MOTIS 2). Docs: <https://transitous.org>.
- **Tested.** `geocode?text=Hamburg%20Hbf&type=STOP` returned the stop, and `stoptimes?stopId=…&n=8` returned S2, S5, U3, buses, X80 and ICE 240 with realtime flags and tracks. Sends `Access-Control-Allow-Origin: *`, so the browser can call it directly.
- Combines DELFI and HVV GTFS with realtime feeds and covers every mode at the station complex. It is community-run, so check its usage policy, send a descriptive `User-Agent` and cache responses. It is not suitable for heavy traffic.

### HVV Geofox Thin Interface (GTI)
- Handbook: <https://gti.geofox.de/html/GTIHandbuch_p.html> (v63.4 for API version 63). WADL: <https://gti.geofox.de/gti/public?_wadl&_type=xml>.
- Access is **free but by application** via `api@hochbahn.de` ([HVV data access page](https://www.hvv.de/de/fahrplaene/abruf-fahrplaninfos/datenabruf)), with no guaranteed right to access. Terms: free end-user information only, no paywall, no passing data on, show an "ohne Gewähr" note and a link to hvv.de, keep load to about 1 request/s or less, and access can be revoked with 4 weeks' notice.
- `POST https://gti.geofox.de/gti/public/departureList`. Headers: `geofox-auth-user`, `geofox-auth-type: HmacSHA1`, `geofox-auth-signature` (Base64 HMAC-SHA1 of the body).
- Request fields include `station`, `time`, `maxList`, `maxTimeOffset`, `allStationsInChangingNode`, `serviceTypes`, `useRealtime` and `version: 63`. Departures carry `delay`, `cancelled`, `extra`, `platform` and `realtimePlatform`.
- The public interface is limited to **HVV-listed lines** (`HVV_LISTED`). Long-distance trains may be missing. It is the best source for U-Bahn and bus.
- Not tested: requires credentials.

### Other options
- **db-rest / `v6.db.transport.rest`**: **down**. The hostname returned NXDOMAIN on 15 Dec 2026, although transport.rest still lists it. The underlying [db-vendo-client](https://www.npmjs.com/package/db-vendo-client) (unofficial bahn.de/DB Navigator endpoints) can be self-hosted with `departures('8002549', {duration})`. This is unofficial and may break.
- **HVV GTFS (static)**: monthly on the Hamburg Transparenzportal, licence dl-de/by-2-0 ([MobilityDatabase entry](https://mobilitydatabase.org/feeds/gtfs/mdb-2899)). Useful for an offline timetable. There is no official HVV GTFS-RT feed.
- **db.info departure pages** (`https://db.info/hamburg-hbf/fahrplan`): the official station site (bahnhof.de became "DB Info" on 17 Nov 2026). Next.js pages with embedded data, so scraping would be fragile.

---

## 2. Lift and escalator status

### DB OpenStation SIRI FM (no key, recommended, tested)
- Docs: <https://github.com/dbinfrago/openstation-docs>. Licence **CC0**.
- Status (SIRI Facility Monitoring XML, about 3,150 facilities across Germany, roughly 29 KB gzipped):
  `curl -L --compressed https://bahnhof.de/daten/siri-lite/fm.xml`
  This redirects via db.info to Mobilithek publication `930558234532405248`. **No CORS header**, so it needs a proxy.
- Equipment master data (NeTEx, about 310 MB unpacked or 19 MB gzipped, for all of Germany):
  `curl -L --compressed https://bahnhof.de/daten/netex`
  It gives `LiftEquipment` and `EscalatorEquipment` with names and IDs, and `FacilityRef` in SIRI FM points to them. Download it once, extract the Hbf IDs (below) and refresh them rarely.
- Status values: `available`, `notAvailable`, `unknown` ("not monitored").
- The same data is on the DB API Marketplace (`/open-station/v1/netex`, `/open-station/v1/siri-lite/fm.xml`, 7,500 calls/day, `DB-Client-ID` + `DB-Api-Key` headers) with station filters. DB recommends Mobilithek for production.
- **Tested.** Feed timestamp `2026-12-15T06:06:03Z`. Hamburg Hbf (`dhid:de:02000:10950:EdB`) has 6 lifts and 17 escalators:

| Status | Type | Name | FacilityRef |
|---|---|---|---|
| **notAvailable** | Lift | zu Gleis 13/14 Abschnitt F | `diid:02aeed9c-f8a3-1fd1-ac97-0d8971ae8000` |
| available | Lift | zu Gleis 11/12 Abschnitt E | `diid:02b2be0f-c1da-1eef-a5a2-b492f48417ef` |
| available | Lift | zu Gleis 7/8 Abschnitt E | `diid:02b2be0f-c1da-1eef-a490-a1cfe29cd7ac` |
| available | Lift | zu Gleis 5/6 Abschnitt D | `diid:02b2be0f-c1da-1eef-a490-a1cfe29c77ac` |
| available | Lift | zu Gleis 3/4 (S-Bahn) | `diid:02b2be0f-c1da-1eef-a490-a707095197ac` |
| available | Lift | zu Gleis 1/2 (S-Bahn) | `diid:02b2be0f-c1da-1eef-a5a2-b492f483d7ef` |
| available | Escalator | von Gleis 13/14 zu Südsteg (×2) | `…a490-e27baaf177ae`, `…a490-db549e0797ae` |
| available | Escalator | von Gleis 13/14 zu Wandelhalle | `…a490-e27baaf157ae` |
| available | Escalator | von Gleis 11/12 zu Südsteg (×2) | `…a490-a1f60aca57ac`, `…a490-ab0d032fb7ad` |
| available | Escalator | von Gleis 11/12 zu Nordsteg (×2) | `…a490-ab0d032fd7ad`, `…a490-a1f60aca37ac` |
| available | Escalator | von Gleis 7/8 zu Südsteg / zum Südsteg aufw. | `…a490-dc13588b37ae`, `diid:02aeed9c-f8a3-1fd1-8cca-6051a0646000` |
| available | Escalator | von Gleis 7/8 zu Wandelhalle | `diid:02aeed9c-f8a3-1fd1-a5db-410fab9bc000` |
| unknown | Escalator | von Gleis 7/8 zu Wandelhalle | `diid:02aeed9c-f8a3-1fd1-b6a0-1f39466ec000` |
| available | Escalator | von Gleis 5/6 zu Südsteg | `…a490-9fdffdfa97ac` |
| unknown | Escalator | von Gleis 5/6 zur Wandelhalle | `diid:02aeed9c-f8a3-1fd1-b6a0-17702a4f0000` |
| available | Escalator | von Gleis 3/4 zu Südsteg / Gleis 3/4 (S-Bahn) - Südsteg / Bstg.2 Gl.3/4 Südsteg aufw. | `…a490-d36ed21417ae`, `…a490-a1cfe288f7ac`, `diid:02b2be0f-c1da-1fe0-ad9a-c31117381150` |
| available | Escalator | Gleis 1/2 (S-Bahn) zur U-Bahn | `…a490-c75cef30f7ae` |

IDs written as `…` share the prefix `diid:02b2be0f-c1da-1eef-`.

The DB Lounge lift listed on db.info does not appear among the station's NeTEx equipment.

### DB FaSta – Station Facilities Status
- <https://developers.deutschebahn.com/db-api-marketplace/apis/product/fasta>. v2.1.423, **free** "Free4All" plan, 60 requests/s, licence CC BY 4.0.
- `GET /stations/2514`, `GET /facilities`, `GET /facilities/{equipmentnumber}`. Returns lifts and escalators with `state` (ACTIVE / INACTIVE / UNKNOWN) and coordinates.
- Key required (`DB-Client-ID`, `DB-Api-Key`). Not tested.

### db.info page data (official site, unofficial use, tested)
- <https://db.info/hamburg-hbf/aufzuege> embeds a JSON array `elevators` in the Next.js payload (`self.__next_f`). Each entry has `state.type` (ACTIVE/INACTIVE), `id` (`LIFT:10919453` = EQ number), `description`, `associatedPlatforms` (EVA + platforms), `position` (lat/lon) and `operatorName`.
- **Tested.** 7 lifts; "zu Gleis 13/14 Abschnitt F" INACTIVE, which matches SIRI FM. Lifts only. Scraping is fragile, so use it only as a cross-check.

### HVV / HOCHBAHN (U-Bahn Hauptbahnhof Nord and Süd)
- **GTI `getStationInformation`** (see section 1 for access). Available when the station's `hasStationInformation` is true. Returns `partialStations[].elevators[]` with `state` (`READY`/`OUTOFORDER`/`UNKNOWN`), `cause`, `label`, `lines`, `cabinWidth`, `cabinLength`, `doorWidth`, `buttonType` and `description`. It is the only machine-readable source I found for HOCHBAHN lifts. Field names come from a summary of the handbook, so **check them against the WADL**.
- **HVV Aufzugsplan**: <https://www.hvv.de/de/aufzuege> is a JavaScript map whose data comes from `https://geofox.hvv.de/jsf/showMobiInformation.seam`. No documented feed.
- **NAHVERKEHR HAMBURG Aufzugradar**: [Hbf Nord](https://www.nahverkehrhamburg.de/aufzugradar-im-hvv/hauptbahnhof-nord/) and [Hbf Süd](https://www.nahverkehrhamburg.de/aufzugradar-im-hvv/hauptbahnhof-sued/). It polls the HVV map every hour (since 19 Sep 2026) and falls back to FaSta. Hbf Nord has lifts A and B (U2/U4) and Hbf Süd has lifts A, B and C (U1/U3); all were "In Betrieb" at 15 Dec 2026, 06:50. It offers **no API, and redistribution needs a licence**, so treat it as a reference only.
- HOCHBAHN has no lift-outage page of its own. Neither the Transparenzportal nor a quick look at Mobilithek turned up an HVV lift-status dataset.

---

## 3. News

| Source | Feed | Notes |
|---|---|---|
| **Google News search** | `https://news.google.com/rss/search?q=%22Hamburg+Hauptbahnhof%22&hl=de&gl=DE&ceid=DE:de` (add `+when:7d` to limit to recent items) | **Tested**: 12 items for the past 7 days from Spiegel, t-online, taz, Abendblatt, RND, Radio Hamburg and others. Links are Google redirect URLs. Google's notice limits use to personal, non-commercial feed readers, so check the terms before using it in a public app. |
| **Bundespolizeiinspektion Hamburg** | `https://www.presseportal.de/rss/dienststelle_70254.rss2` | RSS 2.0 with the full text of police releases (e.g. "Oberleitungsabriss im Hamburger Hauptbahnhof", 8 Dec 2026). Filter on the client for "Hauptbahnhof"/"Hbf". |
| **DB press releases, North** | <https://www.deutschebahn.com/de/presse/presse-regional/pr-hamburg-de> | Official construction, timetable and station announcements. **No feed found**, HTML only. |
| **HVV announcements** | <https://geofox.hvv.de/web/de/announcements> (HTML); GTI `getAnnouncements` (API) | HVV disruptions and construction. GTI fields: `summary`, `description`, `locations`, `validities`, `planned`, `reason`; filter by line with `names`. |
| **DB disruption texts** | OpenBoards responses; RIS::Disruptions (DB Transporteure) on the marketplace | OpenBoards includes disruption and customer texts for each train. I did not check RIS::Disruptions' access terms. |
| **DB construction work** | `bauinfos.deutschebahn.com` → <https://www.bahn.de/service/fahrplaene/bauarbeiten> → verkehrslage.db.info | No feed verified. |
| NDR Hamburg, Hamburger Abendblatt | not verified | The fetch tool refused both sites. Their stories reach the app through Google News. |

---

## Not verified / open questions
- OpenBoards base URL, request schema and whether the free plan's terms allow display in a public app. Read the spec after subscribing.
- GTI field names (from a handbook summary) and whether GTI's lift data covers the DB/S-Bahn lifts as well as HOCHBAHN's.
- How often the SIRI FM file is regenerated. The timestamp was about one hour old when fetched.
- Whether the OpenStation SIRI FM feed reports outages promptly. Compare it against db.info for a few days.
