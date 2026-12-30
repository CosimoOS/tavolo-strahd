/* Lo schermo dell'iPhone: tiene la pagina alta quanto lo schermo vero (vedi js/regole/schermo.js) e sa leggere
   le misure, per capire da una foto perché qualcosa finisce nel posto sbagliato. */
import { altezzaPiena, scorriDi } from "./regole/schermo.js";
import { toccato, avvisoSpento, perMouse } from "./regole/tocchi.js";

const radice = document.documentElement;

/* Da 1000 punti in su l'app ha un'impaginazione da computer (css/pc.css, js/pc/): stendardo in alto,
   tre zone che scorrono ognuna per conto suo, tastiera. Sotto, è quella del telefono. */
const grande = matchMedia("(min-width:1000px)");
export const suComputer = () => grande.matches;
/** Un mouse (o un trackpad) e quindi una tastiera vera. Un tablet in orizzontale è largo come un computer ma si tocca: lì i tastierini grandi restano. */
export const conMouse = () => matchMedia("(hover:hover) and (pointer:fine)").matches;
/** Un'istruzione, detta come si fa davvero: scritta con «tocca», con il mouse diventa «clicca». */
export const invito = testo => conMouse() ? perMouse(testo) : testo;
/** Chiama f quando la finestra passa da una all'altra (si allarga, si stringe, l'iPad gira). */
export const alCambioSchermo = f => grande.addEventListener("change", f);

/** Ridisegnare un pezzo di pagina fa perdere due cose a chi lavora col computer: il comando che stava usando con la tastiera, e il
    punto a cui erano scorse le colonne. Qui, dopo il disegno, tornano com'erano: il fuoco sul comando uguale (stesso id, o stessi
    data-…, con il cursore dov'era), ogni colonna con lo stesso data-scorre alla stessa altezza.
    Sul telefono scorre la pagina intera, e a restare al suo posto è il comando appena toccato: sotto il dito.
    Dappertutto, mentre si disegna, si ferma il «change» che Chrome manda togliendo dalla pagina il campo in cui si stava scrivendo:
    chi lo ascolta ridisegnerebbe a sua volta, nel mezzo del disegno. */
const segni = el => { const { perche, ...resto } = el.dataset; return resto; };   // il motivo per cui un comando è spento va e viene: il comando è lo stesso
const impronta = el => el.id ? `#${el.id}` : `${el.tagName} ${JSON.stringify(segni(el))}`;
const ferma = e => e.stopImmediatePropagation();
/** Chi ha il fuoco adesso: torna una funzione che glielo rende. Se nel frattempo la pagina è stata ridisegnata, va al comando uguale. */
export function ricordaFuoco() {
  const a = document.activeElement; if (!a || a === document.body) return () => {};
  const segno = impronta(a), tag = a.tagName, siVede = x => x.isConnected && !x.disabled && x.getClientRects().length > 0;
  return () => { const x = siVede(a) ? a : [...document.querySelectorAll(tag)].find(n => impronta(n) === segno && siVede(n)); if (x) x.focus({ preventScroll: true }); };
}
export function tieniPosto(radice, disegna, { fermaChange = true } = {}) {
  const fai = () => suComputer() ? tieniFuocoEColonne(radice, disegna) : tieniSottoIlDito(radice, disegna);
  if (!fermaChange) return fai();   // dove un campo si salva proprio con quel «change»
  radice.addEventListener("change", ferma, true);
  try { return fai(); } finally { radice.removeEventListener("change", ferma, true); }
}
/* L'ultimo comando toccato nella pagina, e la riga che lo contiene se dopo il ridisegno il comando non c'è più. Un tocco sulle barre
   fisse o in una finestra lo lascia dov'era: così anche «Annulla», in fondo allo schermo, rimette tutto senza far correre la pagina. */
const COMANDO = "button,a,label,summary,input,select,textarea,[role=button]", RIGA = "li,tr,article,details";
let tocco = null;
addEventListener("click", e => { const x = e.target; if (!x.closest) return; tocco = { el: tocco && fermoSulloSchermo(x) ? tocco.el : x, quando: performance.now() }; }, true);
const riconoscibile = el => el && (el.id || Object.keys(segni(el)).length > 0);
const fermoSulloSchermo = el => { for (let x = el; x && x !== document.body; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true; return false; };
function tieniSottoIlDito(radice, disegna) {
  const el = tocco && radice.contains(tocco.el) && !fermoSulloSchermo(tocco.el) ? tocco.el : null, t = tocco;
  if (!el) return disegna();
  const uguali = (tag, segno) => [...radice.querySelectorAll(tag)].filter(x => impronta(x) === segno && x.getClientRects().length);
  const comando = el.closest(COMANDO), riga = (comando || el).parentElement?.closest(RIGA);
  const presi = [comando, riga].filter(x => riconoscibile(x) && radice.contains(x)).map(x => {
    const tag = x.tagName, segno = impronta(x); return { tag, segno, posto: uguali(tag, segno).indexOf(x), prima: x.getBoundingClientRect() }; });
  const esito = disegna();
  for (const { tag, segno, posto, prima } of presi) {
    const ora = uguali(tag, segno), nuovo = ora[Math.min(posto, ora.length - 1)]; if (!nuovo) continue;
    const d = scorriDi({ prima, dopo: nuovo.getBoundingClientRect(), finestra: innerHeight, trascorsi: performance.now() - t.quando });
    if (d) (nuovo.closest(".corpo") || window).scrollBy({ top: d, behavior: "instant" });   // nell'app scorre la pagina davanti, non la finestra
    tocco = { el: nuovo, quando: t.quando }; break;
  }
  return esito;
}
function tieniFuocoEColonne(radice, disegna) {
  const a = document.activeElement, dentro = a && a !== document.body && a !== radice && radice.contains(a);
  const segno = dentro && impronta(a), tag = dentro && a.tagName, cursore = dentro && tag === "INPUT" && a.type !== "number" && a.type !== "date" ? a.selectionStart : null;
  const alte = [...radice.querySelectorAll("[data-scorre]")].filter(x => x.scrollTop > 0).map(x => [x.dataset.scorre, x.scrollTop]);
  const esito = disegna();
  alte.forEach(([k, y]) => { const x = [...radice.querySelectorAll("[data-scorre]")].find(n => n.dataset.scorre === k); if (x) x.scrollTop = y; });
  if (segno && !radice.contains(document.activeElement)) {
    const uguali = [...radice.querySelectorAll(tag)].filter(x => impronta(x) === segno && !x.disabled), nuovo = uguali.find(x => x.getClientRects().length) || uguali[0];
    if (nuovo) { nuovo.focus({ preventScroll: true }); if (cursore != null) try { nuovo.setSelectionRange(cursore, cursore); } catch (_) {} }
  }
  return esito;
}

/** Rifà il conto: all'avvio, quando il telefono gira, quando l'app torna in primo piano. */
export function correggiAltezza() {
  const alto = altezzaPiena({ installata: navigator.standalone === true,
    schermo: { w: screen.width, h: screen.height }, finestra: { w: innerWidth, h: innerHeight }, sopra: marginiSicuri().sopra });
  if (alto) radice.style.setProperty("--alto", alto + "px"); else radice.style.removeProperty("--alto");
  radice.classList.toggle("alto-pieno", !!alto);
  return alto;
}
export function avviaSchermo() {
  correggiAltezza();
  ["resize", "orientationchange", "pageshow"].forEach(ev => addEventListener(ev, correggiAltezza));
  /* sull'iPhone lo stato "premuto" dei pulsanti (:active) si accende solo se la pagina ascolta i tocchi */
  document.addEventListener("touchstart", () => {}, { passive: true });
}

/** I margini che il telefono chiede di lasciare liberi (la fascia con l'orologio, la riga di casa). */
function marginiSicuri() {
  const s = document.createElement("div");
  s.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)";
  document.body.appendChild(s);
  const c = getComputedStyle(s), m = { sopra: parseFloat(c.paddingTop) || 0, sotto: parseFloat(c.paddingBottom) || 0 };
  s.remove();
  return m;
}

/** Le misure dello schermo, una riga per voce: si leggono da una foto. */
export function misure() {
  const n = v => Math.round(v * 10) / 10, vv = window.visualViewport, m = marginiSicuri();
  const barra = document.getElementById("barra")?.getBoundingClientRect();
  const sistema = (navigator.userAgent.match(/(iPhone|iPad|Android|Mac OS X)[^;)]*/) || ["?"])[0];
  return [
    `Schermo ${screen.width} × ${screen.height}`,
    `Finestra ${innerWidth} × ${innerHeight}`,
    `Pagina ${radice.clientWidth} × ${radice.clientHeight}, contenuto alto ${radice.scrollHeight}`,
    vv ? `Vista ${n(vv.width)} × ${n(vv.height)}, spostata di ${n(vv.offsetTop)}, scorsa di ${n((document.querySelector("#app > .corpo:not([hidden])") || {}).scrollTop || scrollY)}` : "Vista: non disponibile",
    `Margini liberi: sopra ${n(m.sopra)}, sotto ${n(m.sotto)}`,
    barra ? `Barra: da ${n(barra.top)} a ${n(barra.bottom)}` : "Barra: non c'è",
    `Installata: ${navigator.standalone === true ? "sì" : "no"} · altezza corretta: ${radice.style.getPropertyValue("--alto") || "no"}`,
    sistema,
  ];
}

/** Sul telefono un comando spento non sente il tocco: qui si guarda dove cade il dito e, se sotto c'è un comando
    spento, si dice perché (il motivo è scritto sul comando, in data-perche). Così ogni tocco ha una risposta.
    Il CSS toglie ai comandi spenti i tocchi (pointer-events:none): il tocco arriva a quello che c'è sotto e passa di qui. */
export function avviaTocchi(avvisa) {
  if (!matchMedia("(hover:none) and (pointer:coarse)").matches) return;
  document.addEventListener("click", e => {
    const spenti = [...document.querySelectorAll("button:disabled")];
    const i = toccato(spenti.map(b => b.getBoundingClientRect()), e.clientX, e.clientY);
    if (i < 0) return;
    /* se sopra c'è una finestra, il comando spento non è quello che si vede: il tocco è per la finestra */
    const b = spenti[i], sotto = document.elementFromPoint(e.clientX, e.clientY);
    if (!sotto || !sotto.contains(b)) return;
    e.stopPropagation(); e.preventDefault();
    const testo = avvisoSpento({ perche: b.dataset.perche, scelto: b.getAttribute("aria-pressed") === "true", conferma: !!b.closest(".fondo, .foot") });
    if (testo) avvisa(testo);
  }, true);
}

/** Finché l'app è aperta lo schermo non va in standby (dove il telefono lo permette). Il permesso cade ogni volta
    che l'app passa in secondo piano, quindi si richiede di nuovo quando torna davanti. */
export function tieniSveglio() {
  if (!("wakeLock" in navigator)) return;
  const chiedi = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").catch(() => {}); };
  chiedi(); document.addEventListener("visibilitychange", chiedi);
}
