# Freeride – Arbeitsnotizen für Claude

three.js-Skispiel ohne Build-Schritt. Multiplayer und Konten nutzen einen Cloudflare-Worker. Läuft über GitHub Pages vom Branch `main`:
https://llitus.github.io/freeride/ . Direkt auf `main` arbeiten, keine Branches.

## Regeln
- Mit dem Nutzer auf Deutsch sprechen, kurz halten, am Ende eine Frage mit Auswahl stellen.
- Das Spiel heißt „Freeride“. Alle Texte im Spiel sind Englisch (seit 1.7.29); Orts-, Pisten- und Liftnamen bleiben deutsche Eigennamen.
- **Bei jedem Push die Version erhöhen**, und zwar immer um +0.0.1 (z. B. 1.7.13 → 1.7.14). Die Nummer steht nur
  in `index.html`, 50-mal (`?v=` an jedem Skript und Stylesheet, Ladebildschirm, Startfenster): `sed -i 's/1\.7\.12/1.7.13/g' index.html`.
  Dazu in `verbindung.html`, `README.md` und den Tests in `tools/` (game-test.cjs, multiplayer-test.cjs, scenarios.js).
  Größere Änderungen bekommen mehrere Schritte oder werden auf mehrere Updates verteilt.
- Bei jedem Update auch das Update-Log pflegen: neuer Eintrag vorn in `News.LOG` (`js/news.js`, Version muss stimmen), dieselben Zeilen auf Deutsch in `js/lang.js`
  und `<meta name="news">` in `index.html` (steht im Update-Hinweis im Chat). Dem Nutzer dazu einen kurzen Text zum Posten geben.
- Commit-Nachricht auf Deutsch: `Version X: was neu ist`. Dazu die Co-Authored-By-Zeile.
- Die alte Karte bleibt. Neue Ideen kommen als kleine Updates dazu.
- Code darf auf mehrere Dateien verteilt sein.
- Python und Node fehlen auf diesem Rechner. Für Änderungen sed, awk, Heredocs oder Edit/Write nutzen.

## Aufbau
Klassische Skripte, alle global, Ladereihenfolge wie in `index.html`:
core → lang → terrain → render → look → surface → trees → world → lifts → houses → stations → village → park → powder → effects → forms → sponsors → tunnels → cloth → rider → physics → animation → atmosphere → sled → foot → ui → relay → net → crew →
input → news → settings → pistemap → maps → wardrobe → race → leaderboards → account → band → apres → lodge → snowbreak → main (+ `dev.js` nur auf localhost).

**Achtung, Namenskonflikte:** Alle Skripte teilen sich einen globalen Namensraum. Ein doppeltes `const` oder `let`
bricht das ganze spätere Skript ab, und zwar ohne Syntaxfehler beim Einzeltest. Vor neuen globalen Namen deshalb
`grep -nw "name" js/*.js` laufen lassen. Bekannte Namen: `keyOf` (race), `order` (race), `current` (race).

| Datei | Inhalt |
|---|---|
| core.js | Helfer (`$`, `clamp`, `lerp`, `V3`, `store.get/set`), Zufall, Rauschen |
| lang.js | Sprachwechsel (Taste E): `LANG` (en/de), `setLang`, `trS`; Wörterbuch `DE_WORDS` + Muster `DE_RULES`. Übersetzt sichtbaren Text automatisch, neue englische Texte dort eintragen |
| terrain.js | `WORLD=3000`; `hAt(x,z)=gridH+featH`; `regFeat({fn,bb})`; `PISTES` (neue Pisten **ans Ende** pushen), `RATING[name]`, `DIFF`, `DIFFORDER`; `LIFTS`; `pisteAt(p,s)` gibt `{x,z,dx,dz}`; `startS(p)` ist der Startabstand in Metern (Standard 9, `p.from` für Pisten hinter einer Liftstation). Ab 1.8.32 verlängert `HEADS` Pisten nach oben bis zum Lift: `addHead` (world.js) legt das neue Stück erst nach allem anderen, so bleiben alte Piste, Sprünge, Tunnel und Wald am Platz. `s=0` bleibt der alte Start, das neue Stück hat `s<0` (`p.h0` Meter, `p.i0` Punkte), Punkte in Metern immer über `sOfI(p,i)` umrechnen, nie `i*p.ds`. Verlängerte Pisten bekommen einen neuen `key` (neue Bestzeiten) |
| look.js | Bildqualität ab 1.8.9 (`Look`): Stufen Low bis Ultra (`Look.level`, `pick`, Auto = −1), HDR-Bild mit Leuchten, Schatten in Ecken (AO), Dunst, Sonnenstrahlen, Farben. `Look.frame(draw)` ersetzt den direkten Renderaufruf. Werte je Tageszeit in `AIR`. Drei Schattenkarten für eine Sonne: nah, weit (`far`, 230 m) und die Berge (`hill`, einmal je Tageszeit). Negative `toneMappingExposure` heißt „rohes Licht ohne Tonemapping“. Low zeichnet wie früher direkt. Im Node-Test ist `Look.able` immer false |
| atmosphere.js | Tageszeiten `TOD` (neue **ans Ende**, der Admin schickt die Nummer; Reihenfolge im Menü: `TODORDER`), `applyTOD` (Licht, Himmel, Nebel). Wetter ab 1.8.13: `setWeather(0–3)` klar, Schneefall, Schneesturm, Talnebel; `WX` sind die weich überblendeten Stärken (`snow`, `storm`, `mist`, `gust`), `updateWeather(dt)` je Bild. `snowing` gilt bei Schneefall und Sturm. Das Nebelmeer zeichnet look.js (`mist`, Obergrenze `WX.top`), auf Low normaler Nebel. Der Himmel selbst (`skyU`: Wolken, Mond, Sterne) steht in render.js. Dazu der Ton |
| surface.js | Echte Fels- und Schneeoberflächen ab 1.8.10 (`Surface`), ab Stufe Medium. Lädt `img/tex/rock.jpg` und `snow.jpg` (je vier graue Felder: Helligkeit, Neigung quer, Neigung längs, Höhe) in `TEXU` (render.js); Shader: `GLSL_SURF`, `snowMat`, `rockMat`. **Die Bilder liegen auf Wunsch des Nutzers nur auf GitHub, nicht lokal** (Sparse-Checkout ohne `img/tex/`); auf localhost kommen sie von der Live-Seite. Quelle: polyhaven.com, CC0. Neue Bilder über `gh api` hochladen, lokale Kopien danach löschen |
| trees.js | Tannen ab 1.8.1 (`Firs`): gemalte Äste mit Nadeln und Schnee, zwei Baumformen, in der Ferne ein Foto desselben Baums. `genTrees` sammelt die alten Plätze in `WOODS`, `growWoods` (world.js, ganz am Ende des Ladens) ergänzt dichte Gruppen und Jungtannen ohne Hitbox und ruft `Firs.plant(L)` auf. `TREE_NEAR` in world.js ist die Umschaltentfernung. Wind ab 1.8.12: `firWind` im Shader (nah, fern und Schatten), `Firs.wind(dt)` je Bild für Böen, fallenden Schnee und gestreifte Äste; `clearView` löst Äste zwischen Kamera und Fahrer auf |
| world.js | Gelände-Mesh, Pisten-Präparierung, Sprünge, Rails, Felsen, Bäume. Kollision: `addCol(x,z,r,top)` Kreis, `addRect(x,z,hw,hd,yaw,top,rr)` Rechteck (Häuser, Stationen), `rockCol(geo,matrix)` exakter Felsumriss; Abstand immer über `colDist(o,x,z)` |
| world.js: Gelände und Hügel ab 1.8.20 | `mendGround()` (am Ende von `genPistes`, vor den Terrassen) rundet Stufen und Knicke im Gelände aus und setzt am Nordbogen die neuen Gipfel (`arcLand`, `HORNS` in terrain.js) ein; Pisten und Stationen bleiben unberührt, `PREH` ist das Gelände davor (Wald und Felsen bleiben am Platz). Pistenhügel: `genSwells` (park.js) setzt lange Wellen nach der Hangform (`SWELLS` = Anzahl je Piste), `calmBump` ersetzt die alten Hügel; die alten liegen unsichtbar in `GBIN`, weil Bäume und Zufall davon abhängen |
| lifts.js | `LIFTDATA`, Seilräder und Leuchtpfeile (`liftLights`), Seit 1.8.6: `setTowers` (Stützen und Seilhöhe), `linkLifts` (Rückweg `L.down`, Durchfahrt `L.arrive` in der gemeinsamen Talstation der Hochkogelbahn), `liftTracks` (geschlossene Umlaufbahn aller Sessel und Kabinen). Beim Mitfahren ersetzt das eigene Fahrzeug genau einen Platz der Umlaufbahn (`rideSlot`), alle anderen bleiben sichtbar. `LiftClock` (ab 1.8.17) ist die gemeinsame Uhr aller Lifte, Vorspulen mit Leertaste beschleunigt sie. `layTowRuts` legt die Spuren unter den Schleppliften. `pylon` (Stütze), `chairParts`/`cabinParts`/`towParts` mit einfachen Fernformen ab `FLEET_NEAR`. Umsehen im Lift: `LiftLook` in physics.js |
| houses.js | Häuser ab 1.8.14 (`Houses`): `chalet` (fünf Stile, Grundfläche und Hitbox wie 1.4.2), Baukasten `facade` (Fenster, Tür, Balkon), `roof`, `snowCap`, `icicles`, `raise` (kleine Teile nur bis `FINE` Meter). `surface(mat)` gibt Wänden, Stationen und Gondeln Bretter, Putz und das Licht vom Schnee (`uBounce`). **Alles mit `WINMAT` muss durch `Houses.panes` laufen** (Attribut `aWin`; Modus 0 Lampe, 1 zufällig hell, 2 immer, 3 nie). Neue Lampen in `Houses.spots` eintragen (`[x,z,Radius,Stärke]`), `buildPools` legt ihr Licht nachts auf den Schnee. Keine Zufallszahlen aus `rnd()` nehmen |
| stations.js | Liftstationen ab 1.8.6 (`Stations`): 31 einzelne Gebäude in `DESIGN` (je Lift `[Tal, Berg]`) plus `HUB`, Schlepplifte mit `tow`. Eigenes Koordinatensystem je Station: `u` entlang der Linie, `v` zur offenen Seite, Fahrspur bei v=2,5 (`toWorld`, `toLocal`). `terraces` formt den Boden in `genPistes`, `boards` sind die Einstiege für `checkLifts`, `wayIn` hält ihre Einfahrt frei von Bäumen (ab 1.8.28), `left` in `LIFTS` dreht die offene Seite. `oldGround` hält Wald und Felsen trotz neuer Böden am alten Platz |
| village.js | Dorf ab 1.7.28. Straßen und Wege ab 1.8.7: `vilRoad(punkte,breite,art)` als Kurven, `roadInfo(x,z)` gibt den Abstand zum Rand (`e<0` = Fahrbahn) über alle Wege zusammen, `streetAt` ja/nein, `vilSurface` baut daraus eine einzige Fläche, deshalb keine Schneeränder an Kreuzungen. `P.road` (physics.js) steuert Fahrgefühl und Geräusch. Dorfplatz mit Weihnachtsmarkt (`VIL.sq`), Kirche, Hotel, Skiverleih; `genVillage()` aus main.js. Seit 1.8.24 hat das Gelände Vorrang (Wunsch des Nutzers): kein Boden wird für Häuser bewegt. `vilPlan()` enthält die Straßen `roads` und die Häuser `homes`; neue Häuser mit ungefährem Platz in `VHOMES` eintragen, der Plan sucht daneben am nächsten Weg die flachste freie Stelle und dreht die Tür zum Weg, `Houses.chalet` lässt die Bergseite etwas einsinken. Feste Gebäude stehen in `VBIG`. `HUTS` sind die zwei Berghütten. Treppen immer über `Houses.stairs`, es baut so viele Stufen, wie der Boden braucht |
| park.js | `GATES` (Start-/Zieltore der Zeitmessung), Wälder, `bendSigns` (Kurvenschilder), `kickerFlags`, `BRIDGES`/`haengebruecke`, `genWaldpark`, `genFeatures` |
| forms.js | Formen und Glanz ab 1.8.15. `Forms`: `loft` (Körper aus Querschnitten, darauf `patch`, `band`, `decal`), `grid`, `slab`, `block`, `tube`, `solid` (mehrere Teile als ein Mesh, Farben als Schlüssel des Outfits, `@base`/`@trim` der Ausrüstung oder `#Farbe`), `decalMat` (Schriftzug). `Gloss.finish(mat,{coat,film})` gibt Materialien Schneelicht von unten, Himmelsspiegelung, Klarlack oder Brillenglas. **`clone()` verliert den Shader, deshalb `Gloss.copy`.** `Gloss.studio` für Fotos in Menüs, `Gloss.indoors` für die Gipfelstube |
| tunnels.js | Tunnel ab 1.8.16 (`Tunnels`): `glacier` (vier Tunnel am Kristallpass: außen Eis, innen seit 1.8.22 Holzwände auf Steinsockel, darüber Beton und Lichtbänder; keine Leitplanken, Notausgänge oder Lüfter, der Nutzer will keinen Straßentunnel, Aussehen je Tunnel in `GALLERIES`) und `rock` (Felstunnel am Kupferkar), Liste `TUNNELS` (Bogen `A:{R,H,Y0}`, sonst `ARCH`). `shell` baut Innenhaut, Außenhaut und Portalrand; die Innenhaut bleibt immer außerhalb der Ellipse, an der `tunnelWalls` (physics.js) die Fahrer hält. `floor` gibt dem Gelände das Lampenlicht als Attribut `aLamp` mit (rgb Licht, a Dachschatten), der Schneeshader rechnet es ein (`USE_LAMP`), Skispuren fragen `lampAt`. Keine durchsichtigen Flächen auf den Boden legen: bis 1.8.28 lag dort eine und sah aus wie ein weißer Film. Unter Stufe High werfen Tunnel keinen Schatten, dann nimmt der Shader die Sonne weg (`TUNSHADE`, gesetzt von `Tunnels.shadows(level)` aus look.js) |
| sponsors.js | Werbung ab 1.8.18 (`Sponsors`): Motive in `LIST` (je Partner eine eigene `draw`-Funktion, 2048×512), `mat(k)` Material, `frame` Leuchtkasten |
| rider.js | `gear` (board: 0 Ski, 1 Snowboard, 2 Schneemobil, 3 zu Fuß; Namen in `SPORTS`), Outfits, Skelett, `applyGear`. Ab 1.8.15 Helm (`helm`, `sag`), Brille (`gog`), Handschuhe, Schuhe, Rucksack, Ski und Board (`plank`, `skiParts`) aus `Forms`. Kleidung ab 1.8.4 aus Lagen (`garment`, `shell`, `band`), welche ein Outfit trägt, entscheidet `kitShows` |
| physics.js | `P` (Spielerzustand, `P.mode`: ski/air/grind/lift/crash/walk), `K` (gedrückte Tasten, z. B. `K.KeyW`), `teleport`, `crash(reason)`, `simulate(dt)`, `checkGates`, `BEST`, `tunnelWalls`, `bridgeRails` |
| sled.js | Schneemobil, `sledTurn` (Lenker und Ski), `Cockpit` (Ich-Perspektive mit Tacho und Händen, in `nearScene`), `isSled()`, `showSled()`: Wechsel aufs Mobil bricht Rennen und Zeitmessung ab |
| cloth.js | Kleidung in Bewegung ab 1.8.4 (`Cloth`): `step` rechnet gedämpfte Federn für Hosenbeine, Ärmel, Saum und Kapuze (Knochen 10–15, 16 = Wind), `compile` macht Flattern, Falten und Stoffstruktur im Shader |
| foot.js | Zu Fuß ab 1.8.4 (`isFoot()`, `noTimes()` = kein Rennen, keine Zeiten): `switchFeet` (Taste K: Ski ab und an, ab 1.8.17), `stepFoot`, `stepFootAir`, `footSlope`, `footSteps`. `P.mode` bleibt draußen `ski`, `walk` heißt weiter „in der Gipfelstube“ |
| ui.js | HUD, `toast`, `say`, Minimap, `openMap`, `askName`/`submitName`, `launch`, `resumePlay` |
| relay.js | `NET_SERVER` und `mountainLink` verbinden per WebSocket oder HTTPS mit demselben Raum. Auch in `verbindung.html` für Tests ohne WebGL verwendet |
| net.js | Multiplayer über `mountainLink`, dazu Trystero 0.27 mit Nostr und MQTT als Ausweichwege (`NET_WAYS`), Peers nach Sitzungs-ID `u` zusammengeführt, Zeitstempel-Puffer für flüssige Wiedergabe. Ohne TURN-Server |
| crew.js | Gemeinsam Lift fahren ab 1.8.25 (`Crew`, je Spieler ein `makeCrew`): Sind andere online, wartet man am Einstieg 2,5 s (`WAIT`), wer dazukommt, sitzt im selben Sessel (3) oder in derselben Gondel (4, zwei schauen rückwärts). Kein Gastgeber: jede Zustandsnachricht trägt fünf Zahlen `lf` = [Lift, Gruppe, Platz, 0 wartet/1 fährt, ms bis Abfahrt oder cm Strecke], alle rechnen daraus dasselbe. Wer zurückliegt, holt über `behind` auf; `other` sagt net.js, wessen Fahrzeug gezeichnet wird. Schlepplift und allein: sofort los. Der Server reicht `lf` unverändert weiter |
| news.js | Update-Log im Spiel ab 1.8.9 (`News`): Karte rechts, einmal je Version für bekannte Spieler, jederzeit über Einstellungen → „What's new“ |
| settings.js | Einstellungen (Taste N, seit 1.8.7): `Settings.ROWS` mit Regler (`bar`/`set`), Schalter (`step`) oder Aktion (`go`). Kameraabstand, Lautstärke, Wetter, Tageszeit, Sprache, Touch, Bauen, Passwort. Neue Einstellungen hier eintragen, keine neuen Hotkeys |
| pistemap.js | Pistenplan (Taste M): Relief, Zoom, Legende, Liste. `PINS` hat mehr Einträge als die Liste Zeilen: beide Linien der Hochkogelbahn teilen sich eine, Zeile immer über `listPin(i)` (ui.js) suchen, nie über den Index |
| maps.js | Kartenauswahl im Pistenplan (Taste B): `MAPS`, `curMap` (aktuell nur Rißer-Tal, weitere als „Coming soon“) |
| css/theme.css | Design seit 1.7.30, lädt nach style.css und überschreibt nur Optik. Hinweis: style.css sperrt mit `*{pointer-events:none}` alle Mausklicks am Desktop, bedient wird per Tastatur; auf Touch sind Pistenplan und Menüs antippbar |
| terrain.js: Lifte ab 1.8.26 | Jede Bergstation steht oberhalb der Pisten, die sie bedient, jede Talstation unterhalb eines Pistenendes; niemand soll hochlaufen müssen (Wunsch des Nutzers, der Test „every lift leads down to its runs“ rechnet es nach). Beim Verlegen die alte Linie als `was` eintragen, sonst verschieben sich Bäume und Felsen, danach `img/adminmap.jpg` und `MB` in admin.html erneuern |
| park.js: gemeinsame Ziele ab 1.8.26 | `GOALS`: Pisten, die am selben Lift enden, teilen sich ein breites Zieltor (Ort, Richtung in Grad, halbe Breite). Jede Piste behält ihren eigenen Eintrag in `GATES` (`goal` zeigt auf das gemeinsame Tor), dazu `p._goal` und `p._aim` (Stelle, an der ihre Linie durchs Tor geht) |
| park.js: Tore | Seit 1.8.5 setzt `siteGate` je Piste ein Start- und ein Zieltor: so breit wie die Piste, schmaler oder verschoben nur bei Platzmangel (`p._start`, `p._fin`). Schilder, Torpfosten und Fangnetze sind fest. `solidNear(x,z,m)` sagt, ob etwas im Weg steht |
| race.js | Modi (0 Abfahrt, 1 Slalom, 2 Tricks, 3 Lawine, 4 frei), `sel`, `order`, `current()`, `go()`, `finishRun`, `records` |
| leaderboards.js | Weltweite Bestenlisten über Nostr, `lbPublish` |
| lodge.js | Gipfelstube ab 1.8.0 mit separater 3D-Szene. `Lodge` steuert Bewegung zu Fuß, Bestellungen (`MENU`, Preise auch in `ITEMS` im Worker), Tanzen, Darts, Lokalrunde und temporäre Fahreffekte (`Lodge.effect` 0–1, `reel` = Kamera, `haze` = Unschärfe und Doppelbild auf `#ghost`). Online-Zustand 8, dabei steht in `s[20]` die Geste: 1 trinken, 2 tanzen, 3 Lokalrunde |
| band.js | MP3-Playlist in music/ mit gemeinsamer Zeitbasis vom Worker, Titelhinweis, keine Liedtexte. Titellängen und Reihenfolge im Worker und in band.js gemeinsam pflegen. |
| snowbreak.js | Gelber Schnee, zweimal Taste 8, Strafe über acctOrder oder das lokale Profil |
| powder.js | Untergrund ab 1.8.19 (`Powder`): `depth` (Pulver 0–1; `wild` hält Tiefschnee ab 1.8.23 von Pisten, Liften, Stationen, Hütten und Dorf fern), `press`/`pitFrame` (ab 1.8.30: Ski, Board und Mobil drücken ihren Umriss in ein feines Raster, `chunks` mit `dig` = Tiefe und `rim` = aufgeworfener Rand, und die Spur bleibt liegen; die mitwandernde Rinne von 1.8.23 wollte der Nutzer nicht mehr; `slots` sind die sichtbaren Netze bis `SEE` Meter, weiter weg übernehmen die flachen Spuren aus effects.js über `trkCut`; `dug(x,z)` gibt die Spurtiefe; Reihenfolge: erst Rinne und Fahrer, dann ein unsichtbarer Deckel nur in die Tiefe (`aPull` zieht ihn weich zur Kamera; ein harter Versatz gibt dunkle AO-Striche), dann das Gelände, über `renderOrder`, `drawFirst`), `stone` (blanker Fels, dasselbe Muster wie im Schneeshader, im Shader `GLSL_STONE`), `road` (Höhe der gezeichneten Straße über dem Gelände), `ride` (Einsinken als Feder). Werte am Spieler: `P.deep`, `P.stone`, `P.sink`, `P.rise`. Die Physik rechnet weiter mit `hAt`, nur die Figur wird um `rise - sink` verschoben |
| effects.js | Schneestaub seit 1.8.11 aus zwei Arten (`emit(…,soft,thick)`: Körner und Pulverwolken), `rideSpray` (Fahrer und Freunde bis 70 m), `landPuff` (Landung), Licht über `partU`; Schneefall (`setSnowing`, `updateSnowfall`, drei Flockenschichten im Shader), Spuren: `trackStep` wählt die Form nach Skistellung gegen Fahrtrichtung (Rillen, Kante, breites Bremsband `scrape`, im Tiefschnee `plow` mit Schneewall), `skiLanes` legt die zwei Skispuren unter die echten Ski (ab 1.8.31, bei gekanteten Ski unter die aufliegende Kante; nie wieder fester Abstand), `TRK_ALPHA` ist die Gesamtstärke, `TRK_DEPTH` die Tiefe in Metern. Ab Stufe Medium zeichnet `TRK_GLSL` die Rillen als echtes Relief mit Schatten (Höhe im Alpha der Normal-Map, Richtung in `aDir`) |
| apres.js | Innenleben der Gipfelstube: Musik (spielt `Band` ab, J = nächstes Lied, draußen je nach Abstand gedämpft), Wirt, Stammgäste, Kamin, Dartscheibe, Discokugel, Schornsteinrauch. `Apres.beat()` ist der Takt für Tänzer |
| account.js | Accounts ab 1.7.39: Name + Passwort im Startfenster (`acctSubmit`, `enterAs` in ui.js). Passwort nachträglich oder neu über die Einstellungen (`acctProtect`, `pwSave`, `pwMode` add/change), der Spielstand bleibt dabei unberührt. Passwort → PBKDF2 im Browser, Server speichert nur Hash. `acctCollect`/`acctApply` (Steez, Ausrüstung, Outfit, Bestzeiten, Rekorde, Schanze, Bestenlisten-Schlüssel, Sprache), Abgleich alle 20 s. Server: Klasse `Accounts` in cloudflare/worker.js, Wege `/acct/check|register|login|load|save|logout|passwd` |
| main.js | Laden in Schritten (`setLoad`), danach `askName()` und die Bildschleife `frame` |

## Testen
- Server: `preview_start` mit Namen `freeride` (http://localhost:8765). Er wird von `tools/serve.ps1` bedient.
- **Das Browserfenster muss sichtbar sein** (`show_pane` preview). Bei einem versteckten Tab bleibt das Laden
  stehen, weil requestAnimationFrame pausiert.
- Auf localhost lädt `js/dev.js` die Testhilfe `DEV`, siehe dort. Typischer Ablauf in einem einzigen `javascript_tool`-Aufruf:
  ```js
  await DEV.start();                 // warten bis geladen, Name „Tester“, offline
  DEV.piste('Waldpark');             // auf einer Piste starten
  JSON.stringify(DEV.ride(20,{keys:['KeyW']}))   // 20 s fahren: Stürze, km/h, Strecke
  ```
- Zwei Spieler: zweiten Tab öffnen, in beiden `await DEV.start({online:true})`. Oder ohne zweiten Tab
  `DEV.fakePeer('Bot',x,z)`.
- `DEV.errors` sammelt JS-Fehler seit dem Laden.
- Automatische Tests mit Node (`C:\Program Files\nodejs`): `node tools/account-test.mjs` prüft Server und Konten ohne echten Server.
  `tools/game-test.cjs` prüft die Spiellogik (braucht `@napi-rs/canvas`, am besten in einer Kopie außerhalb des Projekts installieren).
- Bei kleinen Änderungen reicht ein kurzer Test. Gründlich testen bei Physik, Multiplayer und Rennen.

## Multiplayer-Server (Cloudflare)
- Code in `cloudflare/` (`worker.js`, `wrangler.toml`): ein Worker mit Durable Objects für Räume und Konten. Der Raum verwaltet WebSocket, HTTPS, Moderation und die gemeinsame Musikuhr.
  Läuft unter `wss://freeride-mp.freeride-sumit.workers.dev` (Subdomain wirklich mit einem m), im Cloudflare-Konto des Nutzers.
- Hochladen: in `cloudflare/` → `& "C:\Program Files\nodejs\npx.cmd" --yes wrangler deploy`. Den vollen Pfad nehmen:
  PowerShell blockiert `npx.ps1`, und `npx.cmd` steht nicht im PATH dieser Sitzung.
- `wrangler dev` legt auf diesem Rechner keine Durable Objects an (interner Fehler). Deshalb gegen den echten Server testen.
- `node tools/multiplayer-test.cjs` testet die Verbindung lokal samt Worker-Logik. Abhängigkeiten siehe README. Bei Releases die Versionsnummer auch in `verbindung.html` und den Tests aktualisieren.
- Erlaubte Seiten stehen in `ORIGINS` im Worker: GitHub Pages und localhost.

## Admin-Dashboard
- `admin.html` (https://llitus.github.io/freeride/admin.html): Login mit dem Cloudflare-Secret `ADMIN_KEY`
  (setzen oder ändern: in `cloudflare/` → `npx.cmd wrangler secret put ADMIN_KEY`, das Passwort tippt der Nutzer selbst).
- Funktionen: Spielerliste und Karte live, Kick, Ban (Name und Sitzungs-ID, mit Zeit), Stummschalten, Ansage, Countdown,
  Wetter und Tageszeit für alle, Teleport (einzeln oder alle), private Nachricht, Wortfilter, Chat-Verlauf, Statistik für 30 Tage.
- Server: `adminMessage` in `cloudflare/worker.js`. Spiel: `netSys` am Ende von `js/net.js`.
- `MAPID` steht in admin.html fest auf `-v15`. Wenn sich `MAP_ID` in index.html ändert, dort mitändern.
- Die Admin-Karte ist das Bild `img/adminmap.jpg` (Ausschnitt `MB` in admin.html), erzeugt aus `miniBase` im Spiel
  (Ausschnitt `MAPX.bb`). Wenn Pisten oder Lifte dazukommen, das Bild neu erzeugen.
