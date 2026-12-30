/* Finestra a passi per lo scontro: una domanda alla volta, a tutto schermo, senza scorrere la pagina sotto.
   Ogni flusso (attacco, iniziativa, oggetto…) tiene il suo stato e chiede alla finestra di mostrare il passo giusto.

     const d = finestra({ chiave: "attacco", titolo: "Attacco", onChiudi });
     d.mostra(html, { passo: 2, di: 4, indietro: true });   // ridisegna solo il contenuto, con un piccolo scorrimento
     d.chiudi();

   Con rinfresca: () => … la finestra si aggiorna quando la scheda cambia da sola («Annulla», un altro telefono, il master).
   Dove si scrive (modifica scheda, editor dei mostri) si passa anche modificata: () => vero se c'è qualcosa di non salvato.
   Allora la × non chiude subito: chiede "Hai modifiche non salvate", con "Continua a modificare" ed "Esci senza salvare".

   Sul computer la pagina di una cosa della scheda (chiave "cosa") non copre niente: si apre nella colonna di destra, accanto alla sua riga, e la
   scheda resta tutta usabile. Chi sta per cambiare cosa, pagina o scheda passa da lasciando(…), così un modulo a metà non si perde.

   Tastierini: al posto della tastiera del telefono, una griglia con tutte le facce del dado: un tocco e basta. */

import { icona } from "./icone.js";
import { alCambioSchermo, ricordaFuoco, suComputer } from "./schermo.js";

const $ = id => document.getElementById(id);
let aperta = null;   // la finestra aperta adesso (una alla volta)
let rendiFuoco = null;   // sul computer una finestra prende il fuoco; chiudendosi lo rende a chi l'aveva
const ACCANTO = new Set(["cosa"]);   // quelle che sul computer si aprono di fianco

/* sopra a tutto, o di fianco: si rifà il conto a ogni apertura e quando la finestra del browser si allarga o si stringe */
function segnaPosto() {
  const el = $("passi"), su = !!aperta && !el.hidden, lato = su && suComputer() && ACCANTO.has(aperta.chiave);
  if (el) { el.classList.toggle("a-lato", lato); el.setAttribute("aria-modal", String(!lato)); }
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
      <div class="passi-corpo" tabindex="-1"></div>
      <div class="passi-chiedi" hidden><div role="alertdialog" aria-labelledby="passiChiediTit"><b id="passiChiediTit">Hai modifiche non salvate</b>
        <button class="btn up" type="button" data-passi-resta>Continua a modificare</button><button class="btn rosso" type="button" data-passi-esci>Esci senza salvare</button></div></div></div>`;
    document.body.appendChild(el);
  }
  const corpo = el.querySelector(".passi-corpo"), chiedi = el.querySelector(".passi-chiedi");
  /* se la finestra dice di avere modifiche non salvate, prima di uscire si chiede. Un errore nel controllo non deve mai
     lasciarla senza uscita: in quel caso si esce e basta */
  const daSalvare = () => { try { return !!(modificata && modificata()); } catch (_) { return false; } };
  let poi = null;   // che cosa fare dopo «Esci senza salvare»
  const esci = fai => { if (!daSalvare()) return fai(); poi = fai; chiedi.hidden = false; chiedi.querySelector("[data-passi-resta]").focus(); };
  const d = {
    chiave, esci, daSalvare, rinfresca,
    mostra(html, { passo = 0, di = 0, indietro = false, nuovoPasso = true, tono = "" } = {}) {
      el.querySelector(".passi-tit b").textContent = titolo;
      el.querySelector(".passi-pallini").innerHTML = di ? Array.from({ length: di }, (_, i) => `<i class="${i < passo ? "fatto" : ""}${i === passo - 1 ? " ora" : ""}"></i>`).join("") : "";
      el.querySelector(".passi-ind").hidden = !indietro;
      el.dataset.tono = tono; el.dataset.chiave = chiave;   // lo stile può allargare una finestra precisa (l'editor dei mostri su PC)
      corpo.innerHTML = `<div class="passo${nuovoPasso ? " entra" : ""}">${html}</div>`;
      el.hidden = false; segnaPosto();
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
    get aperta() { return aperta === d && !el.hidden; },
  };
  el.querySelector(".passi-x").onclick = () => esci(() => d.chiudi());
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
export const finestraAperta = () => aperta;
/* un tocco dentro la finestra può cambiare la scheda: poi è lei a ridisegnarsi, quando ha finito. Se la scheda cambia da un'altra parte
   mentre la finestra è lì di fianco (sul computer), la si ridisegna da fuori */
let alLavoro = false;
const lavora = fai => e => { if (!fai) return; const era = alLavoro; alLavoro = true; try { return fai(e); } finally { alLavoro = era; } };
/** La finestra sta rispondendo a un tocco fatto dentro di lei. */
export const finestraAlLavoro = () => alLavoro;
/** C'è una finestra sopra a tutto, o un modulo a metà nella pagina di fianco: non è il momento di aprirne un'altra da soli. */
export const occupata = () => document.body.classList.contains("passi-aperta") || (!!aperta && aperta.daSalvare());
/** Prima di aprire un'altra cosa, cambiare pagina o scheda: se nella pagina di fianco c'è un modulo a metà si chiede, e fai() parte solo con
    «Esci senza salvare»; altrimenti parte subito. */
export function lasciando(fai) { aperta && aperta.chiave === "cosa" ? aperta.esci(fai) : fai(); }
/** Chiude la pagina di fianco, se ce n'è una (si è cambiato personaggio o parte della scheda). */
export function chiudiPannello() { if (document.body.classList.contains("pannello-aperto") && aperta) aperta.chiudi(true); }

/** Chiude la pagina di una cosa, di fianco sul computer o nel foglio sul telefono. */
export function chiudiCosa() { if (aperta && aperta.chiave === "cosa") aperta.chiudi(true); }

/** Griglia con le facce di un dado: data-tasto = valore. scelto: il valore già scelto (evidenziato). */
export function tastierino(facce, scelto = null, attr = "data-tasto") {
  const col = facce >= 20 ? 5 : facce >= 10 ? 5 : facce >= 6 ? 4 : facce;
  return `<div class="tasti" style="--col:${col}">${Array.from({ length: facce }, (_, i) => i + 1)
    .map(n => `<button class="tasto${n === scelto ? " su" : ""}${n === facce ? " max" : ""}${n === 1 && facce === 20 ? " min" : ""}" ${attr}="${n}">${n}</button>`).join("")}</div>`;
}

/** Riga dei dadi da riempire: [5][3][ ] — il primo vuoto è quello che riceve il prossimo tocco. */
export function caselleDadi(valori, n, facce, chiave) {
  const primoVuoto = Array.from({ length: n }, (_, i) => valori[i]).findIndex(v => v == null || v === "");
  return `<div class="caselle">${Array.from({ length: n }, (_, i) => {
    const v = valori[i]; const vuoto = v == null || v === "";
    return `<button class="casella${vuoto ? "" : " piena"}${i === primoVuoto ? " ora" : ""}" data-casella="${chiave}" data-i="${i}" aria-label="Dado ${i + 1}${vuoto ? "" : `: ${v}`}"><small>d${facce}</small><b>${vuoto ? "" : v}</b></button>`;
  }).join("")}</div>`;
}

/** Il risultato che si rivela: colpito, critico, mancato, danno, cura, attesa, ognuno con la sua icona (js/icone.js).
    segno: un'altra icona, quando quella del tipo direbbe la cosa sbagliata. L'animazione la fa il CSS (e si spegne con "riduci movimento"). */
export function rivelazione(tipo, titolo, sotto = "", segno = tipo) {
  return `<div class="rivela ${tipo}" role="status"><div class="rivela-segno" aria-hidden="true">${icona(segno)}</div><b>${titolo}</b>${sotto ? `<span>${sotto}</span>` : ""}</div>`;
}

/** Vibrazione breve, se il telefono la permette. */
export function vibra(schema) { try { navigator.vibrate && navigator.vibrate(schema); } catch (_) {} }
