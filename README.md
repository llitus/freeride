# Freeride Summit

3D-Ski- und Snowboardspiel im Browser, mit Mehrspielermodus.

## Spielen

Öffne die GitHub-Pages-Seite dieses Repos. Alle, die die Seite öffnen, fahren zusammen auf demselben Berg.

- **Private Runde:** `?raum=deinname` an die Adresse hängen, z. B. `.../?raum=klasse7b`.
  In der Spielerliste (Z) kopiert **E** den Einladungslink, und **R** wechselt den Raum.

## Mehrspieler-Steuerung

| Taste | Funktion |
|---|---|
| Z | Spielerliste mit Steez, Entfernung und Ping |
| 1–9 (in der Liste) | Zu diesem Fahrer beamen |
| E (in der Liste) | Einladungslink kopieren |
| R (in der Liste) | Raum wechseln |
| N (in der Liste) | Namen ändern |
| C oder Enter | Chat öffnen; Enter sendet, Esc bricht ab |
| L | Live-Modus an/aus |

## Wie der Mehrspielermodus funktioniert

GitHub Pages kann nur Dateien ausliefern und hat keinen eigenen Server. Darum verbinden sich die Browser
direkt miteinander (WebRTC). Zum gegenseitigen Finden nutzt das Spiel öffentliche Nostr-Relays
über die Bibliothek [Trystero](https://github.com/dmotz/trystero). Es braucht keinen Account und keinen eigenen Server.

- Jeder Spieler schickt etwa 9-mal pro Sekunde seine Position, Pose und sein Outfit an alle anderen im Raum.
- Alle empfangenen Daten werden geprüft. Andere Spieler können keinen Code einschleusen.
- Grenzen: Jeder ist mit jedem direkt verbunden. Bis etwa 20–30 Spieler pro Raum läuft das gut.
  In seltenen Fällen (manche Firmen- oder Mobilfunknetze) klappt die direkte Verbindung nicht.

## Lokal testen

Die Datei `index.html` über einen lokalen Webserver öffnen, nicht per Doppelklick, z. B. mit `npx serve` oder einem anderen Server.
