/* Il gruppo davanti al master: gli stendardi del Tavolo e i pezzi di un personaggio (il cuore e lo scudo, tiri salvezza, come sta), uguali nel
   Tavolo e nello scontro. Danni e cure si segnano toccando il cuore (js/cose/pf.js): si vedono subito anche sul telefono di chi gioca, e per
   qualche secondo si possono annullare.
   Condizioni, concentrazione, temporanei e indebolimento si aprono toccandoli (js/cose/stato.js, passando da apriDi in js/scheda.js).
     F: riepilogo (i numeri di uno), stato (la sua scheda), colpisci, cura, modifica, avvisa, conAnnulla, apriScheda */
import { PERSONAGGI, gruppoAttuale } from "../personaggi/index.js";
import { persona } from "../regole/gruppo.js";
import { clone } from "../regole/base.js";
import { differenze, rimetti } from "../regole/annulla.js";
import { senzaConcentrazione } from "../regole/modifiche.js";
import { dettoDivisi } from "../regole/insieme.js";
import { comeSta, dettoPf, salvezze as datiTs } from "../regole/tavolo.js";
import { suComputer } from "../schermo.js";
import { cuore, esc, scudo, sten, stemma } from "../disegno/pezzi.js";
import { medaglioni, righeRisorse, stato } from "./gioco.js";

let F = null;
export function avviaGruppoMaster(f) { F = f; }
export const apriSchedaPg = k => F.apriScheda(k);
export const classeDi = r => /\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`;
export const chiGiocaPg = k => { const g = gruppoAttuale(); return persona(g, (g.personaggi[k] || {}).di); };
export const quantoPf = (hp, max) => Math.max(0, Math.min(1, hp / Math.max(1, max))).toFixed(3);
const maiuscola = t => t ? t[0].toUpperCase() + t.slice(1) : "";

/* ---------- gli stendardi ---------- */
/* stesi in orizzontale, da un'asta sola: così il Tavolo non si confonde con l'ingresso, dove pendono dall'alto. Il colore parte dall'asta e
   arriva fin dove arrivano i punti ferita. Come sta prende il posto della classe: è la cosa che il master cerca. In fondo il cuore e lo scudo,
   come sullo stendardo di chi gioca: il cuore segna danni e cure, il resto apre il personaggio */
const teso = (r, su) => { const s = comeSta(r), primo = s[0] && (s[0].tono === "conc" ? "Concentrato" : maiuscola(s[0].testo)), tutto = esc(s.map(x => x.testo).join(", "));
  return sten({ cl: `teso${su ? " su" : ""}`, tinta: r.stemma, quanto: quantoPf(r.hp, r.max), nome: r.nome, att: `data-mk="pg-${esc(r.id)}"`,
    dentro: `${stemma(r.stemma, { piena: true })}<button type="button" class="apre" data-tav-pg="${esc(r.id)}" ${suComputer() ? `aria-pressed="${su}" ` : ""}title="${tutto}" aria-label="${esc(r.nome)}, ${esc(classeDi(r))}${s.length ? `, ${tutto}` : ""}, percezione passiva ${r.pp}"><b class="nome">${esc(r.nome)}</b>${primo ? `<span class="sta">${esc(primo)}${s.length > 1 ? " e altro" : ""}</span>` : `<small>${esc(classeDi(r))}</small>`}<small class="perc">Percezione <b>${r.pp}</b></small></button>
      <button type="button" class="due"${su ? " data-cuore" : ""} data-apri="pf@${esc(r.id)}" aria-label="${esc(r.nome)}: ${r.hp} punti ferita su ${r.max}${r.temp ? `, più ${r.temp} temporanei` : ""}. Segna danni e cure">${cuore(r.hp / Math.max(1, r.max), r.hp)}${r.temp ? `<span class="spalla n">+${r.temp}</span>` : ""}<small>su ${r.max}</small></button><span class="due" role="img" aria-label="Classe Armatura ${r.ca}">${scudo(r.ca)}<small>CA</small></span>` }); };
const lontano = k => { const P = PERSONAGGI[k]; return sten({ el: "button", cl: "teso via", tinta: P.stemma, quanto: 0, att: `data-congedato="${esc(k)}" data-mk="via-${esc(k)}" aria-label="${esc(P.name)}, in congedo"`, dentro: `${stemma(P.stemma)}<b>${esc(P.name)}</b><small>in congedo</small>` }); };
/** Tutti stesi, uno sotto l'altro; chi è in congedo resta in fondo, corto e senza colore. */
export const tesi = (gruppo, via, scelto) => `<div class="tesi${scelto ? " scelto" : ""}">${gruppo.map(p => teso(p, p.id === scelto)).join("")}${via.map(lontano).join("")}</div>`;

/* ---------- un personaggio ---------- */
/** In testa a chi il master ha davanti nello scontro, personaggio o creatura: chi è, il cuore che segna danni e cure, lo scudo.
    pf: { ora, max, temp, quanti }: con «quanti» è il cuore di un branco, che li colpisce insieme (il suo ognuno ce l'ha sotto, js/nemici.js)
    segna, difesa: gli attributi dei due pulsanti; lo scudo può non esserlo */
export const davanti = ({ segno, nome, sotto, pf, segna, ca, difesa = "" }) => `<header class="davanti"><div class="ste-t di-chi"><div class="ste-g">${segno}</div><div><h2>${esc(nome)}</h2><p class="poco">${sotto}</p></div></div>
  <div class="due-f"><button type="button" data-cuore ${segna} aria-label="${esc(nome)}: ${pf.quanti ? `${pf.quanti} in campo, ` : ""}${pf.ora} punti ferita su ${pf.max}${pf.temp ? `, più ${pf.temp} temporanei` : ""}. Segna danni e cure${pf.quanti ? " a più d'uno insieme" : ""}">${cuore(pf.ora / Math.max(1, pf.max), pf.quanti ? `×${pf.quanti}` : pf.ora)}${pf.temp ? `<span class="spalla n">+${pf.temp}</span>` : ""}<small>${pf.quanti ? "insieme" : `su ${pf.max} PF`}</small></button>
    ${difesa ? `<button type="button" ${difesa} aria-label="Classe Armatura: ${ca}">${scudo(ca)}<small>armatura</small></button>` : `<div role="img" aria-label="Classe Armatura ${ca}">${scudo(ca)}<small>armatura</small></div>`}</div></header>`;
export const salvezze = r => { const v = datiTs(r); return `<h3 class="che-t">Tiri salvezza</h3><div class="salv">${v.map(x => `<div class="${x.forte ? "forte" : ""}" title="${esc(x.nome)}"><span class="n">${x.testo}</span><span>${x.sigla}</span></div>`).join("")}</div>`; };
const di = k => ({ C: PERSONAGGI[k], S: F.stato(k), X: F.numeri(k) });
export const comeStaPg = (k, col = 3) => `<div data-chi="${esc(k)}">${stato(di(k), col, k)}</div>`;
/** Che cosa gli resta da usare: i medaglioni dei suoi poteri. Niente, se non ha niente da contare. */
export const restanoPg = k => { const m = medaglioni(di(k), k); return m ? `<div class="restano"><h3 class="che-t">Ancora da usare</h3><ul>${m}</ul></div>` : ""; };

/** Sul computer: le sei voci del telefono e, sotto, le risorse in righe. */
export const statoRisorse = k => { const l = righeRisorse(di(k), k); return `<h3 class="filo-t">Stato</h3>${comeStaPg(k, 2)}${/<li/.test(l) ? `<h3 class="filo-t">Risorse</h3><div data-chi="${esc(k)}">${l}</div>` : ""}`; };

/* ---------- segnare ---------- */
const avvisaTutti = () => document.dispatchEvent(new Event("schede:cambiate"));
/** Cambia le schede di ks, avvisa, e per qualche secondo «Annulla» rimette solo le voci cambiate, di tutti insieme.
    fai(k) · detto(prima, dopo): che cosa si dice, con le schede com'erano e come sono, nell'ordine di ks · fuori: le voci che non si rimettono */
export function cambiaInsieme(ks, fai, detto, fuori = []) {
  const prima = ks.map(k => clone(F.stato(k))); ks.forEach(k => fai(k));
  const dopo = ks.map(k => F.stato(k)), d = prima.map((p, i) => { const x = differenze(p, dopo[i]); fuori.forEach(v => { delete x.era[v]; }); return { ...x, nuove: x.nuove.filter(v => !fuori.includes(v)) }; });
  F.conAnnulla(detto(prima, dopo), () => { ks.forEach((k, i) => F.modifica(k, St => { rimetti(St, d[i]); })); avvisaTutti(); });
  avvisaTutti();
}
/* come un colpo o una cura qualunque: così sul telefono di chi gioca arriva l'avviso e, se si concentra, il tiro da fare */
const AVVISI = ["colpito", "curato"];
function segna(k, modo, n) {
  if (modo === "cura") return F.cura(k, n, "");
  const conc = F.stato(k).conc; F.colpisci(k, n, "");
  if (F.stato(k).hp === 0 && conc) F.modifica(k, S => { S.conc = ""; S.effetti = senzaConcentrazione(S); });
}
const colpo = (modo, S) => { const c = modo === "danno" && S.colpito || {}; return { fallimenti: c.fallimenti || 0, morto: !!c.morto }; };
/** I PF di uno. */
export function applicaPg(k, modo, n) {
  if (!F.stato(k)) return;
  const { nome, hp, max } = F.riepilogo(k);
  if (modo === "cura" && hp >= max) return F.avvisa(dettoPf({ nome, modo, n, prima: { hp }, dopo: { hp } }));   // niente da curare: a chi gioca non arriva niente
  cambiaInsieme([k], () => segna(k, modo, n), ([prima], [dopo]) => dettoPf({ nome, modo, n, prima, dopo, conc: prima.conc, ...colpo(modo, dopo) }), AVVISI);
}
/** I PF di più d'uno, con un avviso e un «Annulla» soli. righe: [{ id, n }], quanti a ognuno. */
export function applicaDivisi(modo, righe) {
  cambiaInsieme(righe.map(r => r.id), k => segna(k, modo, righe.find(r => r.id === k).n),
    (prima, dopo) => dettoDivisi(modo, righe.map((r, i) => ({ nome: F.riepilogo(r.id).nome, n: r.n, prima: prima[i], dopo: dopo[i], ...colpo(modo, dopo[i]) }))), AVVISI);
}
