# Freeride Summit 1.8.46

Diese Version enthält das Spiel, die drei MP3s der Gipfelstube und den Cloudflare-Worker. Bei einem Update zuerst den Worker und anschließend die Website veröffentlichen. Die vorhandenen Konten und der Raum bleiben erhalten.

[Anleitung zur Veröffentlichung](#webversion-veröffentlichen)

## Zusammen spielen in 1.8.46

1. Öffnet beide [Freeride](https://llitus.github.io/freeride/) und wählt unterschiedliche Namen. Ladet die Seite nach dem Update neu.
2. Drückt **Z**. Vergleicht Version **1.8.46** und Raum **Live / berg v15**. Mit **1** springt ihr zum ersten Mitspieler. **T** öffnet den Chat.
3. **WebSocket** und **HTTPS** erreichen denselben Raum. Bei einem Abbruch verbindet euch das Spiel automatisch neu. Mit **Z**, dann **R** oder per Tipp auf den Button startet ihr den Verbindungsaufbau sofort neu. **Direktverbindung** bedeutet, dass ihr mindestens einen Spieler direkt erreicht, aber der Server gerade keine Verbindung bestätigt hat.
4. Bei Problemen öffnet auf jedem Gerät [den Verbindungstest](./verbindung.html) im Browser auf der veröffentlichten Website. Er prüft beide Richtungen mit drei Testspielern in einem separaten Raum. Er funktioniert ohne WebGL. Für den eigentlichen Spieltest verwendet zwei Geräte in unterschiedlichen Netzen, z. B. WLAN und Mobilfunk. Fahrt mindestens 30 Sekunden, schreibt in beide Richtungen und prüft nach einem Netzwechsel erneut die Spielerliste.

Seit 1.8.46 gibt es zwei Karten: **Rißer-Tal** und **Zirbental**. Ihr seht euch nur, wenn beide auf derselben Karte fahren. Wechseln könnt ihr im Startfenster (**F4**) oder im Pistenplan mit **M**, dann **B**. Bestzeiten und Bestenlisten gelten je Karte, Steez und Ausrüstung für beide.

Der Browser wartet auf die Bestätigung des Beitritts, erkennt unterbrochene Verbindungen und gleicht die Spielerliste regelmäßig ab. Ältere, doppelt codierte Nachrichten bleiben lesbar. Für dieselben Liftpositionen, Preise und die gemeinsame Musik sollten alle 1.8.46 verwenden.

## Direkt zur Gipfelstube

1. Starte im freien Fahren. Wenn gerade ein Rennen läuft, wähle mit **G** den Modus **Freies Fahren**.
2. Drücke die Ziffer **0** oder wähle **Après-Ski · Gipfelstube** auf der Karte **M**. Auf dem Handy findest du den Eintrag im Menü **☰**.
3. Fahr mit **W** auf die Tür zu. Auch der Skiabsteller links neben dem Eingang bringt dich hinein. Drinnen legst du die Ausrüstung automatisch ab.
4. Drücke erneut **W** und geh zur Theke. Mit **WASD** oder dem Joystick bewegst du dich im Raum. Andere Gäste im selben Online-Raum tragen ihren Spielernamen. **T** öffnet den Chat.
5. An der Theke gibt es Bier (**F**, 10.000 Steez), heiße Schokolade (**C**, 5.000 Steez, macht drei Stufen nüchterner) und die Lokalrunde (**R**, 10.000 Steez, jeder im Raum bekommt sofort ein Bier).
6. Mit der **Leertaste** tanzt du zur Musik, mit **J** wechselst du für alle zum nächsten Lied. Der Raum erlaubt einen Wechsel alle 15 Sekunden. An der Dartscheibe rechts zielst du mit **WASD** und wirfst mit **F**. Ein neuer eigener Rekord bringt Steez. Links am Kamin wirst du dreimal so schnell nüchtern.
7. Mit **X**, **Esc** oder auf dem Teppich zurück durch den Eingang geht es ins Freie.

Die Musik läuft für alle Gäste im selben Raum weiter. Wer später eintritt, hört die laufende Stelle. Ein kurzer Hinweis nennt den Titel. Die Audiodateien laden erst in Hüttennähe. Falls der Browser den Ton bei der ersten Wiedergabe blockiert, tippe ins Spiel oder drücke eine Taste. Die Lautstärke stellst du in den Einstellungen (**N**) ein.

Jedes Bier erhöht den Effekt um eine Stufe bis maximal **10**. Die Lenkung reagiert langsamer, der Kantengriff nimmt ab und du musst beim Fahren gegensteuern. Die Kamera schwankt leicht. In der Egoansicht und bei aktivierter Betriebssystemoption für reduzierte Bewegung bleibt der Horizont ruhig. Alle **75 Sekunden aktiver Spielzeit** sinkt der Effekt um eine Stufe. Die nächste Bestellung setzt den Timer zurück. Der Effekt gilt für die aktuelle Spielsitzung. Es gibt keinen Punktebonus.

![Gipfelstube mit einem simulierten Mitspieler](docs/Gipfelstube.png)

Die Bilder in dieser Anleitung stammen aus dem 3D-Renderer des Spiels ohne die darüberliegenden HTML-Bedienelemente.

## Spielen

Die Website startet mit `index.html`. Für den [lokalen Test](#lokal-starten-und-testen) genügt ein kleiner Webserver. Steez verdienst du mit Tricks, unter einem Lift doppelt.

Auf Handys und Tablets ohne Maus ist die Touch-Steuerung standardmäßig aktiv. In den Einstellungen (**N**) schaltest du sie um. Links lenkst du mit dem Joystick, rechts springst du. Das Menü **☰** enthält die weiteren Funktionen.

## Tasten

Mit **H** öffnest du die Tastenübersicht im Spiel.

| Taste | Funktion |
|---|---|
| W / S | Gas geben, losfahren / bremsen |
| A / D | Lenken und in der Luft drehen |
| Leertaste | Am Boden halten zum Aufladen, in der Luft Mute Grab |
| Q / F / Shift | Tail Grab / Safety Grab / Japan Grab |
| W / S in der Luft | Flip vor / zurück |
| M | Karte mit Pisten und Liften |
| G | Spielmodus (Abfahrt, Slalom, Trick-Session, Lawinenflucht, Freies Fahren) |
| I | Ausrüstung mit Vorschau für Ski, Board, Schneemobil und der Option „Zu Fuß“ |
| 0 | Vor der Gipfelstube starten |
| WASD / F / C / R / J / Leertaste / X | In der Hütte laufen, bestellen, Lokalrunde, nächstes Lied, tanzen, hinausgehen |
| Z, dann C | Namen wechseln oder Konto öffnen, dort mit F2 abmelden |
| O | Outfit wechseln |
| L | Weltweite Bestenlisten: 1–8 Schwierigkeit, W S Piste, A D Modus |
| T | Chat |
| Z | Spielerliste, Verbindung, Raum und Version. 1–9 beamt zu einem Fahrer. R verbindet neu |
| Y | Zuschauen (im freien Fahren), nochmal Y wechselt den Fahrer |
| V | Kamera |
| N | Einstellungen: Kameraabstand, Grafik (Low bis Ultra oder Auto), Lautstärke, Wetter (klar, Schneefall, Schneesturm, Talnebel), Tageszeit, Sprache, Touch-Steuerung, Bauen, Passwort und Update-Log |
| 1–5 / Z / X beim Bauen | Kicker, Box, Rail oder Baum setzen / zurücknehmen / fertig. Neuladen mit F5 entfernt eigene Bauten. |
| W / Shift + W | Zu Fuß joggen / schneller laufen |
| 8, dann erneut 8 | Draußen zu Fuß im Schnee stillstehen. Die Bestätigung innerhalb von vier Sekunden kostet 100.000 Steez Strafe. |
| X | Zurück zur Piste |
| R / P | Neustart / Pause |
| H | Hilfe mit allen Tasten |

## Lifte

Jede Bahn hat seit 1.8.6 eigene, verschiedene Tal- und Bergstationen. Fahr im freien Modus **von der offenen Seite** auf den Bahnsteig, die Pfeile zeigen den Weg. Die Hochkogelbahn verbindet Ostgrat und Ostwand über eine gemeinsame Talstation: Wer am Start vom Ostgrat einsteigt, fährt ohne Umsteigen bis zur Ostwand. Mit der Leertaste beschleunigst du die Fahrt, **X** bringt dich direkt zum Ausstieg. Oben steigst du neben dem Bahnsteig aus und schaust ins Tal. Der Schnellzugriff über die Karte setzt dich direkt auf den Lift.

![Gemeinsame Talstation der Hochkogelbahn](docs/Talstation.png)

## Kleidung

**O** öffnet alle zwölf Outfits. Mit den Pfeiltasten oder per Antippen kannst du dir auch gesperrte Modelle ansehen. Die Freischaltung richtet sich nach den insgesamt verdienten Steez. Einkäufe reduzieren nur das verfügbare Guthaben, sichtbar unter **Z** und in der Hütte.

| Verdiente Steez | Outfit | Schnitt und Ausstattung |
|---|---|---|
| 0 | Ember, Glacier, Moss, Summit Red, Cobalt, Aurora | Sechs Standardmodelle |
| 10.000 | Park Rat | Mütze, Kapuze und weite Hose |
| 50.000 | Speed Suit | Rennanzug mit Startnummer und Kinnschutz |
| 100.000 | Expedition | Langer Parka mit Kragen und Tourenrucksack |
| 500.000 | Blue Bull Helmet | Lockerer Jackenschnitt, weite Hose, kein Rucksack |
| 1.000.000 | JAKO Jacket Neon | Ohne Rucksack |
| 5.000.000 | Jesper Tjäder | Bisheriger Schnitt. Ältere Spielstände mit der früheren Schreibweise bleiben lesbar. |

## Pisten

Die Farben zeigen die Schwierigkeit: Grün leicht, Blau mittel, Rot schwer, Lila sehr schwer,
Schwarz Experten, Gelb ungespurt, Pink Snowpark (z. B. die Gletscherpipe).

## Skigebiet

Rund um den alten Kern (etwa 3,4 × 3,4 km, unverändert) liegen seit Version 1.4.0 vier neue Bergbereiche
auf 6 × 6 km. Sie sind über Talwege und Verbindungspisten mit dem Kern und untereinander verbunden:

| Bereich | Lage | Charakter | Lift |
|---|---|---|---|
| Gamskar | Westen | lange Traversen, Tiefschneekar, steile Rinne | Gamskarbahn |
| Weißgrat | Nordwesten | höchster Gipfel, Gletscherbögen, Couloir, Firnhang | Gletscherbahn, Bachlift |
| Hochkogel | Osten | große rote Abfahrt, schwarze Buckelwand, Waldschneise | Hochkogelbahn, Kogellift |
| Sonnleiten | Südosten | sanfte Sonnenhänge, schmaler Kurvenweg | Sonnleitenbahn |

Der Nordosten und der Südwesten sind bewusst frei für spätere Erweiterungen.
Die Berge des Außenbereichs entstehen aus Kammlinien in `js/terrain.js` (`XR`), die neuen Pisten
stehen dort als vorgeplante Linien mit `ext:true`. Neue Pisten formen das Gelände nur außerhalb des alten Kerns
und weit weg von alten Pisten, darum bleiben alle alten Pisten, Kicker und Bäume an ihrem Platz.

## Konto und Spielstände

Wähle im Startfenster der Webversion einen Spielernamen mit 1 bis 16 Zeichen und ein Passwort mit mindestens 6 Zeichen. Bei einem neuen Namen bestätigst du das Erstellen des Kontos ein zweites Mal. Auf dem zweiten Gerät meldest du dich mit denselben Daten an. Ohne Passwort ist ein freier Name als Gast nutzbar. Eine gespeicherte Anmeldung kannst du im Namensfenster mit **F2** abmelden.

Der Server gleicht verdiente Steez, Ausgaben, Outfit, Ausrüstung, Sprache, persönliche Rekorde sowie den Schlüssel für die Bestenlisten ab. Im Spiel geschieht das ungefähr alle 20 Sekunden und beim Verlassen der Seite. Bestellungen werden bei angemeldeten Spielern direkt vom Server bestätigt. Bei gleichzeitigem Spielen gilt der höhere Verdienststand. Zwei parallel erspielte Steez-Zuwächse werden nicht addiert. Schnellere Zeiten und höhere Trick- oder Sprungwerte gewinnen. Der Server prüft den Stand der bisherigen Ausgaben und die Bestellnummer gegen doppelte Abbuchungen.

Gastdaten bleiben im jeweiligen Browser. Beim ersten Start von 1.8.0 übernimmt der zuletzt verwendete Name die bisher gemeinsam gespeicherten lokalen Bestzeiten und die Ausrüstung. Kamera und Lautstärke bleiben gerätebezogen. Eigene Bauten gelten bis zum Neuladen der Seite. Beim Spielen sind Name, Bewegungen und Chat für Mitspieler sichtbar. Der Mehrspielermodus nutzt den Cloudflare-Worker sowie direkte WebRTC-Verbindungen über Trystero. Konten brauchen den Worker.

## Bestenlisten

Die weltweiten Bestenlisten pro Piste und Modus liegen ebenfalls auf öffentlichen Nostr-Relays.
Jeder Browser bekommt beim ersten Eintrag einen eigenen Schlüssel, mit dem er seine Ergebnisse signiert.
Unplausible Werte (z. B. unmöglich schnelle Zeiten) werden beim Anzeigen aussortiert.

## Grafik

![Doppelspur beim Skifahren auf der Piste](docs/Abfahrt.png)

Die Spurform folgt der Ausrüstung. Ski ziehen zwei Rillen, das Board schneidet eine breitere Kante und das Schneemobil hinterlässt ein Kettenprofil. Im Tiefschnee werden die Spuren breiter. Felsschichten, Wolken, Schnee, Holz und Brillenreflexe werden im Spiel berechnet. Das Gelände und die grundlegende Fahrphysik bleiben erhalten. Die Kollisionsbreite ist an das Sportgerät angepasst. Die Kniebewegung wird auch bei längeren Einzelbildern in kleinen Schritten berechnet.


Die Bildschärfe passt sich automatisch an: Solange das Gerät flüssig läuft, wird schärfer gerendert,
bei Ruckeln wird die Auflösung gesenkt. Auf Handys sind Bäume, Felsen und Schatten sparsamer.

Damit das große Gebiet auch auf älteren iPads läuft, gibt es Detailstufen (LOD):
Das Gelände ist in 8 × 8 Stücke geteilt, entfernte Stücke werden mit gröberem Raster gezeichnet.
Das Raster wird nach außen hin weiter. Entfernte Bäume sind einfache Kegel, entfernte neue Kicker werden ausgeblendet.
Auf Handys ist das Raster insgesamt gröber und die Detailstufen wechseln früher.

Pistenränder: Das Pistenbett selbst bleibt exakt so, wie es berechnet ist. Daneben läuft eine weiche Böschung
ins Gelände aus. Je tiefer die Piste ins Gelände schneidet, desto breiter ist sie (26–56 m pro Seite).
Wo mehrere Pisten nah beieinander liegen, bestimmt die nächste Piste die Form. Tiefschneeabfahrten bleiben unberührt.
Bäume, Felsen und Häuser im alten Gebiet werden weiter auf dem alten Gelände ausgewürfelt, damit sie an denselben Stellen stehen.

Seit 1.5.0:
- Das Raster ist bis 2640 m vom Zentrum so fein wie im alten Kern (etwa 3,4 m, Handy 5,4 m); erst der Rand bis 3000 m wird gröber.
- Die Grenze zwischen präpariertem Schnee und Tiefschnee zeichnet der Shader pro Pixel aus dem Abstand zur Piste (`GEDGE`,
  Attribut `aEdge`), leicht ausgefranst statt in Rasterkästchen. Direkt neben Pisten färbt sich der Hang nicht felsig.
- `keepApart` in `js/world.js` hält Pisten auseinander: Läuft eine Piste zu nah neben einer früheren, wird sie dort sanft zur
  Seite geschoben. Lange, flache Kreuzungen werden kurz; echte Kreuzungen und die Bereiche an Start und Ziel bleiben unverändert.
- Jede Ladestufe (Schanzen, Wald, Lifte, Karte) startet mit festem Zufallsstand, und das Dorf steht als feste Liste in
  `js/main.js`. So verschiebt eine Änderung am Gelände nichts anderes.
- `MAP_ID` in `index.html` trennt Rekorde, Bestenlisten und Online-Räume je Kartenstand. Ein neuer Wert startet sie neu.

## Aufbau

GitHub Pages liefert die Projektdateien direkt aus dem Repository aus.

| Datei | Inhalt |
|---|---|
| `index.html` | Seitenaufbau (Menüs, HUD, Overlays) und die Liste der Skripte |
| `css/style.css`, `css/theme.css`, `css/summit.css` | Oberfläche, Menüs und Hütte |
| `js/vendor/three.min.js` | three.js (unverändert) |
| `js/core.js` | Hilfsfunktionen, Zufall, Noise |
| `js/terrain.js` | Bergform, Höhenraster, Pisten- und Liftdefinitionen |
| `js/render.js` | Renderer, Licht, Himmel, Schneematerial |
| `js/world.js` | Geländemesh, Pisten, Kicker, Halfpipe, Rails, Bäume, Felsen |
| `js/lifts.js` | Lifte, Sessel, Gondeln, Stützen |
| `js/tunnels.js` | Tunnel am Kristallpass (moderner Innenausbau) und Felstunnel |
| `js/sponsors.js` | Werbemotive und Leuchtkästen in den Tunneln |
| `js/forms.js` | Bausteine und Glanz für Fahrer und Ausrüstung |
| `js/houses.js` | Häuser, Fenster, Schneedächer, Licht auf dem Schnee |
| `js/park.js` | Tore, Wälder, Sprungschanze, Platzierung der Features |
| `js/effects.js` | Schneepartikel, Schneefall, Spuren |
| `js/rider.js` | Outfits, Ausrüstung, Skelett, Ski und Snowboard |
| `js/physics.js` | Steuerung, Fahren, Sprünge, Tricks, Stürze, Tunnelwände, Lifte, Simulation |
| `js/animation.js` | Pose (IK, Grabs) und Kameras |
| `js/atmosphere.js` | Tageszeit und Ton |
| `js/ui.js` | HUD, Karte, Minimap, Auswahlmenüs, Bauen, Name |
| `js/relay.js` | Gemeinsamer Raum, WebSocket, HTTPS und Wiederverbindung |
| `js/net.js` | Live-Mehrspieler, Chat, Beamen und optionale Direktverbindungen |
| `verbindung.html` | Test für WebSocket und HTTPS ohne 3D-Grafik |
| `js/input.js` | Tastenbelegung, Hilfe, Zuschauen, Tastatur und Touch |
| `js/look.js` | Bildqualität: Licht, Schatten, Leuchten, Dunst und Grafikstufen |
| `js/surface.js` | Echte Fels- und Schneeoberflächen |
| `js/news.js` | Update-Log im Spiel |
| `js/settings.js` | Einstellungsmenü (Taste N) |
| `js/wardrobe.js` | Kleiderschrank |
| `js/race.js` | Spielablauf: Modi, Start, Rennen, Ziel |
| `js/leaderboards.js` | Weltweite Bestenlisten |
| `js/account.js` und `cloudflare/worker.js` | Anmeldung, Synchronisierung und Einkäufe |
| `js/lang.js` | Deutsch und Englisch |
| `js/village.js`, `js/lodge.js`, `js/apres.js` | Dorf, Hütte mit Wirt, Musik und Darts, Bewegung zu Fuß und Fahreffekte |
| `js/band.js` und `music/` | MP3-Playlist, räumliche Wiedergabe und Abgleich mit der Serverzeit |
| `js/snowbreak.js` | Gelber Schnee, Bestätigung und Strafe |
| `js/sled.js` | Schneemobil und Vorschau |
| `js/foot.js` | Zu Fuß gehen, rennen, springen, Fußspuren |
| `js/cloth.js` | Bewegte Kleidung: Federn und Stoff-Shader |
| `js/main.js` | Adaptive Auflösung, Bildschleife, Laden |

Die Skripte sind normale (keine Modul-)Skripte und teilen sich einen globalen Namensraum.
Sie laufen in der Reihenfolge aus `index.html`; Code, der beim Laden sofort läuft, darf nur auf
Dinge aus früheren Dateien zugreifen. Alles in Funktionen kann jede Datei nutzen.

## Lokal starten und testen

Öffne im entpackten Projektordner ein Terminal und starte den Webserver mit Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Öffne danach [das lokale Spiel](http://127.0.0.1:8765/). Die Webversion nutzt lokal einen getrennten Mehrspielerraum. Die Kontoanfragen gehen an den konfigurierten Server. Verwende für Tests ohne Server die Offline-Datei. Der folgende Befehl erzeugt sie eine Ebene über dem Projektordner.

```sh
python3 tools/offline.py
```

### Automatisierte Tests

Der Kontotest benötigt Node.js 22 oder neuer. Er prüft die Worker-Routen mit einer temporären Datenbank sowie zwei getrennte Clients. Der Mehrspielertest führt den Client und die Worker-Logik mit echten lokalen WebSocket- und HTTP-Verbindungen und einer Nachbildung der Cloudflare-Laufzeit aus. Die Spieltests verwenden Three.js und Canvas mit nachgebildeten Browserfunktionen. Sie testen die Logik ohne GPU, echte Browser oder Netzwerk. Erzeuge für den letzten Aufruf zuerst die Offline-Datei.

```sh
node tools/account-test.mjs
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100 faye-websocket@0.11.4
node tools/multiplayer-test.cjs
node tools/radio-test.cjs
node tools/game-test.cjs
node tools/game-test.cjs --mobile
node tools/game-test.cjs --offline --mobile
```

## Webversion veröffentlichen

### 1. Cloudflare-Worker aktualisieren

Veröffentliche zuerst den Worker für die gemeinsame Musikuhr, den Titelwechsel, den aktualisierten Bierpreis und die Kontobuchung für gelben Schnee. GitHub Pages erledigt diesen Schritt nicht. Die Adresse `NET_SERVER` in `js/relay.js`, die erlaubte Adresse `https://llitus.github.io` in `ORIGINS` und die Bindungen `MOUNTAIN` und `ACCOUNTS` sind bereits für dieses Projekt eingestellt. Behalte den bisherigen Worker `freeride-mp`, seine Bindungen und seine Secrets bei.

Führe im entpackten Projekt mit angemeldeter Wrangler-CLI diese Befehle aus.

```sh
cd cloudflare
npx wrangler deploy
```

Unter Windows kannst du in PowerShell auch `npx.cmd wrangler deploy` verwenden. Wenn du eine eigene Domain nutzt, passe auch die erlaubte Webadresse im Worker an.

### 2. Website über GitHub Pages aktualisieren

Entpacke die ZIP und übernimm den Inhalt direkt in das bisherige Hauptverzeichnis des Repositorys. `index.html`, `verbindung.html`, `admin.html` sowie `js/`, `css/`, `img/` und **`music/`** gehören auf dieselbe Ebene. Im Ordner `music/` müssen `nacht.mp3`, `hoehenflug.mp3` und `tanz.mp3` liegen. Das Spiel benötigt keinen Build-Schritt. Veröffentliche den Stand über GitHub Pages wie bisher. Lade das Spiel danach auf allen Geräten neu.

### 3. Gemeinsam prüfen

Öffne nach beiden Veröffentlichungen [den Test auf GitHub Pages](https://llitus.github.io/freeride/verbindung.html). Auf einem unbeschränkten Netzwerk sollten beide Zeilen **In beide Richtungen** anzeigen. Bei blockierten WebSockets genügt ein erfolgreicher HTTPS-Test für das gemeinsame Spielen. Dieser Weg erhöht die Verzögerung und die Zahl der Anfragen an Cloudflare. Wenn die Worker-Domain komplett gesperrt ist, kann auch der HTTPS-Ersatzweg sie nicht erreichen.

Melde zwei verschiedene Spieler an, zum Beispiel über WLAN und Mobilfunk. Rufe mit **0** die Hütte auf. Betritt sie auf dem zweiten Gerät mit zehn Sekunden Abstand. Beide sollten denselben Song an derselben Stelle hören. Teste **J** und prüfe auf beiden Geräten den Wechsel. Vergleiche bei Abweichungen die Versionsnummer und den Raum mit **Z**.

## Update-Hinweis

Während man spielt, fragt das Spiel jede Minute (und wenn der Tab wieder in den Vordergrund kommt)
die aktuelle Seite ab. Ist dort eine neuere Version, erscheint im Chat ein Hinweis, die Seite neu zu laden.

## Schneemobil

In der Ausrüstung (I) gibt es neben Ski und Snowboard das Schneemobil (`gear.board===2`, Code in `js/sled.js`).
W gibt Gas bis 100 km/h. Bergauf sinkt die erreichbare Geschwindigkeit mit der Steigung. Ohne Gas bremst der Motor sanft. Das Modell hängt am Fahrer und
übernimmt Grund- und Kontrastfarbe, der Fahrer sitzt mit den Händen am Lenker. Zeitmessung und Rennen gelten nur für Ski
und Snowboard.

## Bildquellen

Fels- und Schneetexturen: „Cliff Side“ und „Snow 02“ von [Poly Haven](https://polyhaven.com), Lizenz CC0 (gemeinfrei).
