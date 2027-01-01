/* La ricerca della versione per computer: ⌘K (o Ctrl+K, o /) e due lettere.
   Chi gioca trova tutto quello che ha sulla scheda, con il numero già scritto nell'elenco («Furtività +7»): spesso non serve nemmeno aprire.
   Il master trova i personaggi, le creature del bestiario, gli oggetti della campagna e, se sta guardando una scheda, anche quello che c'è dentro.
   Per tutti ci sono le condizioni e gli incantesimi, con che cosa fanno: il testo si legge sotto la voce scelta.
   Che cosa c'è sulla scheda lo dice js/regole/tabelle.js, nel momento in cui la ricerca si apre: scegliendolo si apre la sua pagina.
   Quali voci corrispondono, e in che ordine: js/regole/cerca.js. */
import { cerca } from "./regole/cerca.js";
import { COSA_FA } from "./regole/condizioni.js";
import { etichettaIncantesimo } from "./regole/magia.js";
import { vociScheda } from "./regole/tabelle.js";
import { opzioni } from "./campagna.js";
import { ELENCO } from "./classi/incantesimi.js";
import { gruppoAttuale, PERSONAGGI } from "./personaggi/index.js";
import { apriDallaScheda, apriPf, apriSchedaMaster, passaA, riepilogoPg, riposa, schedaAttuale, schedaDavanti, segnaCondizione, sezioneAttuale, vaiSezione } from "./scheda.js";
import { apriOggetto, nuovoOggetto } from "./pagine/oggetti.js";
import { elencoCatalogo } from "./oggettiCampagna.js";
import { aiPunti } from "./regole/testo.js";
import { creatureBestiario, nuovoMostro, vediCreatura } from "./nemici.js";
import { statoScontroBreve } from "./scontro.js";
import { alCambioSchermo } from "./schermo.js";
import { PAGINE } from "./telaio.js";
import { perTutti } from "./tavolo.js";
import { icona } from "./icone.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const testo = el => el ? el.textContent.replace(/\s+/g, " ").trim() : "";
/* solo ciò che si vede: la ricerca non propone un comando che la pagina, in questo momento, non ha */
const visibili = sel => [...document.querySelectorAll(sel)].filter(el => el.getClientRects().length);

/* { profilo: () => chi è entrato (personaggi, master), nuovoPersonaggio, conto: () => apre «Chi sei» } */
let D = { profilo: () => null, nuovoPersonaggio: () => {}, conto: () => {} };
export function impostaRicerca(d) { D = { ...D, ...d }; }

/* ---------- dove portano le voci ---------- */
/** Porta a un pezzo della pagina e lo accende per un momento. Se si vede già non si cambia pagina.
    trova: una funzione, perché tra l'apertura della ricerca e la scelta la pagina può essersi ridisegnata. */
function mostra(sez, trova, { fuoco = false } = {}) {
  const siVede = () => { const el = trova(); return el && el.getClientRects().length ? el : null; };
  if (sez && !siVede()) vaiSezione(sez);
  requestAnimationFrame(() => {
    const el = siVede(); if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.remove("trovato"); void el.offsetWidth; el.classList.add("trovato");
    setTimeout(() => el.classList.remove("trovato"), 1800);
    if (fuoco) el.focus({ preventScroll: true });
  });
}

/* ---------- le voci ---------- */
/* ciò che non ha una pagina sua (le monete, una cosa messa da parte, le note) porta nel punto dove sta */
const VERSO = { zaino: () => mostra("zaino", () => $("purse")), note: () => mostra("note", () => $("notes"), { fuoco: true }) };
const dallaScheda = ({ C, S, X }) => vociScheda(C, S, X, { munizioniInfinite: opzioni().munizioniInfinite }).map(v => ({ ...v, fai: v.apri ? () => apriDallaScheda(v.apri) : VERSO[v.sez] }));
/* le parole con cui si cerca una cosa che si fa a tutto il gruppo, oltre al suo nome */
const ANCHE = { breve: "dormire", lungo: "dormire notte", ispirazione: "dai a tutti", danni: "PF ferita colpo guarigione", livelli: "fai salire di livello" };
/* che cosa si può fare da qui: compaiono anche appena si apre, prima di scrivere */
function comandi({ master, conScheda, sez }) {
  const v = visibili("#barra [data-vai]").map((b, i) => ({ nome: testo(b), tipo: "Vai a", tasto: String(i + 1), fai: () => vaiSezione(b.dataset.vai) }));
  if (conScheda) v.push(
    { nome: "Segna un danno", tipo: "Punti ferita", tasto: "D", anche: ["PF ferita colpo"], fai: () => apriPf("danno") },
    { nome: "Segna una cura", tipo: "Punti ferita", tasto: "C", anche: ["PF guarigione"], fai: () => apriPf("cura") },
    { nome: "Punti ferita temporanei", tipo: "Punti ferita", tasto: "T", anche: ["PF"], fai: () => apriPf("temp") });
  if (conScheda && !statoScontroBreve()) v.push(   // durante uno scontro non ci si riposa
    { nome: "Riposo breve", tipo: "Riposi", anche: ["dormire"], fai: () => riposa("breve") },
    { nome: "Riposo lungo", tipo: "Riposi", anche: ["dormire notte"], fai: () => riposa("lungo") });
  const inCorso = !!statoScontroBreve();
  if (master) v.push(
    ...(sez === "scontro" ? [] : [{ nome: inCorso ? "Torna allo scontro" : "Prepara uno scontro", tipo: "Tavolo", anche: ["combattimento", "iniziativa", "turni"], fai: () => vaiSezione("scontro") }]),
    ...perTutti().map(x => ({ nome: x.nome, tipo: "Tutto il gruppo", anche: [ANCHE[x.k]], fai: x.fai })),
    { nome: "I numeri del gruppo", tipo: "Tavolo", anche: ["confronto percezione passiva CA iniziativa tiri salvezza"], fai: () => mostra("tavolo", () => document.querySelector("#vistaTavolo:not([hidden]) .numeri-g")) },
    { nome: "Nuovo mostro", tipo: "Bestiario", anche: ["crea creatura"], fai: () => { vaiSezione("bestiario"); nuovoMostro(); } },
    { nome: "Nuovo oggetto", tipo: "Oggetti", anche: ["aggiungi crea oggetto della campagna"], fai: () => { vaiSezione("oggetti"); nuovoOggetto(); } },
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
/* con una scheda davanti una condizione, oltre a leggersi, si mette o si toglie */
function vociRegole(giaMie, mia) {
  return [
    ...Object.entries(COSA_FA).map(([nome, t]) => ({ nome, tipo: "Condizione", testo: t, ...(mia ? { valore: mia.S.conds.includes(nome) ? "togli" : "segna", fai: () => segnaCondizione(nome) } : {}) })),
    ...ELENCO.filter(i => !giaMie.has(i.n)).map(i => ({ nome: i.n, tipo: "Incantesimo", sotto: [LIV(i.liv), etichettaIncantesimo(i)].join(" · "), testo: i.t })),
  ];
}
function raccogli() {
  const master = document.body.classList.contains("master"), sez = sezioneAttuale();
  const conScheda = !!schedaAttuale() && (!master || PAGINE.includes(sez));   // il master ha una scheda davanti solo quando la sta guardando
  const mia = conScheda ? schedaDavanti() : null, scheda = mia ? dallaScheda(mia) : [], fare = comandi({ master, conScheda, sez });
  const mie = new Set(scheda.filter(x => x.tipo === "I tuoi incantesimi").map(x => x.nome));
  const bestie = master ? creatureBestiario().map(c => ({ nome: c.nome, tipo: c.parte, sotto: `CA ${c.ca} · PF ${c.pf}`, valore: c.gs ? `GS ${c.gs}` : "", fai: () => { vediCreatura(c.id); vaiSezione("bestiario"); } })) : [];
  const cose = master ? ((elencoCatalogo("") || {}).righe || []).map(o => ({ nome: o.n, tipo: "Oggetto della campagna", sotto: aiPunti(o.sotto), valore: o.noto ? "" : "segreto", fai: () => { vaiSezione("oggetti"); apriOggetto(o.k); } })) : [];
  return { fare, tutte: [...vociGruppo({ master }), ...scheda, ...cose, ...bestie, ...fare, ...vociRegole(mie, mia)], master, conScheda };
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
  $("ricLista").innerHTML = R.lista.length ? R.lista.map((v, i) => `<li role="option" id="ric-${i}" data-i="${i}" aria-selected="${i === R.i}"><span class="ric-t"><b>${esc(v.nome)}</b><small>${esc([v.tipo, v.sotto].filter(Boolean).join(" · "))}</small>${v.testo ? `<p>${esc(v.testo)}</p>` : ""}</span>${v.tasto ? `<kbd>${esc(v.tasto)}</kbd>` : v.valore ? `<span class="ric-v${/\d/.test(v.valore) ? "" : " parola"}">${esc(v.valore)}</span>` : ""}</li>`).join("")
    : `<li class="ric-vuoto">Niente con questo nome. Prova con meno lettere${R.master ? "" : ", oppure con il nome di un'abilità, di un oggetto o di un incantesimo"}.</li>`;
  $("ricLista").scrollTop = 0; segna(false);
}
function segna(scorri) {
  document.querySelectorAll("#ricLista [role=option]").forEach((li, i) => { li.setAttribute("aria-selected", i === R.i); if (i === R.i && scorri) li.scrollIntoView({ block: "nearest" }); });
  const v = R.lista[R.i]; v ? $("ricTesto").setAttribute("aria-activedescendant", `ric-${R.i}`) : $("ricTesto").removeAttribute("aria-activedescendant");
  $("ricerca").querySelector(".ric-apri").hidden = !(v && v.fai);   // una regola si legge qui: non c'è niente da aprire
}
function scegli(i) {
  const v = R && R.lista[i]; if (!v) return;
  if (!v.fai) { R.i = i; return segna(true); }
  $("ricerca").close(); v.fai();
}
