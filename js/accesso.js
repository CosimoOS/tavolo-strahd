/* Schermata d'ingresso e tastierino del PIN.
   Prima la campagna (solo se ce n'è più d'una e il telefono non ricorda quale), poi uno stendardo per ogni personaggio in gioco, e il
   master in fondo. Il PIN è della persona che lo gioca: dopo si apre il personaggio toccato.
   Le campagne e le persone arrivano dalle carte pubbliche (js/campagne.js: solo nomi e stemmi, mai le schede).
   Finché la schermata è aperta si resta in ascolto: chi viene aggiunto compare da solo.
   Chi non si trova entra scrivendo il nome d'accesso che gli ha dato il master. */
import { campagnaRicordata, carte, suCarte } from "./campagne.js";
import { chiGioca, daScegliere, iniziata, ordina, stendardiIngresso, tessere } from "./regole/campagne.js";
import { metti } from "./disegno/morph.js";
import { esc, riga, stemma, sten, tinte } from "./disegno/pezzi.js";
import { alCambioSchermo, suComputer } from "./schermo.js";
import { stemmaDi } from "./stemmi.js";
import { pulisciAccesso } from "./regole/gruppo.js";

const $ = id => document.getElementById(id);
const LUNGHEZZA = 6;
let arch = null, scelto = null, cifre = "", dopoEntrata = () => {}, persone = [];
let campagna = "", scegliendo = false;   // la campagna mostrata; si sta guardando l'elenco delle campagne
let smetti = null, daRidisegnare = false;

/* ---------- la schermata ---------- */
const aperto = () => !$("vistaProfili").hidden;
function disegna() {
  const aperte = ordina(carte(), { chiuse: false }), lista = aperte.length ? aperte : ordina(carte());
  const elenco = lista.length > 1 && (scegliendo || daScegliere(carte(), campagna)), tel = !suComputer(), v = $("vistaProfili");
  v.classList.toggle("tel", tel); v.classList.toggle("pc", !tel); $("ingresso").style.cssText = tinte(stemmaDi("", "ocra"));
  const modo = arch.modalita === "locale" ? `<p class="modo-i">Modalità di prova: i dati restano solo su questo dispositivo.</p>` : "";
  if (elenco) return metti($("ingresso"), `<div class="ingresso scelta-i" data-mk="campagne"><div class="titolo-i"><h1>Il tavolo</h1><h2>A quale campagna giochi?</h2>${modo}</div>
    <ul>${lista.map(c => { const g = chiGioca(c); return `<li>${riga({ apre: `data-campagna="${esc(c.id)}"`, n: esc(c.nome), s: esc([iniziata(c.inizio), g.master && `master ${g.master}`, g.giocatori && `giocano ${g.giocatori}`].filter(Boolean).join(", ")) })}</li>`; }).join("")}</ul></div>`);
  const c = lista.find(x => x.id === campagna) || lista[0];
  campagna = c.id; scegliendo = false; persone = stendardiIngresso(c);
  const uno = (t, i) => sten({ el: "button", cl: t.master ? "luna" : "", tinta: t.stemma, nome: t.titolo, att: `data-carta="${i}" data-mk="${esc(`${t.accesso}:${t.titolo}`)}"`,
    dentro: `${stemma(t.stemma, { piena: t.master })}<b class="nome">${esc(t.titolo)}</b><small>${esc(t.sotto) || "&nbsp;"}</small>` }).replace("--quanto:1", `--quanto:1;--d:${i}`);
  const titolo = `<h1>${esc(c.nome)}</h1>${c.inizio ? `<p>${iniziata(c.inizio)}</p>` : ""}`, domanda = `<h2>Scegli il tuo personaggio</h2>`;
  const altro = `<div class="altro-i">${lista.length > 1 ? `<button type="button" data-ing="campagne">Cambia campagna</button>` : ""}<button type="button" data-ing="nome">Non trovi il tuo?</button></div>${modo}`;
  if (!tel) return metti($("ingresso"), `<div class="ingresso cala${persone.length > 4 ? " tanti" : ""}" data-mk="${esc(c.id)}" style="--quanti:${persone.length}"><div class="titolo-i">${titolo}${domanda}${altro}</div><div class="fila-i">${persone.map(uno).join("")}</div></div>`);
  const file = []; for (let i = 0; i < persone.length; i += 2) file.push(persone.slice(i, i + 2).map((t, j) => uno(t, i + j)));
  metti($("ingresso"), `<div class="ingresso cala" data-mk="${esc(c.id)}" style="--file:${file.length}"><div class="fila-i">${file.map((f, i) => `<div class="asta" data-mk="asta${i}">${f.join("")}</div>`).join("")}</div>${domanda}${altro}<div class="in-fondo">${titolo}</div></div>`);
}

export function mostraProfili(archivio, onEntra) {
  arch = archivio; dopoEntrata = onEntra; campagna = campagnaRicordata(); scegliendo = false;
  document.title = "Il tavolo";
  $("vistaProfili").hidden = false; disegna();
  /* le carte aggiornate; con il PIN o il nome aperti si aspetta che si chiudano, così gli stendardi non cambiano sotto le dita */
  if (smetti) smetti();
  smetti = suCarte(() => { if (!aperto()) return; if ($("pinVeil").hidden && $("nomeVeil").hidden) disegna(); else daRidisegnare = true; });
}
alCambioSchermo(() => { if (aperto()) disegna(); });
function aggiornaTessere() { if (daRidisegnare && aperto() && $("pinVeil").hidden && $("nomeVeil").hidden) { daRidisegnare = false; disegna(); } }
export function nascondiProfili() { if (smetti) { smetti(); smetti = null; } daRidisegnare = false; $("vistaProfili").hidden = true; chiudiPin(); chiudiNome(); }

$("ingresso").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.campagna) { campagna = b.dataset.campagna; scegliendo = false; return disegna(); }
  if (b.dataset.ing === "campagne") { scegliendo = true; return disegna(); }
  if (b.dataset.ing === "nome") return apriNome();
  const t = persone[+b.dataset.carta]; if (t) apriPin(t);
});

/* ---------- chi non trova il suo stendardo: il nome d'accesso scritto a mano ---------- */
function chiudiNome() { $("nomeVeil").hidden = true; aggiornaTessere(); }
const apriNome = () => { $("nomeAccesso").value = ""; $("nomeMsg").textContent = ""; $("nomeVeil").hidden = false; $("nomeAccesso").focus(); };
$("nomeNo").onclick = chiudiNome;
$("nomeVeil").addEventListener("click", e => { if (e.target === $("nomeVeil")) chiudiNome(); });
$("nomeForm").addEventListener("submit", e => {
  e.preventDefault();
  const scritto = $("nomeAccesso").value.trim(), accesso = pulisciAccesso(scritto);
  if (!accesso) { $("nomeMsg").textContent = "Scrivi il nome d'accesso: solo lettere, numeri e trattini."; $("nomeAccesso").focus(); return; }
  /* se è di qualcuno che c'è già, vale lui con il suo stemma */
  const nota = tessere(ordina(carte()).find(c => c.id === campagna)).find(t => t.accesso === accesso);
  chiudiNome();
  apriPin(nota || { accesso, titolo: scritto, stemma: stemmaDi(scritto, "grigio", "scudo") });
});

/* ---------- PIN ---------- */
let daDove = null;
/* chi gioca due personaggi ha un PIN solo: si dice di chi è */
const invito = () => scelto && scelto.persona ? `Scrivi il PIN di ${scelto.persona}` : "Scrivi il PIN a sei cifre";
function apriPin(t) {
  scelto = t; cifre = ""; daDove = document.activeElement;
  $("pinNome").textContent = t.titolo;
  $("pinStemma").innerHTML = stemma(t.stemma, { piena: true });
  messaggio(invito());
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
    const { accesso } = scelto, dove = { campagna, personaggio: scelto.personaggio || "" }; chiudiPin(); dopoEntrata(accesso, dove);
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
$("pinCanc").onclick = () => { cifre = cifre.slice(0, -1); disegnaPallini(); messaggio(invito()); };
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
