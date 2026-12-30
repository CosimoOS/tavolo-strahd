/* I pezzi con cui si disegna la versione per computer (js/pc/): gli stessi dappertutto, così titoli, tabelle e comandi sono uguali in ogni parte.
   L'aspetto sta in css/pc.css. */
import { icona } from "../icone.js";
import { smalti, stemma } from "../stemmi.js";

export const $ = id => document.getElementById(id);
export function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
export const attr = t => esc(t).replace(/"/g, "&quot;");

/** Riscrive un pezzo della pagina (l'elemento, o il suo id) solo se è cambiato: così lo scorrimento, il fuoco e il puntatore restano dove
    sono. chiave: che cosa confrontare al posto dell'html (gli stemmi hanno dentro un numero diverso ogni volta). */
const fatti = new WeakMap();
export function pezzo(dove, html, chiave = html) {
  const el = typeof dove === "string" ? $(dove) : dove; if (!el || (fatti.get(el) === chiave && el.childNodes.length)) return false;
  fatti.set(el, chiave); el.innerHTML = typeof html === "function" ? html() : html; return true;
}

/* ---------- lo stendardo: il segno di chi si ha davanti, con i suoi colori (css/pc.css, .st e .tm; i piccoli pennoni in css/pc-tavolo.css) ---------- */
/** I colori da dare a uno stendardo, dallo stemma (js/stemmi.js) o già fatti: { chiaro, campo, scuro }. Si scrivono nello style dell'elemento. */
export const colori = c => { const s = typeof c === "string" ? smalti(c) : c; return `--st-chiaro:${s.chiaro};--st-campo:${s.campo};--st-scuro:${s.scuro}`; };
/** Il campo di chi non ha uno stemma: i nemici color ferro, gli alleati verde (il colore della losanga lo dà il CSS, .tm[data-filo]). */
export const CAMPI = { nemico: { chiaro: "#514759", campo: "#2b2533", scuro: "#131017" }, alleato: { chiaro: "#4f8a6c", campo: "#23493a", scuro: "#0f231b" } };
/** Lo stemma di chi non ne ha uno (una creatura): una losanga araldica del suo colore. */
export const segnoCreatura = `<svg viewBox="0 0 56 66" aria-hidden="true"><path d="M28 5 51 33 28 61 5 33z" fill="var(--st-segno)"/><path d="M28 5 51 33 28 61 5 33z" fill="none" stroke="var(--st-filo-2)" stroke-width="2.4"/><path d="M28 14 43.500 33 28 52 12.500 33z" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.3"/></svg>`;
/** La testa delle pagine del master: a sinistra lo stendardo (di chi, con che titolo, una riga sotto), a destra i comandi.
    segno: il nome di uno stemma, o un disegno già fatto · tinte: i colori del campo, se non sono quelli dello stemma · filo: "luna", "oro", "ferro" o "verde", l'orlo. */
export const testaMaster = ({ segno = "dm", tinte = segno, titolo: t, sotto = "", comandi = "", filo = "luna", classe = "" }) =>
  `<header class="sc-testa tm ${classe}" data-filo="${filo}" style="${colori(tinte)}"><div class="tm-stendardo"><span class="tm-stemma" aria-hidden="true">${segno.startsWith("<svg") ? segno : stemma(segno, { piena: true })}</span>
    <div class="tm-chi"><h1>${t}</h1>${sotto ? `<p>${sotto}</p>` : ""}</div></div>${comandi ? `<div class="sc-comandi">${comandi}</div>` : ""}</header>`;

export const losanga = (piena, doppia) => `<i class="losanga${piena ? " piena" : ""}${doppia ? " doppia" : ""}" aria-hidden="true"></i>`;
/** Le losanghe di una cosa che si conta: le riempie js/scheda.js (vuote = disponibili). */
export const pips = (k, max) => `<span class="pips" data-res="${attr(k)}" data-max="${max}"></span>`;
/** Un numero o una parola dentro una riga, che porta alla sua pagina. testo è già html. */
export const dato = (apri, testo, spiega = "") => `<button type="button" class="pc-dato" data-apri="${attr(apri)}"${spiega ? ` title="${attr(spiega)}"` : ""}>${testo}</button>`;
/** Il titolo di un blocco: accanto un'annotazione, in fondo alla riga i comandi. */
export const titolo = (testo, accanto = "", comandi = "") => `<div class="pc-tit"><h2>${testo}</h2>${accanto ? `<p>${accanto}</p>` : ""}${comandi}</div>`;
export const vuoto = t => `<p class="pc-vuoto">${t}</p>`;
export const piu = (dove, etichetta, testo = "Aggiungi") => `<button type="button" class="pc-piu" ${dove} aria-label="${attr(etichetta)}">${icona("piu")}${testo}</button>`;

/* ---------- tabelle: una riga porta alla pagina di quella cosa, con il mouse da qualunque punto, con la tastiera dal nome ---------- */
export const tabella = (classe, colonne, righe) => `<table class="tb ${classe}">${colonne ? `<thead><tr>${colonne.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead>` : ""}<tbody>${righe}</tbody></table>`;
export const riga = (apri, celle, extra = "") => `<tr${apri ? ` data-apri="${attr(apri)}"` : ""}${extra}>${celle}</tr>`;
export const nome = (apri, n, dopo = "") => `<th scope="row">${apri ? `<button type="button" class="tb-nome" data-apri="${attr(apri)}">${esc(n)}</button>` : esc(n)}${dopo}</th>`;
