/* Schermata d'ingresso e tastierino del PIN.
   Prima la campagna (solo se ce n'è più d'una e il telefono non ricorda quale), poi «Chi sei?»: una tessera per persona,
   con sotto i suoi personaggi. Il PIN è della persona: dopo si apre uno dei suoi personaggi.
   Le campagne e le persone arrivano dalle carte pubbliche (js/campagne.js: solo nomi e stemmi, mai le schede).
   Finché la schermata è aperta si resta in ascolto: chi viene aggiunto compare da solo.
   Chi non si trova entra scrivendo il nome d'accesso che gli ha dato il master. */
import { campagnaRicordata, carte, suCarte } from "./campagne.js";
import { accantoDa, chiGioca, daScegliere, dataEstesa, largaCome, ordina, tessere } from "./regole/campagne.js";
import { stemma, stemmaDi } from "./stemmi.js";
import { pulisciAccesso } from "./regole/gruppo.js";
import { colori, pezzo } from "./pc/disegno.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const LUNGHEZZA = 6;
let arch = null, scelto = null, cifre = "", dopoEntrata = () => {}, persone = [];
let campagna = "", scegliendo = false;   // la campagna mostrata; si sta guardando l'elenco delle campagne
let smetti = null, daRidisegnare = false;

/* ---------- le tessere ----------
   Sul computer sono stendardi appesi (css/pc.css, «l'ingresso»): i colori vengono dallo stemma, --l è quanto è larga la parola più lunga del nome */
function griglia(campagne, html, chiave) { const g = $("pGriglia"); g.classList.toggle("pcampagne", campagne); g.style.setProperty("--n", persone.length || 1); disponi(campagne); pezzo(g, html, chiave); }
/* se i nomi sono tanti per la finestra che c'è, gli stendardi vanno sopra (.psopra), su tutta la larghezza; si riguarda quando la finestra si allarga o si stringe */
let accanto = null;
function disponi(campagne) {
  if (accanto) accanto.onchange = null;
  accanto = matchMedia(`(min-width:${campagne ? 0 : accantoDa(persone.length)}px)`);
  const fai = () => $("vistaProfili").classList.toggle("psopra", !accanto.matches);
  accanto.onchange = fai; fai();
}
function disegna() {
  const aperte = ordina(carte(), { chiuse: false }), lista = aperte.length ? aperte : ordina(carte());
  if (lista.length > 1 && (scegliendo || daScegliere(carte(), campagna))) return disegnaCampagne(lista);
  const c = lista.find(x => x.id === campagna) || lista[0];
  campagna = c.id; scegliendo = false; persone = tessere(c);
  $("pTitolo").textContent = c.nome;
  $("pSotto").textContent = c.inizio ? `iniziata il ${dataEstesa(c.inizio)}` : ""; $("pSotto").hidden = !c.inizio;
  $("pDomanda").textContent = "Chi sei?";
  griglia(false, () => persone.map((t, i) =>
    `<button class="pcard${t.master ? " luna" : ""}" data-carta="${i}" type="button" style="--i:${i};--l:${largaCome(t.titolo)};${colori(t.stemma)}">${stemma(t.stemma, { piena: true })}<b>${esc(t.titolo)}</b><small>${esc(t.sotto)}</small></button>`).join(""), JSON.stringify(persone));
  $("pCampagne").hidden = lista.length < 2; $("pAltro").hidden = false;
}
function disegnaCampagne(lista) {
  $("pTitolo").textContent = "Il tavolo"; $("pSotto").hidden = true; $("pDomanda").textContent = "A quale campagna giochi?";
  griglia(true, lista.map(c => {
    const g = chiGioca(c);
    return `<button class="ccard" data-campagna="${esc(c.id)}" type="button"><b>${esc(c.nome)}</b>${c.inizio ? `<small>iniziata il ${dataEstesa(c.inizio)}</small>` : ""}
      ${g.master ? `<span><i>Master</i>${esc(g.master)}</span>` : ""}${g.giocatori ? `<span><i>Giocano</i>${esc(g.giocatori)}</span>` : ""}</button>`;
  }).join(""));
  $("pCampagne").hidden = $("pAltro").hidden = true;
}

export function mostraProfili(archivio, onEntra) {
  arch = archivio; dopoEntrata = onEntra; campagna = campagnaRicordata(); scegliendo = false;
  document.title = "Il tavolo";
  disegna();
  const g = $("pGriglia"); g.classList.add("cala"); setTimeout(() => g.classList.remove("cala"), 1500);      /* gli stendardi scendono una volta sola, all'arrivo */
  $("pModo").textContent = archivio.modalita === "locale" ? "Modalità di prova: i dati restano solo su questo dispositivo." : "";
  $("vistaProfili").hidden = false;
  /* le carte aggiornate; con il PIN o il nome aperti si aspetta che si chiudano, così le tessere non cambiano sotto le dita */
  if (smetti) smetti();
  smetti = suCarte(() => { if ($("vistaProfili").hidden) return; if ($("pinVeil").hidden && $("nomeVeil").hidden) disegna(); else daRidisegnare = true; });
}
function aggiornaTessere() { if (daRidisegnare && !$("vistaProfili").hidden && $("pinVeil").hidden && $("nomeVeil").hidden) { daRidisegnare = false; disegna(); } }
export function nascondiProfili() { if (smetti) { smetti(); smetti = null; } daRidisegnare = false; $("vistaProfili").hidden = true; chiudiPin(); chiudiNome(); }

$("pGriglia").addEventListener("click", e => {
  const c = e.target.closest("[data-campagna]");
  if (c) { campagna = c.dataset.campagna; scegliendo = false; disegna(); scrollTo(0, 0); return; }
  const b = e.target.closest("[data-carta]"); if (!b) return;
  const t = persone[+b.dataset.carta]; if (t) apriPin(t);
});
$("pCampagne").onclick = () => { scegliendo = true; disegna(); scrollTo(0, 0); };

/* ---------- chi non trova la sua tessera: il nome d'accesso scritto a mano ---------- */
function chiudiNome() { $("nomeVeil").hidden = true; aggiornaTessere(); }
$("pAltro").onclick = () => { $("nomeAccesso").value = ""; $("nomeMsg").textContent = ""; $("nomeVeil").hidden = false; $("nomeAccesso").focus(); };
$("nomeNo").onclick = chiudiNome;
$("nomeVeil").addEventListener("click", e => { if (e.target === $("nomeVeil")) chiudiNome(); });
$("nomeForm").addEventListener("submit", e => {
  e.preventDefault();
  const scritto = $("nomeAccesso").value.trim(), accesso = pulisciAccesso(scritto);
  if (!accesso) { $("nomeMsg").textContent = "Scrivi il nome d'accesso: solo lettere, numeri e trattini."; $("nomeAccesso").focus(); return; }
  /* se quel nome è di una tessera che c'è, vale la tessera (con il suo stemma) */
  const nota = persone.find(t => t.accesso === accesso);
  chiudiNome();
  apriPin(nota || { accesso, titolo: scritto, stemma: stemmaDi(scritto, "grigio", "scudo") });
});

/* ---------- PIN ---------- */
let daDove = null;
function apriPin(t) {
  scelto = t; cifre = ""; daDove = document.activeElement;
  $("pinNome").textContent = t.titolo;
  $("pinStemma").innerHTML = stemma(t.stemma, { piena: true });
  messaggio("Scrivi il PIN a sei cifre");
  disegnaPallini(); $("pinVeil").hidden = false;
  $("pinVeil").firstElementChild.focus({ preventScroll: true });      /* se il fuoco restasse sulla tessera, Invio la riaprirebbe da capo */
}
function chiudiPin() {
  const aperto = !$("pinVeil").hidden;
  $("pinVeil").hidden = true; cifre = ""; $("pinPad").removeAttribute("aria-busy"); aggiornaTessere();
  if (aperto && daDove && daDove.isConnected) daDove.focus({ preventScroll: true }); daDove = null;
}
function disegnaPallini() { [...$("pinDots").children].forEach((d, i) => d.classList.toggle("on", i < cifre.length)); }
function messaggio(t, errore) { $("pinMsg").textContent = t; $("pinMsg").classList.toggle("err", !!errore); }

async function prova() {
  $("pinPad").setAttribute("aria-busy", "true"); messaggio("Controllo…");
  try {
    await arch.entra(scelto.accesso, cifre);
    const { accesso } = scelto, dove = { campagna }; chiudiPin(); dopoEntrata(accesso, dove);
  } catch (e) {
    cifre = ""; disegnaPallini(); $("pinPad").removeAttribute("aria-busy");
    messaggio(e.message || "Non riesco a entrare", true);
    const d = $("pinDots"); d.classList.remove("err"); void d.offsetWidth; d.classList.add("err");
    if (navigator.vibrate) navigator.vibrate(120);
  }
}
function premi(n) {
  if (cifre.length >= LUNGHEZZA || $("pinPad").hasAttribute("aria-busy")) return;
  cifre += n; disegnaPallini();
  if (cifre.length === LUNGHEZZA) prova();
}
$("pinPad").addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (b) premi(b.dataset.n); });
$("pinCanc").onclick = () => { cifre = cifre.slice(0, -1); disegnaPallini(); messaggio("Scrivi il PIN a sei cifre"); };
$("pinAnnulla").onclick = chiudiPin;
$("pinVeil").addEventListener("click", e => { if (e.target === $("pinVeil")) chiudiPin(); });
/* dal computer si può anche scrivere con la tastiera */
document.addEventListener("keydown", e => {
  if (!$("nomeVeil").hidden) { if (e.key === "Escape") chiudiNome(); return; }
  if ($("pinVeil").hidden) return;
  if (/^[0-9]$/.test(e.key)) premi(e.key);
  else if (e.key === "Backspace") $("pinCanc").click();
  else if (e.key === "Escape") chiudiPin();
});
