/* Aumento dei punteggi o talento: le stesse domande per chi sale di livello e per chi lo aggiunge o lo corregge a mano.
   Lo stato (a) e le regole stanno in regole/aumenti.js; qui il disegno e i tocchi.
   o: { S: la scheda senza la voce che si sta correggendo, X: i suoi numeri, magia, armature, etichette (dove sta la razza), tasha,
        aMano: anche «+1 a una», e i talenti di Tasha se il master non li usa · solo: "feat" (talento) o "punti" (aumento) } */
import { TALENTI, requisiti, talento, talentiDisponibili } from "./regole/talenti.js";
import { MODI_ASI } from "./regole/aumenti.js";
import { AB, ABL } from "./regole/abilita.js";
import { mod, sg } from "./regole/base.js";
import { contiene } from "./regole/cerca.js";
import { suComputer } from "./schermo.js";
import { righeTesto } from "./regole/schermo.js";
import { icona } from "./icone.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const MODI = { two: "+1 a due", one: "+2 a una", uno: "+1 a una", feat: "Talento" };

export function asiHtml(a, o) {
  const modi = ["two", "one", ...(o.aMano ? ["uno"] : []), "feat"].filter(m => o.solo !== "punti" || m !== "feat");
  return (o.solo === "feat" ? "" : `<div class="seg">${modi.map(m => `<button type="button" data-mode="${m}" aria-pressed="${a.mode === m}">${MODI[m]}</button>`).join("")}</div>`) + (a.mode === "feat" ? talenti(a, o) : punteggi(a, o));
}
/* da quanto a quanto; se non cambia, il numero e basta */
const daA = (si, da, a) => si ? `<i>${da}</i>${icona("destra")}${a}` : da;
function punteggi(a, { S }) {
  const { quante, step } = MODI_ASI[a.mode], poi = sc => Math.min(20, sc + step);
  return `<div class="abpick">${AB.map(k => {
    const sc = S.scores[k], on = a.sel.includes(k), spento = !on && (sc >= 20 || (quante > 1 && a.sel.length >= quante));
    return `<button type="button" data-ab="${k}" aria-pressed="${on}" aria-label="${ABL[k]} ${sc}${on ? `, diventa ${poi(sc)}` : ""}"${spento ? " disabled" : ""}><span>${ABL[k]}</span><b>${daA(on, sc, poi(sc))}</b><small>${daA(on && mod(sc) !== mod(poi(sc)), sg(mod(sc)), sg(mod(poi(sc))))}</small></button>`;
  }).join("")}</div><div class="hint">${quante === 1 ? "Scegli una caratteristica." : "Scegli due caratteristiche diverse."} Massimo 20.</div>`;
}
function talenti(a, o) {
  const { S, X } = o, presi = (S.asi || []).filter(x => x.feat).map(x => x.feat);
  const liberi = TALENTI.filter(t => (t.id === "resiliente" || !presi.includes(t.id)) && (t.fonte !== "Tasha" || o.tasha || o.aMano || t.id === a.feat));
  /* tutti si possono prendere: accanto a quelli che il manuale non darebbe c'è scritto che cosa servirebbe */
  const possibili = new Set(talentiDisponibili({ scores: S.scores, magia: o.magia, armature: o.armature, etichette: o.etichette, tasha: true }).map(t => t.id));
  const largo = suComputer();
  const carta = t => {
    const preso = t.id === a.feat, domande = preso ? chiede(t, a, o) : "";
    return `<button type="button" class="opz-riga" data-mk="${t.id}" data-tal="${t.id}" aria-pressed="${preso}"${preso || risponde(t, a.cerca) ? "" : " hidden"}><span><b>${esc(t.nome)}</b><small>${esc(t.testo)}</small>${possibili.has(t.id) ? "" : `<small class="opz-nota">Servirebbe ${esc(requisiti(t))}</small>`}</span></button>${domande ? `<div class="porta" data-mk="porta">${domande}</div>` : ""}`;
  };
  /* sul telefono, preso uno, gli altri si tolgono: quello che viene dopo resta a portata di dito, non in fondo a cinquanta righe */
  const scelto = talento(a.feat);
  if (!largo && (scelto || a.feat === "+")) return `${scelto ? `<div class="tal-gruppo" data-mk="preso"><div class="opz-righe">${carta(scelto)}</div></div>` : suo(a)}<button type="button" class="btn link tal-altro" data-tal="${a.feat}">Scegline un altro</button>`;
  const gruppo = (f, nome) => { const v = liberi.filter(t => t.fonte === f); return v.length ? `<div class="tal-gruppo" data-mk="${f}"><div class="lbl">${nome}</div><div class="opz-righe">${v.map(carta).join("")}</div></div>` : ""; };
  return `<div class="tal-cerca"><label class="${largo ? "campo-cerca" : "mag-cerca"}">${icona("cerca")}<input type="search" data-asi="cerca" value="${esc(a.cerca || "")}" placeholder="Cerca per nome o ${largo ? "per quello che fa" : "effetto"}" aria-label="Cerca un talento" autocomplete="off"></label>
      <button type="button" class="btn" data-tal="+" aria-pressed="${a.feat === "+"}">Scrivine uno tuo</button></div>
    ${a.feat === "+" ? `<div class="porta">${suo(a)}</div>` : ""}
    ${gruppo("PHB", "Manuale del Giocatore")}${gruppo("Tasha", "Calderone di Tasha")}${gruppo("Xanathar", "Guida di Xanathar: talenti di razza")}
    <p class="hint tal-niente">Nessun talento con queste parole: cancella la ricerca, o scrivine uno tuo.</p>`;
}
/* I talenti sono tutti in vista con quello che fanno, si cercano per nome o per effetto, e si prende quello che si vuole. Ciò che chiede compare
   subito sotto di lui. La ricerca nasconde le righe senza ridisegnarle, così il cursore resta nel campo. */
const risponde = (t, cercate) => contiene(`${t.nome} ${t.testo}`, cercate);
/** Dopo un tocco su un talento: sul telefono l'elenco si chiude o si riapre, e qui si riporta in vista quello che conta. */
export function talentoInVista(radice) {
  if (suComputer()) return;
  const el = radice.querySelector(`.opz-riga[data-tal][aria-pressed="true"]`) || radice.querySelector(".tal-altro, .tal-cerca"); if (el) el.scrollIntoView({ block: "center" });
}
/* un talento che non è nell'elenco: il nome e che cosa fa, scritti a mano */
const suo = a => `<div class="mag-modulo"><div class="campo-m"><label class="lbl" for="asiNome">Nome</label><input id="asiNome" data-asi="nome" maxlength="60" autocomplete="off" value="${esc(a.nome)}"></div>
    <div class="campo-m"><label class="lbl" for="asiTesto">Che cosa fa</label><textarea id="asiTesto" data-asi="testo" rows="${righeTesto(a.testo, 4)}" maxlength="600">${esc(a.testo)}</textarea></div></div>`;
/* ciò che un talento chiede a chi lo prende: a quale caratteristica va il +1, e in quali abilità dà la competenza */
function chiede(t, a, { S, X }) {
  let h = "";
  if (t.piu1 && t.piu1.length > 1) h += `<div class="lbl">+1 a quale caratteristica?</div><div class="seg">${t.piu1.map(k => `<button type="button" data-fab="${k}" aria-pressed="${a.featAb === k}"${S.scores[k] >= 20 && t.id !== "resiliente" ? " disabled" : ""}>${ABL[k]} ${S.scores[k]}</button>`).join("")}</div>`;
  const { abilita: quante, tra } = t.effetti || {}; if (!quante) return h;
  const libere = tra || X.skills.filter(s => !s.p || a.abilita.includes(s.n)).map(s => s.n);
  return h + `<div class="lbl">Competenza in ${quante === 1 ? "un'abilità" : `${quante} abilità`} (${a.abilita.length}/${quante})</div><div class="seg">${libere.map(n =>
    `<button type="button" data-fsk="${esc(n)}" aria-pressed="${a.abilita.includes(n)}"${!a.abilita.includes(n) && a.abilita.length >= quante ? " disabled" : ""}>${esc(n)}</button>`).join("")}</div>`;
}
/** Un tocco su uno dei suoi pulsanti: cambia lo stato e risponde vero (allora si ridisegna). */
export function asiTocco(a, b) {
  const d = b.dataset, gira = (v, x) => v.includes(x) ? v.filter(y => y !== x) : [...v, x];
  if (d.mode) { a.mode = d.mode; a.sel = []; }
  else if (d.ab) a.sel = MODI_ASI[a.mode].quante === 1 ? (a.sel.includes(d.ab) ? [] : [d.ab]) : gira(a.sel, d.ab);
  else if (d.tal) { a.feat = a.feat === d.tal ? "" : d.tal; a.featAb = null; a.abilita = []; }
  else if (d.fab) a.featAb = d.fab;
  else if (d.fsk) a.abilita = gira(a.abilita, d.fsk);
  else return false;
  return true;
}
/** La ricerca dei talenti e i campi scritti a mano: vero se era suo. */
export function asiScritto(a, el) {
  const k = el.dataset && el.dataset.asi; if (!k) return false;
  a[k] = el.value;
  if (k === "cerca") {
    el.closest(".choice").querySelectorAll(".opz-riga[data-tal]").forEach(b => { b.hidden = b.getAttribute("aria-pressed") !== "true" && !risponde(talento(b.dataset.tal), a.cerca); });
  }
  return true;
}
