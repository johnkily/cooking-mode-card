# Cooking Mode Card – recipes step by step

[![Open in the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=johnkily&repository=cooking-mode-card&category=plugin)

<p align="center"><img src="images/desktop.png" alt="Cooking mode on a tablet: ingredients on the left, step 2 of 3 in large type with a timer button on the right" width="80%"></p>

Shows a recipe from a to-do list in large type on your phone or tablet, one step at a time. If a step mentions a time, there's a timer button for it. The screen stays on while you cook.

No helpers, no scripts, no other cards.

*[Deutsch weiter unten](#deutsch)*

⭐ *Like it? A star on GitHub helps other people find the card.*

## Installation

### Marketplace (formerly HACS)

[![Open in the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=johnkily&repository=cooking-mode-card&category=plugin)

Download it and reload the browser or app.

### Manual

1. Download [`cooking-mode-card.js`](cooking-mode-card.js) and copy it to `/config/www/`.
2. *Settings → Dashboards → ⋮ → Resources → Add resource*: `/local/cooking-mode-card.js?v=1`, type **JavaScript module**.
3. Reload the browser or app. For a new version, replace the file and increase the number after `?v=`.

## Setup

*Add card*, search for **Cooking Mode** and pick the list with your dishes.

```yaml
type: custom:cooking-mode-card
list: todo.dishes
```

The card shows today's dish, or the next one. The others are under *Another dish*. Entries without a recipe are left out.

<p align="center"><img src="images/phone.png" alt="Cooking mode on the phone" width="36%"></p>

## What a recipe looks like

The recipe goes into the description of the entry. Ingredients start with a dash, steps with a number:

```
40 minutes

Ingredients for 4 people:
- red lentils (300 g)
- coconut milk (1 can)

Steps:
1. Fry the onions for 5 minutes.
2. Add everything else and simmer for 15 to 20 minutes.
```

Local to-do lists have a description. Home Assistant's simple shopping list doesn't.

## Using it

* Tap **Next** and **Back**, or swipe.
* On the first page you get everything ready and tap what's already there. After that the ingredients are just there to read.
* Several timers can run at once, even when you move on. Stopping a running timer takes two taps, so a wet finger doesn't cancel it.
* The timer takes its name from the step, “Fry onions” for example. For “15 to 20 minutes” it uses 20.
* The X closes cooking mode. Your step and the timers are kept, even after a reload.

**The timer only rings while the page is open.** If you close the app or turn the screen off by hand, there's no sound. It uses the media volume. For a roast I'd still set the timer on the oven.

## Keeping the screen on

In the Android app the card sends `keep_screen_on` to the device it's running on and takes it back at the end. It finds the device by itself. If that doesn't work, enter the notify service:

```yaml
phone: notify.mobile_app_kitchen_tablet
```

In a browser, the browser does this itself, but only over `https`.

## All options

| Option | What |
|---|---|
| `list` | To-do list with the dishes (required) |
| `title` | Heading of the card |
| `phone` | Notify service of the device, only if the screen turns off |
| `language` | `de` or `en`, otherwise the language from your profile |

Change the colour in your theme with `cooking-mode-color`.

## Which devices?

The card is made for Android phones and tablets. We haven't tested it on iPhone or iPad. It isn't meant for Google Cast displays like the Nest Hub, they close the view after a few minutes.

**Still stuck?** [Open an issue](https://github.com/johnkily/cooking-mode-card/issues) with your Home Assistant version and the text from the description.

## Deutsch

Die Karte zeigt ein Rezept aus einer To-do-Liste groß auf dem Handy oder Tablet, immer nur einen Schritt. Steht im Schritt eine Zeit, gibt es dafür einen Knopf für den Timer, und das Display bleibt beim Kochen an. Alle Einstellungen gibt es auch auf Deutsch (`liste`, `titel`, `handy`, `sprache`).

**[Zur deutschen Anleitung](ANLEITUNG.md)**

MIT licence · from [Kily's World](https://kilysworld.com)
