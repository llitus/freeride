# Filmstudio: Claude dreht Videos im Spiel

Der Nutzer sagt im Chat, was er sehen will („Mach mir ein Promo-Video von unserem Skigebiet“). Claude übersetzt das in einen
Auftrag (JSON), prüft Probebilder, bessert nach und liefert eine fertige MP4 in `videos/`. Der Nutzer muss nichts öffnen.
Das Studio ist ein unsichtbarer Chrome mit eigener Kopie des letzten Commits: Es stört weder das offene Spiel noch die
Arbeit im Ordner, geht nie online und fasst keine Bestenliste an.

## Ablauf (immer so)

1. **Orte klären:** `node tools/film.cjs find "Lift 54" "Piste 23"`, alles auf einmal: `places` (Zirbental: `places zirbental`).
   Nummern sind die vom Pistenplan. Passt eine Nummer nicht zur Beschreibung (Lift 53 ist ein Sessellift, keine Gondel),
   trotzdem die Nummer filmen und es dem Nutzer sagen.
2. **Sprünge suchen,** falls gesprungen wird: `node tools/film.cjs scout "Adlerschanze" 30 1` (Tempo in m/s, 0 Ski, 1 Snowboard; im Zirbental `zirbental` anhängen)
   sagt, bei welchem Meter und nach wie vielen Sekunden es wie weit geht.
3. **Auftrag schreiben** (im Scratchpad, nicht im Projekt) und **planen:** `node tools/film.cjs plan auftrag.json`. Das dauert
   Sekunden und gibt Messwerte und einen Bilderbogen (`videos/pruefung/<name>-probe.jpg`).
4. **Bogen wirklich ansehen.** Jede Einstellung, die nicht gut aussieht oder ein `rat` hat, ändern und neu planen.
5. **Drehen:** `node tools/film.cjs shoot auftrag.json` (Full HD etwa doppelt so lange wie der Film, 4K länger; über 40 s Film
   im Hintergrund laufen lassen). Danach `pruefung` lesen und `<name>-bogen.jpg` ansehen: `datei` muss „in Ordnung“ sein,
   `spruenge` und `leereBilder` leer. Sonst nachbessern und noch einmal drehen, ohne den Nutzer zu fragen.
6. **Abgeben:** Video mit SendUserFile schicken. Am Ende `node tools/film.cjs stop` (sonst schließt es nach 30 Minuten).

`videos/` ist nicht im Git. Gefilmt wird der letzte Commit; `"work":true` im Auftrag filmt stattdessen den Ordner, wie er ist.

## Auftrag

```json
{"name":"Winterabend","format":"tiktok","tod":"gold","shots":[
 {"type":"orbit","at":"Skigebiet","radius":[2000,1500],"h":[820,540],"turn":26,"sec":8},
 {"type":"follow","run":"Piste 23","view":"side","from":330,"sec":6}
]}
```

| Feld | Werte |
|---|---|
| `format` | `youtube` (1920×1080), `1440p`, `4k`, `tiktok`/`reels`/`shorts` (1080×1920), `instagram` (4:5), `quadrat` oder `[Breite,Höhe]` |
| `fps` | 60 (Standard) oder 30 |
| `tod` | `tag`, `gold`, `abendrot`, `nacht`. Ohne Angabe wählt die Regie `gold`, außer die Hänge liegen dann im Schatten |
| `weather` | `klar`, `schnee`, `sturm`, `nebel` |
| `map` | `zirbental` (Standard ist das Rißer-Tal; ein Film hat immer nur eine Karte) |
| `blend`, `fade` | Überblendung zwischen Einstellungen (0.4 s, 0 = harter Schnitt), Auf- und Abblende (0.5 s) |
| `mbit`, `stills` | Datenrate, Bilder je Einstellung im Probebogen |

`tod`, `weather`, `sec`, `fov` (Bildwinkel, Standard 44, `[von,bis]` = Zoom), `ease` (`[Anfang,Ende]`, 1 = aus dem Stand), `gap`
(Mindestabstand zu Hindernissen in Metern) und `haze` (Dunst, 0 bis 1) gehen auch je Einstellung.

**Orte:** Name, Nummer, `Lift 54 Bergstation|Mittelstation|Talstation`, `Piste 23 40%`, `Piste 23 300 m`, `[x,z]`, `{"at":"Dorfplatz","h":60}`.
Dazu Gipfelstube, Dorfplatz, Berghütte 1 und 2, Hängebrücke, Halfpipe, Tunnel, Höchster Gipfel, Skigebiet (Mitte), im Zirbental Zirbensee,
Zirbenkogel, Zirbenalm, Kesselhütte.

### Einstellungen

- **`fly`** freier Flug: `via` (zwei oder mehr Orte), `h` Höhe über Boden (Zahl oder je Ort), `look`, `stop` (Abstand am Ziel), `arc` (Bogen
  bei zwei Orten, 0 = gerade), `speed` statt `sec`. Folgt dem Gelände, beginnt hinter der Station und hält vor dem Ziel.
- **`run`** Flug an einer Piste entlang: `run`, `from`, `to` (Meter), `h`, `off` (seitlich).
- **`lift`** neben einem Lift her, über alle Teilstrecken: `lift`, `from`, `to` (`valley`, `mid`, `top`), `part` (`[0.3,0.4]` = nur ein Stück),
  `side` (`left`, `right`), `off` (11 m), `up` (2.5 m über dem Seil). Beginnt über der Station, endet mit Blick auf die andere.
- **`follow`** Fahrt mit einem Fahrer: `run`, `from`, `view` (`side`, `left`, `right`, `behind`, `front`, `quarter`, `low`, `high`, `drone` oder Wechsel
  `[{"at":0,"view":"behind"},{"at":0.5,"view":"side"}]`), `dist`, `h`, `board` (0 Ski, 1 Snowboard, 2 Schneemobil), `kit` (Outfit:
  Cobalt, Ember, Moss, Glacier …), `top` (Höchsttempo m/s, 15), `trick` (siehe unten), `riders` (bis fünf Mitfahrer:
  `[{"board":1,"gap":10,"off":4}]`), `pre` (Anlauf vor dem ersten Bild, 3 s), `carve`, `wave` (Breite und Länge der Schwünge).
- **`follow` mit `stand`** feste Kamera am Pistenrand bei diesem Meter: schwenkt mit und zoomt. Für Sprünge und Vorbeifahrten. `off` (Abstand zur
  Mitte), `size` (halbe Bildhöhe am Fahrer in Metern, kleiner = näher), `turnMax` (schnellster Schwenk, Grad je Sekunde).
- **`follow` mit `jump`** (1 = erster Sprung ab `from`): schneidet von selbst von `lead` Sekunden vor dem Absprung (0.8, negativ = erst in der Luft)
  bis `tail` Sekunden nach der Landung (0.6), `sec` und `pre` entfallen. `slow` (0.5) ist Zeitlupe nur im Flug, mit weichem Übergang.
- **`trick`** Liste, je Sprung einer: `grab`, `spin`, `360`, `540`, `720`, `1080`, `backflip`, `frontflip`, `double`, `triple`, `cork`, `rodeo` oder
  eigene `{"flip":-3,"spin":720}` (Minus = rückwärts). Ist der Flug zu kurz, wird der Trick kleiner. Große Tricks: Adlerschanze (4 s Flug),
  Flugschule ab 200 m und Snowpark ab 20 m (2 s), Skyline Park ab 420 m (2 s), im Zirbental
  Falkenschanze ab 215 m (4 s) und Zirbenpark ab 255 m (1,3 s, reicht für `360`).
- **`orbit`** Bogen um ein Motiv: `at`, `radius`, `h` (Zahl oder `[von,bis]`), `turn` (Grad), `az` (Seite, 0 = Norden; sonst sucht die Regie Sicht und Licht).
- **`pano`** ruhiger Rundblick: `at`, `h`, `turn`, `to` (Grad oder Ort, sonst dorthin, wo man am meisten sieht), `tilt`.

**`look`:** `ahead`, `left`, `right`, `back`, `down`, ein Ort oder ein Ablauf: `[{"at":0,"to":"ahead"},{"at":0.6,"to":"Gipfelstube","over":0.4}]`.

## Was die Messwerte sagen

`rat` nennt, was ein Kameramann noch einmal drehen würde. Dahinter stehen: `abstand` (engster Abstand zu allem, was gezeichnet wird, bei `engste`
Sekunden), `tempo` (m/s), `ruck` (Beschleunigung), `drehung` (Grad je Sekunde), `sicht` (Motiv frei, Prozent), `sonne` (Prozent der gezeigten
Orte im Licht), `versatz` (Fahrer weg von der Bildmitte, Grad), `vorn` (Prozent des Bilds, das etwas Nahes verdeckt), `luft` (Sekunden im Sprung).
Tempo und Weg um Hindernisse regelt die Kamera selbst, die Werte sind die Kontrolle.

## Regie

- **Ein Gedanke je Einstellung,** 5 bis 8 Sekunden in Schnittfolgen, 15 bis 60 Sekunden für eine ganze Fahrt. Lieber langsamer: Lifte brauchen
  etwa 8 s je 100 m, sonst `part` nehmen.
- **Rhythmus:** Überblick, Bewegung, Nahes, Höhepunkt, ruhiger Schluss. Nie zweimal hintereinander dieselbe Art oder denselben Blickwinkel.
- **Licht:** `gold` für Überblick und Panorama, `tag` für Action auf den Südhängen (dort abends Schatten), `nacht` für das Dorf, Tunnel (Kristallpass ab 330 m) und Sprünge von nah, nicht mit `stand` gegen den dunklen Himmel. `sonne` beachten.
- **Tiefschnee** nie von hinten, die Schneewolke verdeckt den Fahrer: `quarter` oder `side`.
- **Mitfahrer** kommen mit `drone` und `behind` gut ins Bild, sie fahren dann von selbst voraus.
- **Hochformat:** hohe Motive und Fahrten von hinten, weniger breite Panoramen, 15 bis 30 Sekunden, nach einer Sekunde muss etwas passieren.
- Die Filme sind ohne Ton. Musik und Titel kommen im Schnittprogramm dazu, das Datum oder fremde Marken gehören nicht hinein.

## Beispiele

| Wunsch | Einstellungen |
|---|---|
| Kamerafahrt von der Bergstation von Lift 54 bis zur Gipfelstube | `{"type":"fly","via":["Lift 54 Bergstation","Gipfelstube"]}` |
| Von Lift 54 zur Talstation, dabei die Berge ringsum | `{"type":"fly","via":["Lift 54 Bergstation","Lift 54 Talstation"],"h":45,"sec":30,"look":[{"at":0,"to":"ahead"},{"at":0.35,"to":"left","tilt":4,"over":0.3},{"at":0.75,"to":"Lift 54 Talstation","over":0.35}]}` |
| Panorama vom gesamten Skigebiet | `{"type":"orbit","at":"Skigebiet","sec":16}` und `{"type":"pano","at":"Höchster Gipfel"}` |
| Skifahrer auf Piste 23 von der Seite | `{"type":"follow","run":"Piste 23","view":"side","from":330,"sec":12}` |
| Ganze Strecke von Lift 53 | `{"type":"lift","lift":"Lift 53","from":"valley"}` |
| Snowparks Polarstern und Adlerschanze, mehrere Perspektiven | Polarstern `quarter` und `side`; Adlerschanze `{"type":"follow","run":"Adlerschanze","from":26,"pre":5.6,"top":30,"view":[{"at":0,"view":"behind"},{"at":0.5,"view":"side"}],"dist":8.5,"sec":8}`, dann `{"type":"follow","run":"Adlerschanze","from":26,"pre":9.4,"top":30,"stand":300,"board":1,"sec":5}` |
| Promo-Video | [film-promo.json](film-promo.json): fertiger Schnittplan, etwa 58 s |
| TikTok mit viel Action | [film-action.json](film-action.json): acht schnelle Einstellungen mit Tricks, etwa 29 s hochkant |
| TikTok bei Nacht | [film-nacht.json](film-nacht.json): Sprünge im Mondlicht, Tunnel, verschneites Dorf, etwa 29 s hochkant |
| TikTok im Zirbental | [film-zirbental.json](film-zirbental.json): vom Tag in den Abend, Falkenschanze, Zauberwald, Felsentunnel, etwa 31 s hochkant |

## Aufbau

`film.cjs` ist Befehl und Studio (Server auf Port 8791, Chrome über das DevTools-Protokoll, Protokoll in `%TEMP%/freeride-film/studio.log`).
`film-cam.js` läuft im Spiel: `book`/`place` (Orte), `clear` (Hindernisse rechnerisch), `probe` (sechs kleine Tiefenbilder: was wirklich gezeichnet wird),
`dodge` (ausweichen), `gaze`/`steady` (Blick), `rehearse`/`pilot` (Fahrer: erst Probe, dann genau dieselbe Fahrt), `plan` (alle Arten von Einstellungen),
`draw` (ein Bild auf höchster Stufe), `mp4` (Datei schreiben). Neue Arten kommen in `plan`, neue Blickwinkel in `VIEWS`, neue Orte in `book`.
Nichts läuft in Echtzeit, deshalb ruckelt es nie. `patch` weitet die Sichtweiten des Spiels auf; steht in `hinweise` „nicht gefunden“, hat sich dort Spielcode
geändert. `node tools/film.cjs eval "…"` führt etwas im Spiel aus. Nach Änderungen an `film-cam.js` reicht der nächste Befehl, nach `film.cjs` erst `stop`.
