# Persist Online Skill Planner

Inoffizieller Community-Planner für Persist Online mit 25 Skillbäumen, Perks und einer Build-Übersicht. Deutsch und Englisch sind enthalten.

## Verwendung

Das gesamte Projekt herunterladen und entpacken. `Persist-Skill-Planner.html` im Browser öffnen; die Datei und der Ordner `assets/` müssen zusammenbleiben. Es ist keine Installation erforderlich.

Skills mit einem Klick erhöhen, mit Rechtsklick oder der Minustaste reduzieren. Builds lassen sich als JSON speichern und laden. Mit der Level-Sperre wird die Planung auf die gewählte Charakterstufe begrenzt.

Seit Patch 0.7.0.8 benötigen höhere Tiers bereits vergebene Skillpunkte: aktive Skills 0/10/25, Passiva 0/10/20 und Ultimates 45. Das Baumlevel bestimmt das Punktebudget; ein Klick plant bei Bedarf die nötigen Badges automatisch ein. Für mehr als 45 Punkte wird Baumlevel 50 benötigt (sieben reguläre Badges und ein Ultimate Badge). Ways benötigen elf investierte Punkte im zugehörigen Skillzweig. Beim Zurücknehmen von Skillpunkten reduziert sich das geplante Baumlevel auf das für die übrigen Skills nötige Niveau.

## Build-Links

Beim Planen wird die URL ohne Neuladen aktualisiert. „URL kopieren“ unter den Build-Datei-Schaltflächen kopiert einen teilbaren Link. Enthalten sind Skillpunkte, Baumlevel, Perks, Charakterstufe, Level-Sperre, Rüstungsteile und Icon-Anzeige. Charakter- und Familienname werden nicht geteilt. Links sind Momentaufnahmen; für spätere Änderungen einen neuen Link kopieren. Ungültige Links ersetzen keine vorhandenen lokalen Builds. Die Daten stehen im URL-Fragment, es wird kein Speicherdienst benötigt. Offline erzeugte Links verweisen auf `https://persistplanner.com/`.

Das versionierte Linkformat verwendet stabile Baum- und Skill-IDs; die Sprache und Reihenfolge der Sprachdateien sind unabhängig davon. JSON-Dateien bleiben als zusätzliche Sicherung verfügbar.

## Entwicklung

Skill-Tooltips: Strg (englisch Ctrl) gedrückt halten, um die zum Skill passenden Statuseffekt-Erklärungen anzuzeigen. Beim Loslassen erscheint wieder der normale Tooltip. Die Zuordnung steht in `status-help.js`; Erklärungen und Bedienhinweise stehen übersetzbar in den Sprachdateien.

`data/planner-daten.json` enthält die Planungsdaten. Sprachdateien liegen in `locales/`, Grafiken in `assets/skills/`. `engine.js` enthält die Planungsregeln, `app.js` und `template.html` die Oberfläche.

Nach Änderungen mit Python 3 neu bauen und mit Node.js testen:

```sh
python build.py
node test.cjs
```

Weitere Sprachen und das Sprachformat sind in `locales/README.md` beschrieben. Hinweise zu den Grafiken stehen in `assets/skills/README.md`.

## Quellen

Grundlage: Skill Planner 1.0 von Avalon [Westwood] (NA), 05.05.2026. Skillwerte aus Spiel-Tooltips und Spielbeobachtungen vom Oktober 2026. Persist Online befindet sich in Entwicklung; Spielwerte können sich ändern. Spielgrafiken und Spielbezeichnungen gehören ihren jeweiligen Rechteinhabern.

## Spielpatch 0.7.0.0 (Planner 0.14.5)

Entfernten Rückstoß-Perk aus der Auswahl genommen; Originalgrafik unter assets/skills/unvergeben/ erhalten. Alte Build-Importe geben seine geplanten Perk-Punkte mit Hinweis frei. Veraltete Rückstoß-Statwerte entfernt; Genauigkeits-Ersatzwerte bleiben bis zur Tooltip-Prüfung offen. Waffen-Zurückstoßen ist eine eigenständige Eigenschaft. Neue Kampfregeln und Badge-Rückgabe stehen unter Quellen und Regeln. Bestätigte Skillwerte und Freischaltregeln bleiben unverändert. Kein vollständiger Schadensrechner.

## Spielpatch 0.7.0.1 (Planner 0.14.6)

Sechs Best-Weapon-DPS-Skills verwenden jetzt höchste Basis-Waffen-DPS statt verstärkter Waffen-DPS. Waffenspezifische Boni wie Rückenstich, kritischer Schaden und Waffenspecial-Schaden gelten dafür nicht. Referenz und Beschreibungen in DE/EN korrigiert; Rangstaffeln unverändert. Quelle: vom Nutzer bereitgestellte Patchnotes.

## Spielpatch 0.7.0.5 (Planner 0.14.7)

Schadenswerte, Dauer, kritische Treffer und Way-Effekte der elf betroffenen Waffenbäume folgen den bereitgestellten Patchnotes. Bei Änderungen mit reinen Spannweiten sind Zwischenränge anhand der bisherigen Rangkurve geschätzt und mit `≈` markiert.

Der Spielpatch enthält außerdem neue Funktionen in der Knotenübersicht, zusätzliche Fraktionsquests ab Rang 5, Änderungen am Safehouse-Dashboard und dessen Benachrichtigungen sowie einen Fix für einen möglichen Client-Absturz.

## Spielpatches 0.7.0.6 und 0.7.0.7 (Planner 0.14.8)

0.7.0.6 vereinheitlicht den Angriffskegel von Nahkampfwaffen auf 90°. Direkte normale Nahkampf-Skillangriffe verwenden 3,5 m Reichweite und 90°. Hurricane Blade und Berserker Spirit verwenden 180°, Bringing the Pain 360°. Curare Curse verwendet mit Nahkampfwaffen 360°. Resurrection, No One Left Behind und Suppressive Fire haben 3,5 m Reichweite. Daten, Skilltexte und Detailanzeigen sind auf Deutsch und Englisch angepasst. Die Patchnotes nennen für die Ultimate-Winkel keine neue Reichweite. Titan Turret erhält laut Bugfix den Verwundbar-Schadensbonus von 25 %.

Weitere Spieländerungen in 0.7.0.6 sind die zentralere Position von Raine Kurokawa in Deadend sowie Fehlerbehebungen für Verbindungsabbrüche beim Wegwerfen von Scrap Parts in Sektorkämpfen, Client-Abstürze, ablaufende bereits erfüllte Fraktionsquests und Spielpost mit Anhängen.

0.7.0.7 verändert Gelände und ergänzt eine Baustellenruine. NPCs bieten verfügbare Dienste auch ohne Gesprächsthema an. Voice-over-Nachrichten erhalten Untertitel. Die Serverleistung ist verbessert. Im Safehouse ist die Charakterauswahl kompakter und zeigt den gewählten Charakter zuerst, Aufgaben behalten die Gegenstandsfilter, und der Abholton ist lauter. Fehlerbehebungen betreffen die Charakterplatzierung nach Safehouse-Resets, falsche Sitzungszeitüberschreitungen, Inventarlayouts und Hänger beim Öffnen der Einstellungen während des Ladens. Dieser Patch enthält keine neuen Skillwerte.

Quelle sind die vom Nutzer bereitgestellten Patchnotes.

## Spielpatch 0.7.0.8 (Planner 0.15.0)

Neue Freischaltgrenzen nach vergebenen Punkten und verkürzte Standard-Abklingzeiten für T2/T3. Waffenpassiva haben zehn Ränge; Nachladezeit, Angriffsgeschwindigkeit und kritische Perks wurden angepasst. Berufs-Passiva, Revolver-Ultimate, flexible/robuste Rüstung, Botanik, Elektronik, Bergbau, Ausdauer und Erste Hilfe wurden aktualisiert. Erste Hilfe enthält den neuen Passivskill „Was dich nicht umbringt“ sowie den Schild-Rework von „Keiner bleibt zurück“. Angeln-Passiva haben ihre Position getauscht; ihre stabilen IDs bleiben erhalten.

Alte JSON-Dateien und Build-Links bleiben lesbar. Ränge oberhalb der neuen Maxima werden auf das neue Maximum reduziert; die übrigen Punkte bleiben erhalten. Nicht mehr erfüllte Voraussetzungen werden sichtbar markiert. Nicht veröffentlichte Zwischenränge sind als Näherungswerte (≈) gekennzeichnet. Der neue Erste-Hilfe-Passivskill verwendet vorerst das vorhandene HP-Symbol.

Zusätzlich sind Überlebensboni, medizinische Verbrauchsgegenstände, Ausrüstungsmodifikationen und Nahrungsboni in den Quellen/Exportdaten aktualisiert. Änderungen an Welt, Oberfläche, Safehouse und Fehlerbehebungen erfordern keine Planner-Mechanik: Ashwater-Erweiterung, Trainingsgelände, Karten-/Menüüberarbeitung, kürzere Gebietseinnahme und Respawns, neue Effektgrafiken sowie diverse Kampf-, Interaktions- und Darstellungsfehler.

Quelle: [Offizielle Patchnotes 0.7.0.8 vom 03.12.2026](https://www.persist.online/en/blog/pre-alpha-patchnotes-v-0-7-0-8/).

## Korrektur der Wartungs-Passiva (Planner 0.15.1)

Die neuen Effekte aus 0.7.0.8 ergänzen die bestehende Haltbarkeitsreduktion beim Ernten mit dem jeweiligen Werkzeug. Die Reduktion von 5–25 % bleibt bei allen Wartungs-Passiva erhalten; neue dauerhafte oder bedingte Boni gelten zusätzlich. In Daten, Rangtabellen und DE/EN-Texten korrigiert. Quelle: Klarstellung aus dem Spiel durch KaiLore.

## Skillbaum-Reset (Planner 0.15.2)

„Skillbaum zurücksetzen“ im Kopf des geöffneten Baums entfernt dessen Skillpunkte und setzt sein geplantes Baumlevel auf 10 zurück. Seine regulären und Ultimate-Badges werden dabei frei. Andere Bäume, Perks und Charaktereinstellungen bleiben erhalten. Lokale Speicherung, Build-Übersicht und teilbare URL werden sofort aktualisiert.

## Spielpatch 0.7.0.9 (Planner 0.16.0)

Balancewerte aus den offiziellen Patchnotes vom 04.12.2026 übernommen: Schadenswerte und Impact-Enhancer für Fernkampf-, Nahkampf- und Berufsangriffe, neue Dauern für Buffs und zugehörige Ways sowie Hammer-/Schwert-Ultimates. Hurricane Blade hat 5 m Reichweite. Gemischte Axt-/Schwert-Enhancer behalten ihre übrigen Boni. Unbekannte Zwischenränge sind weiterhin mit ≈ markiert; veröffentlichte Grund- und Randwerte werden exakt verwendet.

Aktualisierte Buffs: Suppressive Fire, Breath Control, Pinpoint Precision, Mobility Kill, Provoking Hits, Rebuild, Instinct Override, Sharpen Edge, Ruffian’s Rage, Sap Rush und Outfall. Geänderte Ways enthalten unter anderem die Berserker-Boni, Tormentor, Assassin, Beast, Stalker und Unfading. Die unveränderten Mechaniken von Crit Festival wurden klarer formuliert. Passive Freischaltungen zeigen bei gesperrten Skills den bisherigen Punktefortschritt. Urban Outcast’s Maintenance erklärt jetzt die Anzeige der Auslösebereitschaft.

0.7.0.8 erneut abgeglichen: Die offizielle Skill-Passage ist unverändert. Alle zehn Wartungs-Skills behalten ihre Haltbarkeitsboni; die sieben ergänzten Effekte bleiben zusätzlich erhalten. Fehlende normale T2-/T3-Cooldowns bei Angeln und veraltete kopierte Grundwerte/Abklingzeit-Texte bei Botanik wurden nachgetragen.

Die Quellen nennen außerdem Maschinengewehr-Streuung (+10 %) und geringere Titan-Turret-Streuung (bis 13 %). Blackout und Sixth Sense dokumentieren die korrigierten Nutzungssperren. Neue exakte Formulierungen der Schadens-Keywords wurden nicht veröffentlicht; bestehende Definitionen werden daher nicht aus dem Patchtext abgeleitet. Welt-, Karten-, Gruppen- und sonstige UI-Änderungen beeinflussen keine Planner-Werte.

Quellen: [Patchnotes 0.7.0.9](https://www.persist.online/en/blog/pre-alpha-patchnotes-v-0-7-0-9/), [Patchnotes 0.7.0.8](https://www.persist.online/en/blog/pre-alpha-patchnotes-v-0-7-0-8/).

## Darstellung geschätzter Werte

Geschätzte Werte werden als ganze Zahlen dunkelrot angezeigt. Das Näherungszeichen entfällt. Die Legende am Seitenende erklärt die Farbe auf Deutsch und Englisch. Bestätigte Nachkommastellen bleiben erhalten.

## Bestätigte Rangfolgen vom 04.12.2026

KaiLore hat alle Aufprallränge der sieben Fernkampfbäume, die zehn Nachladepassivränge und die Standard-T2-/T3-Cooldowns (80/120 s Basis) aus dem Spiel bestätigt. Werte und Exportdaten sind abgeglichen; diese Reihen sind nicht mehr als geschätzt markiert. MG „Im Visier“ verstärkt kritische Trefferchance. Sonder-Cooldowns behalten ihre eigenen Reihen.

## Bestätigte Wartungs-Skills vom 04.12.2026

Alle zehn zusätzlichen Wartungs-Effekte samt vollständigen Rangfolgen durch KaiLore bestätigt. Fischer, Botaniker und Diebe enthalten jetzt ebenfalls ihre zusätzlichen Effekte. Die Haltbarkeitsreduktion bleibt in jedem Rang erhalten. Bergarbeiter-/Mechanikerwerte sind Verringerungen um 1/2/3/5/7 %. Elektriker-Schwelle weiterhin unter 25 % maximaler HP.

## Spielpatch 0.7.0.10 (Planner 0.17.0)

Skill-Angriffe sind direkte Fähigkeitsangriffe oder Angriffe mit Beim-nächsten-Treffer-Effekt. Sie verursachen keinen kritischen Schaden; Clean Catch bleibt die Ausnahme. Todesschuss verliert seinen garantierten Kopf-Crit. Regel und Strg-Glossar ergänzt.

Point Blank Slug verwendet aktive Waffen-DPS statt Waffenschaden. MP-T3/Ultimate sowie Evasive Stance erhalten neue Werte; Ausweichen mit Evasive Stance gewährt einen Schild auf Basis fehlender HP. Berserker Spirit führt fünf getrennte Flächenangriffe mit Grund-Waffenangriffsrate aus, hat 120° Angriffswinkel, 4–8 m Reichweite und 5 s Blutung je Treffer. Furious Fanning lädt nach Ende immer nach; Storm of Steel sperrt währenddessen andere Fähigkeiten.

Fischer-Wartung trennt Heilung durch Fähigkeiten (1–5 %) und Verbrauchsgegenstände (2–10 %); Haltbarkeit bleibt erhalten. Steadfast erhält Eile bei jedem blockierten physischen Debuff. Sein ehemaliger Fugitive-Weg heißt Unshaken und entfernt dabei den neuesten mentalen Debuff. Blackout verliert Verwirrt im Basisskill, erhält 6 s Waffenschaden pro Ziel-Debuff und behält seine übrigen Enhancer-Effekte; Trickster verursacht nun Verwirrt für 5 s. Cat-Like Agility gewährt rangabhängig 2–10 s Eile. Clean-Catch-Nutzungssperren nachgetragen. Bestehende bestätigte Rangstaffeln bleiben für unveränderte Werte erhalten; neue unbekannte Zwischenränge sind mit ≈ markiert.

Weltkarten-, Gruppen-, Performance- und übrige Fehlerbehebungen verändern keine Planner-Werte. Die angekündigten weiteren Discord-Änderungen werden erst mit konkreten Angaben übernommen.

Quelle: [Offizielle Patchnotes 0.7.0.10](https://www.persist.online/en/blog/pre-alpha-patchnotes-v-0-7-0-10/).
