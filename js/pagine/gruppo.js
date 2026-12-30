/* Il gruppo davanti al master: gli stendardi del Tavolo e i pezzi di un personaggio (punti ferita da segnare, tiri salvezza, come sta), uguali
   nel Tavolo e nello scontro. Ogni cosa segnata si vede subito anche sul telefono di chi gioca, e per qualche secondo si può annullare.
   Condizioni, concentrazione, temporanei e indebolimento si aprono toccandoli (js/cose/stato.js, passando da apriDi in js/scheda.js).
     F: riepilogo (i numeri di uno), stato (la sua scheda), colpisci, cura, modifica, avvisa, conAnnulla, apriScheda */
import { PERSONAGGI, gruppoAttuale } from "../personaggi/index.js";
import { persona } from "../regole/gruppo.js";
import { clone } from "../regole/base.js";
import { differenze, rimetti } from "../regole/annulla.js";
import { senzaConcentrazione } from "../regole/modifiche.js";
import { comeSta, dettoPf, salvezze as datiTs } from "../regole/tavolo.js";
import { conMouse, suComputer } from "../schermo.js";
import { esc, sten, stemma } from "../disegno/pezzi.js";
import { stato } from "./gioco.js";

let F = null;
export function avviaGruppoMaster(f) { F = f; }
export const apriSchedaPg = k => F.apriScheda(k);
export const classeDi = r => /\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`;
export const chiGiocaPg = k => { const g = gruppoAttuale(); return persona(g, (g.personaggi[k] || {}).di); };
export const quantoPf = (hp, max) => Math.max(0, Math.min(1, hp / Math.max(1, max))).toFixed(3);
const maiuscola = t => t ? t[0].toUpperCase() + t.slice(1) : "";

/* ---------- gli stendardi ---------- */
const pennone = (r, su) => { const s = comeSta(r), primo = s[0] && (s[0].tono === "conc" ? "Concentrato" : maiuscola(s[0].testo));
  return sten({ el: "button", cl: su ? "su" : "", tinta: r.stemma, quanto: quantoPf(r.hp, r.max), nome: r.nome, att: `data-tav-pg="${esc(r.id)}" data-mk="pg-${esc(r.id)}" ${suComputer() ? `aria-pressed="${su}" ` : ""}title="${esc(s.map(x => x.testo).join(", "))}" aria-label="${esc(r.nome)}, ${r.hp} punti ferita su ${r.max}${s.length ? `, ${esc(s.map(x => x.testo).join(", "))}` : ""}"`,
    dentro: `${stemma(r.stemma, { piena: true })}<b class="nome">${esc(r.nome)}</b><small>${esc(classeDi(r))}</small><span class="pf">${r.hp}<span>/${r.max}</span></span><span class="due-n"><span>CA <b>${r.ca}</b></span><span title="Percezione passiva">Perc. <b>${r.pp}</b></span></span><span class="sta">${esc(primo || "")}${s.length > 1 ? ` +${s.length - 1}` : ""}</span>` }); };
const lontano = k => { const P = PERSONAGGI[k]; return sten({ el: "button", cl: "pen via", tinta: P.stemma, quanto: 0, nome: P.name, att: `data-congedato="${esc(k)}" data-mk="via-${esc(k)}" aria-label="${esc(P.name)}, in congedo"`, dentro: `${stemma(P.stemma)}<b class="nome">${esc(P.name)}</b><small>in congedo</small>` }); };
/** Tutti appesi: a due a due sul telefono, in fila sul computer; chi è in congedo resta in fondo, piccolo e senza colore. */
export function fila(gruppo, via, scelto) {
  const r = []; for (let i = 0; i < gruppo.length; i += 2) r.push(gruppo.slice(i, i + 2));
  if (via.length && (!r.length || r.at(-1).length === 2)) r.push([]);
  return `<div class="fila${scelto ? " scelto" : ""}" style="--quanti:${gruppo.length}">${r.map((x, i) => `<div class="asta" data-mk="asta${i}">${x.map(p => pennone(p, p.id === scelto)).join("")}${i === r.length - 1 && via.length ? `<div class="via-tutti" data-mk="via">${via.map(lontano).join("")}</div>` : ""}</div>`).join("")}</div>`;
}

/* ---------- un personaggio ---------- */
/** I punti ferita da segnare. chi: «pg:rex» per un personaggio, «cr:…» per le creature (le ascolta js/nemici.js). */
export const campo = chi => `<form class="campo" data-campo="${esc(chi)}" autocomplete="off"><input inputmode="numeric" maxlength="3" placeholder="0" aria-label="Quanti punti ferita"><button type="submit" class="b">Danno</button><button type="button" class="b" data-cura>Cura</button></form>`;
export const salvezze = r => { const v = datiTs(r); return `<h3 class="che-t">Tiri salvezza</h3><div class="salv">${v.map(x => `<div class="${x.forte ? "forte" : ""}" title="${esc(x.nome)}"><span class="n">${x.testo}</span><span>${x.sigla}</span></div>`).join("")}</div>`; };
export const comeStaPg = k => `<div data-chi="${esc(k)}">${stato({ C: PERSONAGGI[k], S: F.stato(k), X: F.numeri(k) }, 3, k)}</div>`;

/* ---------- segnare ---------- */
const avvisaTutti = () => document.dispatchEvent(new Event("schede:cambiate"));
/* cambia la scheda di k, avvisa, e per qualche secondo «Annulla» rimette solo le voci cambiate. fuori: quelle che non si rimettono */
function cambia(k, fai, detto, fuori = []) {
  const S = F.stato(k); if (!S) return;
  const prima = clone(S); fai(); const d = differenze(prima, F.stato(k));
  fuori.forEach(v => { delete d.era[v]; }); d.nuove = d.nuove.filter(v => !fuori.includes(v));
  F.conAnnulla(detto(prima, F.stato(k)), () => { F.modifica(k, St => { rimetti(St, d); }); avvisaTutti(); });
  avvisaTutti();
}
/** I PF: come un colpo o una cura qualunque, così sul telefono di chi gioca arriva l'avviso (e, se si concentra, il tiro da fare). */
export function applicaPg(k, modo, n) {
  const nome = F.riepilogo(k).nome, conc = F.stato(k).conc, ora = F.stato(k).hp;
  if (modo === "cura" && ora >= F.riepilogo(k).max) return F.avvisa(dettoPf({ nome, modo, n, prima: { hp: ora }, dopo: { hp: ora } }));   // niente da curare: a chi gioca non arriva niente
  cambia(k, () => {
    if (modo === "danno") { F.colpisci(k, n, ""); if (F.stato(k).hp === 0 && conc) F.modifica(k, S => { S.conc = ""; S.effetti = senzaConcentrazione(S); }); }
    else F.cura(k, n, "");
  }, (prima, dopo) => { const c = modo === "danno" && dopo.colpito || {}; return dettoPf({ nome, modo, n, prima, dopo, conc, fallimenti: c.fallimenti || 0, morto: !!c.morto }); }, ["colpito", "curato"]);
}

/* un campo dei PF, dovunque sia: chi lo riguarda si è iscritto con suCampo */
const ascolta = { pg: applicaPg };
export const suCampo = (tipo, f) => { ascolta[tipo] = f; };
function manda(form, modo) {
  const i = form.querySelector("input"), n = Math.min(999, parseInt(i.value, 10) || 0), [tipo, ...id] = form.dataset.campo.split(":");
  if (!n) return i.focus({ preventScroll: true });
  if (ascolta[tipo](id.join(":"), modo, n) === false) return;
  i.value = ""; if (!conMouse()) i.blur();
}
document.addEventListener("submit", e => { const f = e.target.closest("[data-campo]"); if (f) { e.preventDefault(); manda(f, "danno"); } });
document.addEventListener("click", e => { const b = e.target.closest("[data-campo] [data-cura]"); if (b) manda(b.form, "cura"); });
document.addEventListener("input", e => { if (e.target.closest && e.target.closest("[data-campo]")) e.target.value = e.target.value.replace(/\D/g, ""); });
document.addEventListener("keydown", e => {
  const f = e.target.closest && e.target.closest("[data-campo]"), modo = { d: "danno", c: "cura" }[e.key.toLowerCase()];
  if (!f || e.metaKey || e.ctrlKey || e.altKey) return;
  if (modo) { e.preventDefault(); manda(f, modo); } else if (e.key === "Escape" && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ""; }
}, true);
/** Il campo che si vede adesso, per i tasti D e C del computer. */
export const campoVisibile = () => [...document.querySelectorAll("#app [data-campo]")].find(x => x.getClientRects().length) || null;
export const armaCampo = () => { const f = campoVisibile(); if (f) f.querySelector("input").focus({ preventScroll: true }); };
