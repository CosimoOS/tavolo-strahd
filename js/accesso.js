/* Schermata d'ingresso e tastierino del PIN.
   Si sceglie il personaggio (o il master), non più il profilo: ogni tessera porta all'accesso di chi lo gioca.
   Le tessere arrivano dall'elenco pubblico (pubblico/tavolo: solo nomi e stemmi, lo tiene aggiornato il telefono del master).
   Se non si riesce a leggerlo valgono l'ultimo elenco visto su questo telefono e, in mancanza, i personaggi di sempre.
   Finché la schermata è aperta si resta in ascolto: la tessera di un personaggio appena assegnato compare da sola.
   Chi non trova la sua tessera entra scrivendo il nome d'accesso che gli ha dato il master. */
import { tessere as tessereNote, gruppoAttuale } from "./personaggi/index.js";
import { stemma, stemmaDi } from "./stemmi.js";
import { pulisciAccesso, chiaveRicordo } from "./regole/gruppo.js";
import { CONFIG } from "./config.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML; }
const LUNGHEZZA = 6, PUBBLICO = "pubblico/tavolo", RICORDO = chiaveRicordo(CONFIG.modalita);
let arch = null, scelto = null, cifre = "", dopoEntrata = () => {}, carte = [];
let smetti = null, inAttesa = null;   // l'ascolto dell'elenco pubblico; l'elenco arrivato mentre una finestra era aperta

/* ---------- l'elenco delle tessere ---------- */
const valido = e => !!e && typeof e === "object" && Array.isArray(e.tessere) && e.tessere.length > 0 && e.tessere.every(t => t && typeof t.accesso === "string" && typeof t.nome === "string");
function ricordato() { try { const e = JSON.parse(localStorage.getItem(RICORDO)); return valido(e) ? e : null; } catch (_) { return null; } }
/** L'elenco visto adesso si tiene sul telefono: la prossima volta le tessere sono giuste anche se l'archivio non risponde. */
export function ricordaIngresso(elenco) { if (!valido(elenco)) return; try { localStorage.setItem(RICORDO, JSON.stringify(elenco)); } catch (_) {} }
export const PERCORSO_INGRESSO = PUBBLICO;

function disegna(elenco) {
  /* il master per primo, come sempre; poi i personaggi nell'ordine del gruppo */
  carte = [...elenco.tessere.filter(t => !t.scheda), ...elenco.tessere.filter(t => t.scheda)];
  $("pTitolo").textContent = elenco.nome || "Il tavolo";
  $("pGriglia").innerHTML = carte.map((t, i) =>
    `<button class="pcard" data-carta="${i}" type="button">${stemma(t.stemma, { piena: true })}<b>${esc(t.nome)}</b><small>${esc(t.sotto || "")}</small></button>`).join("");
}

export function mostraProfili(archivio, onEntra) {
  arch = archivio; dopoEntrata = onEntra;
  document.title = "Il tavolo";
  disegna(ricordato() || { nome: gruppoAttuale().nome, tessere: tessereNote() });
  $("pModo").textContent = archivio.modalita === "locale" ? "Modalità di prova: i dati restano solo su questo dispositivo." : "";
  $("vistaProfili").hidden = false;
  /* l'elenco aggiornato, se si riesce a leggerlo senza essere entrati; con il PIN o il nome aperti si aspetta
     che si chiudano, così le tessere non cambiano sotto le dita */
  fermaAscolto();
  try {
    smetti = arch.ascolta(PUBBLICO, e => {
      if (!valido(e) || $("vistaProfili").hidden) return;
      ricordaIngresso(e);
      if ($("pinVeil").hidden && $("nomeVeil").hidden) disegna(e); else inAttesa = e;
    }, () => {});
  } catch (_) {}
}
function fermaAscolto() { if (smetti) { try { smetti(); } catch (_) {} smetti = null; } inAttesa = null; }
/* chiusa una finestra: se nel frattempo l'elenco era cambiato, ora si vede */
function aggiornaTessere() { if (inAttesa && !$("vistaProfili").hidden && $("pinVeil").hidden && $("nomeVeil").hidden) { const e = inAttesa; inAttesa = null; disegna(e); } }
export function nascondiProfili() { fermaAscolto(); $("vistaProfili").hidden = true; chiudiPin(); chiudiNome(); }

$("pGriglia").addEventListener("click", e => {
  const b = e.target.closest("[data-carta]"); if (!b) return;
  const t = carte[+b.dataset.carta]; if (t) apriPin(t);
});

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
  const nota = carte.find(t => t.accesso === accesso);
  chiudiNome();
  apriPin(nota || { accesso, nome: scritto, stemma: stemmaDi(scritto, "grigio", "scudo"), scheda: null });
});

/* ---------- PIN ---------- */
function apriPin(t) {
  scelto = t; cifre = "";
  $("pinNome").textContent = t.nome;
  $("pinStemma").innerHTML = stemma(t.stemma, { piena: true });
  messaggio("Scrivi il PIN a sei cifre");
  disegnaPallini(); $("pinVeil").hidden = false;
}
function chiudiPin() { $("pinVeil").hidden = true; cifre = ""; $("pinPad").removeAttribute("aria-busy"); aggiornaTessere(); }
function disegnaPallini() { [...$("pinDots").children].forEach((d, i) => d.classList.toggle("on", i < cifre.length)); }
function messaggio(t, errore) { $("pinMsg").textContent = t; $("pinMsg").classList.toggle("err", !!errore); }

async function prova() {
  $("pinPad").setAttribute("aria-busy", "true"); messaggio("Controllo…");
  try {
    await arch.entra(scelto.accesso, cifre);
    const { accesso, scheda } = scelto; chiudiPin(); dopoEntrata(accesso, { scheda });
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
