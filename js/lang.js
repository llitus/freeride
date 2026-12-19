// Language switch (since 1.7.38). The game is written in English; in German every visible text node,
// placeholder and title is translated on the fly. Key E toggles, the choice is stored, the first visit
// follows the browser language. Place, run and lift names stay as they are.
const DE_WORDS={
 'Break':'Pause','Snow break · 100,000 Steez fine':'Pinkelpause · 100.000 Steez Strafe',
 'M map · G mode · I gear · N settings · 0 Après-Ski · H help':'M Karte · G Modus · I Ausrüstung · N Einstellungen · 0 Après-Ski · H Hilfe',
 'Offline demo · 100,000 Steez per new name':'Offline-Demo · 100.000 Steez pro neuem Namen',
 '0 takes you to the lodge. Ride through the door with W, then walk to the bar with W. Order with F and leave with X.':'Mit 0 kommst du zur Hütte. Fahr mit W durch die Tür und geh drinnen mit W zur Theke. Mit F bestellst du, mit X gehst du raus.',
 'Mouse or WASD to look':'Maus oder WASD zum Umsehen','Swipe to look':'Wischen zum Umsehen','V camera':'V Kamera','Space fast-forward':'Leertaste spult vor','X top station':'X Bergstation','X valley station':'X Talstation','valley station':'Talstation','Hochkogelbahn → Valley':'Hochkogelbahn → Tal',
 'Get on from the open side · follow the arrows':'Steig von der offenen Seite ein · folge den Pfeilen',
 'Sign in or register':'Anmelden oder registrieren','Create account':'Konto erstellen',
 'Order not confirmed. Check your balance.':'Bestellung nicht bestätigt. Prüfe deinen Kontostand.',
 'Glide in from the open side, where the arrows are. Look around with the mouse. Hold Space to go faster.':'Fahr von der offenen Seite hinein, dort wo die Pfeile sind. Sieh dich mit der Maus um. Halte die Leertaste für eine schnellere Fahrt.',
 'Map':'Karte','Your rider name':'Dein Fahrername','Nickname':'Spitzname','Rider name':'Fahrername',
 'Pick a nickname. You always ride live with everyone else on the same mountain. They see your name, your position, your best times and your chat messages.':'Wähl einen Spitznamen. Du fährst immer live mit allen anderen auf demselben Berg. Sie sehen deinen Namen, deine Position, deine Bestzeiten und deine Chatnachrichten.',
 'Hit the slopes':'Ab auf die Piste','JUMP':'SPRUNG','BACK':'ZURÜCK','Mode':'Modus','Gear':'Ausrüstung','Boards':'Listen','Riders':'Fahrer',
 'Watch':'Zuschauen','Camera':'Kamera','Time':'Zeit','Snow':'Schnee','Sound':'Ton','Build':'Bauen','To run':'Zur Piste','Restart':'Neustart',
 'Help':'Hilfe','Altitude':'Höhe','Points':'Punkte','No best time yet':'Noch keine Bestzeit','Time of day':'Tageszeit','Build · ahead of you':'Bauen · vor dir',
 'Medium kicker':'Mittlerer Kicker','Big kicker':'Großer Kicker','Tree':'Baum','Undo last':'Letztes zurück','Done':'Fertig','Language':'Sprache',
 'Message · Enter to send · Esc to cancel':'Nachricht · Enter sendet · Esc bricht ab','Chat message':'Chatnachricht','Trail map':'Pistenplan','maps':'Karten',
 'Green':'Grün','easy':'leicht','Blue':'Blau','intermediate':'mittel','Red':'Rot','difficult':'schwer','Purple':'Lila','very difficult':'sehr schwer',
 'Black':'Schwarz','expert':'Experten','Yellow':'Gelb','ungroomed':'unpräpariert','snow park':'Snowpark','Lifts':'Lifte',
 'GREEN · EASY':'GRÜN · LEICHT','BLUE · INTERMEDIATE':'BLAU · MITTEL','RED · DIFFICULT':'ROT · SCHWER','PURPLE · VERY DIFFICULT':'LILA · SEHR SCHWER',
 'BLACK · EXPERT':'SCHWARZ · EXPERTEN','YELLOW · UNGROOMED':'GELB · UNPRÄPARIERT','PINK · SNOW PARK':'PINK · SNOWPARK','LIFTS & VILLAGE':'LIFTE & DORF',
 'Chairlift':'Sessellift','T-bar':'Schlepplift','Gondola':'Gondel','Zoom out':'Herauszoomen','Zoom in':'Hineinzoomen','List':'Liste','Back':'Zurück',
 'Go':'Los','Choose a map':'Karte wählen','Paused':'Pausiert','Press any key or tap to ride on':'Beliebige Taste oder antippen, dann geht es weiter',
 '1–9 or W A S D pick outfit':'1–9 oder W A S D wählt Outfit','F done':'F fertig','I gear':'I Ausrüstung','Drop in':'Losfahren',
 'M map':'M Karte','G mode':'G Modus','T chat':'T Chat','H help':'H Hilfe','Z riders':'Z Fahrer','Ride on':'Weiterfahren','Again':'Nochmal','All boards':'Alle Listen',
 'Ready':'Bereit','Connecting …':'Verbinde …','● Connecting …':'● Verbinde …','Connecting to the mountain …':'Verbinde mit dem Berg …','Reconnecting …':'Verbinde neu …',
 'Free ride':'Freie Fahrt','Touch controls on':'Touch-Steuerung an','Touch controls off':'Touch-Steuerung aus','Back on the run  +2 s':'Zurück auf der Piste  +2 s',
 'Not connected to the mountain yet':'Noch nicht mit dem Berg verbunden','Nobody else is on the mountain right now':'Gerade ist niemand sonst am Berg',
 'Spectating works in free ride':'Zuschauen geht nur bei freier Fahrt','X ends the race':'X beendet das Rennen','Back to you':'Zurück zu dir',
 'Building only in free ride':'Bauen nur bei freier Fahrt','Uphill view':'Blick bergauf','Side view':'Seitenansicht','Downhill view':'Blick talwärts',
 'Ride along':'Mitfahren','Chase':'Verfolger','Low':'Tief','First person':'Ich-Perspektive',
 'The admin controls weather and time of day right now':'Wetter und Tageszeit steuert gerade der Admin',
 'Bluebird day':'Strahlender Tag','Golden Hour':'Goldene Stunde','Moonlit night':'Mondnacht','Snowfall on':'Schneefall an','Snowfall off':'Schneefall aus','Snowfall':'Schneefall',
 'reload the page':'Seite neu laden','This map is coming soon':'Diese Karte kommt bald','you are here':'du bist hier','Not so fast':'Nicht so schnell','wait a moment':'kurz warten',
 'You are muted in chat':'Du bist im Chat stummgeschaltet','Not connected yet':'Noch nicht verbunden','Weather is yours again':'Das Wetter gehört wieder dir',
 'Teleported by the admin':'Vom Admin teleportiert','You can chat again':'Du kannst wieder chatten','Frozen':'Eingefroren','Thawed':'Aufgetaut',
 'The admin stopped you':'Der Admin hat dich angehalten','You can ride on':'Du kannst weiterfahren','Frozen by the admin':'Vom Admin eingefroren','Thawed again':'Wieder aufgetaut',
 'Clean landing':'Saubere Landung','Solid landing':'Solide Landung','Sketchy landing':'Wackelige Landung','Personal best':'Persönliche Bestweite','Missed the landing':'Landung verpasst',
 'WIPEOUT':'STURZ','Caught an edge':'Verkantet','Hit an obstacle':'Hindernis erwischt','Hit the tunnel wall':'Tunnelwand erwischt','Landed too hard':'Zu hart gelandet',
 'Over-rotated':'Überdreht','Flip not finished':'Flip nicht zu Ende','Held the grab too long':'Grab zu lange gehalten','Caught!':'Erwischt!',
 'Ride in straight':'Gerade anfahren','release Space at the lip':'Leertaste an der Kante loslassen','Races only on ski or snowboard':'Rennen nur mit Ski oder Snowboard',
 'Gate missed  +3 s':'Tor verpasst  +3 s','Snowmobile':'Schneemobil','On foot':'Zu Fuß','no times on foot':'zu Fuß gibt es keine Zeiten','W walk':'W gehen','Shift run':'Umschalt rennen','Space jump':'Leertaste springen','Walk':'Gehen','Run':'Rennen','Step back':'Rückwärts','Turn':'Drehen','Jump':'Springen',
 'Pick it under Gear (I). Lifts and the Gipfelstube work on foot too.':'Wähl es unter Ausrüstung (I). Lifte und die Gipfelstube gehen auch zu Fuß.','Race cancelled':'Rennen abgebrochen','Timing cancelled':'Zeitmessung abgebrochen',
 'no times on the snowmobile':'mit dem Schneemobil gibt es keine Zeiten','Removed':'Entfernt','Stand on the snow to build':'Zum Bauen im Schnee stehen',
 'Riding':'Fahren','Push · start':'Anschieben · Start','Brake':'Bremsen','Steer':'Lenken','Hold to charge, release to jump':'Halten zum Aufladen, loslassen zum Springen',
 'Back to the run':'Zurück zur Piste','In the air':'In der Luft','Spin':'Drehen','Front · back flip':'Front- · Backflip',
 'Grabs work with every spin and flip. Let go before landing.':'Grabs gehen bei jedem Spin und Flip. Vor der Landung loslassen.','Menus':'Menüs',
 'Map · runs, lifts, maps':'Karte · Pisten, Lifte, Karten','Game mode':'Spielmodus','Change outfit':'Outfit wechseln','Leaderboards':'Bestenlisten',
 'Build · 1–5 · Z undo':'Bauen · 1–5 · Z zurück','Volume':'Lautstärke','Live & view':'Live & Ansicht','Riders · 1–9 teleport':'Fahrer · 1–9 teleportieren',
 'Spectate · Y next':'Zuschauen · Y weiter','Touch controls on/off':'Touch-Steuerung an/aus','This help':'Diese Hilfe','English · Deutsch':'English · Deutsch',
 'Ride into the bottom station. Space fast-forwards the ride.':'In die Talstation fahren. Leertaste spult die Fahrt vor.','Races':'Rennen',
 'Ride through a start gate, or pick a run with M and a mode with G. The finish shows the world leaderboard.':'Durch ein Starttor fahren oder mit M eine Piste und mit G einen Modus wählen. Im Ziel erscheint die Weltrangliste.',
 'A D for boardslides, Space to pop off.':'A D für Boardslides, Leertaste zum Abspringen.',
 'Every trick earns Steez, double under a lift. Steez and records are saved.':'Jeder Trick bringt Steez, unter einem Lift doppelt. Steez und Rekorde werden gespeichert.',
 'close':'schließen','Runs':'Pisten','Downhill':'Abfahrt','Trick session':'Trick-Session','Avalanche escape':'Lawinenflucht','Free ride · gate time':'Freie Fahrt · Torzeit',
 'Race for the best time. Yellow gates give an extra boost.':'Fahr auf Bestzeit. Gelbe Tore geben extra Schub.',
 'Alternate between red and blue gates. Every missed gate costs 3 penalty seconds.':'Abwechselnd durch rote und blaue Tore. Jedes verpasste Tor kostet 3 Strafsekunden.',
 'Score points with jumps, grabs and rails all the way to the finish. Clean landings keep the combo.':'Sammle Punkte mit Sprüngen, Grabs und Rails bis ins Ziel. Saubere Landungen halten die Combo.',
 'Stay ahead of the snow cloud! Yellow gates give a boost. At 0 m lead it is over.':'Bleib vor der Schneewolke! Gelbe Tore geben Schub. Bei 0 m Vorsprung ist Schluss.',
 'M opens the map. Ride through a start gate for timing or explore the mountain your own way.':'M öffnet die Karte. Fahr durch ein Starttor für die Zeitmessung oder erkunde den Berg auf deine Art.',
 'Lifts and free spots start in free ride.':'Lifte und freie Plätze starten in freier Fahrt.','Start here':'Hier starten','Take lift':'Lift nehmen','Free spot':'Freier Platz',
 'CLOSED':'GESCHLOSSEN','New map':'Neue Karte','In the works':'In Arbeit','Coming soon':'Bald verfügbar','Alpine valley with village, park and glacier':'Alpental mit Dorf, Park und Gletscher',
 'km of runs':'km Pisten','Peak':'Gipfel','Active':'Aktiv','Loading three.js':'Lade three.js','Raising mountains':'Berge auftürmen','Planting forests':'Wälder pflanzen',
 'Spreading snow':'Schnee verteilen','Grooming runs':'Pisten präparieren','Placing jumps and rails':'Sprünge und Rails aufstellen','Building lifts and village':'Lifte und Dorf bauen',
 'Drawing the trail map':'Pistenplan zeichnen','Alone on the mountain':'Allein am Berg','Rider found, but not on the server':'Fahrer gefunden, aber nicht auf dem Server',
 'Server unreachable':'Server nicht erreichbar','direct only':'nur direkt','Server unreachable, network blocked':'Server nicht erreichbar, Netz blockiert',
 'Multiplayer library not reachable':'Multiplayer-Bibliothek nicht erreichbar',
 'You are alone on the mountain right now. Everyone who opens the game lands here automatically.':'Du bist gerade allein am Berg. Wer das Spiel öffnet, landet automatisch hier.',
 'You are banned':'Du bist gesperrt','Kicked off the mountain by the admin':'Vom Admin vom Berg geworfen',
 'This name is not allowed. Please pick another one.':'Dieser Name ist nicht erlaubt. Bitte wähl einen anderen.',
 'Use 1–16 characters: letters, numbers, _ and -.':'1–16 Zeichen: Buchstaben, Zahlen, _ und -.','Muted':'Stumm','Live rider removed':'Live-Fahrer entfernt',
 'Worldwide':'Weltweit','Steez · all riders':'Steez · alle Fahrer','Steez collected from all tricks':'Steez aus allen Tricks',
 'Longest jump off the K 120 hill':'Weitester Sprung von der K-120-Schanze','You':'Du','New record!':'Neuer Rekord!','Adlerschanze · distance':'Adlerschanze · Weite',
 'Lead':'Vorsprung','Trick points':'Trickpunkte','Record':'Rekord','Close call!':'Knapp!','Just missed the tree':'Baum knapp verpasst','the finish':'das Ziel',
 'Sport':'Sport','Base color':'Grundfarbe','Accent':'Akzent','Pick the base color. It stays when you change outfits.':'Wähl die Grundfarbe. Sie bleibt beim Outfitwechsel.',
 'The accent color shows on the base and the tips.':'Die Akzentfarbe zeigt sich auf dem Belag und den Spitzen.',
 'The graphic is visible from both camera views.':'Die Grafik ist aus beiden Kameraperspektiven sichtbar.',
 'Your outfit. A D or 1–9 to switch, O shows all outfits large.':'Dein Outfit. A D oder 1–9 wechselt, O zeigt alle Outfits groß.','A D change':'A D wechseln',
 'Apply':'Übernehmen','None':'Keins','Solid':'Uni','Racing stripe':'Rennstreifen','Color block':'Farbblock','Checker':'Karo','Zigzag':'Zickzack','Wave':'Welle',
 'Lightning':'Blitz','Diamond':'Raute','Star':'Stern','Crown':'Krone','Compass':'Kompass','Bolt':'Blitz','W S page':'W S Seite','W S run':'W S Piste','I J K L free':'I J K L frei',
 'Overview':'Übersicht','Open terrain':'Freies Gelände','Village':'Dorf','off-piste':'abseits der Piste','Ice tunnel':'Eistunnel','Rock tunnel':'Felstunnel',
 'Suspension bridge':'Hängebrücke','1–9 teleport to a rider':'1–9 zu einem Fahrer teleportieren','Y spectate':'Y zuschauen','Y next':'Y weiter','X back to you':'X zurück zu dir',
 'Spectating':'Zuschauen','NOW!':'JETZT!','↶ Turn around':'↶ Umdrehen','↷ Turn around':'↷ Umdrehen','▲ Straight on':'▲ Geradeaus','◀ Left':'◀ Links','Right ▶':'Rechts ▶',
 'Big Air':'Big Air','10 m mega kicker, second in line':'10-m-Mega-Kicker, zweiter in der Reihe','Big east descent in wide turns':'Große Ostabfahrt in weiten Schwüngen',
 'mogul fields and steep berms':'Buckelfelder und steile Steilkurven','rock islands and cliff drops':'Felsinseln und Klippensprünge','steep couloir with three rock steps':'steiles Couloir mit drei Felsstufen',
 'steep face and long rollers':'Steilhang und lange Wellen','East flank':'Ostflanke','powder and drops':'Pulver und Drops','Forest slalom':'Waldslalom','staggered bumps':'versetzte Buckel',
 'Forest switchbacks on the sunny slope':'Waldkehren am Sonnenhang','Forest':'Wald','narrow gaps and tree islands':'enge Lücken und Bauminseln','Four ice tunnels on the east ridge':'Vier Eistunnel am Ostgrat',
 'From the east peak across to the Kogeltal':'Vom Ostgipfel hinüber ins Kogeltal','Halfpipe':'Halfpipe','round walls up to vertical':'runde Wände bis senkrecht',
 'High trail from the Gamskar to the Weißgrat':'Höhenweg vom Gamskar zum Weißgrat','Jump lines on the west slope':'Sprunglinien am Westhang','release Space at the lip':'Leertaste an der Kante loslassen',
 'lights on':'Flutlicht an','Link from the Adlerklamm into the basin':'Verbindung von der Adlerklamm ins Becken','Long west traverse from the Kesselgrat':'Lange Westquerung vom Kesselgrat',
 'Narrow forest lane at the Kogelkopf':'Schmale Waldschneise am Kogelkopf','Narrow turns through the south slope':'Enge Kurven durch den Südhang','North ridge':'Nordgrat','rocky spine and moguls':'Felsrücken und Buckel',
 'Open steep face with rollers':'Offener Steilhang mit Wellen','Powder in the west cirque':'Pulver im Westkar','Rock gully':'Felsrinne','double drop in the north-west':'Doppeldrop im Nordwesten',
 'Ski cross':'Skicross','double rollers and steep berms':'doppelte Wellen und steile Steilkurven','Slopestyle':'Slopestyle','boxes, rails and two jump lines':'Boxen, Rails und zwei Sprunglinien',
 'Speed':'Tempo','long straight run over rollers':'lange Gerade über Wellen','Steep couloir off the glacier crest':'Steiles Couloir vom Gletscherkamm','Steep face':'Steilhang',
 'staggered kickers and moguls':'versetzte Kicker und Buckel','Steep gully below the Gamsspitze':'Steile Rinne unter der Gamsspitze','Steep gully':'Steile Rinne','double edge':'doppelte Kante',
 'Straight fall line off the Hochkogel':'Direkte Falllinie vom Hochkogel','Tight north-east traverse':'Enge Nordostquerung','short turns':'kurze Schwünge',
 'Valley run from the Gamskar to the Kesselbahn':'Talabfahrt vom Gamskar zur Kesselbahn','Valley trail back to the Ostbahn':'Talweg zurück zur Ostbahn','Valley trail to Sonnleiten':'Talweg nach Sonnleiten',
 'Wide arcs below the Weißgrat':'Weite Bögen unter dem Weißgrat','Wide carving line':'Breite Carvinglinie','rollers and jump gates':'Wellen und Sprungtore','Wide sunny slope down to the Ostbahn':'Breiter Sonnenhang hinunter zur Ostbahn',
 'Ski with two edges, snowboard with a sideways stance, a snowmobile at 100 km/h, or on foot: W walk, Shift run, Space jump. Races only on ski or snowboard.':'Ski mit zwei Kanten, Snowboard quer stehend, Schneemobil mit 100 km/h oder zu Fuß: W gehen, Umschalt rennen, Leertaste springen. Rennen nur mit Ski oder Snowboard.',
 'W S select':'W S wählen','F Apply':'F übernehmen','I back':'I zurück','1–5 pick':'1–5 wählen','G back':'G zurück',
 'Charcoal':'Anthrazit','Cherry':'Kirsche','Lagoon':'Lagune','Lemon':'Zitrone','Lilac':'Flieder','Lime':'Limette','Midnight':'Mitternacht','Sand':'Sand','Tangerine':'Mandarine','Violet':'Violett','Ice Blue':'Eisblau',
 'Password (optional)':'Passwort (optional)','Password':'Passwort','Logged in ✓':'Angemeldet ✓','on this device ·':'auf diesem Gerät ·','F2 log out':'F2 abmelden',
 'With a password your Steez, outfits and best times sync to every device. A new name with a password creates an account.':'Mit Passwort landen Steez, Outfits und Bestzeiten auf all deinen Geräten. Ein neuer Name mit Passwort legt einen Account an.',
 'Add a password':'Passwort hinzufügen','Save password':'Passwort speichern','New password':'Neues Passwort','Repeat the password':'Passwort wiederholen','Back to the game · Esc':'Zurück zum Spiel · Esc',
 'Everything stays exactly as it is: Steez, outfits, gear, best times and records. From now on this name only opens with your password, on every device.':'Alles bleibt genau, wie es ist: Steez, Outfits, Ausrüstung, Bestzeiten und Rekorde. Ab jetzt öffnet sich dieser Name nur noch mit deinem Passwort, auf jedem Gerät.',
 'The two passwords are different.':'Die beiden Passwörter sind verschieden.','Saving …':'Speichere …','Password saved · everything is kept':'Passwort gespeichert · alles ist noch da','Accounts need a connection':'Accounts brauchen eine Verbindung','P add a password':'P Passwort hinzufügen',
 'This name already belongs to an account with another password.':'Dieser Name gehört schon zu einem Account mit einem anderen Passwort.','Account server unreachable. Your progress is safe on this device, try again later.':'Account-Server nicht erreichbar. Dein Fortschritt ist auf diesem Gerät sicher, versuch es später nochmal.',
 'Progress only on this device · add a password in the settings (N)':'Fortschritt nur auf diesem Gerät · Passwort in den Einstellungen (N) hinzufügen',
 'Settings':'Einstellungen','Graphics':'Grafik','Low':'Niedrig','Medium':'Mittel','High':'Hoch','Ultra':'Ultra','Auto':'Auto','What\'s new':'Neuigkeiten','Shows the latest update again.':'Zeigt das letzte Update noch einmal.',
 'Straight picture without effects, for slow devices.':'Einfaches Bild ohne Effekte, für langsame Geräte.','Glow, valley haze and richer colours.':'Leuchten, Dunst im Tal und kräftigere Farben.','Adds shade in corners, sun rays and shadows far away.':'Dazu Schatten in Ecken, Sonnenstrahlen und Schatten in der Ferne.','Finest shadows and shade, for strong graphics cards.':'Feinste Schatten, für starke Grafikkarten.',
 'Straight picture without effects, for slow devices. Auto picks what your device can do.':'Einfaches Bild ohne Effekte. Auto wählt, was dein Gerät schafft.','Glow, valley haze and richer colours. Auto picks what your device can do.':'Leuchten, Dunst im Tal und kräftigere Farben. Auto wählt, was dein Gerät schafft.','Adds shade in corners, sun rays and shadows far away. Auto picks what your device can do.':'Schatten in Ecken, Sonnenstrahlen und Schatten in der Ferne. Auto wählt, was dein Gerät schafft.','This device only supports Low':'Dieses Gerät kann nur Niedrig',
 // Sky and weather (1.8.13)
 'Weather':'Wetter','Clear':'Klar','Snowstorm':'Schneesturm','Valley fog':'Talnebel','Sunset':'Sonnenuntergang','Open sky with drifting clouds.':'Freier Himmel mit ziehenden Wolken.','Wind drives the snow across the slopes and you barely see the next marker.':'Wind treibt den Schnee über die Hänge, du siehst kaum die nächste Markierung.','A sea of fog fills the valley, the peaks stand in the sun.':'Ein Nebelmeer füllt das Tal, die Gipfel ragen heraus.','Day, golden hour, sunset or a night under the moon.':'Tag, goldene Stunde, Sonnenuntergang oder Mondnacht.','Sky and weather':'Himmel und Wetter','Clouds drift across the sky, lit by the sun':'Wolken ziehen über den Himmel und leuchten in der Sonne','New time of day: sunset. Nights have a real moon and the Milky Way':'Neue Tageszeit: Sonnenuntergang. Nachts gibt es einen echten Mond und die Milchstraße','New weather: snowstorm with gusts and drifting snow':'Neues Wetter: Schneesturm mit Böen und Schneeverwehungen','New weather: a sea of fog in the valley. Choose it in Settings (N)':'Neues Wetter: Nebelmeer im Tal. Auswählen in den Einstellungen (N)','Sky and weather: snowstorm, valley fog, sunset':'Himmel und Wetter: Schneesturm, Talnebel, Sonnenuntergang',
 // Update log (js/news.js)
 'Village and Christmas market':'Dorf und Weihnachtsmarkt','The village has moved together: houses line up along the streets, no more lonely ones in the snow':'Das Dorf ist zusammengerückt: Häuser stehen an den Straßen aufgereiht, keine einsamen mehr im Schnee','Every house stands on level ground, and all stairs reach down to the snow':'Jedes Haus steht auf ebenem Boden, und alle Treppen reichen bis in den Schnee','Market stalls with proper gable roofs, real goods on the counter and glass baubles':'Marktstände mit richtigen Giebeldächern, echter Ware auf der Theke und Glaskugeln','Round baubles and candles on the branches of the Christmas tree, firewood stacked on the ground':'Runde Kugeln und Kerzen an den Zweigen des Christbaums, Brennholz liegt auf dem Boden gestapelt','The village: closer together, with a rebuilt Christmas market':'Das Dorf: enger zusammen, mit neu gebautem Weihnachtsmarkt',
 'Natural terrain':'Natürliches Gelände','No more steps and straight edges where the map was extended: the land now flows together':'Keine Stufen und geraden Kanten mehr, wo die Karte erweitert wurde: Das Gelände geht jetzt fließend ineinander über','The three rock towers at the Nordbogen are real peaks now, with ridges and snowfields':'Die drei Felstürme am Nordbogen sind jetzt echte Gipfel mit Graten und Schneefeldern','Fewer bumps on the runs: long swells that follow the slope, far enough apart to ride them well':'Weniger Hügel auf den Pisten: lange Wellen, die dem Hang folgen, mit genug Abstand zum Fahren','Mogul fields leave a smooth lane, powder runs have wind drifts instead of round bumps':'Buckelfelder lassen eine glatte Spur frei, Tiefschneehänge haben Windwehen statt runder Hügel','Natural terrain: smooth joints, real peaks and calmer runs':'Natürliches Gelände: weiche Übergänge, echte Gipfel und ruhigere Pisten',
 'Deep snow':'Tiefschnee','Deep snow gives way: you sink in, float up with speed and bounce from turn to turn':'Tiefschnee gibt nach: Du sinkst ein, schwimmst mit Tempo auf und federst von Kurve zu Kurve','Skis always leave two separate tracks, deep trenches in powder':'Ski ziehen immer zwei getrennte Spuren, im Pulver tiefe Gräben','No more tracks on bare rock. Steel edges grate over the stone':'Keine Spuren mehr auf blankem Fels. Dort kratzen die Stahlkanten über den Stein','Skis, boards and boots stand on the village streets instead of sinking in':'Ski, Boards und Schuhe stehen auf den Dorfstraßen und sinken nicht mehr ein','Real deep snow: you sink in, float and leave clean tracks':'Echter Tiefschnee: einsinken, aufschwimmen und saubere Spuren',
 'New tunnels':'Neue Tunnel','The four Kristallpass tunnels are rebuilt inside: concrete, lights, panels and a look of their own':'Die vier Tunnel am Kristallpass sind innen neu: Beton, Lichter, Wandpaneele und jeder mit eigenem Look','Backlit advertising boxes with new artwork':'Beleuchtete Werbetafeln mit neuen Motiven','The Ostbahn no longer runs through a tunnel':'Die Ostbahn fährt nicht mehr durch einen Tunnel','You glide along tunnel walls and no longer get stuck':'An Tunnelwänden gleitest du entlang und bleibst nicht mehr stecken','New tunnels on the Kristallpass, and nobody gets stuck any more':'Neue Tunnel am Kristallpass, und niemand bleibt mehr stecken',
 'Stance, walking and lifts':'Haltung, Gehen und Lifte','First person on the snowboard now shows the real sideways stance':'Die Ich-Perspektive auf dem Snowboard zeigt jetzt die echte seitliche Haltung','New walking and running movement. K takes your skis off and puts them back on':'Neue Bewegung beim Gehen und Rennen. K schnallt die Ski ab und wieder an','Space on a lift speeds up every lift together':'Die Leertaste im Lift macht alle Lifte gemeinsam schneller','Tracks under the T-bars, and J skips the song in the Gipfelstube again':'Spuren unter den Schleppliften, und J überspringt in der Gipfelstube wieder das Lied','Stance, walking and lifts: K takes your skis off':'Haltung, Gehen und Lifte: K schnallt die Ski ab','Skis off · skis on':'Ski ab · Ski an','Also under Gear (I). Lifts and the Gipfelstube work on foot too.':'Auch unter Ausrüstung (I). Lifte und die Gipfelstube gehen auch zu Fuß.','Slow down first':'Erst langsamer werden','K takes your skis off':'K schnallt die Ski ab','K takes your board off':'K schnallt das Board ab','K gets you off the snowmobile':'K lässt dich vom Schneemobil absteigen',
 'Tunnels, gates and park':'Tunnel, Tore und Park','Ice tunnels of real glacier ice, with glowing cracks and icicles':'Eistunnel aus echtem Gletschereis, mit leuchtenden Rissen und Eiszapfen','Rock tunnel carved from granite, with stone portals and warm lamps':'Felstunnel aus Granit, mit Steinportalen und warmen Lampen','New start and finish gates, blue lines and flags on the jumps':'Neue Start- und Zieltore, blaue Linien und Fahnen an den Schanzen','Suspension bridge with weathered planks, rope nets and snow':'Hängebrücke mit verwitterten Brettern, Seilnetzen und Schnee','Tunnels, gates and park: glacier ice, granite and new start gates':'Tunnel, Tore und Park: Gletschereis, Granit und neue Starttore',
 'Rider and gear':'Fahrer und Ausrüstung','New helmet, mirrored goggles, gloves, boots and backpack':'Neuer Helm, verspiegelte Brille, Handschuhe, Schuhe und Rucksack','Skis and snowboard with real bindings, steel edges and lettering':'Ski und Snowboard mit echten Bindungen, Stahlkanten und Schriftzug','New snowmobile with a flowing hood, spoked wheels and shiny paint':'Neues Schneemobil mit geschwungener Haube, Speichenrädern und glänzendem Lack','Paint and goggles mirror sky, mountains and snow':'In Lack und Brille spiegeln sich Himmel, Berge und Schnee','Rider and gear: new helmet, skis and snowmobile with shiny paint':'Fahrer und Ausrüstung: neuer Helm, neue Ski und neues Schneemobil mit glänzendem Lack',
 'Village and lifts':'Dorf und Lifte','New chalets with balconies, shutters, icicles and thick snow on the roofs':'Neue Chalets mit Balkonen, Fensterläden, Eiszapfen und dickem Schnee auf den Dächern','Windows with curtains, warm rooms and lamps that light up the snow at night':'Fenster mit Vorhängen, warme Zimmer und Lampen, die nachts den Schnee beleuchten','Hotel, church, ski rental and Christmas market rebuilt':'Hotel, Kirche, Skiverleih und Weihnachtsmarkt neu gebaut','Brighter lift stations with trail maps, ski racks and benches':'Hellere Liftstationen mit Pistentafeln, Skiständern und Bänken','Village and lifts: new chalets, warm windows, brighter stations':'Dorf und Lifte: neue Chalets, warme Fenster, hellere Stationen',
 'Forest in the wind':'Wald im Wind','Trees sway in the wind, gusts roll through the woods':'Bäume wiegen sich im Wind, Böen rollen durch den Wald','Thicker groves with young firs between the big trees':'Dichtere Waldstücke mit Jungtannen zwischen den großen Bäumen','Brush past a tree and snow falls off its branches':'Streifst du einen Baum, fällt Schnee von den Ästen','Trees no longer hide your rider':'Bäume verdecken deinen Fahrer nicht mehr','Forest in the wind: swaying trees, thicker groves':'Wald im Wind: bewegte Bäume, dichtere Waldstücke',
 'Tracks and powder':'Spuren und Pulver','Ski tracks are cut deep into the snow, with real shadows inside':'Skispuren schneiden tief in den Schnee, mit echten Schatten darin','Powder flies up in turns, when braking and on landing':'Pulverschnee wirbelt in Kurven, beim Bremsen und bei der Landung auf','Flying snow glows in the sun and turns blue in the shade':'Aufgewirbelter Schnee leuchtet in der Sonne und wird im Schatten blau','Friends close by leave a trail of powder too':'Auch Freunde in der Nähe ziehen eine Pulverfahne hinter sich her','Tracks and powder: deep ski tracks, flying snow':'Spuren und Pulver: tiefe Skispuren, aufgewirbelter Schnee',
 'Snow and rock':'Schnee und Fels','Real rock faces with ledges, cracks and gullies full of snow':'Echte Felswände mit Bändern, Rissen und Schneerinnen','Deep corduroy on every groomed run':'Tiefe Rillen auf jeder präparierten Piste','Wind-packed powder off the runs':'Vom Wind gepresster Tiefschnee neben den Pisten','Boulders with snow on their ledges':'Felsblöcke mit Schnee auf den Absätzen','Snow and rock: real rock faces, deep corduroy':'Schnee und Fels: echte Felswände, tiefe Pistenrillen',
 'Light and picture':'Licht und Bild','Sun rays, glow and haze in the valley':'Sonnenstrahlen, Leuchten und Dunst im Tal','Mountains, trees and houses cast long shadows':'Berge, Bäume und Häuser werfen lange Schatten','Snow keeps its detail in bright sun, cleaner tree edges':'Schnee behält in der Sonne seine Struktur, sauberere Baumkanten','New in Settings (N): graphics from Low to Ultra':'Neu in den Einstellungen (N): Grafik von Niedrig bis Ultra','Light and picture: sun rays, glow, long shadows':'Licht und Bild: Sonnenstrahlen, Leuchten, lange Schatten','Touch controls':'Touch-Steuerung','Camera distance':'Kameraabstand','Muted':'Stumm','On':'An','Off':'Aus','Open':'Öffnen','Change':'Ändern','Add':'Hinzufügen','W S select':'W S wählen','A D change':'A D ändern','F open':'F öffnen','N close':'N schließen',
 'How far the camera stays behind your rider. 100 % is the standard.':'Wie weit die Kamera hinter dir bleibt. 100 % ist der Standard.','You are in first person. Here it makes the field of view wider or narrower.':'Du bist in der Ich-Perspektive. Hier wird das Sichtfeld breiter oder schmaler.',
 'Panorama keeps its own distance. Press V after closing to switch the camera.':'Das Panorama hat seinen eigenen Abstand. Mit V wechselst du nach dem Schließen die Kamera.','Wind, skis, engine and the music in the Gipfelstube.':'Wind, Ski, Motor und die Musik in der Gipfelstube.',
 'Flakes fall from the sky and the light turns grey.':'Flocken fallen vom Himmel und das Licht wird grau.','Names of places, runs and lifts stay German.':'Orts-, Pisten- und Liftnamen bleiben gleich.',
 'Joystick and buttons on the screen.':'Joystick und Tasten auf dem Bildschirm.','Put kickers, boxes, rails and trees in front of you.':'Stell Kicker, Boxen, Rails und Bäume vor dich hin.','Set a new password for your account. Your progress stays.':'Setze ein neues Passwort für deinen Account. Dein Fortschritt bleibt.',
 'Protect your name and take your progress to every device.':'Schütze deinen Namen und nimm deinen Fortschritt auf jedes Gerät mit.','This works out on the slopes':'Das geht nur draußen auf der Piste','Phones and tablets always use touch':'Handys und Tablets nutzen immer die Touch-Steuerung',
 'Camera distance, volume, weather, time of day, language, touch controls, building and your password.':'Kameraabstand, Lautstärke, Wetter, Tageszeit, Sprache, Touch-Steuerung, Bauen und dein Passwort.',
 'Set a new password':'Neues Passwort festlegen','New password saved':'Neues Passwort gespeichert','Your progress stays as it is. Other devices have to sign in again with the new password.':'Dein Fortschritt bleibt, wie er ist. Andere Geräte müssen sich mit dem neuen Passwort neu anmelden.',
 'Session expired. Reload the game and sign in again.':'Sitzung abgelaufen. Lade das Spiel neu und melde dich wieder an.','Account server unreachable. Your old password still works, try again later.':'Account-Server nicht erreichbar. Dein altes Passwort gilt weiter, versuch es später noch einmal.',
 'Planting forests':'Wälder pflanzen',
 'Logged out on this device.':'Auf diesem Gerät abgemeldet.','The password needs at least 6 characters.':'Das Passwort braucht mindestens 6 Zeichen.','Checking …':'Prüfe …',
 'Loading your account …':'Lade deinen Account …','Session expired. Enter your password.':'Sitzung abgelaufen. Gib dein Passwort ein.','Wrong password.':'Falsches Passwort.',
 'Too many tries. Wait a few minutes.':'Zu viele Versuche. Warte ein paar Minuten.','This name was just taken.':'Dieser Name wurde gerade vergeben.',
 'Account server unreachable. Clear the password to ride as a guest.':'Account-Server nicht erreichbar. Lösch das Passwort, um als Gast zu fahren.',
 'Something went wrong. Try again.':'Etwas ist schiefgelaufen. Versuch es nochmal.','Account created':'Account angelegt','progress syncs to every device':'Fortschritt läuft auf allen Geräten mit',
 'synced':'abgeglichen','Account session expired':'Account-Sitzung abgelaufen','log in again':'neu anmelden',
 'X back to the last line (+2 s)':'X zurück zur letzten Linie (+2 s)','Space':'Leertaste','Trail map ·':'Pistenplan ·','Admin controls':'Admin-Steuerung'
};
const DE_RULES=[
 [/^Altitude (.+ m)$/,'Höhe $1'],
 [/^Watching (.+)$/,'Du schaust $1 zu'],[/^Beamed to (.+)$/,'Zu $1 gebeamt'],[/^New version (.+)$/,'Neue Version $1'],[/^Best time on (.+)!$/,'Bestzeit auf $1!'],
 [/^best (.+)$/,'Bestzeit $1'],[/^Best (.+ m)$/,'Bestweite $1'],[/^Gate (\d+)  ✓$/,'Tor $1  ✓'],[/^(.+) placed$/,(m,a)=>trS(a)+' platziert'],
 [/^unlocks at (.+) Steez$/,'frei ab $1 Steez'],[/^(.+) joined the mountain$/,'$1 ist jetzt am Berg'],[/^(.+) left the mountain$/,'$1 hat den Berg verlassen'],
 [/^(.+) is now called (.+)$/,'$1 heißt jetzt $2'],[/^(.+) km\/h top speed$/,'$1 km/h Spitze'],[/^(.+) m lead$/,'$1 m Vorsprung'],[/^(.+) s penalty$/,'$1 s Strafe'],
[/^No account “(.+)” yet\. Press Enter again to create it\.$/,'Noch kein Account „$1“. Drück nochmal Enter, um ihn anzulegen.'],[/^“(.+)” belongs to an account\. Enter its password\.$/,'„$1“ gehört zu einem Account. Gib sein Passwort ein.'],[/^Logged in as (.+)$/,'Angemeldet als $1'],[/^This device has (.+) Steez for this name\. Enter a password to protect it, nothing gets lost\.$/,'Auf diesem Gerät liegen $1 Steez für diesen Namen. Gib ein Passwort ein, um sie zu schützen, es geht nichts verloren.'],[/^Your account (.+) already has a password$/,'Dein Account $1 hat schon ein Passwort'],[/^‹　(.+)　›$/,(m,a)=>'‹　'+trS(a)+'　›'],[/^Left the (.+)$/,'$1 verlassen'],[/^(.+) \((\w)\)$/,(m,a,k)=>trS(a)+' ('+k+')'],[/^Announcement: (.+)$/,'Ansage: $1'],[/^Version (.+)$/,'Version $1']
];
let LANG=store.get('fs3d_lang','')||(/^de/i.test(navigator.language||'')?'de':'en');
function trS(s){
 if(LANG!=='de'||!s)return s;
 const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),core=m[2];if(!core)return s;
 let t=DE_WORDS[core];
 if(t===undefined)for(const [re,to] of DE_RULES)if(re.test(core)){t=core.replace(re,to);break}
 if(t===undefined&&/\s·\s/.test(core)){const parts=core.split(/(\s+·\s+)/);const out=parts.map((p,i)=>i%2?p:(DE_WORDS[p]??trRule(p)));if(out.some((p,i)=>p!==parts[i]))t=out.join('')}
 return t===undefined?s:m[1]+t+m[3]
}
function trRule(p){for(const [re,to] of DE_RULES)if(re.test(p))return p.replace(re,to);return p}
// Every translated node remembers its English text, so switching back restores it exactly.
const langOrig=new WeakMap(),LANG_ATTRS=['placeholder','title','aria-label'];
function langNode(n){
 if(n.nodeType===3){
  const v=n.nodeValue,o=langOrig.get(n);
  const en=o&&o.de===v?o.en:v,want=LANG==='de'?trS(en):en;
  if(want!==v){n.nodeValue=want}
  if(LANG==='de'&&want!==en)langOrig.set(n,{en,de:want});else langOrig.delete(n);return
 }
 if(n.nodeType!==1||n.tagName==='SCRIPT'||n.tagName==='STYLE')return;
 for(const a of LANG_ATTRS){const v=n.getAttribute(a);if(v==null)continue;const k='data-en-'+a,en=n.hasAttribute(k)&&n.getAttribute('data-de-'+a)===v?n.getAttribute(k):v,want=LANG==='de'?trS(en):en;
  if(want!==v)n.setAttribute(a,want);if(want!==en){n.setAttribute(k,en);n.setAttribute('data-de-'+a,want)}}
 for(let c=n.firstChild;c;c=c.nextSibling)langNode(c)
}
const langObs=new MutationObserver(list=>{for(const r of list){if(r.type==='characterData')langNode(r.target);else if(r.type==='attributes')langNode(r.target);else r.addedNodes.forEach(langNode)}});
function langWatch(){langObs.disconnect();if(LANG==='de')langObs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:LANG_ATTRS})}
function setLang(l,quiet){
 LANG=l==='de'?'de':'en';store.set('fs3d_lang',LANG);document.documentElement.lang=LANG;
 langObs.disconnect();langNode(document.body);langWatch();
 if(typeof liveLabel==='function')liveLabel();
 if(!quiet&&typeof toast==='function')toast(LANG==='de'?'Sprache: Deutsch':'Language: English')
}
document.documentElement.lang=LANG;if(LANG==='de'){langNode(document.body);langWatch()}
