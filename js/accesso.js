/* Schermata d'ingresso e tastierino del PIN.
   Prima la campagna (solo se ce n'è più d'una e il telefono non ricorda quale), poi i personaggi in gioco, uno per riga, e il master
   per conto suo. Chi torna trova in cima l'ultimo eroe aperto su questo telefono, da riprendere. Il PIN è della persona che lo gioca: dopo si
   apre il personaggio toccato.
   Le campagne e le persone arrivano dalle carte pubbliche (js/campagne.js: solo nomi e stemmi, mai le schede).
   Finché la schermata è aperta si resta in ascolto: chi viene aggiunto compare da solo. Il PIN e il nome si scrivono nei fogli di tutta l'app (js/passi.js).
   Chi non si trova entra scrivendo il nome d'accesso che gli ha dato il master. */
import { campagnaRicordata, carte, suCarte, ultimoRicordato } from "./campagne.js";
import { chiGioca, daScegliere, iniziata, ordina, stendardiIngresso, tessere, ultimoEroe } from "./regole/campagne.js";
import { metti } from "./disegno/morph.js";
import { CANCELLA, FR, esc, largo, lista, riga, stemma, sten, tinte } from "./disegno/pezzi.js";
import { finestra, finestraAperta, vibra } from "./passi.js";
import { alCambioSchermo, suComputer } from "./schermo.js";
import { stemmaDi } from "./stemmi.js";
import { pulisciAccesso } from "./regole/gruppo.js";
import { parolaPiuLunga } from "./regole/testo.js";

const $ = id => document.getElementById(id);
const LUNGHEZZA = 6;
let arch = null, scelto = null, dopoEntrata = () => {}, persone = [];
let campagna = "", scegliendo = false;   // la campagna mostrata; si sta guardando l'elenco delle campagne
let smetti = null, daRidisegnare = false;

/* ---------- la schermata ---------- */
const D20 = `<svg class="d20" viewBox="0 0 32 32" fill="none" stroke="url(#t-oro)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 1.500 29 9v14L16 30.500 3 23V9z M3 9 16 6.400 29 9 24.700 21.300 16 30.500 7.300 21.300z M16 6.400 7.300 21.300h17.400z M16 1.500V6.400 M3 23 7.300 21.300 M24.700 21.300 29 23"/></svg>`;
const marchio = sotto => `<div class="marchio">${D20}<div><h1>Rollbound</h1>${sotto ? `<p>${sotto}</p>` : ""}</div></div>`;
const aperto = () => !$("vistaProfili").hidden;
function disegna() {
  const aperte = ordina(carte(), { chiuse: false }), aperteQui = aperte.length ? aperte : ordina(carte());
  const elenco = aperteQui.length > 1 && (scegliendo || daScegliere(carte(), campagna)), tel = !suComputer(), v = $("vistaProfili");
  v.classList.toggle("tel", tel); v.classList.toggle("pc", !tel); $("ingresso").style.cssText = tinte(stemmaDi("", "ocra"));
  const modo = arch.modalita === "locale" ? `<p class="modo-i">Modalità di prova: i dati restano solo su questo dispositivo.</p>` : "";
  if (elenco) return metti($("ingresso"), `<div class="entra torna" data-mk="campagne"><div class="cima-i">${marchio("")}</div><div class="chi-i"><h2>A quale campagna giochi?</h2>
    ${lista(aperteQui.map(c => { const g = chiGioca(c); return riga({ apre: `data-campagna="${esc(c.id)}"`, n: esc(c.nome), s: esc([iniziata(c.inizio), g.master && `master ${g.master}`, g.giocatori && `giocano ${g.giocatori}`].filter(Boolean).join(", ")) }); }))}${modo}</div></div>`);
  const c = aperteQui.find(x => x.id === campagna) || aperteQui[0];
  campagna = c.id; scegliendo = false; persone = stendardiIngresso(c);
  const io = ultimoEroe(persone, ultimoRicordato(c.id)), ultimo = persone[io], nome = esc(c.nome);
  const carta = (t, i) => `data-carta="${i}" data-mk="${esc(`${t.accesso}:${t.titolo}`)}"`;
  const eroi = persone.flatMap((t, i) => t.master || i === io ? [] : [riga({ cl: "mossa eroe-i", apre: carta(t, i), prima: stemma(t.stemma, { piena: true }), n: esc(t.titolo), s: esc(t.sotto) })]);
  const riprendi = ultimo ? `<section class="riprendi" data-mk="riprendi">${sten({ tinta: ultimo.stemma, dentro: stemma(ultimo.stemma, { piena: true }) })}<div><p>Ultimo personaggio</p><h2 style="--l:${largo(ultimo.titolo)}" data-largo="${esc(ultimo.titolo)}">${esc(ultimo.titolo)}</h2>
      <button type="button" class="b pieno" ${carta(ultimo, io)} aria-label="Riprendi con ${esc(ultimo.titolo)}">Riprendi</button></div></section>` : "";
  const master = persone.map((t, i) => t.master ? `<button type="button" class="master-i" ${carta(t, i)}>${stemma(t.stemma, { piena: true })}<span><b>Entra come Master</b>${t.sotto ? `<small>${esc(t.sotto)}</small>` : ""}</span>${FR}</button>` : "").join("");
  metti($("ingresso"), `<div class="entra${ultimo ? " torna" : ""}" data-mk="${esc(c.id)}"${ultimo ? ` style="${tinte(ultimo.stemma)}"` : ""}><div class="cima-i">${ultimo ? marchio(nome) : `<h1>${nome}</h1>`}</div>
    <div class="chi-i">${riprendi}${eroi.length ? `<h2>${ultimo ? "Altri personaggi" : "Scegli il personaggio"}</h2>${lista(eroi)}` : ""}${master}
      <div class="altro-i">${aperteQui.length > 1 ? `<button type="button" data-ing="campagne">Cambia campagna</button>` : ""}<button type="button" data-ing="nome">Non trovi il tuo personaggio?</button></div>${modo}</div></div>`);
}

export function mostraProfili(archivio, onEntra) {
  arch = archivio; dopoEntrata = onEntra; campagna = campagnaRicordata(); scegliendo = false;
  document.title = "Rollbound";
  $("vistaProfili").hidden = false; disegna();
  /* le carte aggiornate; con il PIN o il nome aperti si aspetta che si chiudano, così gli stendardi non cambiano sotto le dita */
  if (smetti) smetti();
  smetti = suCarte(() => { if (!aperto()) return; if (!finestraAperta()) disegna(); else daRidisegnare = true; });
}
alCambioSchermo(() => { if (aperto()) disegna(); });
function aggiornaTessere() { if (daRidisegnare && aperto()) { daRidisegnare = false; disegna(); } }
export function nascondiProfili() { if (smetti) { smetti(); smetti = null; } daRidisegnare = false; $("vistaProfili").hidden = true; }

$("ingresso").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.campagna) { campagna = b.dataset.campagna; scegliendo = false; return disegna(); }
  if (b.dataset.ing === "campagne") { scegliendo = true; return disegna(); }
  if (b.dataset.ing === "nome") return apriNome();
  const t = persone[+b.dataset.carta]; if (t) apriPin(t);
});

/* ---------- chi non trova il suo stendardo: il nome d'accesso scritto a mano ---------- */
const lettere = t => `--lettere:${Math.max(1, parolaPiuLunga(t))}`;
function apriNome() {
  const f = finestra({ chiave: "accesso", titolo: "Entra con il tuo nome", onChiudi: aggiornaTessere });
  f.mostra(`<div class="app isola"><h2>Entra con il tuo nome</h2><p class="poco">Scrivi il nome d'accesso che ti ha dato il master. Subito dopo ti chiedo il PIN.</p></div>
    <form id="nomeForm" novalidate><label class="campo-m"><span class="lbl">Nome d'accesso</span><input id="nomeAccesso" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24"></label>
      <p class="gr-msg" id="nomeMsg" role="alert"></p></form>
    <div class="fondo"><button class="btn up" type="submit" form="nomeForm">Continua</button></div>`);
  $("nomeAccesso").focus();
  $("nomeForm").onsubmit = e => {
    e.preventDefault();
    const scritto = $("nomeAccesso").value.trim(), accesso = pulisciAccesso(scritto);
    if (!accesso) { $("nomeMsg").textContent = "Scrivi il nome d'accesso: solo lettere, numeri e trattini."; $("nomeAccesso").focus(); return; }
    /* se è di qualcuno che c'è già, vale lui con il suo stemma */
    const nota = tessere(ordina(carte()).find(c => c.id === campagna)).find(t => t.accesso === accesso);
    apriPin(nota || { accesso, titolo: scritto, stemma: stemmaDi(scritto, "grigio", "scudo") });
  };
}

/* ---------- PIN ----------
   Sul telefono i tasti grandi, con il mouse sei caselle da riempire scrivendo. Alla sesta cifra si entra da soli. */
let pin = null, cifre = "", sbagliato = "", controllo = false;
const pinAperto = () => !!pin && pin.aperta;
/* chi gioca due personaggi ha un PIN solo: si dice di chi è */
const invito = t => t.persona ? `Scrivi il PIN di ${esc(t.persona)}` : "Scrivi il PIN a sei cifre";
const TASTI = `<div class="tasti-n" data-mk="tasti">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(n => `<button type="button" data-pin="${n}">${n}</button>`).join("")}<span></span><button type="button" data-pin="0">0</button><button type="button" class="c" data-pin="x" aria-label="Togli l'ultima cifra">${CANCELLA}</button></div>`;
const htmlPin = () => `<div class="app isola pin" style="${tinte(scelto.stemma)}"${controllo ? ' aria-busy="true"' : ""}>
    <div class="ste-t"><div class="ste-g">${stemma(scelto.stemma, { piena: true })}</div><div><h2 style="${lettere(scelto.titolo)}">${esc(scelto.titolo)}</h2><p class="poco">${invito(scelto)}</p></div></div>
    <div class="pin-l${sbagliato ? " no" : ""}" aria-hidden="true">${Array.from({ length: LUNGHEZZA }, (_, i) => `<i class="${i < cifre.length ? "si" : i === cifre.length ? "ora" : ""}"></i>`).join("")}</div>
    <p class="pin-m${sbagliato ? " no" : ""}" role="status">${sbagliato ? esc(sbagliato) : controllo ? "Controllo…" : `<span class="sr">${cifre.length} cifre su ${LUNGHEZZA}</span>`}</p>
    ${TASTI}</div>`;
const ridisegnaPin = () => { if (pinAperto()) metti(document.querySelector("#passi .passo"), htmlPin()); };
function apriPin(t) {
  scelto = t; cifre = ""; sbagliato = ""; controllo = false;
  pin = finestra({ chiave: "pin", titolo: "PIN", onChiudi: aggiornaTessere, onClick: e => { const b = e.target.closest("[data-pin]"); if (b) premi(b.dataset.pin); } });
  pin.mostra(htmlPin());
}
async function prova() {
  const chi = scelto, mia = pin, sua = () => pin === mia && mia.aperta && scelto === chi;
  controllo = true; ridisegnaPin();
  try { await arch.entra(chi.accesso, cifre); }
  catch (e) {
    if (!sua()) return;
    controllo = false; cifre = ""; sbagliato = e.message || "Non riesco a entrare"; ridisegnaPin(); vibra(120);
    return;
  }
  if (!sua()) return arch.esci();   // ha chiuso la finestra mentre si controllava: ci ha ripensato, e non si entra
  mia.chiudi(true); dopoEntrata(chi.accesso, { campagna, personaggio: chi.personaggio || "" });
}
function premi(n) {
  if (controllo) return;
  if (n === "x") cifre = cifre.slice(0, -1); else if (cifre.length < LUNGHEZZA) cifre += n; else return;
  sbagliato = ""; ridisegnaPin();
  if (cifre.length === LUNGHEZZA) prova();
}
/* dal computer si può anche scrivere con la tastiera; qui i tasti rapidi dell'app non ci sono ancora, ed Esc lo si ascolta da sé */
document.addEventListener("keydown", e => {
  const f = aperto() && finestraAperta(); if (!f || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape") f.via();
  else if (!pinAperto()) return;
  else if (/^[0-9]$/.test(e.key)) premi(e.key);
  else if (e.key === "Backspace") premi("x");
});
