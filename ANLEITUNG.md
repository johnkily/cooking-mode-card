# Kochmodus – ein Schritt nach dem anderen

*[English version](README.md)*

Die Karte zeigt ein Rezept aus einer To-do-Liste groß auf dem Handy oder Tablet, immer nur einen Schritt. Steht im Schritt eine Zeit, gibt es dafür gleich einen Knopf für den Timer. Das Display bleibt an, solange du kochst.

![Kochmodus auf dem Tablet](images/tablet_de.png)

<p align="center"><img src="images/karte.png" alt="Karte im Dashboard mit dem Gericht von heute" width="32%"> <img src="images/start.png" alt="Zutaten zum Abhaken" width="32%"> <img src="images/schritt.png" alt="Schritt mit zwei laufenden Timern" width="32%"></p>

> **🧪 Tester gesucht:** Die Karte ist noch ganz neu, und ausprobiert habe ich sie bisher nur auf meinem eigenen Android-Handy. Koch gerne mal ein Gericht damit und [schreib mir, wie es lief](https://github.com/johnkily/cooking-mode-card/issues/new?title=Testbericht%3A%20&body=Ger%C3%A4t%20%28z.%20B.%20Pixel%208%2C%20iPad%29%3A%20%0AApp%20oder%20Browser%3A%20%0AHome-Assistant-Version%3A%20%0A%0ABleibt%20das%20Display%20an%3F%20%0AIst%20der%20Timer%20laut%20genug%3F%20%0AKlappt%20das%20Wischen%3F%20%0A%0AWas%20hat%20gest%C3%B6rt%20oder%20gefehlt%3F%20%0A). Das Formular ist schon vorbereitet. Auch ein kurzes „läuft“ mit deinem Gerät hilft mir weiter, besonders bei Tablets, iPhone und iPad.

## 1. Karte installieren

[![Im Marketplace öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=johnkily&repository=cooking-mode-card&category=plugin)

Über den Knopf öffnet sich die Karte im **Marketplace** (früher HACS).

1. Auf den Knopf tippen. Beim ersten Mal den Hinweis zu Erweiterungen aus der Community bestätigen.
2. **GitHub verbinden:** Das verlangt Home Assistant bei Karten, die noch nicht in der offiziellen Liste stehen. Du brauchst ein kostenloses GitHub-Konto und gibst dort einmal den angezeigten Code ein. Danach noch mal auf den Knopf tippen.
3. **Installieren**, danach **Neu laden**.

**Ohne Marketplace:** [`cooking-mode-card.js`](cooking-mode-card.js) herunterladen und nach `/config/www/` legen. Unter *Einstellungen → Dashboards → ⋮ → Ressourcen* die Adresse `/local/cooking-mode-card.js?v=1` als *JavaScript-Modul* eintragen.

## 2. Karte einfügen

Im Dashboard *Karte hinzufügen*, oben auf *Nach Karte* wechseln, nach **Cooking Mode** suchen und die Liste mit deinen Gerichten auswählen.

```yaml
type: custom:cooking-mode-card
liste: todo.gerichte
```

Die Karte zeigt das Gericht von heute, sonst das nächste. Unter *Anderes Gericht* stehen die übrigen. Einträge ohne Rezept lässt sie weg.

## 3. So muss ein Rezept aussehen

Das Rezept steht in der Beschreibung des Eintrags. Zutaten beginnen mit einem Strich, Schritte mit einer Zahl:

```
35 Minuten

Zutaten für 2 Personen:
- Kartoffeln (500 g)
- Brokkoli (1 Kopf)

So geht’s:
1. Den Backofen auf 200 °C Umluft vorheizen.
2. Kartoffeln in Spalten schneiden und 25 Minuten backen.
```

Die Beschreibung lässt sich bei lokalen To-do-Listen bearbeiten. Die einfache Einkaufsliste von Home Assistant kennt keine Beschreibung.

## 4. Bedienung

* **Weiter** und **Zurück** tippen oder wischen.
* Auf der ersten Seite legst du alles bereit und tippst an, was schon da ist. Danach stehen die Zutaten nur noch zum Nachlesen daneben.
* Mehrere Timer laufen gleichzeitig, auch wenn du weiterblätterst. Einen laufenden Timer stoppst du mit zwei Tipps, damit ein nasser Finger nichts abbricht.
* Den Namen nimmt der Timer aus dem Schritt, zum Beispiel „Kartoffeln backen“. Bei „8–10 Minuten“ nimmt der Timer die 10.
* Mit dem X schließt du den Kochmodus. Der Schritt und die Timer bleiben erhalten, auch nach einem Neuladen.

**Der Timer klingelt nur, solange die Seite offen ist.** Schließt du die App oder machst das Display von Hand aus, kommt kein Ton. Die Lautstärke ist die für Medien. Für den Braten würde ich deshalb trotzdem den Wecker am Ofen stellen.

## 5. Display bleibt an

In der Android-App schickt die Karte beim Start den Befehl `keep_screen_on` an das Gerät, auf dem sie gerade läuft, und nimmt ihn am Ende wieder zurück. Welches Gerät das ist, findet sie selbst heraus. Klappt das nicht, trägst du den Notify-Dienst ein:

```yaml
handy: notify.mobile_app_kuechentablet
```

Im Browser übernimmt das der Browser selbst, allerdings nur über `https`.

## Alle Einstellungen

| Deutsch | Englisch | Was |
|---|---|---|
| `liste` | `list` | To-do-Liste mit den Gerichten (nötig) |
| `titel` | `title` | Überschrift der Karte |
| `handy` | `phone` | Notify-Dienst des Geräts, nur wenn das Display ausgeht |
| `sprache` | `language` | `de` oder `en`, sonst die Sprache aus deinem Profil |

Die Farbe änderst du im Theme mit `cooking-mode-color`.

## Welche Geräte?

Gedacht ist die Karte für Handys und Tablets mit Android. Mit iPhone und iPad haben wir sie nicht getestet. Auf Displays mit Google Cast wie dem Nest Hub läuft sie nicht als Kochmodus, die beenden die Ansicht nach ein paar Minuten von selbst.

**Klappt es nicht?** [Hier melden](https://github.com/johnkily/cooking-mode-card/issues), am besten mit Home-Assistant-Version und dem Text aus der Beschreibung.

MIT-Lizenz · von [Kily's World](https://kilysworld.com)
