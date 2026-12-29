/* La ricerca della versione per computer: ⌘K (o Ctrl+K, o /) e due lettere.
   Chi gioca trova tutto quello che ha sulla scheda, con il numero già scritto nell'elenco («Furtività +7»): spesso non serve nemmeno aprire.
   Il master trova i personaggi, le creature del bestiario e, se sta guardando una scheda, anche quello che c'è dentro.
   Per tutti ci sono le condizioni e gli incantesimi, con che cosa fanno: il testo si legge sotto la voce scelta.
   Le voci si leggono dalla pagina nel momento in cui la ricerca si apre: niente elenchi da tenere aggiornati a mano.
   Quali corrispondono, e in che ordine: js/regole/cerca.js. */
import { cerca } from "./regole/cerca.js";
import { COSA_FA } from "./regole/condizioni.js";
import { etichettaIncantesimo } from "./regole/magia.js";
import { ABL, ABN } from "./regole/base.js";
import { ELENCO } from "./classi/incantesimi.js";
import { gruppoAttuale, PERSONAGGI } from "./personaggi/index.js";
import { apriSchedaMaster, passaA, riepilogoPg, schedaAttuale, sezioneAttuale, vaiSezione } from "./scheda.js";
import { creatureBestiario, nuovoMostro, vediCreatura } from "./nemici.js";
import { statoScontroBreve } from "./scontro.js";
import { alCambioSchermo } from "./schermo.js";
import { icona } from "./icone.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML; }
const testo = el => el ? el.textContent.replace(/\s+/g, " ").trim() : "";
const primo = el => el && el.firstChild ? testo(el.firstChild) : "";   // solo il nome, senza ciò che lo segue nello stesso elemento
const tutti = sel => [...document.querySelectorAll(sel)];
const ORDINE_AB = Object.keys(ABN), abDi = breve => ORDINE_AB.find(k => ABN[k].toLowerCase() === breve.toLowerCase());

/* { profilo: () => chi è entrato (personaggi, master), nuovoPersonaggio, conto: () => apre «Chi sei» } */
let D = { profilo: () => null, nuovoPersonaggio: () => {}, conto: () => {} };
export function impostaRicerca(d) { D = { ...D, ...d }; }

/* ---------- dove portano le voci ---------- */
/** Porta a un pezzo della scheda e lo accende per un momento. Se si vede già (i vitali, le abilità in una finestra larga) non si cambia pagina.
    trova: una funzione, perché tra l'apertura della ricerca e la scelta la scheda può essersi ridisegnata. */
function mostra(sez, trova, { fuoco = false } = {}) {
  const siVede = () => { const el = trova(); return el && el.getClientRects().length ? el : null; };
  if (!siVede()) vaiSezione(sez);
  requestAnimationFrame(() => {
    const el = siVede(); if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.remove("trovato"); void el.offsetWidth; el.classList.add("trovato");
    setTimeout(() => el.classList.remove("trovato"), 1800);
    if (fuoco) el.focus({ preventScroll: true });
  });
}
const ennesimo = (sel, i) => () => tutti(sel)[i];
const PAGINE_SCHEDA = ["scheda", "magia", "abilita", "zaino"];

/* ---------- le voci ---------- */
function vociScheda() {
  const v = [], di = (sel, sez, f) => tutti(sel).forEach((el, i) => { const x = f(el); if (x && x.nome) v.push({ fai: () => mostra(sez, ennesimo(sel, i)), ...x }); });
  di("#abil .ab", "abilita", el => { const k = el.dataset.apri.split(":")[1]; return { nome: ABL[k], tipo: "Caratteristica", sotto: `punteggio ${testo(el.querySelector(".sc"))} · tiro salvezza ${testo(el.querySelector(".ts")).replace(/^TS /, "")}`, valore: testo(el.querySelector(".mod")), anche: ["tiro salvezza", ABN[k]] }; });
  di("#skills .sk", "abilita", el => { const ab = testo(el.querySelector(".n small")); return { nome: primo(el.querySelector(".n")), tipo: "Abilità", sotto: ABL[abDi(ab)] || ab, valore: testo(el.querySelector(".num")), anche: [ABL[abDi(ab)] || ab] }; });
  di("#atkBody .att-riga", "scheda", el => ({ nome: testo(el.querySelector(".riga-t b")).replace(/(\S)(\+\d)$/, "$1 $2"), tipo: "Attacco", sotto: testo(el.querySelector("small")), valore: [...el.querySelectorAll(".att-num span")].map(testo).join(" · ") }));
  di("#risorse .res", "scheda", el => {
    if (el.hidden) return null;
    const p = [...el.querySelectorAll(".pip")], resto = el.querySelector(".di");
    return { nome: primo(el.querySelector(".what b")), tipo: "Risorsa", sotto: testo(el.querySelector("small")), valore: p.length ? `${p.filter(x => !x.classList.contains("on")).length} di ${p.length}` : resto ? testo(resto).replace("/", " di ") : "" };
  });
  di("#spellList .inc-riga", "magia", el => ({ nome: testo(el.querySelector("b")), tipo: "I tuoi incantesimi", sotto: testo(el.querySelector("small")), testo: testo(el.querySelector(".inc-testo")) }));
  di("#feats .feat", "abilita", el => ({ nome: testo(el.querySelector("b")), tipo: "Privilegio", testo: testo(el.querySelector("span")) }));
  di("#kv .kv-riga", "abilita", el => { const t = testo(el.querySelector("span")); return { nome: testo(el.querySelector("small")), tipo: "Competenze", testo: t, anche: [t] }; });
  di("#inv li", "zaino", el => { const n = testo(el.querySelector(".qta .num")); return { nome: primo(el.querySelector(".nome-ogg")), tipo: "Zaino", sotto: testo(el.querySelector(".nome-ogg small")), valore: n ? `×${n}` : "" }; });
  di("#daParte .dp-riga", "zaino", el => ({ nome: testo(el.querySelector("b")), tipo: "Messo da parte", sotto: testo(el.querySelector("small")) }));
  di("#purse .coin", "zaino", el => { const c = el.querySelector("input"); return { nome: c.getAttribute("aria-label"), tipo: "Monete", valore: c.value || "0", anche: [testo(el.querySelector(".disc"))] }; });
  const note = $("notes").value.trim();
  if (note) v.push({ nome: "Note", tipo: "Appunti", testo: note.length > 220 ? note.slice(0, 220) + "…" : note, anche: [note], fai: () => mostra("zaino", () => $("notes"), { fuoco: true }) });
  return v;
}
/* che cosa si può fare da qui: compaiono anche appena si apre, prima di scrivere */
function comandi({ master, conScheda }) {
  const v = tutti("#barra .tab").filter(b => !b.hidden).map((b, i) => ({ nome: [...b.querySelectorAll(".tab-nm > span")].filter(x => x.getClientRects().length).map(testo)[0] || testo(b.querySelector(".tab-nm")), tipo: "Vai a", tasto: String(i + 1), fai: () => b.click() }));
  if (conScheda) v.push(
    { nome: "Segna un danno", tipo: "Punti ferita", tasto: "D", anche: ["PF ferita colpo"], fai: () => $("bDmg").click() },
    { nome: "Segna una cura", tipo: "Punti ferita", tasto: "C", anche: ["PF guarigione"], fai: () => $("bHeal").click() },
    { nome: "Punti ferita temporanei", tipo: "Punti ferita", tasto: "T", anche: ["PF"], fai: () => $("bTemp").click() },
    /* i riposi non si annullano: la ricerca porta al pulsante, a premerlo ci pensa chi gioca */
    { nome: "Riposo breve", tipo: "Riposi", anche: ["dormire"], fai: () => mostra("scheda", () => $("shortRest"), { fuoco: true }) },
    { nome: "Riposo lungo", tipo: "Riposi", anche: ["dormire notte"], fai: () => mostra("scheda", () => $("longRest"), { fuoco: true }) });
  const inCorso = !!statoScontroBreve();
  if (master) v.push(
    { nome: inCorso ? "Torna allo scontro" : "Prepara uno scontro", tipo: "Tavolo", anche: ["combattimento", "iniziativa", "turni"], fai: () => vaiSezione("scontro") },
    ...(inCorso ? [] : [{ nome: "Fai salire di livello", tipo: "Tavolo", anche: ["livelli"], fai: () => mostra("tavolo", () => document.querySelector('#vistaTavolo:not([hidden]) [data-liv="apri"]'), { fuoco: true }) }]),
    { nome: "Nuovo mostro", tipo: "Bestiario", anche: ["crea creatura"], fai: () => { vaiSezione("bestiario"); nuovoMostro(); } },
    { nome: "Nuovo personaggio", tipo: "Gruppo", anche: ["crea"], fai: () => D.nuovoPersonaggio() });
  v.push({ nome: master ? "Cambia profilo o campagna" : "Cambia personaggio, profilo o campagna", tipo: "Chi sei", anche: ["esci", "PIN"], fai: () => D.conto() });
  return v;
}
function vociGruppo({ master }) {
  const p = D.profilo(), ids = ((p && p.personaggi) || []).filter(k => PERSONAGGI[k] && (master || k !== schedaAttuale()));
  return ids.map(k => {
    const r = riepilogoPg(k), g = gruppoAttuale().personaggi[k] || {}; if (!r) return null;
    return { nome: r.nome, tipo: "Personaggio", sotto: `CA ${r.ca} · Percezione passiva ${r.pp}${r.conc ? ` · concentrazione: ${r.conc}` : ""}`, valore: `${r.hp} / ${r.max} PF`, anche: [r.classe, g.di || ""], fai: () => master ? apriSchedaMaster(k) : passaA(k) };
  }).filter(Boolean);
}
const LIV = n => n ? `${n}° livello` : "trucchetto";
function vociRegole(giaMie, conScheda) {
  return [
    ...Object.entries(COSA_FA).map(([nome, t], i) => ({ nome, tipo: "Condizione", testo: t,
      ...(conScheda ? { fai: () => { const apri = document.querySelector("#conds [data-cond-apri]"); if (apri && apri.getAttribute("aria-expanded") !== "true") apri.click(); mostra("scheda", () => tutti("#conds [data-c]").find(b => b.dataset.c === nome), { fuoco: true }); } } : {}) })),
    ...ELENCO.filter(i => !giaMie.has(i.n)).map(i => ({ nome: i.n, tipo: "Incantesimo", sotto: [LIV(i.liv), etichettaIncantesimo(i)].join(" · "), testo: i.t })),
  ];
}
function raccogli() {
  const master = document.body.classList.contains("master"), sez = sezioneAttuale();
  const conScheda = !!schedaAttuale() && (!master || PAGINE_SCHEDA.includes(sez));   // il master ha una scheda davanti solo quando la sta guardando
  const scheda = conScheda ? vociScheda() : [], fare = comandi({ master, conScheda });
  const mie = new Set(scheda.filter(x => x.tipo === "I tuoi incantesimi").map(x => x.nome));
  const bestie = master ? creatureBestiario().map(c => ({ nome: c.nome, tipo: c.parte, sotto: `CA ${c.ca} · PF ${c.pf}`, valore: c.gs ? `GS ${c.gs}` : "", fai: () => { vediCreatura(c.id); vaiSezione("bestiario"); } })) : [];
  return { fare, tutte: [...vociGruppo({ master }), ...scheda, ...bestie, ...fare, ...vociRegole(mie, conScheda)], master, conScheda };
}

/* ---------- la finestra ---------- */
let R = null;   // { fare, tutte, lista, i }
function finestraRicerca() {
  let el = $("ricerca"); if (el) return el;
  el = document.createElement("dialog"); el.id = "ricerca"; el.className = "ricerca"; el.setAttribute("aria-label", "Cerca");
  el.innerHTML = `<div class="ric-campo">${icona("cerca")}<input id="ricTesto" type="text" role="combobox" aria-expanded="true" aria-controls="ricLista" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Che cosa cerchi?"><kbd>Esc</kbd></div>
    <ul class="ric-lista" id="ricLista" role="listbox" aria-label="Risultati"></ul>
    <p class="ric-piede"><span><kbd>↑</kbd><kbd>↓</kbd> scegli</span><span class="ric-apri"><kbd>Invio</kbd> apri</span></p>`;
  document.body.appendChild(el);
  el.addEventListener("input", () => { R.i = 0; elenca(); });
  el.addEventListener("keydown", e => {
    if (e.isComposing) return;
    const verso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (verso) { e.preventDefault(); if (R.lista.length) { R.i = (R.i + verso + R.lista.length) % R.lista.length; segna(true); } }
    else if (e.key === "Enter") { e.preventDefault(); scegli(R.i); }
  });
  el.addEventListener("click", e => {
    if (e.target === el) return el.close();   // fuori dal foglio
    const li = e.target.closest("[role=option]"); if (li) scegli(+li.dataset.i);
  });
  /* il mouse che passa sopra sceglie la voce; se è l'elenco a muoversi sotto il mouse fermo, no */
  el.addEventListener("pointermove", e => { const li = e.target.closest("[role=option]"); if (li && +li.dataset.i !== R.i) { R.i = +li.dataset.i; segna(false); } });
  el.addEventListener("close", () => { R = null; el.querySelector("#ricLista").innerHTML = ""; });
  return el;
}
export function apriRicerca() {
  const el = finestraRicerca(); if (el.open) return;
  R = { ...raccogli(), lista: [], i: 0 };
  $("ricTesto").value = "";
  $("ricTesto").placeholder = R.master ? (R.conScheda ? "Abilità, incantesimi, creature, personaggi…" : "Personaggi, creature, incantesimi, condizioni…") : "Abilità, attacchi, incantesimi, oggetti…";
  elenca(); el.showModal(); $("ricTesto").focus();
}
export const ricercaAperta = () => !!($("ricerca") && $("ricerca").open);
alCambioSchermo(() => { if (ricercaAperta()) $("ricerca").close(); });

function elenca() {
  const q = $("ricTesto").value;
  R.lista = q.trim() ? cerca(R.tutte, q, 30) : R.fare;
  $("ricLista").innerHTML = R.lista.length ? R.lista.map((v, i) => `<li role="option" id="ric-${i}" data-i="${i}" aria-selected="${i === R.i}"><span class="ric-t"><b>${esc(v.nome)}</b><small>${esc([v.tipo, v.sotto].filter(Boolean).join(" · "))}</small>${v.testo ? `<p>${esc(v.testo)}</p>` : ""}</span>${v.tasto ? `<kbd>${esc(v.tasto)}</kbd>` : v.valore ? `<span class="ric-v">${esc(v.valore)}</span>` : ""}</li>`).join("")
    : `<li class="ric-vuoto">Niente con questo nome. Prova con meno lettere${R.master ? "" : ", oppure con il nome di un'abilità, di un oggetto o di un incantesimo"}.</li>`;
  $("ricLista").scrollTop = 0; segna(false);
}
function segna(scorri) {
  tutti("#ricLista [role=option]").forEach((li, i) => { li.setAttribute("aria-selected", i === R.i); if (i === R.i && scorri) li.scrollIntoView({ block: "nearest" }); });
  const v = R.lista[R.i]; v ? $("ricTesto").setAttribute("aria-activedescendant", `ric-${R.i}`) : $("ricTesto").removeAttribute("aria-activedescendant");
  $("ricerca").querySelector(".ric-apri").hidden = !(v && v.fai);   // una regola si legge qui: non c'è niente da aprire
}
function scegli(i) {
  const v = R && R.lista[i]; if (!v) return;
  if (!v.fai) { R.i = i; return segna(true); }
  $("ricerca").close(); v.fai();
}
