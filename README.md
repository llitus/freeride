# Freeride Summit

3D-Ski- und Snowboardspiel im Browser. Alle fahren immer live auf demselben Berg.

## Spielen

Öffne die GitHub-Pages-Seite dieses Repos, gib einen Spitznamen ein und fahr los.
Es gibt keine Räume: Wer das Spiel öffnet, landet automatisch bei allen anderen.

Auf dem Handy oder Tablet erscheint eine Touch-Steuerung: links ein Joystick, rechts Sprung und Grabs,
oben rechts (☰) ein Menü mit allen anderen Funktionen. Karte, Spielerliste und Ergebnisse lassen sich antippen.

## Tasten

Nur Buchstaben, Ziffern und Shift. **E** zeigt im Spiel alle Tasten.

| Taste | Funktion |
|---|---|
| W / S | Gas geben, losfahren / bremsen |
| A / D | Lenken; in der Luft drehen |
| Leertaste | Am Boden: halten lädt den Sprung. In der Luft: Mute Grab |
| Q / F / Shift | Tail Grab / Safety Grab / Japan Grab |
| W / S in der Luft | Flip vor / zurück |
| M | Karte mit Pisten und Liften |
| G | Spielmodus (Abfahrt, Slalom, Trick-Session, Lawinenflucht, Freies Fahren) |
| I | Ausrüstung und Outfit |
| L | Weltweite Bestenlisten |
| T | Chat |
| Z | Spielerliste mit Steez, Entfernung und Ping; 1–9 beamt zu einem Fahrer |
| Y | Zuschauen (im freien Fahren), nochmal Y wechselt den Fahrer |
| V | Kamera |
| K | Tageszeit |
| N | Schneefall |
| U | Lautstärke |
| B | Bauen (Kicker, Box, Rail, Baum) |
| X | Zurück zur Piste |
| R / P | Neustart / Pause |
| H / E | Hilfe / alle Tasten |

Lifte nimmt man, indem man in das Haus der Talstation fährt.

## Pisten

Die Farben zeigen die Schwierigkeit: Grün leicht, Blau mittel, Rot schwer, Lila sehr schwer,
Schwarz Experten, Gelb ungespurt, Pink Snowpark (z. B. die Gletscherpipe).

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

## Lokal testen

Die Datei `index.html` über einen lokalen Webserver öffnen, nicht per Doppelklick, z. B. mit `npx serve`.
Lokal nutzt das Spiel einen eigenen Testraum und eigene Test-Bestenlisten, damit Tests nicht auf der echten Seite landen.
