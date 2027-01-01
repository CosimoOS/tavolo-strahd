/* La cornice dell'app: dove si è, dove si può andare, chi si ha davanti. È l'unico posto in cui telefono e computer sono diversi:
     sul computer  a sinistra lo stendardo, sotto il menu con le parole; quello che si apre arriva da destra
     sul telefono  la pagina a tutto schermo, lo stendardo arrotolato in cima, il menu in basso con le sole icone
   Le pagine di chi gioca le scrive js/pagine/gioco.js; le altre (Scontro, Tavolo, Bestiario, Oggetti, Campagna) le disegna ognuna il suo
   modulo dentro il proprio <main>, che qui si accende e si spegne. Che cosa succede toccando lo decide js/scheda.js.
     F: { sezione(), master, davanti() c'è una scheda, dati(), altro(), io(), haMagia(), diretta(), lotta(), voceMagia } */
import { alCambioSchermo, suComputer } from "./schermo.js";
import { gesto } from "./disegno/gesti.js";
import { metti } from "./disegno/morph.js";
import { esc, ico, sten, stemma, tinte, FR } from "./disegno/pezzi.js";
import { PAGINE_GIOCO, altro, grande, stretta } from "./pagine/gioco.js";
import { htmlMonete } from "./regole/monete.js";

const $ = id => document.getElementById(id);
export const GIOCO = [["scheda", "Scheda", "scheda"], ["azioni", "Azioni", "scontro"], ["magia", "Incantesimi", "magia"], ["abilita", "Abilità", "dadi"], ["privilegi", "Privilegi", "abilita"], ["zaino", "Inventario", "zaino"], ["note", "Note", "penna"]];
export const MASTER = [["tavolo", "Tavolo", "tavolo"], ["scontro", "Scontro", "scontro"], ["bestiario", "Bestiario", "bestiario"], ["oggetti", "Oggetti", "boccetta"], ["altro", "Campagna", "campagna"]];
export const PAGINE = GIOCO.map(v => v[0]);
/* sul telefono queste due sono la metà di un'altra pagina: non hanno una voce loro nel menu, si accende quella */
const verso = (da, a) => da < 0 || a < 0 || da === a ? 0 : a > da ? 1 : -1;
const META = { magia: "azioni", privilegi: "abilita" };
const VISTE = { scontro: "vistaScontro", tavolo: "vistaTavolo", bestiario: "vistaBestiario", oggetti: "vistaOggetti", altro: "vistaAltro" };
let F = null, scorsa = false;
/** Lo spazio che scorre adesso: la pagina davanti. */
export const pagina = () => document.querySelector("#app > .corpo:not([hidden])");
export const inCima = (piano = false) => { const p = pagina(); if (p) p.scrollTo({ top: 0, behavior: piano && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" }); };

/** La pagina nuova arriva dalla parte della sua voce nel menu, invece di comparire di scatto. Solo posizione e trasparenza: il telefono non ridisegna niente. */
export function entra(da, a) {
  const p = pagina(), l = voci().map(v => v[0]), posto = s => l.indexOf(!suComputer() && META[s] || s), v = verso(posto(da), posto(a)) * (suComputer() ? 8 : 22);
  if (!p || !p.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  p.animate([{ opacity: 0, transform: suComputer() ? `translateY(${v}px)` : `translateX(${v}px)` }, { opacity: 1, offset: .55 }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
}
/** Le voci del menu di adesso: per chi gioca le sue pagine, per il master le sue (o quelle della scheda che sta guardando). */
export const voci = () => (F.master() && !F.davanti() ? MASTER : GIOCO).filter(([k]) => suComputer() || !META[k]);
function menu(sez) {
  const l = voci(), tel = !suComputer(), ora = sez === "scontro" && F.davanti() ? "azioni" : tel && META[sez] || sez, i = l.findIndex(v => v[0] === ora), magia = F.haMagia();
  return `<nav class="menu${i < 0 ? " nessuna" : ""}" id="barra" data-mk="menu" style="--i:${Math.max(0, i)};--n:${l.length}" aria-label="Pagine">${l.map(([k, n, f]) => `<button type="button" data-vai="${k}"${k === ora ? ` aria-current="page"` : ""}${k === "magia" && !magia ? ` class="spenta"` : ""}>${ico(f)}<span>${n}</span></button>`).join("")}</nav>`;
}
/** L'icona di una voce fa il suo gesto: si chiama quando la si è toccata. */
export function muoviVoce(k) {
  const v = [...GIOCO, ...MASTER].find(x => x[0] === k); if (v) gesto(document.querySelector(`#barra [data-vai="${k}"]`), v[2]);
}
/* la striscia sopra il menu: uno scontro in corso, o il master che guarda una scheda e torna al suo tavolo */
function diretta() {
  const d = F.diretta(); if (!d) return "";
  return `<button type="button" class="diretta" data-mk="diretta" data-vai="${d.vai}" style="${tinte(d.tinta)}">${d.segno}<span><b>${esc(d.titolo)}</b><small>${esc(d.sotto)}</small></span>${FR}</button>`;
}
function classe(sez) {
  if (!suComputer()) return F.master() && !F.davanti() ? (sez === "scontro" && F.lotta() ? " appesa" : " sgombra") : sez === "scheda" ? " prima" : sez === "scontro" ? " turni-su" : "";
  return ["tavolo", "azioni", "magia", "zaino"].includes(sez) ? " larga" : sez === "scontro" ? " appesa" : ["bestiario", "oggetti", "altro"].includes(sez) && F.master() ? " piena" : "";
}
function corpi(sez, D) {
  const mia = D && PAGINE_GIOCO[sez], tel = !suComputer(), k = tel && META[sez] || sez, cl = classe(sez);
  return (mia ? `<main class="corpo${cl}" id="corpo" data-mk="gioco-${k}-${esc(D.C.id || D.C.name)}"><div class="pag">${mia({ tel }, D)}</div></main>` : "")
    + Object.entries(VISTE).map(([s, id]) => `<main class="corpo${s === sez && !mia ? cl : ""}" id="${id}" data-mk="${id}" data-fermo${s === sez && !mia ? "" : " hidden"}></main>`).join("");
}
/** Ridisegna la cornice e, se si sta guardando una scheda, la sua pagina. Tocca solo ciò che è cambiato. */
export function telaio() {
  if (!F) return;
  const sez = F.sezione(), tel = !suComputer(), D = F.davanti() ? F.dati() : null, luna = F.master() && !F.davanti(), app = $("app"), io = F.io();
  const vista = $("vistaScheda"); vista.classList.toggle("tel", tel); vista.classList.toggle("pc", !tel);
  app.classList.toggle("argento", luna); app.style.cssText = tinte(D ? D.C.stemma : "dm");
  if (!D && !luna) return metti(app, `${corpi(sez, null)}<div class="tel-sotto" data-mk="sotto"></div>${menu(sez)}`);
  const stendardo = luna ? sten({ el: "button", cl: "corto luna", tinta: "dm", nome: io.nome, att: `data-mk="luna" data-conto aria-label="${esc(io.nome)}, master: chi sei"`, dentro: `${stemma("dm")}<b class="nome">${esc(io.nome)}</b><small>Master</small>` })
    : D && !tel ? `${grande(D)}${F.master() || sez === "scontro" ? "" : altro(F.altro())}` : "";
  metti(app, tel ? `${corpi(sez, D)}${D ? stretta(D, sez === "scheda" && !scorsa) : ""}<div class="tel-sotto" data-mk="sotto"></div>${diretta()}${menu(sez)}`
    : `<aside class="lato" data-mk="lato">${stendardo}${menu(sez)}${diretta()}<div class="piede"><button type="button" data-cerca>${ico("cerca")}Cerca</button><button type="button" data-conto>${ico("esci")}Esci</button></div></aside>${corpi(sez, D)}<div class="velo" data-mk="velo" data-chiudi-pannello></div>`);
  const purse = $("purse"); if (purse && !purse.firstChild) purse.innerHTML = htmlMonete();
}
export function avviaTelaio(f) {
  F = f;
  /* sul telefono, scorsa la prima pagina, lo stendardo si arrotola in cima (gli eventi di scorrimento non risalgono: si ascoltano scendendo) */
  $("app").addEventListener("scroll", e => {
    if (e.target.id !== "corpo") return; const su = e.target.scrollTop > 230; if (su !== scorsa) { scorsa = su; const s = document.querySelector("#app > .stretta"); if (s) s.classList.toggle("via", F.sezione() === "scheda" && !scorsa); }
  }, true);
  alCambioSchermo(() => { scorsa = false; });
}
export const ripartiDallAlto = () => { scorsa = false; };
