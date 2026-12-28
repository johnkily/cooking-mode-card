/*
 * Kochmodus für Home Assistant – Kily's World (https://kilysworld.com)
 * Zeigt ein Rezept aus einer To-do-Liste Schritt für Schritt im Vollbild: große Schrift, Timer aus dem Text, Zutaten zum Abhaken,
 * das Display bleibt an. Passt zum Blueprint „Essensplan“, liest aber auch selbst geschriebene Rezepte. Keine Helfer nötig.
 *
 * type: custom:cooking-mode-card
 * liste: todo.essensplan       # (list) To-do-Liste mit den Gerichten, Rezept in der Beschreibung
 * titel: Heute kochen          # (title) optional
 * handy: notify.mobile_app_x   # (phone) nur nötig, wenn das Display trotzdem ausgeht; sonst findet die Karte das Gerät selbst
 * sprache: de|en               # (language)
 *
 * So liest die Karte die Beschreibung: Zeilen mit „- “ sind Zutaten, Zeilen mit „1. “ sind Schritte.
 * Gibt es keine nummerierten Zeilen, wird jede übrige Zeile ein Schritt.
 *
 * MIT-Lizenz
 */
const KM_VERSION = "1.0.2";
const KM_SPEICHER = "cooking_mode_card";
const KM_TEXTE = {
  de: { titel: "Kochmodus", heute: "Heute", morgen: "Morgen", kochen: "Kochen", weiterkochen: (n) => `Weiter bei Schritt ${n}`, andere: "Anderes Gericht", weniger: "Weniger zeigen", leer: "Kein Gericht mit Rezept in der Liste.",
    leer2: "Rezept in die Beschreibung schreiben: Zutaten mit „- “, Schritte mit „1. “.", fehlt: "Bitte in der Karte eine To-do-Liste auswählen.", weg: (l) => `Die Liste ${l} gibt es nicht oder sie ist gerade nicht erreichbar.`,
    min: "min", personen: (n) => `${n} ${n === 1 ? "Person" : "Personen"}`, zutaten: "Zutaten", bereit: "Erst alle Zutaten bereitlegen", bereit2: "Tippe an, was schon bereitliegt.", los: "Los geht’s", schritt: (a, b) => `Schritt ${a} von ${b}`,
    zurueck: "Zurück", weiter: "Weiter", fertig: "Fertig", ende: "Kochmodus beenden", timer: (t) => `Timer ${t}`, stopp: "Nochmal tippen zum Stoppen", ab: "Fertig!", ok: "OK", bei: (n) => `Schritt ${n}`, h: "Std.", s: "Sek.",
    appetit: "Guten Appetit!", f: { liste: "To-do-Liste mit den Gerichten", titel: "Titel (optional)", handy: "Handy oder Tablet (nur wenn das Display ausgeht)" } },
  en: { titel: "Cooking mode", heute: "Today", morgen: "Tomorrow", kochen: "Cook", weiterkochen: (n) => `Continue at step ${n}`, andere: "Another dish", weniger: "Show less", leer: "No dish with a recipe in the list.",
    leer2: "Put the recipe into the description: ingredients with “- ”, steps with “1. ”.", fehlt: "Please pick a to-do list in the card.", weg: (l) => `The list ${l} doesn't exist or isn't available right now.`,
    min: "min", personen: (n) => `${n} ${n === 1 ? "person" : "people"}`, zutaten: "Ingredients", bereit: "Get all ingredients ready first", bereit2: "Tap what's already on the counter.", los: "Let's go", schritt: (a, b) => `Step ${a} of ${b}`,
    zurueck: "Back", weiter: "Next", fertig: "Done", ende: "Leave cooking mode", timer: (t) => `Timer ${t}`, stopp: "Tap again to stop", ab: "Done!", ok: "OK", bei: (n) => `Step ${n}`, h: "h", s: "sec",
    appetit: "Enjoy your meal!", f: { liste: "To-do list with the dishes", titel: "Title (optional)", handy: "Phone or tablet (only if the screen turns off)" } },
};
const kmEsc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kmIcon = (n, g) => `<ha-icon icon="${n}" style="--mdc-icon-size:${g}px"></ha-icon>`;
const kmTag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const kmUhr = (s) => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };

/** Beschreibung → { minuten, personen, zutaten[], schritte[] } */
function kmRezept(text) {
  const r = { minuten: null, personen: null, zutaten: [], schritte: [] }, frei = [];
  const fuss = /^(✓|vorschlag der ki|suggested by the ai)/i;
  let offen = false;   // Fortsetzungszeile eines nummerierten Schritts?
  for (const roh of String(text || "").split(/\r?\n/)) {
    const z = roh.trim();
    if (!z || fuss.test(z)) { offen = false; continue; }
    let m;
    if ((m = z.match(/^[-*•]\s+(.+)$/))) { r.zutaten.push(m[1]); offen = false; }
    else if ((m = z.match(/^\d{1,2}[.)]\s+(.+)$/))) { r.schritte.push(m[1]); offen = true; }
    else if ((m = z.match(/^(?:ca\.?\s*)?(\d{1,3})\s*(?:min\.?|minuten|minutes)$/i)) && r.minuten === null) r.minuten = Number(m[1]);
    else if (/:$/.test(z)) { if ((m = z.match(/(\d{1,2})\s*(?:personen|person|portionen|people|servings)/i))) r.personen = Number(m[1]); offen = false; }
    else if (offen) r.schritte[r.schritte.length - 1] += " " + z;
    else frei.push(z);
  }
  if (!r.schritte.length) r.schritte = r.zutaten.length ? frei : [];
  return r;
}
const KM_WORT = { eine: 1, einer: 1, einem: 1, ein: 1, zwei: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, "fünfzehn": 15, zwanzig: 20, "dreißig": 30, halbe: 0.5, one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };
/** Alle Zeiten eines Schritts als [{ s, von, bis }]. Bei „8–10 Minuten“ zählt die obere Grenze, höchstens drei. */
function kmFunde(text) {
  const zahl = "(\\d+(?:[.,]\\d+)?|" + Object.keys(KM_WORT).sort((a, b) => b.length - a.length).join("|") + ")", aus = [];
  const re = new RegExp("(?<![\\p{L}\\d])" + zahl + "(?:\\s*(?:–|-|bis|to)\\s*" + zahl + ")?[\\s-]*(stunden?|std|hours?|hrs?|minuten?|minutes?|mins?|sekunden?|seconds?|sek|secs?)(?!\\p{L})", "giu");
  for (const m of String(text || "").matchAll(re)) {
    const w = (m[2] || m[1]).toLowerCase(), n = w in KM_WORT ? KM_WORT[w] : Number(w.replace(",", ".")), e = m[3].toLowerCase();
    const s = Math.round(n * (/^(st|h)/.test(e) ? 3600 : /^m/.test(e) ? 60 : 1));
    if (s >= 20 && s <= 6 * 3600 && !aus.some((x) => x.s === s)) aus.push({ s, von: m.index, bis: m.index + m[0].length });
  }
  return aus.slice(0, 3);
}
const kmZeiten = (text) => kmFunde(text).map((x) => x.s);

const KM_KEIN_NAME = new Set(("deckel hitze stufe grad alles salzwasser wasser zwischendurch anschließend dann danach dazu dabei die der das den dem ein eine einen für im bei in mit auf zum zur vom nach unter über abgedeckt zugedeckt gelegentlich " +
  "währenddessen nun jetzt hier inzwischen noch weitere teil teile backofen ofen topf pfanne pfannenboden blech seite seiten wenden umrühren alle beide umluft heißluft oberhitze unterhitze ober grill packungsanweisung anleitung herd etwa circa rund salz pfeffer öl olivenöl fett fettzugabe rühren druck drittel hälfte packung ende garzeit salt pepper oil water").split(" "));
const KM_KEIN_VERB = new Set("den dem einen einem unten oben lassen werden haben dabei einer kleinen großen geschlossenen offenen heißen mittleren weiteren andern anderen beiden minuten stunden sekunden".split(" "));
const KM_VERB_EN = /\b(bake|boil|simmer|fry|cook|roast|saut[eé]|rest|soak|marinate|chill|steam|grill|toast|stir|knead|rise|blanch|brown|reduce|cool|preheat|heat|sear|whisk|stew|braise|infuse|proof|poach|warm)\b/gi;
const kmStamm = (w) => w.toLowerCase().replace(/(en|es|er|e|n|s)$/, "");
/** Kurzer Name für den Timer: Zutat oder Hauptwort vor der Zeit + Tätigkeit („Kartoffeln kochen“, „Fry onions“), sonst "". */
function kmName(text, fund, zutaten, sprache) {
  const de = sprache === "de", staemme = new Set();
  zutaten.forEach((z) => { const w = z.split(/[(,]/)[0].match(/\p{L}{3,}(?:-\p{L}+)*/gu) || []; (de ? w.filter((x) => /^\p{Lu}/u.test(x)) : w.slice(-1)).forEach((x) => staemme.add(kmStamm(x))); });
  const zutat = (t) => (t.match(/\p{L}{3,}(?:-\p{L}+)*/gu) || []).find((w) => staemme.has(kmStamm(w)) && !KM_KEIN_NAME.has(w.toLowerCase()));
  text = text.replace(/\b(ca|bzw|evtl|min|std|sek|approx)\./gi, "$1 ");      // Punkt einer Abkürzung beendet keinen Satz
  const satz = text.slice(0, fund.von).split(/[.!?]\s/).pop(), vorn = satz.split(/[,;:]|\b(?:und|oder|während|and|then|or)\b/).pop();
  const rest = text.slice(fund.bis).split(/[.!?](?:\s|$)/)[0];
  let was, tun;
  if (de) {
    const verb = (t) => (t.match(/(?<!\p{L})[a-zäöüß]{3,}(?:en|ern|eln)(?!\p{L})/gu) || []).find((w) => !KM_KEIN_VERB.has(w));
    tun = verb(rest.split(/[,;]|\b(?:und|bis)\b/)[0]) || verb(rest) || "";
    was = zutat(vorn) || (vorn.match(/(?<!\p{L})\p{Lu}[a-zäöüß]{2,}(?:-\p{L}+)*(?!\p{L})/gu) || []).find((w) => !KM_KEIN_NAME.has(w.toLowerCase())) || zutat(satz) || "";
  } else {
    tun = (vorn.match(KM_VERB_EN) || satz.match(KM_VERB_EN) || []).pop() || (rest.match(KM_VERB_EN) || [])[0] || "";
    was = zutat(vorn) || zutat(satz) || "";
  }
  const n = (de ? [was, tun] : [tun, was]).filter(Boolean).join(" ").slice(0, 32);
  return n && n[0].toUpperCase() + n.slice(1);
}
/** Ofentemperatur, z. B. „180 °C Umluft“ */
function kmOfen(text) {
  const m = String(text || "").match(/(\d{2,3}(?:\s*[–-]\s*\d{2,3})?)\s*(?:°\s*([CF])?|(Grad)|degrees)(?:\s*(Ober-\/Unterhitze|Umluft|Heißluft|Grill|fan))?/i);
  return m && Number(m[1].slice(0, 3)) >= 50 ? `${m[1].replace(/\s+/g, "")} °${(m[2] || "C").toUpperCase()}${m[4] ? " " + m[4] : ""}` : "";
}

/** Küchenwecker: viermal kurz, volle Lautstärke. Rechteck um 2 kHz, weil kleine Lautsprecher und Ohren dort am lautesten sind. */
function kmPiepen(a) {
  [0, 0.16, 0.32, 0.48].forEach((v) => {
    const g = a.createGain(), t = a.currentTime + v;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.48, t + 0.005); g.gain.setValueAtTime(0.48, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.115);
    g.connect(a.destination);
    [1960, 2349].forEach((f) => { const o = a.createOscillator(); o.type = "square"; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 0.12); });
  });
}

/** Eine Kochsitzung je Browser: Stand im localStorage, damit nach einem Neuladen nichts weg ist. */
const kmKoch = {
  hass: null, el: null, karten: new Set(), stoppFrage: null, stand: null,
  laden() {
    try { this.stand = JSON.parse(localStorage.getItem(KM_SPEICHER)) || null; } catch (e) { this.stand = null; }
    if (this.stand && Date.now() - this.stand.zeit > 12 * 3600e3) this.stand = Object.assign(this.stand, { rezept: null, timer: [] });
  },
  sichern() { this.stand.zeit = Date.now(); try { localStorage.setItem(KM_SPEICHER, JSON.stringify(this.stand)); } catch (e) { /* privater Modus */ } this.karten.forEach((k) => k._zeichnen()); },
  t() { return KM_TEXTE[this.sprache] || KM_TEXTE.en; },

  starten(g, handy, sprache) {
    this.sprache = sprache; this.handy = handy;
    const alt = this.stand && this.stand.rezept;
    if (!alt || alt.uid !== g.uid) this.stand = { rezept: g, schritt: 0, ab: [], timer: (this.stand && this.stand.timer) || [], wach: false };
    else this.stand.rezept = g;
    this.ton(true);                       // Der Tipp auf „Kochen“ erlaubt dem Browser, später zu klingeln
    this.oeffnen(); this.sichern();
  },
  oeffnen() {
    if (this.el) return;
    this.el = document.createElement("div");
    this.el.attachShadow({ mode: "open" });
    this.el.setAttribute("role", "dialog"); this.el.setAttribute("aria-modal", "true"); this.el.setAttribute("aria-label", this.t().titel);
    document.body.appendChild(this.el);
    const s = this.el.shadowRoot;
    s.addEventListener("click", (e) => this.tipp(e));
    let x = 0, y = 0;
    s.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    s.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 50) this.gehe(dx < 0 ? 1 : -1);
    }, { passive: true });
    // Zurück-Taste am Handy schließt den Kochmodus, statt das Dashboard zu verlassen
    history.pushState(Object.assign({}, history.state, { kochmodus: true }), "");
    this.zurueckTaste = () => this.schliessen(true);
    window.addEventListener("popstate", this.zurueckTaste);
    this.taste = (e) => { if (e.key === "ArrowRight") this.gehe(1); else if (e.key === "ArrowLeft") this.gehe(-1); else if (e.key === "Escape") this.schliessen(); };
    window.addEventListener("keydown", this.taste);
    this.sichtbar = () => { if (document.visibilityState === "visible") this.wachhalten(); };
    document.addEventListener("visibilitychange", this.sichtbar);
    document.documentElement.style.overflow = "hidden";
    this.zeichnen(); this.wachhalten(); this.takt();
  },
  schliessen(vonTaste) {
    if (!this.el) return;
    window.removeEventListener("popstate", this.zurueckTaste); window.removeEventListener("keydown", this.taste);
    document.removeEventListener("visibilitychange", this.sichtbar);
    document.documentElement.style.overflow = "";
    this.el.remove(); this.el = null;
    if (!vonTaste && history.state && history.state.kochmodus) history.back();
    this.schlafen();
    this.karten.forEach((k) => k._zeichnen());
  },
  fertig() { this.stand.rezept = null; this.stand.schritt = 0; this.stand.ab = []; this.sichern(); this.schliessen(); },
  gehe(d) {
    const n = this.stand.rezept.schritte.length, neu = this.stand.schritt + d;
    if (neu < 0 || neu > n) return;
    this.stand.schritt = neu; this.sichern(); this.zeichnen();
  },
  tipp(e) {
    const k = e.composedPath().find((x) => x.dataset && x.dataset.a);
    if (!k) return;
    const a = k.dataset.a, w = Number(k.dataset.w), st = this.stand;
    if (a === "weiter") { if (st.schritt >= st.rezept.schritte.length) this.fertig(); else this.gehe(1); }
    else if (a === "zurueck") this.gehe(-1);
    else if (a === "zu") this.schliessen();
    else if (a === "zutat") { st.ab = st.ab.includes(w) ? st.ab.filter((i) => i !== w) : st.ab.concat(w); this.sichern(); this.zeichnen(true); }
    else if (a === "timer") {
      const text = st.rezept.schritte[st.schritt - 1];
      st.timer.push({ id: Date.now(), ende: Date.now() + w * 1000, dauer: w, schritt: st.schritt, name: st.rezept.name, was: kmName(text, kmFunde(text).find((x) => x.s === w), st.rezept.zutaten, this.sprache) });
      this.ton(true); this.sichern(); this.zeichnen(true); this.takt();
    } else if (a === "stopp") {
      const t = st.timer.find((x) => x.id === w);
      if (t && t.ende > Date.now() && this.stoppFrage !== w) {      // nasse Finger: laufende Timer erst beim zweiten Tipp stoppen
        this.stoppFrage = w; clearTimeout(this.frageUhr);
        this.frageUhr = setTimeout(() => { this.stoppFrage = null; this.zeichnen(true); }, 3500);
      } else { st.timer = st.timer.filter((x) => x.id !== w); this.stoppFrage = null; this.sichern(); }
      this.zeichnen(true);
    }
  },

  takt() {
    clearInterval(this.uhr);
    if (!this.stand || !this.stand.timer.length) return;
    this.uhr = setInterval(() => {
      const jetzt = Date.now(), ab = this.stand.timer.filter((t) => t.ende <= jetzt);
      if (!this.stand.timer.length) { clearInterval(this.uhr); return; }
      if (ab.some((t) => !t.gemeldet)) { ab.forEach((t) => { t.gemeldet = true; }); this.sichern(); this.zeichnen(true); }
      if (ab.some((t) => jetzt - t.ende < 120e3) && Math.floor(jetzt / 1000) % 2 === 0) this.klingeln();
      if (this.el) this.el.shadowRoot.querySelectorAll("[data-ende]").forEach((x) => { x.textContent = kmUhr((Number(x.dataset.ende) - jetzt) / 1000); });
      this.karten.forEach((k) => k._uhrzeit(jetzt));
    }, 1000);
  },
  ton(nurWecken) {
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!this.audio && A) this.audio = new A();
      if (this.audio && this.audio.state === "suspended") this.audio.resume();
    } catch (e) { this.audio = null; }
    return nurWecken ? null : this.audio;
  },
  klingeln() {
    if (navigator.vibrate) navigator.vibrate([400, 100, 400, 100, 400]);
    const a = this.ton();
    if (a) kmPiepen(a);
  },

  /** Der Notify-Dienst des Geräts, auf dem die Karte gerade läuft: Die Android-App nennt ihr Modell in der Browserkennung. */
  geraet() {
    const h = this.hass, ua = navigator.userAgent;
    if (!h) return null;
    if (this.handy) return String(this.handy).replace(/^notify\./, "");
    if (!/Home Assistant\/.*Android/i.test(ua)) return null;
    const kurz = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/ß/g, "ss").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    // Modell mit Klammer vergleichen: „Pixel 8“ ist kein „Pixel 8 Pro“
    let l = Object.values(h.devices || {}).filter((d) => (d.identifiers || []).some((i) => i[0] === "mobile_app") && d.model && ua.includes(`; ${d.model})`))
      .map((d) => ({ id: d.id, dienst: "mobile_app_" + kurz(d.name) })).filter((d) => ((h.services || {}).notify || {})[d.dienst]);
    if (l.length > 1) {                    // zwei gleiche Handys: das der angemeldeten Person
      const p = Object.values(h.states).find((s) => s.entity_id.startsWith("person.") && h.user && s.attributes.user_id === h.user.id);
      const meine = ((p && p.attributes.device_trackers) || []).map((t) => (h.entities[t] || {}).device_id);
      l = l.filter((d) => meine.includes(d.id));
    }
    return l.length === 1 ? l[0].dienst : null;
  },
  async wachhalten() {
    if (navigator.wakeLock && !this.sperre) {
      try { this.sperre = await navigator.wakeLock.request("screen"); this.sperre.addEventListener("release", () => { this.sperre = null; }); } catch (e) { this.sperre = null; }
      if (!this.el && this.sperre) this.sperre.release();
    }
    const d = this.geraet();
    if (d && this.el && !this.stand.wach) { this.stand.wach = d; this.sichern(); this.befehl(d, "keep_screen_on"); }
  },
  schlafen() {
    if (this.sperre) this.sperre.release();
    if (this.stand && this.stand.wach) { this.befehl(this.stand.wach, "reset"); this.stand.wach = false; this.sichern(); }
  },
  befehl(dienst, was) { return this.hass.callService("notify", dienst, { message: "command_screen_on", data: { command: was } }).catch(() => {}); },

  zeichnen(bleiben) {
    if (!this.el || !this.stand.rezept) return;
    const T = this.t(), st = this.stand, g = st.rezept, s = st.schritt, n = g.schritte.length, S = this.el.shadowRoot;
    const pos = (x) => (S.querySelector(x) || {}).scrollTop || 0, text0 = bleiben ? pos(".schritt") : 0;
    const liste0 = bleiben || S.querySelector("div.zutat") ? pos(".zutaten") : 0;      // Zutaten bleiben beim Blättern an ihrer Stelle
    const text = s ? g.schritte[s - 1] : "", ofen = kmOfen(text), jetzt = Date.now();
    const zeit = (x) => (x >= 3600 && x % 1800 === 0 ? `${String(x / 3600).replace(".", this.sprache === "de" ? "," : ".")} ${T.h}` : x >= 60 ? `${Math.round(x / 6) / 10} ${T.min}` : `${x} ${T.s}`);
    const laeuft = (x) => st.timer.some((t) => t.schritt === s && t.dauer === x && t.name === g.name);
    const timer = st.timer.map((t) => { const ab = t.ende <= jetzt; return `<button class="pille ${ab ? "ab" : ""}" data-a="stopp" data-w="${t.id}">${kmIcon(ab ? "mdi:bell-ring" : "mdi:timer-outline", 24)}<span>${this.stoppFrage === t.id && !ab ? T.stopp
      : ab ? `<b>${T.ab}</b> ${kmEsc(t.was || T.bei(t.schritt))} · ${T.ok}` : `<b data-ende="${t.ende}">${kmUhr((t.ende - jetzt) / 1000)}</b> ${kmEsc(t.was || T.bei(t.schritt))}`}</span></button>`; }).join("");
    const neu = s ? kmFunde(text).filter((x) => !laeuft(x.s)).map((x) => { const was = kmName(text, x, g.zutaten, this.sprache); return `<button class="start" data-a="timer" data-w="${x.s}">${kmIcon("mdi:timer-plus-outline", 26)}<span>${was ? `${kmEsc(was)} · ${zeit(x.s)}` : T.timer(zeit(x.s))}</span></button>`; }).join("") : "";
    const zutaten = g.zutaten.map((z, i) => { const m = z.match(/^(.*?)(?:\s*\(([^()]*)\))?$/); const w = `<span>${kmEsc(m[1])}</span><em>${kmEsc(m[2] || "")}</em>`;
      if (s) return `<div class="zutat">${w}</div>`;            // beim Kochen nur nachlesen, abgehakt wird beim Bereitlegen
      return `<button class="zutat ${st.ab.includes(i) ? "weg" : ""}" data-a="zutat" data-w="${i}" aria-pressed="${st.ab.includes(i)}">${kmIcon(st.ab.includes(i) ? "mdi:check-circle" : "mdi:circle-outline", 22)}${w}</button>`; }).join("");
    S.innerHTML = `<style>${KM_VOLL}</style><div class="voll ${s ? "" : "anfang"}">
      <header><div><h1>${kmEsc(g.name)}</h1><p>${[g.minuten ? `${g.minuten} ${T.min}` : "", g.personen ? T.personen(g.personen) : ""].filter(Boolean).join(" · ")}</p></div><button class="zu" data-a="zu" aria-label="${T.ende}">${kmIcon("mdi:close", 30)}</button></header>
      <div class="punkte">${Array.from({ length: n }, (_, i) => `<i class="${i + 1 < s ? "war" : i + 1 === s ? "ist" : ""}"></i>`).join("")}</div>
      ${timer ? `<div class="laeuft">${timer}</div>` : ""}
      <main><section class="schritt rollt">${s ? `<h2>${T.schritt(s, n)}</h2>${ofen ? `<span class="ofen">${kmIcon("mdi:stove", 26)}${kmEsc(ofen)}</span>` : ""}<div class="text ${text.length > 170 ? "lang" : ""}">${kmEsc(text)}</div><div class="neu">${neu}</div>`
        : `<h2>${T.los}</h2><div class="text">${T.bereit}</div><p>${g.zutaten.length ? T.bereit2 : ""}</p>`}</section>
      ${zutaten ? `<section class="zutaten rollt"><h2>${T.zutaten} · ${g.zutaten.length}</h2>${zutaten}</section>` : ""}</main>
      <footer><button data-a="zurueck" ${s ? "" : "disabled"}>${kmIcon("mdi:chevron-left", 34)}${T.zurueck}</button><button class="haupt" data-a="weiter">${s >= n ? `${T.fertig}${kmIcon("mdi:check", 34)}` : `${T.weiter}${kmIcon("mdi:chevron-right", 34)}`}</button></footer></div>`;
    S.querySelector(".schritt").scrollTop = text0;
    if (zutaten) S.querySelector(".zutaten").scrollTop = liste0;
  },
};
const KM_FARBE = "--km:var(--cooking-mode-color,#f0a02e);--km-text:#241703;";
const KM_VOLL = `:host{all:initial}*{box-sizing:border-box;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.voll{${KM_FARBE}position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;gap:12px;--so:var(--safe-area-inset-top,env(safe-area-inset-top,0px));--su:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px));--sl:var(--safe-area-inset-left,env(safe-area-inset-left,0px));--sr:var(--safe-area-inset-right,env(safe-area-inset-right,0px));padding:calc(14px + var(--so)) calc(18px + var(--sr)) calc(14px + var(--su)) calc(18px + var(--sl));
 background:var(--primary-background-color,#fafafa);color:var(--primary-text-color,#212121);font-family:var(--ha-font-family-body,Roboto,system-ui,sans-serif);user-select:none;-webkit-user-select:none}
button{font:inherit;color:inherit;border:0;cursor:pointer;background:none;}button:focus-visible{outline:3px solid var(--km);outline-offset:2px}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}h1{margin:0;font-size:24px;line-height:1.2;font-weight:700}header p{margin:4px 0 0;font-size:16px;color:var(--secondary-text-color,#727272)}
.zu{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--secondary-background-color,#e5e5e5)}
.punkte{display:flex;gap:6px}.punkte i{flex:1;height:7px;border-radius:4px;background:var(--divider-color,#ddd)}.punkte .war{background:var(--km);opacity:.5}.punkte .ist{background:var(--km)}
.laeuft,.neu{display:flex;flex-wrap:wrap;gap:10px}.pille,.start{display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:8px 18px;border-radius:26px;font-size:19px;font-weight:500}
.pille{background:var(--card-background-color,#fff);border:2px solid var(--km)}.pille b{font-size:23px;font-variant-numeric:tabular-nums;margin-right:4px}.pille.ab{background:#c62828;border-color:#c62828;color:#fff;animation:puls 1s ease-in-out infinite alternate}@keyframes puls{to{opacity:.75}}
.start{background:var(--km);color:var(--km-text);font-weight:700}.neu{margin-top:22px}
main{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px}.rollt{overflow-y:auto;overscroll-behavior:contain;--ks:var(--card-background-color,#fff);background:linear-gradient(var(--ks) 40%,transparent) top/100% 44px no-repeat local,linear-gradient(transparent,var(--ks) 60%) bottom/100% 44px no-repeat local,
 linear-gradient(rgba(127,127,127,.45),transparent) top/100% 14px no-repeat scroll,linear-gradient(transparent,rgba(127,127,127,.45)) bottom/100% 14px no-repeat scroll,var(--ks)!important}
.schritt{flex:1.6 1 0;min-height:0;padding:18px 20px;border-radius:22px;background:var(--card-background-color,#fff)}h2{margin:0 0 10px;font-size:16px;font-weight:600;color:var(--secondary-text-color,#727272)}
.text{font-size:28px;line-height:1.35;font-weight:500;overflow-wrap:anywhere}.text.lang{font-size:23px}.schritt p{font-size:18px;color:var(--secondary-text-color,#727272)}
.ofen{display:inline-flex;align-items:center;gap:8px;margin:0 0 12px;padding:6px 16px;border-radius:20px;font-size:21px;font-weight:700;background:#d84315;color:#fff}
.zutaten{flex:1 1 0;min-height:0;padding:14px 12px 14px 16px;border-radius:22px;background:var(--card-background-color,#fff)}.anfang .schritt{flex:none}.anfang .zutaten{flex:1}
.zutat{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:4px 6px;text-align:left;font-size:19px;border-bottom:1px solid var(--divider-color,#e0e0e0)}.zutat:last-child{border:0}.zutat span{flex:1}.zutat em{font-style:normal;color:var(--secondary-text-color,#727272);text-align:right}
.zutat.weg{opacity:.5}.zutat.weg span{text-decoration:line-through}.zutat ha-icon{color:var(--km)}
footer{display:grid;grid-template-columns:1fr 1.6fr;gap:12px}footer button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:72px;border-radius:22px;font-size:22px;font-weight:700;background:var(--secondary-background-color,#e5e5e5)}
footer button:disabled{opacity:.35}footer .haupt{background:var(--km);color:var(--km-text)}
@media (orientation:landscape){main{flex-direction:row-reverse}.schritt{flex:2 1 0}.zutaten,.anfang .zutaten{flex:1 1 0}.anfang .schritt{flex:1.4 1 0}}
@media (min-width:900px) and (min-height:560px){.voll{padding-left:calc(28px + var(--sl));padding-right:calc(28px + var(--sr))}h1{font-size:32px}.text{font-size:38px}.text.lang{font-size:30px}.schritt{padding:26px 32px}}
@media (orientation:landscape) and (max-height:480px){.voll{gap:8px;padding-top:calc(8px + var(--so));padding-bottom:calc(8px + var(--su))}h1{font-size:19px;display:inline;margin-right:10px}header p{display:inline}.zu{width:44px;height:44px;margin:-2px 0}.text{font-size:22px}.text.lang{font-size:19px}.neu{margin-top:12px}.schritt{padding:12px 16px}footer button{min-height:54px;font-size:19px}.pille,.start{min-height:44px;font-size:17px}}`;

class CookingModeCard extends HTMLElement {
  setConfig(c) {
    const e = (...n) => { for (const x of n) if (c[x] !== undefined && c[x] !== "") return c[x]; };
    this._c = c; this._o = { liste: e("liste", "list"), titel: e("titel", "title"), handy: e("handy", "phone"), sprache: e("sprache", "language") };
    if (this._o.liste && !String(this._o.liste).startsWith("todo.")) throw new Error("liste: todo.…");
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (ev) => {
        const k = ev.composedPath().find((x) => x.dataset && x.dataset.a);
        if (!k) return;
        if (k.dataset.a === "mehr") { this._alle = !this._alle; this._zeichnen(); return; }
        const g = this._gerichte.find((x) => x.uid === k.dataset.w);
        if (g) { kmKoch.hass = this._hass; kmKoch.starten(g, this._o.handy, this._sprache()); }
      });
    }
    this._gerichte = null; this._abo();
  }
  static getStubConfig(hass) {
    const l = Object.values((hass || {}).states || {}).filter((s) => s.entity_id.startsWith("todo.") && (s.attributes.supported_features & 64) && (s.attributes.supported_features & 16));
    const b = l.find((s) => /essen|meal|koch|cook|dinner/i.test(s.entity_id + s.attributes.friendly_name)) || l[0];
    return { liste: b ? b.entity_id : "" };
  }
  static getConfigForm() {
    const d = (document.querySelector("home-assistant") || {}).hass, f = KM_TEXTE[String((d || {}).language || "en").startsWith("de") ? "de" : "en"].f;
    return { schema: [{ name: "liste", required: true, selector: { entity: { domain: "todo" } } }, { name: "titel", selector: { text: {} } }, { name: "handy", selector: { text: {} } }], computeLabel: (s) => f[s.name] || s.name };
  }
  getCardSize() { return 3; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }
  set hass(h) {
    const neu = !this._hass, da = h.states[(this._o || {}).liste], vor = this._da;
    this._hass = h; kmKoch.hass = h; this._da = !!da && da.state !== "unavailable";
    if (neu || vor !== this._da) { this._abo(); this._zeichnen(); }
    if (neu && kmKoch.stand === null) {
      kmKoch.laden(); kmKoch.stand = kmKoch.stand || { rezept: null, schritt: 0, ab: [], timer: [], wach: false };
      if (!kmKoch.el) kmKoch.schlafen();     // App wurde beim Kochen geschlossen: das Display darf wieder ausgehen
      kmKoch.takt();
    }
  }
  connectedCallback() { kmKoch.karten.add(this); this._abo(); this._tag = setInterval(() => { if (this._heute !== kmTag(new Date())) this._zeichnen(); }, 60e3); }
  disconnectedCallback() { kmKoch.karten.delete(this); clearInterval(this._tag); if (this._ab) { this._ab(); this._ab = null; } }
  async _abo() {
    if (!this._hass || !this.isConnected || !this._o) return;
    const nr = this._nr = (this._nr || 0) + 1;
    if (this._ab) { this._ab(); this._ab = null; }
    if (!this._da) return;
    try {
      const ab = await this._hass.connection.subscribeMessage((m) => { this._lesen(m.items || []); }, { type: "todo/item/subscribe", entity_id: this._o.liste });
      if (nr !== this._nr || !this.isConnected) ab(); else this._ab = ab;
    } catch (e) { this._gerichte = []; this._zeichnen(); }
  }
  _lesen(l) {
    this._gerichte = l.filter((i) => i.status !== "completed" && i.description).map((i) => Object.assign({ uid: i.uid || i.summary, name: i.summary, tag: String(i.due || "").slice(0, 10) }, kmRezept(i.description))).filter((g) => g.schritte.length)
      .sort((a, b) => (a.tag || "9").localeCompare(b.tag || "9"));
    this._zeichnen();
  }
  _sprache() { const s = String(this._o.sprache || (this._hass || {}).language || "en"); return s.startsWith("de") ? "de" : "en"; }
  _wann(tag, T) {
    if (!tag) return "";
    const m = new Date(); m.setDate(m.getDate() + 1);
    if (tag === this._heute) return T.heute;
    if (tag === kmTag(m)) return T.morgen;
    return new Date(tag + "T12:00:00").toLocaleDateString(this._sprache(), { weekday: "short", day: "numeric", month: "numeric" });
  }
  _uhrzeit(jetzt) { this.shadowRoot.querySelectorAll("[data-ende]").forEach((x) => { x.textContent = kmUhr((Number(x.dataset.ende) - jetzt) / 1000); }); }
  _zeichnen() {
    if (!this.shadowRoot || !this._hass) return;
    const T = KM_TEXTE[this._sprache()], st = kmKoch.stand || { timer: [] };
    this._heute = kmTag(new Date());
    const rahmen = (x) => { this.shadowRoot.innerHTML = `<style>${KM_KARTE}</style><ha-card>${x}</ha-card>`; };
    const leer = (a, b) => rahmen(`<div class="leer">${kmIcon("mdi:chef-hat", 34)}<div><b>${kmEsc(a)}</b>${b ? `<p>${kmEsc(b)}</p>` : ""}</div></div>`);
    if (!this._o.liste) return leer(T.fehlt);
    if (!this._da) return leer(T.weg(this._o.liste));
    if (!this._gerichte) return leer("…");
    const offen = st.rezept && this._gerichte.find((g) => g.uid === st.rezept.uid);
    const l = this._gerichte.filter((g) => !g.tag || g.tag >= this._heute || g === offen);
    if (!l.length) return leer(T.leer, T.leer2);
    const g = offen || l.find((x) => x.tag === this._heute) || l[0], rest = l.filter((x) => x !== g);
    const info = (x) => [this._wann(x.tag, T), x.minuten ? `${x.minuten} ${T.min}` : ""].filter(Boolean).join(" · "), jetzt = Date.now();
    rahmen(`${this._o.titel ? `<h1>${kmEsc(this._o.titel)}</h1>` : ""}<div class="heute"><div class="rund">${kmIcon("mdi:chef-hat", 30)}</div><div class="was"><b>${kmEsc(g.name)}</b><span>${kmEsc(info(g))}</span></div></div>
      ${st.timer.map((t) => `<div class="uhr ${t.ende <= jetzt ? "ab" : ""}">${kmIcon("mdi:timer-outline", 20)}${t.ende <= jetzt ? T.ab : `<span data-ende="${t.ende}">${kmUhr((t.ende - jetzt) / 1000)}</span>`} · ${kmEsc(t.was || T.bei(t.schritt))}</div>`).join("")}
      <button class="los" data-a="kochen" data-w="${kmEsc(g.uid)}">${kmIcon("mdi:play", 26)}${offen && st.schritt ? T.weiterkochen(st.schritt) : T.kochen}</button>
      ${rest.length ? `<button class="mehr" data-a="mehr" aria-expanded="${!!this._alle}">${this._alle ? T.weniger : T.andere}${kmIcon(this._alle ? "mdi:chevron-up" : "mdi:chevron-down", 20)}</button>` : ""}
      ${this._alle ? rest.map((x) => `<button class="zeile" data-a="kochen" data-w="${kmEsc(x.uid)}"><span>${kmEsc(x.name)}</span><em>${kmEsc(info(x))}</em></button>`).join("") : ""}`);
  }
}
const KM_KARTE = `ha-card{${KM_FARBE}padding:16px;display:flex;flex-direction:column;gap:12px}*{box-sizing:border-box}h1{margin:0;font-size:18px;font-weight:600}button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
button:focus-visible{outline:2px solid var(--km);outline-offset:2px}.heute{display:flex;align-items:center;gap:14px}.rund{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--km);color:var(--km-text)}
.was{min-width:0}.was b{display:block;font-size:19px;line-height:1.25;font-weight:600;overflow-wrap:anywhere}.was span{color:var(--secondary-text-color);font-size:14px}
.los{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;border-radius:16px;font-size:18px;font-weight:700;background:var(--km);color:var(--km-text)}
.mehr{display:flex;align-items:center;justify-content:center;gap:4px;min-height:40px;color:var(--secondary-text-color)}.zeile{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:46px;padding:4px 2px;text-align:left;border-top:1px solid var(--divider-color)}
.zeile em{flex:none;font-style:normal;font-size:14px;color:var(--secondary-text-color)}.uhr{display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}.uhr.ab{color:var(--error-color,#c62828);font-weight:700}
.leer{display:flex;align-items:center;gap:14px}.leer ha-icon{color:var(--km)}.leer p{margin:4px 0 0;color:var(--secondary-text-color)}`;

customElements.get("cooking-mode-card") || customElements.define("cooking-mode-card", CookingModeCard);
window.customCards = window.customCards || [];
if (!window.customCards.find((c) => c.type === "cooking-mode-card")) {
  window.customCards.push({ type: "cooking-mode-card", name: "Cooking Mode (Kochmodus)", preview: false, description: "Cook step by step in full screen, with timers from the recipe text. Reads recipes from a to-do list.", documentationURL: "https://github.com/johnkily/cooking-mode-card" });
}
console.info(`%c COOKING-MODE-CARD %c ${KM_VERSION} `, "background:#f0a02e;color:#241703;font-weight:700", "background:#333;color:#fff");
