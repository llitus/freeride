# Freeride Summit

3D-Ski- und Snowboardspiel im Browser. Alle fahren immer live auf demselben Berg.

## Spielen

Öffne die GitHub-Pages-Seite dieses Repos, gib einen Spitznamen ein und fahr los.
Es gibt keine Räume: Wer das Spiel öffnet, landet automatisch bei allen anderen.

Auf Handys und Tablets ohne Maus ist die Touch-Steuerung von selbst an, sonst schaltet **B** sie ein und aus: links ein Joystick, rechts Sprung und Grabs,
oben rechts (☰) ein Menü mit allen anderen Funktionen. Karte, Spielerliste und Ergebnisse lassen sich antippen.

## Tasten

Nur Buchstaben, Ziffern und Shift. **H** zeigt im Spiel die Hilfe mit allen Tasten. E ist absichtlich frei.

| Taste | Funktion |
|---|---|
| W / S | Gas geben, losfahren / bremsen |
| A / D | Lenken; in der Luft drehen |
| Leertaste | Am Boden: halten lädt den Sprung. In der Luft: Mute Grab |
| Q / F / Shift | Tail Grab / Safety Grab / Japan Grab |
| W / S in der Luft | Flip vor / zurück |
| M | Karte mit Pisten und Liften |
| G | Spielmodus (Abfahrt, Slalom, Trick-Session, Lawinenflucht, Freies Fahren) |
| I | Ausrüstung |
| O | Outfit wechseln |
| L | Weltweite Bestenlisten |
| T | Chat |
| Z | Spielerliste mit Steez, Entfernung und Ping; 1–9 beamt zu einem Fahrer |
| Y | Zuschauen (im freien Fahren), nochmal Y wechselt den Fahrer |
| V | Kamera |
| K | Tageszeit |
| N | Schneefall |
| U | Lautstärke |
| C | Bauen (Kicker, Box, Rail, Baum) |
| B | Touch-Steuerung an/aus |
| X | Zurück zur Piste |
| R / P | Neustart / Pause |
| H | Hilfe mit allen Tasten |

Lifte nimmt man, indem man in das Haus der Talstation fährt.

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

## Gespeichert

Steez, persönliche Rekorde, Name, Ausrüstung, Outfit, Gebautes, Kamera und Lautstärke bleiben im Browser gespeichert.

## Wie der Mehrspielermodus funktioniert

GitHub Pages kann nur Dateien ausliefern und hat keinen eigenen Server. Darum verbinden sich die Browser
direkt miteinander (WebRTC). Zum gegenseitigen Finden nutzt das Spiel öffentliche Nostr-Relays
über die Bibliothek [Trystero](https://github.com/dmotz/trystero). Es braucht keinen Account und keinen eigenen Server.

- Jeder Spieler schickt seine Position, Pose und sein Outfit direkt an alle anderen.
- Alle empfangenen Daten werden geprüft. Andere Spieler können keinen Code einschleusen.
- Grenzen: Jeder ist mit jedem direkt verbunden. Bis etwa 20–30 Spieler gleichzeitig läuft das gut.
  In seltenen Fällen (manche Firmen- oder Mobilfunknetze) klappt die direkte Verbindung nicht.

## Bestenlisten

Die weltweiten Bestenlisten pro Piste und Modus liegen ebenfalls auf öffentlichen Nostr-Relays.
Jeder Browser bekommt beim ersten Eintrag einen eigenen Schlüssel, mit dem er seine Ergebnisse signiert.
Unplausible Werte (z. B. unmöglich schnelle Zeiten) werden beim Anzeigen aussortiert.

## Grafik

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
- `MAP_ID` in `index.html` trennt Rekorde, Bauten, Bestenlisten und Online-Räume je Kartenstand. Ein neuer Wert startet sie neu.

Seit 1.6.0: acht Pisten und drei Lifte in den vorher leeren Ecken (Liste nach `NEWRUN_INFO` in `js/terrain.js`, Merkmal
`fresh`). Sie hängen hinten an `PISTES` und `LIFTS`, damit alle älteren Pisten und ihre Nummern unverändert bleiben.
- Nordostbecken (Nordostbahn): Sturmgrat (schwarz, Felsstufen), Polarlicht (rot, zwei Eisgrotten), Zirbenpfad (blau, enge Waldschneise).
- Nordwestgipfel (Wolkenbahn): Felsentor (lila, zwei Felsbögen), Wolkenhang (gelb, Pillows), Gipfelschlange (blau).
- Südwesthügel (Hügellift): Hasenweg (grün, Wellen), Kurvenkönig (rot, enge Kurven).
- Die Linien wurden entlang des Geländes gesucht (Gefälle je Schwierigkeit, wenig Querneigung, kein Gegenanstieg,
  mindestens 60 m Abstand zu anderen Pisten). `minGrade` erlaubt neuen Pisten flachere Stücke, ohne Damm oder Einschnitt.
- Die Besonderheiten baut `genNewRunFeatures` in `js/park.js` mit eigenem Zufallsstrom; `iceGalleries(p,sections)` baut
  Eisgrotten jetzt für jede Piste.

## Aufbau

Kein Build-Schritt: GitHub Pages liefert die Dateien so aus, wie sie im Repo liegen.

| Datei | Inhalt |
|---|---|
| `index.html` | Seitenaufbau (Menüs, HUD, Overlays) und die Liste der Skripte |
| `css/style.css` | Alle Styles |
| `js/vendor/three.min.js` | three.js (unverändert) |
| `js/core.js` | Hilfsfunktionen, Zufall, Noise |
| `js/terrain.js` | Bergform, Höhenraster, Pisten- und Liftdefinitionen |
| `js/render.js` | Renderer, Licht, Himmel, Schneematerial |
| `js/world.js` | Geländemesh, Pisten, Kicker, Halfpipe, Rails, Bäume, Felsen |
| `js/lifts.js` | Lifte, Stationen, Hütten |
| `js/park.js` | Tore, Wälder, Tunnel mit hängenden Werbebannern, Sprungschanze, Platzierung der Features |
| `js/effects.js` | Schneepartikel, Schneefall, Spuren |
| `js/rider.js` | Outfits, Ausrüstung, Skelett, Ski und Snowboard |
| `js/physics.js` | Steuerung, Fahren, Sprünge, Tricks, Stürze, Tunnelwände, Lifte, Simulation |
| `js/animation.js` | Pose (IK, Grabs) und Kameras |
| `js/atmosphere.js` | Tageszeit und Ton |
| `js/ui.js` | HUD, Karte, Minimap, Auswahlmenüs, Bauen, Name |
| `js/net.js` | Live-Mehrspieler, Chat, Beamen |
| `js/input.js` | Tastenbelegung, Hilfe, Lautstärke, Zuschauen, Tastatur und Touch |
| `js/wardrobe.js` | Kleiderschrank |
| `js/race.js` | Spielablauf: Modi, Start, Rennen, Ziel |
| `js/leaderboards.js` | Weltweite Bestenlisten |
| `js/main.js` | Adaptive Auflösung, Bildschleife, Laden |

Die Skripte sind normale (keine Modul-)Skripte und teilen sich einen globalen Namensraum.
Sie laufen in der Reihenfolge aus `index.html`; Code, der beim Laden sofort läuft, darf nur auf
Dinge aus früheren Dateien zugreifen. Alles in Funktionen kann jede Datei nutzen.

## Version

Die aktuelle Version steht auf dem Ladebildschirm und im Namensfenster (z. B. `1.6.0`).
Jedes Update bekommt eine neue Nummer: kleine Updates +0.0.1, größere +0.1.0.
Die Nummer steht nur in `index.html` (`<meta name="version">`, Anzeige und `?v=…` an allen Dateien, damit Browser
nicht alte und neue Dateien mischen). Hochzählen geht mit einem einzigen Ersetzen in dieser Datei.

## Lokal testen

Die Datei `index.html` über einen lokalen Webserver öffnen, nicht per Doppelklick, z. B. mit `npx serve`.
Lokal nutzt das Spiel einen eigenen Testraum und eigene Test-Bestenlisten, damit Tests nicht auf der echten Seite landen.

## Update-Hinweis

Während man spielt, fragt das Spiel jede Minute (und wenn der Tab wieder in den Vordergrund kommt)
die aktuelle Seite ab. Ist dort eine neuere Version, erscheint im Chat ein Hinweis, die Seite neu zu laden.
