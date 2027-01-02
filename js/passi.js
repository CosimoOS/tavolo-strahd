/* Finestra a passi per lo scontro: una domanda alla volta, a tutto schermo, senza scorrere la pagina sotto.
   Ogni flusso (attacco, iniziativa, oggetto…) tiene il suo stato e chiede alla finestra di mostrare il passo giusto.

     const d = finestra({ chiave: "attacco", titolo: "Attacco", onChiudi });
     d.mostra(html, { passo: 2, di: 4, indietro: true });   // ridisegna solo il contenuto, con un piccolo scorrimento
     d.chiudi();   // d.via() fa lo stesso, ma sul telefono il foglio prima scende

   Con rinfresca: () => … la finestra si aggiorna quando la scheda cambia da sola («Annulla», un altro telefono, il master).
   Dove si scrive (modifica scheda, editor dei mostri) si passa anche modificata: () => vero se c'è qualcosa di non salvato.
   Allora la × non chiude subito: chiede "Hai modifiche non salvate", con "Continua a modificare" ed "Esci senza salvare".

   Sul computer la pagina di una cosa della scheda (chiave "cosa") non copre niente: si apre nella colonna di destra, accanto alla sua riga, e la
   scheda resta tutta usabile. Chi sta per cambiare cosa, pagina o scheda passa da lasciando(…), così un modulo a metà non si perde.

   Tastierini: al posto della tastiera del telefono, una griglia con tutte le facce del dado: un tocco e basta. */

import { icona } from "./icone.js";
import { alCambioSchermo, ricordaFuoco, suComputer } from "./schermo.js";
import { afferra, chiude } from "./regole/trascina.js";
import { medaglio, momento } from "./disegno/pezzi.js";
import { dado } from "./disegno/dadi.js";

const $ = id => document.getElementById(id);
let aperta = null;   // la finestra aperta adesso (una alla volta)
let rendiFuoco = null;   // sul computer una finestra prende il fuoco; chiudendosi lo rende a chi l'aveva
const ACCANTO = new Set(["cosa"]);   // quelle che sul computer si aprono di fianco
const DAL_BASSO = new Set(["cosa", "gruppo", "manda", "consegna", "diario", "sali", "chi", "pin", "accesso", "iniziativa", "morte", "colpito", "vittoria", "fine", "bonus", "reazione"]);   // quelle che sul telefono salgono dal basso, alte quanto quello che dicono

/* sopra a tutto, o di fianco: si rifà il conto a ogni apertura e quando la finestra del browser si allarga o si stringe */
function segnaPosto() {
  const el = $("passi"), su = !!aperta && !el.hidden, lato = su && suComputer() && ACCANTO.has(aperta.chiave);
  if (el) { el.classList.toggle("a-lato", lato); el.classList.toggle("dal-basso", su && DAL_BASSO.has(aperta.chiave)); el.setAttribute("aria-modal", String(!lato)); }
  document.body.classList.toggle("passi-aperta", su && !lato); document.body.classList.toggle("pannello-aperto", lato);
  const app = $("app"); if (app) app.classList.toggle("con-pannello", lato);   // le pagine gli fanno posto
}
alCambioSchermo(() => { if (aperta) segnaPosto(); });

export function finestra({ chiave, titolo, onChiudi = () => {}, onClick = () => {}, onInput = null, onCambio = null, onIndietro = null, modificata = null, rinfresca = null }) {
  if (!aperta && !rendiFuoco && suComputer()) rendiFuoco = ricordaFuoco();
  if (aperta && aperta.chiave !== chiave) aperta.chiudi(true);
  let el = $("passi");
  if (!el) {
    el = document.createElement("div");
    el.id = "passi"; el.className = "passi"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = `<div class="passi-scheda"><header class="passi-testa"><button class="passi-ind" aria-label="Passo precedente" hidden>${icona("sinistra")}</button>
      <div class="passi-tit"><b></b><span class="passi-pallini"></span></div><button class="passi-x" aria-label="Chiudi">${icona("chiudi")}</button></header>
      <div class="passi-corpo" tabindex="-1"></div><i class="orlo-f" aria-hidden="true"></i>
      <div class="passi-chiedi" hidden><div role="alertdialog" aria-labelledby="passiChiediTit"><b id="passiChiediTit">Hai modifiche non salvate</b>
        <button class="btn up" type="button" data-passi-resta>Continua a modificare</button><button class="btn rosso" type="button" data-passi-esci>Esci senza salvare</button></div></div></div>`;
    document.body.appendChild(el);
    const c = el.querySelector(".passi-corpo"); c.addEventListener("scroll", () => el.classList.toggle("scorso", c.scrollTop > 6), { passive: true });   // da qui le parole sfumano sotto la croce (css/telaio.css)
  }
  const corpo = el.querySelector(".passi-corpo"), chiedi = el.querySelector(".passi-chiedi");
  /* se la finestra dice di avere modifiche non salvate, prima di uscire si chiede. Un errore nel controllo non deve mai
     lasciarla senza uscita: in quel caso si esce e basta */
  const daSalvare = () => { try { return !!(modificata && modificata()); } catch (_) { return false; } };
  let poi = null;   // che cosa fare dopo «Esci senza salvare»
  const esci = fai => { if (!daSalvare()) return fai(); poi = fai; chiedi.hidden = false; chiedi.querySelector("[data-passi-resta]").focus(); };
  const d = {
    chiave, esci, daSalvare, rinfresca,
    /* cambia il nome della finestra da qui in avanti (un personaggio che diventa un seguace) */
    chiama(t) { titolo = t; },
    mostra(html, { passo = 0, di = 0, indietro = false, nuovoPasso = true, tono = "", fase = "" } = {}) {
      el.querySelector(".passi-tit b").textContent = titolo;
      el.querySelector(".passi-pallini").innerHTML = di ? Array.from({ length: di }, (_, i) => `<i class="${i < passo ? "fatto" : ""}${i === passo - 1 ? " ora" : ""}"></i>`).join("") : "";
      el.querySelector(".passi-ind").hidden = !indietro;
      const foglio = el.querySelector(".passi-scheda"), era = nuovoPasso && !el.hidden && daBasso(el) && !el.classList.contains("via") && !calmo() ? foglio.offsetHeight : 0;
      el.dataset.tono = tono; el.dataset.chiave = chiave; el.dataset.fase = fase;   // lo stile può allargare una finestra precisa (l'editor dei mostri su PC), o un suo momento
      corpo.innerHTML = `<div class="passo${nuovoPasso ? " entra" : ""}">${html}</div>`;
      const nuovo = el.hidden; el.hidden = false; segnaPosto();
      if (nuovo && daBasso(el) && !fase && !calmo() && foglio.animate) foglio.animate([{ transform: "translateY(103%)" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.32,.72,0,1)", id: "sale" });
      /* un foglio già su che passa a dire di più cresce verso l'alto, invece di comparire più grande di colpo */
      const cresce = era && foglio.animate ? foglio.offsetHeight - era : 0;
      if (cresce > 8) foglio.animate([{ transform: `translateY(${cresce}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.32,.72,0,1)" });
      if (nuovoPasso) corpo.scrollTop = 0;   // dopo averla mostrata: di una finestra nascosta il browser ricorda dov'era scorsa, e la riaprirebbe lì
      /* sul computer la tastiera lavora nella finestra, non nella pagina sotto (quella di fianco no: è una pagina come le altre) */
      if (suComputer() && !el.classList.contains("a-lato")) queueMicrotask(() => { if (d.aperta && !el.contains(document.activeElement)) corpo.focus({ preventScroll: true }); });
      /* il pulsante segnato data-invio risponde a Invio. Un momento dopo, non subito: una finestra che si apre da sola non deve sparire
         con l'Invio che si stava già battendo, prima di averla letta */
      const b = suComputer() && corpo.querySelector("[data-invio]");
      if (b) setTimeout(() => { if (d.aperta && b.isConnected && document.activeElement === corpo) b.focus({ preventScroll: true }); }, 900);
    },
    /* aggiorna solo un pezzo del passo (es. il totale), senza ridisegnare tutto: niente salti, niente fuoco perso */
    pezzo(sel, html) { const x = corpo.querySelector(sel); if (x) x.innerHTML = html; },
    chiudi(silenzioso) {
      el.hidden = true; corpo.innerHTML = ""; chiedi.hidden = true;
      if (aperta === d) aperta = null;
      segnaPosto();
      if (chiave === "cosa") document.dispatchEvent(new Event("pannello:chiuso"));
      if (!silenzioso) onChiudi();
      /* dopo che la pagina si è ridisegnata, e solo se non si è aperta un'altra finestra. Un attimo dopo, non subito: l'Invio che ha chiuso
         la finestra è ancora in viaggio, e finirebbe nel campo o sul pulsante appena ripreso */
      setTimeout(() => {
        const a = document.activeElement, rendi = rendiFuoco; if (aperta || !rendi) return;
        rendiFuoco = null; if (!a || a === document.body || el.contains(a)) rendi();
      }, 50);
    },
    via: () => congeda(el, d),
    get aperta() { return aperta === d && !el.hidden; },
  };
  el.querySelector(".passi-x").onclick = () => esci(() => congeda(el, d));
  el.onclick = e => { if (e.target === el && daBasso(el)) esci(() => congeda(el, d)); };   // toccando la pagina dietro, il foglio si chiude
  tiraGiu(el, d, esci);
  chiedi.onclick = e => {
    if (e.target.closest("[data-passi-esci]")) { chiedi.hidden = true; poi(); }
    else if (e.target.closest("[data-passi-resta]") || e.target === chiedi) chiedi.hidden = true;   // anche toccando fuori dal foglio si resta
  };
  el.querySelector(".passi-ind").onclick = () => onIndietro && onIndietro();
  corpo.onclick = lavora(onClick);
  corpo.oninput = lavora(onInput);
  corpo.onchange = lavora(onCambio);   // un numero scritto vale quando si è finito di scriverlo
  aperta = d;
  return d;
}
/* ---------- il foglio del telefono: scende da dove è salito, e si può tirare giù col dito ---------- */
const fermaSalita = foglio => foglio.getAnimations && foglio.getAnimations().filter(a => a.id === "sale").forEach(a => a.cancel());
const daBasso = el => el.classList.contains("dal-basso") && !suComputer();
const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* di quanto il foglio è più giù del suo posto in questo momento: mentre sta ancora salendo lo si può già prendere, o chiudere */
const dovE = el => { try { return Math.max(0, new DOMMatrix(getComputedStyle(el.querySelector(".passi-scheda")).transform).m42); } catch (_) { return 0; } };
/** Chiude con un movimento, da dove il foglio si trova adesso; dove non serve, chiude e basta. */
function congeda(el, d, da = dovE(el)) {
  const foglio = el.querySelector(".passi-scheda");
  if (!daBasso(el) || calmo() || !foglio.animate || !foglio.offsetHeight) return d.chiudi();   // un foglio che non si vede non ha da dove scendere
  if (el.classList.contains("via")) return;
  fermaSalita(foglio); el.classList.add("via");   // da qui gli avvisi tornano in basso, e un colore che deve scendere aspetta che il foglio sia giù (css/telaio.css)
  document.body.classList.remove("passi-aperta"); document.body.classList.add("foglio-via");
  const alto = foglio.offsetHeight, moto = foglio.animate([{ transform: `translateY(${da}px)` }, { transform: `translateY(${alto + 12}px)` }],
    { duration: 140 + 120 * (1 - Math.min(1, da / alto)), easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" });
  let fatto = false;
  const fine = () => { if (fatto) return; fatto = true; document.body.classList.remove("foglio-via"); if (d.aperta) d.chiudi(); moto.cancel(); foglio.style.transform = ""; el.style.removeProperty("--velo-o"); el.classList.remove("via"); };
  moto.onfinish = moto.oncancel = fine; setTimeout(fine, 420);   // il movimento può non finire mai (app in secondo piano): si chiude comunque
}
function tiraGiu(el, d, esci) {
  const foglio = el.querySelector(".passi-scheda"); let g = null;
  const scorso = n => { for (let m = 0; n && n !== foglio.parentNode; n = n.parentNode) { m = Math.max(m, n.scrollTop || 0); if (n === foglio) return m; } return 0; };
  const lascia = chiudi => {
    const { giu } = g; g = null; foglio.classList.remove("in-mano");
    if (chiudi && !d.daSalvare()) return congeda(el, d, giu);
    foglio.style.transform = ""; el.style.removeProperty("--velo-o");   // torna su da solo (la transizione è nel CSS)
    if (chiudi) esci(() => congeda(el, d));
  };
  foglio.ontouchstart = e => {
    g = null; if (!daBasso(el) || el.classList.contains("via") || el.dataset.fase || e.touches.length > 1 || e.target.closest("input,textarea,select,.passi-chiedi,.ritaglio")) return;
    const t = e.touches[0], alto = foglio.getBoundingClientRect().top;
    g = { x: t.clientX, y: t.clientY, maniglia: t.clientY - alto < 34, scorso: scorso(e.target), giu: 0, tempo: e.timeStamp, velocita: 0, preso: false };
  };
  foglio.addEventListener("touchmove", foglio._tira = (vecchio => { if (vecchio) foglio.removeEventListener("touchmove", vecchio); return e => {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.preso) { if (!e.cancelable || !afferra({ dx, dy, scorso: g.scorso, maniglia: g.maniglia })) { g = null; return; } g.preso = true; g.y = t.clientY - dovE(el); fermaSalita(foglio); foglio.classList.add("in-mano"); }
    e.preventDefault();
    const giu = Math.max(0, t.clientY - g.y), dt = Math.max(1, e.timeStamp - g.tempo);
    g.velocita = g.velocita * 0.4 + ((giu - g.giu) / dt) * 0.6; g.tempo = e.timeStamp; g.giu = giu;
    foglio.style.transform = `translateY(${giu}px)`; el.style.setProperty("--velo-o", String(1 - Math.min(1, giu / foglio.offsetHeight)));
  }; })(foglio._tira), { passive: false });
  foglio.ontouchend = e => { if (!g) return; if (!g.preso) { g = null; return; } if (e.timeStamp - g.tempo > 90) g.velocita = 0; lascia(chiude({ giu: g.giu, alto: foglio.offsetHeight, velocita: g.velocita })); };
  foglio.ontouchcancel = () => { if (g && g.preso) lascia(false); g = null; };
}

export const finestraAperta = () => aperta;
/* un tocco dentro la finestra può cambiare la scheda: poi è lei a ridisegnarsi, quando ha finito. Se la scheda cambia da un'altra parte
   mentre la finestra è lì di fianco (sul computer), la si ridisegna da fuori */
let alLavoro = false;
const lavora = fai => e => { if (!fai) return; const era = alLavoro; alLavoro = true; try { return fai(e); } finally { alLavoro = era; } };
/** La finestra sta rispondendo a un tocco fatto dentro di lei. */
export const finestraAlLavoro = () => alLavoro;
/** C'è una finestra sopra a tutto (o sta ancora scendendo), o un modulo a metà nella pagina di fianco: non è il momento di aprirne un'altra da soli. */
export const occupata = () => ["passi-aperta", "foglio-via"].some(c => document.body.classList.contains(c)) || (!!aperta && aperta.daSalvare());
/** Prima di aprire un'altra cosa, cambiare pagina o scheda: se nella pagina di fianco c'è un modulo a metà si chiede, e fai() parte solo con
    «Esci senza salvare»; altrimenti parte subito. */
export function lasciando(fai) { aperta && aperta.chiave === "cosa" ? aperta.esci(fai) : fai(); }
/** Chiude la pagina di fianco, se ce n'è una (si è cambiato personaggio o parte della scheda). */
export function chiudiPannello() { if (document.body.classList.contains("pannello-aperto") && aperta) aperta.chiudi(true); }

/** Chiude la pagina di una cosa, di fianco sul computer o nel foglio sul telefono. */
export function chiudiCosa() { if (aperta && aperta.chiave === "cosa") aperta.chiudi(true); }

/** Griglia con le facce di un dado: data-tasto = valore. scelto: il valore già scelto, o i valori, se i dadi sono di più (evidenziati). */
export function tastierino(facce, scelto = null, attr = "data-tasto") {
  const col = facce >= 20 ? 5 : facce >= 10 ? 5 : facce >= 6 ? 4 : facce, gia = [scelto].flat();
  return `<div class="tasti" style="--col:${col}">${Array.from({ length: facce }, (_, i) => i + 1)
    .map(n => `<button type="button" class="tasto${gia.includes(n) ? " su" : ""}${n === facce ? " max" : ""}${n === 1 && facce === 20 ? " min" : ""}" ${attr}="${n}">${n}</button>`).join("")}</div>`;
}

/** Il conto di un tiro, come si legge: «15 + 2». */
export const conSegno = (dado, mod) => `${dado} ${mod < 0 ? "−" : "+"} ${Math.abs(mod)}`;

/** I dadi da riempire, disegnati: il primo vuoto è quello che riceve il prossimo tocco; toccandone uno pieno si svuota.
    colore: di chi tira. usato: con due dadi, il numero che conta (l'altro si spegne). */
export function caselleDadi(valori, n, facce, chiave, { colore = "cremisi", usato = null } = {}) {
  const v = Array.from({ length: n }, (_, i) => valori[i] === "" ? null : valori[i] ?? null), primoVuoto = v.indexOf(null), conta = v.indexOf(usato);
  return `<div class="caselle${n > 4 ? " tante" : ""}">${v.map((x, i) => `<button type="button" class="casella" data-casella="${chiave}" data-i="${i}" aria-label="Dado ${i + 1}${x === null ? "" : `: ${x}`}">${dado(facce, x, { colore, ora: i === primoVuoto, scartato: usato !== null && conta >= 0 && i !== conta })}</button>`).join("")}</div>`;
}

/** Il risultato che si rivela, con il suo medaglione. festa: con le scintille. */
const ESITI = { attesa: ["clessidra", "grigio"], colpito: ["bersaglio", "cremisi"], critico: ["fulmine", "ocra"], mancato: ["scudo", "grigio"], danno: ["goccia", "cremisi"],
  cura: ["cuore", "verde"], sconfitto: ["teschio", "ferro"], salvo: ["cuore", "verde"], caduta: ["teschio", "cremisi"] };
export const rivelazione = (tipo, titolo, sotto = "", { festa = tipo === "critico" } = {}) => momento(medaglio(...(ESITI[tipo] || ESITI.attesa)), titolo, sotto, { festa });

/** Vibrazione breve, se il telefono la permette. */
export function vibra(schema) { try { navigator.vibrate && navigator.vibrate(schema); } catch (_) {} }
