/* Le righe di ciò che un personaggio può fare: le stesse nella pagina Azioni (js/pagine/gioco.js) e durante uno scontro (js/possibilita.js), così
   chi impara l'una sa già usare l'altra. Che cosa c'è scritto lo decide js/regole/azioni.js: qui sta come si disegna.
     D: { C, S } il personaggio e la sua scheda · r: una riga di azioni(…) · att: gli attributi del pulsante, cioè che cosa succede toccandola */
import { posti } from "../regole/losanghe.js";
import { definizione } from "../regole/oggetti.js";
import { sagoma } from "../regole/qualeFigura.js";
import { conUnita, staccaPiu } from "../regole/testo.js";
import { vociStemma } from "../stemmi.js";
import { FR, conLettere, conPiu, esc, ico, los, medaglio, riga } from "./pezzi.js";

export const inFila = (...v) => v.filter(Boolean).join(", ");
export const colore = C => vociStemma(C.stemma).colore;
export const usi = (S, k, max, x = {}) => los(k, max, posti((S.segni || {})[k], S[k], max, x.avere), x);
/** Il quadratino accanto al nome di una cosa magica: +1, +2, +3, o una stella quando è magica senza bonus. d: la sua definizione. */
export const magicoDi = ({ d }) => { if (!d) return ""; const n = (d.arma && d.arma.magic) || (d.difesa && d.difesa.bonus) || 0; return n > 0 ? `+${n}` : d.raro || d.sint ? "*" : ""; };
/** Il nome con il suo quadratino: un +1 scritto in fondo al nome lo diventa, così si legge una volta sola. */
export const nomeMagico = (nome, segno) => { const [n, suo] = staccaPiu(nome); return conPiu(esc(n), suo || segno); };

/* i gruppi aperti: restano come li si è lasciati finché l'app è aperta, dentro e fuori da uno scontro */
const aperti = new Set();
export const apriGruppo = id => { if (!aperti.delete(id)) aperti.add(id); };
export const gruppoAperto = id => aperti.has(id);

/* a destra, quanto resta o quanto costa: le losanghe degli usi, un numero quando sono tanti, il livello dello slot */
const resta = (S, r, ferme) => r.uso ? (r.uso.numeri ? `<span class="n">${r.uso.restano}<span>/${r.uso.max}</span></span>` : usi(S, r.uso.k, r.uso.max, { ferme })) : r.liv ? `<span class="n">${r.liv}°</span>` : r.slot ? `<span class="poco">slot</span>` : "";
const inColonna = (colpire, danni) => `<span class="n">${esc(colpire)}</span><span class="n">${esc(danni || "—")}</span>`;

/** Una cosa che si fa: la figura, il nome, che cosa fa in una riga, e a destra quanto resta; se è un attacco, i suoi due numeri.
    sotto: che cosa scrivere al posto della sua riga · ferme: le losanghe si guardano e basta · giu: si apre lì sotto. Senza att si legge e basta. */
export function mossa({ C, S }, r, { att = "", sotto = "", cl = "", ferme = false, giu = false } = {}) {
  const prima = medaglio(r.figura, colore(C), { piatto: true, usi: r.spenta ? 0 : r.uso ? r.uso.restano / Math.max(1, r.uso.max) : null }), n = conLettere(esc(r.nome), r.conc ? "C" : "");
  const s = sotto || esc(r.spenta || conUnita(r.breve)), classi = `${r.spenta ? " spenta" : ""}${cl}`;
  if (r.num) return `<button type="button" class="riga att${/^CD/.test(r.num.colpire) ? " cd" : ""}${classi}" ${att}>${prima}<span><b>${n}</b><small>${s}</small></span>${inColonna(r.num.colpire, r.num.danni)}</button>`;
  return riga({ cl: `mossa${classi}`, apre: att, prima, n, s, dopo: resta(S, r, ferme) || (giu ? ico("giu", "freccia") : "") });
}
/** Un'arma, da tabellaAttacchi: di che danni è, e i due numeri in colonna. piu: che altro dire nella stessa riga; oro: ciò che adesso si aggiunge a ogni colpo. */
export function arma({ C, S }, a, { att = "", cl = "", piu = [], oro = "" } = {}) {
  const el = att ? "button" : "div", magico = a.magico ? `+${a.magico}` : /\+\d/.test(a.nome) ? "" : magicoDi({ d: definizione(S, a.nome) });
  return `<${el}${att ? ` type="button" ${att}` : ""} class="riga att${att ? "" : " ferma"}${cl}">${medaglio(sagoma(S, a.nome, a.distanza), colore(C), { piatto: true })}<span><b>${nomeMagico(a.nome, magico)}</b><small>${esc(inFila(a.tipo, ...a.anche, a.distanza && "a distanza", ...piu))}</small>${oro ? `<small class="oro">${esc(oro)}</small>` : ""}</span>${inColonna(a.colpire, a.danni)}</${el}>`;
}
/** Tante cose insieme: chiuso dice i nomi. dentro: le righe da mostrare quando è aperto; vai: invece di aprirsi porta a un'altra pagina. */
export const gruppo = ({ titolo = "", nomi, nota = "" }, { att, su = false, vai = false, dentro = "", cl = "" }) => `<button type="button" class="riga mossa gruppo${su ? " aperto" : ""}${cl}" ${att}${vai ? "" : ` aria-expanded="${su}"`}><span>${titolo ? `<b>${esc(titolo)}</b>` : ""}${su && titolo ? "" : `<small class="una">${esc(nomi.join(", "))}</small>`}${nota ? `<small>${esc(nota)}</small>` : ""}</span><span class="dopo"><span class="n">${nomi.length}</span>${vai ? FR : ico("giu", "freccia")}</span></button>${su ? dentro : ""}`;
/** Gli slot, una riga sola per tutti: si tocca e si apre il foglio con le losanghe grandi. Tanti livelli si scrivono a numeri. */
export function rigaSlot(S, l) {
  if (!l.length) return ""; const tanti = l.length > 3 || l.reduce((n, s) => n + s.max, 0) > 10;
  return `<button type="button" class="slot-r" data-apri="slot" data-mk="slot"><span class="che">Slot</span>${l.map(s => `<span class="con-slot"><small>${s.liv}°</small>${tanti ? `<span class="n">${s.restano}/${s.max}</span>` : usi(S, s.k, s.max, { ferme: true })}<span class="sr">, ${s.restano} su ${s.max}</span></span>`).join("")}</button>`;
}
