/* Avvio dell'app: apre l'archivio, controlla se su questo telefono qualcuno è già entrato,
   e decide quale schermata mostrare.
   Da quando si entra a quando si esce ascolta il gruppo (campagna/gruppo: chi gioca, quali personaggi ci sono,
   di chi sono). Se il master lo cambia, chi è dentro si ritrova le schede giuste senza dover rientrare. */
import { CONFIG } from "./config.js";
import { creaArchivio } from "./archivio.js";
import { mostraProfili, nascondiProfili, ricordaIngresso, PERCORSO_INGRESSO } from "./accesso.js";
import { apriScheda, chiudiScheda, datiIniziativa, datiAttacco, spendiSlot, inizioTurno, bersaglioPg, colpisciPg, usaRisorsa, consumaOggetto, curaPg, pfDi, modificaScheda, usaMunizionePg, tornaIndietroPg, salvaVersioni, riepilogoPg, apriSchedaMaster, vaiSezione, sezioneAttuale, schedaAttuale, toast } from "./scheda.js";
import { avviaTavolo, mostraTavolo } from "./tavolo.js";
import { avviaCopie, registraAccesso } from "./copie.js";
import { avviaAltro, mostraAltro } from "./altro.js";
import { avviaScontro, fermaScontro, mostraVista, statoScontroBreve, mostraBestiario } from "./scontro.js";
import { PERSONAGGI, profilo, impostaGruppo, gruppoAttuale, infoScheda } from "./personaggi/index.js";
import { elencoPubblico, eMaster, perArchivio } from "./regole/gruppo.js";
import { stemma, stemmaDi } from "./stemmi.js";
import { impostaOpzioni, opzioni } from "./campagna.js";
import { avviaSchermo, avviaTocchi, tieniSveglio } from "./schermo.js";

const $ = id => document.getElementById(id);
/* iPhone: la pagina alta quanto lo schermo vero, prima di tutto il resto (altrimenti la barra in basso resta sollevata) */
avviaSchermo();
avviaTocchi(t => toast(t));
tieniSveglio();
const arch = await creaArchivio(CONFIG);
/* sola lettura: una fascia sempre visibile, così non ci si dimentica che niente viene salvato */
if (CONFIG.solaLettura) {
  const f = document.createElement("div"); f.className = "fascia-lettura"; f.setAttribute("role", "status");
  f.textContent = "Sola lettura: l'app non salva niente. Serve solo per scaricare la copia.";
  document.body.appendChild(f);
}
const GRUPPO = "campagna/gruppo";
let attivo = null;        // chi è entrato su questo telefono
let aperta = false;       // la scheda (o il Tavolo del master) è aperta
let firma = "";           // ciò che chi è entrato vede del gruppo: se cambia, si rientra da soli
let stopRegole = null, stopGruppo = null, tRientro = null, rientrando = false, tApro = null;

/* ---------- il gruppo ---------- */
/* ogni scheda unita alla sua classe ha un numero: se il master la cambia nasce un oggetto nuovo, con un numero nuovo */
const numeri = new WeakMap(); let conta = 0;
const numero = C => { if (!numeri.has(C)) numeri.set(C, ++conta); return numeri.get(C); };
const firmaDi = p => p ? JSON.stringify([p.master, p.nome, p.stemma, p.personaggi.map(k => [k, numero(PERSONAGGI[k])])]) : "fuori";
const elenco = () => elencoPubblico(gruppoAttuale(), infoScheda);

/** Ascolta il gruppo; chiama pronto() una volta sola, appena si sa com'è (o dopo 5 secondi, con quello che si conosce già). */
function ascoltaGruppo(pronto) {
  let primo = true;
  const via = () => { if (!primo) return; primo = false; clearTimeout(lento); pronto(); };
  const lento = setTimeout(via, 5000);
  if (stopGruppo) stopGruppo();
  stopGruppo = arch.ascolta(GRUPPO, (dati, info) => {
    if (dati === null && info && info.daCache) return;   // cache vuota: aspetto il server prima di decidere
    impostaGruppo(dati);
    if (dati === null) seminaGruppo();
    if (primo) via(); else gruppoCambiato();
  }, via, { anchePropri: true });
}
/* Il gruppo non è ancora nell'archivio (la prima volta dopo l'aggiornamento): il telefono del master ce lo mette
   com'è, con l'elenco degli accessi. Da lì le regole del database sanno chi fa parte del gruppo. */
function seminaGruppo() {
  if (CONFIG.solaLettura || !attivo || !eMaster(gruppoAttuale(), attivo.id)) return;
  arch.scrivi(GRUPPO, perArchivio(gruppoAttuale())).catch(() => {});
}
function gruppoCambiato() {
  if (!attivo) return;
  ricordaIngresso(elenco());
  if (firmaDi(profilo(attivo.id)) !== firma) rientra(); else pubblicaIngresso();
}
/* una finestra aperta (un tiro, il passaggio di livello, una modifica): si aspetta che la chiuda */
const occupato = () => document.body.classList.contains("passi-aperta") || [...document.querySelectorAll(".veil")].some(v => !v.hidden) || $("contoFoglio").classList.contains("aperto");
/** Le schede di chi è entrato sono cambiate: si chiude e si riapre tutto da soli, restando dove si era. */
async function rientra() {
  if (rientrando || !attivo) return;
  if (occupato()) { if (!tRientro) tRientro = setInterval(rientra, 700); return; }
  clearInterval(tRientro); tRientro = null; rientrando = true;
  const id = attivo.id;
  try {
    const dove = { rientro: true, scheda: aperta ? schedaAttuale() : null, sezione: aperta ? sezioneAttuale() : null, scorri: aperta ? scrollY : 0 };
    if (aperta) { fermaScontro(); await chiudiScheda(); aperta = false; }
    $("vistaAttesa").hidden = true;
    if (attivo && attivo.id === id) apri(id, dove);   // nel frattempo potrebbe essere uscito
  } finally { rientrando = false; }
  if (attivo && firmaDi(profilo(attivo.id)) !== firma) rientra();   // è cambiato ancora mentre si rientrava
}

/* l'elenco che si legge prima di entrare (solo nomi e stemmi): lo tiene aggiornato il telefono del master */
let pubblicato = "", tPubblica = null;
function pubblicaIngresso() {
  if (!attivo || !attivo.master || CONFIG.solaLettura) return;
  clearTimeout(tPubblica);
  tPubblica = setTimeout(async () => {
    if (!attivo || !attivo.master) return;
    const e = elenco(), testo = JSON.stringify(e);
    if (testo === pubblicato) return;
    pubblicato = testo;   // anche se non riesce: si riprova solo quando l'elenco cambia di nuovo
    try { if (JSON.stringify(await arch.leggi(PERCORSO_INGRESSO)) !== testo) await arch.scrivi(PERCORSO_INGRESSO, e); } catch (_) {}
  }, 2500);
}
/* i nomi cambiati con «Modifica scheda» arrivano al master con le schede: anche le tessere d'ingresso si aggiornano */
document.addEventListener("schede:cambiate", pubblicaIngresso);

/* ---------- entrare ---------- */
function mostraAttesa(p, testo, conUscita = true) {
  $("aStemma").innerHTML = p ? stemma(p.stemma, { piena: true }) : "";
  $("aNome").textContent = p ? p.nome : "";
  $("aTesto").textContent = testo; $("aEsci").hidden = !conUscita;
  document.title = p ? p.nome : "Il tavolo";
  $("vistaAttesa").hidden = false;
}
/** Dopo il PIN (o se su questo telefono si era già entrati): prima il gruppo, poi la schermata giusta. */
function entraCome(id, dove = {}) {
  nascondiProfili(); $("vistaAttesa").hidden = true;
  clearTimeout(tApro); tApro = setTimeout(() => mostraAttesa(null, "Apro il tavolo…", false), 700);
  attivo = { id, nome: id, master: false, personaggi: [] };
  ascoltaGruppo(() => { if (attivo && attivo.id === id) apri(id, dove); });
}
function apri(id, dove = {}) {
  clearTimeout(tApro); $("vistaAttesa").hidden = true;
  const p = profilo(id);
  attivo = p || { id, nome: id, sotto: "", stemma: stemmaDi(id, "grigio", "scudo"), master: false, personaggi: [], fuori: true };
  firma = firmaDi(p);
  ricordaIngresso(elenco());
  /* copie di sicurezza e registro degli accessi (il master li vede nella pagina Campagna) */
  avviaCopie({ archivio: arch, profilo: attivo });
  if (p && !dove.rientro) registraAccesso(id);
  /* regole del tavolo decise dal master */
  if (stopRegole) stopRegole();
  stopRegole = arch.ascolta("campagna/impostazioni", d => impostaOpzioni(d), null, { anchePropri: true });
  if (!p) return mostraAttesa(attivo, "Questo accesso non è nel gruppo. Chiedi al master di aggiungerti: appena lo fa, questa pagina si apre da sola.");
  if (!p.personaggi.length) return mostraAttesa(p, p.master ? "Tutti i personaggi sono stati messi via." : "Il master non ti ha ancora dato un personaggio. Appena lo fa, la scheda si apre da sola.");
  /* si apre sul personaggio scelto all'ingresso (o su quello che si stava guardando) */
  if (dove.scheda && p.personaggi.includes(dove.scheda)) { try { history.replaceState(null, "", "#" + dove.scheda); } catch (_) {} }
  avviaAltro({ archivio: arch, profilo: p, onEsci: chiediUscita, avvisa: toast });
  avviaTavolo({ riepilogo: riepilogoPg, schede: () => p.personaggi, apriScheda: apriSchedaMaster, vai: vaiSezione, scontro: statoScontroBreve, tornaIndietro: k => { const l = tornaIndietroPg(k); if (l != null) toast(`Tornato al livello ${l}`); },
    salvaSalite: salite => arch.scrivi("campagna/impostazioni", { ...opzioni(), salite }).then(() => toast("Fatto: i giocatori vedono il passaggio di livello")).catch(() => toast("Non salvato: controlla la connessione", 4000)) });
  apriScheda({ archivio: arch, personaggi: p.personaggi, onEsci: chiediUscita, master: p.master, profilo: p, sezione: dove.sezione === "scontro" ? null : dove.sezione,
    scontro: { apri: () => mostraVista(true), chiudi: () => mostraVista(false) }, altro: { apri: mostraAltro },
    tavolo: { apri: mostraTavolo }, bestiario: { apri: mostraBestiario } });
  avviaScontro({ archivio: arch, profilo: p, datiIniziativa, datiAttacco, spendiSlot, inizioTurno, bersaglioPg, colpisciPg, usaRisorsa, consumaOggetto, curaPg, pfDi, modificaScheda, usaMunizionePg,
    copia: () => salvaVersioni("fine scontro"), avvisa: toast });
  aperta = true;
  if (dove.sezione === "scontro") vaiSezione("scontro");
  if (dove.scorri) requestAnimationFrame(() => scrollTo(0, dove.scorri));
  pubblicaIngresso();
}

function chiediUscita() {
  $("esciTxt").textContent = `Profilo attuale: ${attivo.nome}. Le modifiche sono già salvate; per rientrare servirà di nuovo il PIN.`;
  $("esciVeil").hidden = false; $("esciNo").focus();
}
async function esci() {
  $("esciVeil").hidden = true;
  clearInterval(tRientro); tRientro = null; clearTimeout(tPubblica); clearTimeout(tApro); pubblicato = "";
  if (stopGruppo) { stopGruppo(); stopGruppo = null; }
  if (stopRegole) { stopRegole(); stopRegole = null; }
  if (aperta) { fermaScontro(); await chiudiScheda(); aperta = false; }
  $("vistaAttesa").hidden = true;
  await arch.esci(); attivo = null;
  mostraProfili(arch, entraCome);
}
$("esciNo").onclick = () => { $("esciVeil").hidden = true; };
$("esciSi").onclick = esci;
$("esciVeil").addEventListener("click", e => { if (e.target === $("esciVeil")) $("esciVeil").hidden = true; });
$("aEsci").onclick = esci;

/* service worker (sw.js): rende l'app installabile e la apre anche con poca rete */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

const gia = await arch.profiloCorrente();
if (gia) entraCome(gia); else mostraProfili(arch, entraCome);
