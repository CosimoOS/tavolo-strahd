/* Avvio dell'app: apre l'archivio, controlla se su questo telefono qualcuno è già entrato, e decide quale schermata mostrare.
   Una persona entra con il suo PIN in una campagna; dentro la campagna apre uno dei suoi personaggi (il master, il suo Tavolo).
   Da quando si entra a quando si esce ascolta il gruppo di quella campagna (campagna/gruppo: chi gioca, quali personaggi ci sono,
   di chi sono, chi è congedato). Se cambia, chi è dentro si ritrova le schede giuste senza dover rientrare. */
import { CONFIG } from "./config.js";
import { creaArchivio, nellaCampagna } from "./archivio.js";
import { mostraProfili, nascondiProfili } from "./accesso.js";
import { aggiornaCarta, apriNuovaCampagna, avviaCampagne, campagnaRicordata, carte, ricordaCampagna, suCarte } from "./campagne.js";
import { apriChiSei, avviaChiSei, chiudiChiSei } from "./chiSei.js";
import { avviaGruppo, motivoCongedo, PERCORSO_GRUPPO, richiamaPg } from "./gruppo.js";
import { apriPg } from "./gruppoMaster.js";
import { apriCreazione } from "./creazioneGuidata.js";
import { apriScheda, chiudiScheda, passaA, passaDaSolo, ridisegnaNote, datiIniziativa, datiAttacco, spendiSlot, inizioTurno, bersaglioPg, colpisciPg, usaRisorsa, consumaOggetto, curaPg, pfDi, modificaScheda, statoScheda, usaMunizionePg, tornaIndietroPg, salvaVersioni, riepilogoPg, numeriPg, apriSchedaMaster, vaiSezione, sezioneAttuale, schedaAttuale, toast, toastConAnnulla } from "./scheda.js";
import { avviaTavolo, mostraTavolo, ridisegnaTavolo } from "./tavolo.js";
import { avviaCopie, registraAccesso } from "./copie.js";
import { apriParte, avviaAltro, mostraAltro, ridisegnaAltro } from "./altro.js";
import { avviaConsegne, fermaConsegne } from "./consegne.js";
import { avviaDiario, fermaDiario } from "./diario.js";
import { aggiungiMostri, mostriGiaPresenti } from "./nemici.js";
import { avviaScontro, fermaScontro, mostraVista, scontroPerMe, statoScontroBreve, mostraBestiario } from "./scontro.js";
import { PERSONAGGI, profilo, impostaGruppo, gruppoAttuale, scegliCampagna } from "./personaggi/index.js";
import { CAMPAGNA_BASE, ordina } from "./regole/campagne.js";
import { caduto, elencoNomi, eMaster, perArchivio } from "./regole/gruppo.js";
import { stemmaDi } from "./stemmi.js";
import { esc, lista, riga, stemma, sten, tinte } from "./disegno/pezzi.js";
import { impostaOggetti, impostaOpzioni, opzioni } from "./campagna.js";
import { aggiungiOggetti, avviaCatalogo, fermaCatalogo } from "./oggettiCampagna.js";
import { alCambioSchermo, avviaSchermo, avviaTocchi, suComputer, tieniSveglio } from "./schermo.js";
import { occupata } from "./passi.js";
import { bozzaAperta } from "./pagine/editorOggetto.js";
import { avviaAggiornamenti } from "./aggiorna.js";
import { avviaComputer } from "./computer.js";
import { pagina } from "./telaio.js";
import { mostraOggetti } from "./pagine/oggetti.js";
import { impostaRicerca } from "./ricerca.js";

const $ = id => document.getElementById(id);
/* iPhone: la pagina alta quanto lo schermo vero, prima di tutto il resto (altrimenti la barra in basso resta sollevata) */
avviaSchermo();
avviaTocchi(t => toast(t));
tieniSveglio();
avviaComputer();
const arch = await creaArchivio(CONFIG);
avviaCampagne(arch);
/* sola lettura: una fascia sempre visibile, così non ci si dimentica che niente viene salvato */
if (CONFIG.solaLettura) {
  const f = document.createElement("div"); f.className = "fascia-lettura"; f.setAttribute("role", "status");
  f.textContent = "Sola lettura: l'app non salva niente. Serve solo per scaricare la copia.";
  document.body.appendChild(f);
}
let attivo = null;        // chi è entrato su questo telefono
let campagna = "", A = arch;   // la campagna che si sta giocando, e l'archivio visto da lì
let aperta = false;       // la scheda (o il Tavolo del master) è aperta
let firma = "";           // ciò che chi è entrato vede del gruppo: se cambia, si rientra da soli
let visita = 0;           // cresce a ogni ingresso, uscita e cambio di campagna: un rientro rimasto indietro si riconosce
let prossima = null;      // la scheda da aprire al prossimo rientro (un personaggio appena creato)
let stopRegole = null, stopGruppo = null, tRientro = null, rientrando = false, tApro = null, tCarta = null;

/* ---------- il gruppo ---------- */
/* ogni scheda unita alla sua classe ha un numero: se cambia nasce un oggetto nuovo, con un numero nuovo */
const numeri = new WeakMap(); let conta = 0;
const numero = C => { if (!numeri.has(C)) numeri.set(C, ++conta); return numeri.get(C); };
/* il nome della persona non c'è: cambiarlo non deve chiudere e riaprire tutto */
const firmaDi = p => p ? JSON.stringify([p.master, p.personaggi.map(k => [k, numero(PERSONAGGI[k])]), p.personaggi.length ? 0 : p.congedati]) : "fuori";

/** Ascolta il gruppo; chiama pronto() una volta sola, appena si sa com'è (o dopo 5 secondi, con quello che si conosce già). */
function ascoltaGruppo(pronto) {
  let primo = true;
  const via = () => { if (!primo) return; primo = false; clearTimeout(lento); pronto(); };
  const lento = setTimeout(via, 5000);
  if (stopGruppo) stopGruppo();
  stopGruppo = A.ascolta(PERCORSO_GRUPPO, (dati, info) => {
    if (dati === null && info && info.daCache) return;   // cache vuota: aspetto il server prima di decidere
    impostaGruppo(dati);
    if (dati === null) seminaGruppo();
    if (primo) via(); else gruppoCambiato();
  }, via, { anchePropri: true });
}
/* Il gruppo della prima campagna non è ancora nell'archivio (la prima volta dopo l'aggiornamento): il telefono del master
   ce lo mette com'è, con l'elenco degli accessi. Da lì le regole del database sanno chi fa parte del gruppo. */
function seminaGruppo() {
  if (campagna !== CAMPAGNA_BASE || CONFIG.solaLettura || !attivo || !eMaster(gruppoAttuale(), attivo.id)) return;
  A.scrivi(PERCORSO_GRUPPO, perArchivio(gruppoAttuale())).catch(() => {});
}
function gruppoCambiato() {
  if (!attivo) return;
  if (firmaDi(profilo(attivo.id)) !== firma) rientra(); else tieniCarta();
}
/* una finestra aperta, o la bozza di un oggetto nella sua pagina: ricominciare da capo la butterebbe via */
const inMezzo = () => occupata() || bozzaAperta();
/** Le schede di chi è entrato sono cambiate: si chiude e si riapre tutto da soli, restando dove si era. */
async function rientra() {
  if (rientrando || !attivo) return;
  /* con una finestra aperta (un tiro, il passaggio di livello, una modifica) si aspetta che la chiuda */
  if (inMezzo()) { if (!tRientro) tRientro = setInterval(rientra, 700); return; }
  clearInterval(tRientro); tRientro = null; rientrando = true;
  const id = attivo.id, mia = visita, nuova = prossima; prossima = null;
  try {
    const dove = nuova ? { rientro: true, scheda: nuova, sezione: "scheda" }
      : { rientro: true, scheda: aperta ? schedaAttuale() : null, sezione: aperta ? sezioneAttuale() : null, scorri: aperta ? (pagina() || {}).scrollTop || 0 : 0 };
    if (aperta) { fermaScontro(); await chiudiScheda(); aperta = false; }
    $("vistaAttesa").hidden = true;
    if (mia === visita) apri(id, dove);   // nel frattempo potrebbe essere uscito, o passato a un'altra campagna
  } finally { rientrando = false; }
  if (mia === visita && firmaDi(profilo(attivo.id)) !== firma) rientra();   // è cambiato ancora mentre si rientrava
}

/* la carta che si legge prima di entrare (solo nomi e stemmi): il telefono del master la tiene giusta tutta,
   quello di un giocatore la sua voce. Si aspetta un attimo: spesso le modifiche arrivano a gruppi */
function tieniCarta() {
  if (!attivo || attivo.fuori || CONFIG.solaLettura) return;
  clearTimeout(tCarta);
  const mia = visita;
  tCarta = setTimeout(() => { if (mia === visita && attivo) aggiornaCarta(campagna, attivo.id).catch(() => {}); }, 2500);
}
/* i nomi cambiati con «Modifica scheda» arrivano con le schede: anche le tessere d'ingresso si aggiornano */
document.addEventListener("schede:cambiate", tieniCarta);

/* ---------- entrati, ma senza una scheda da aprire ----------
   La stessa pagina dell'ingresso con uno stendardo solo, quello di chi è entrato: che cosa manca, e che cosa può fare. */
let attesa = null;
function mostraAttesa(a) {
  attesa = a; const { stemma: st = "", titolo = "", testo = "", azioni = "", altro = "", uscita = true } = a, v = $("vistaAttesa"), tel = !suComputer();
  v.classList.toggle("tel", tel); v.classList.toggle("pc", !tel); document.title = titolo || "Rollbound";
  $("attesa").style.cssText = tinte(st || stemmaDi("", "ocra"));
  const suo = st && sten({ tinta: st, nome: titolo, dentro: `${stemma(st, { piena: true })}<b class="nome">${esc(titolo)}</b>` });
  $("attesa").innerHTML = st ? `<div class="ingresso cala attesa"><div class="titolo-i"><h1>${esc(gruppoAttuale().nome)}</h1><p>${esc(testo)}</p>${azioni ? `<div class="a-azioni">${azioni}</div>` : ""}
      ${altro || uscita ? `<div class="altro-i">${altro}${uscita ? `<button type="button" data-attesa-esci>Cambia profilo</button>` : ""}</div>` : ""}</div>
      <div class="fila-i">${tel ? `<div class="asta">${suo}</div>` : suo}</div></div>` : `<p class="un-attimo" role="status">${esc(testo)}</p>`;
  v.hidden = false;
}
alCambioSchermo(() => { if (attesa && !$("vistaAttesa").hidden) mostraAttesa(attesa); });
const tasto = (att, nome, pieno = false) => `<button type="button" class="b largo${pieno ? " pieno" : ""}" ${att}>${nome}</button>`;
const altreCampagne = () => ordina(carte(), { di: attivo.id }).filter(c => c.id !== campagna);
/* un giocatore senza personaggi in gioco: ne crea uno, ne richiama uno congedato, o passa a un'altra campagna */
function attesaGiocatore(p) {
  const via = p.congedati.filter(k => PERSONAGGI[k]);
  mostraAttesa({ stemma: p.stemma, titolo: p.persona || p.nome, giocatore: true,
    testo: via.length && via.every(k => caduto(gruppoAttuale(), k)) ? `${elencoNomi(via.map(k => PERSONAGGI[k].name))}: una storia finita. La prossima comincia da un personaggio nuovo, al livello del gruppo.` : via.length ? "Adesso nessuno dei tuoi personaggi gioca." : "Non hai ancora un personaggio. Crealo adesso, oppure aspetta che te lo dia il master.",
    azioni: (via.length ? lista(via.map(k => riga({ cl: "mossa", prima: stemma(PERSONAGGI[k].stemma), n: esc(PERSONAGGI[k].name), s: esc(motivoCongedo(k)), dopo: `<button type="button" class="b piccolo" data-attesa-richiama="${esc(k)}" aria-label="Richiama ${esc(PERSONAGGI[k].name)}">Richiama</button>` }))) : "")
      + tasto("data-attesa-crea", via.length ? "Crea un nuovo personaggio" : "Crea il tuo personaggio", true),
    altro: altreCampagne().length ? `<button type="button" data-attesa-campagna>Cambia campagna</button>` : "" });
}
$("vistaAttesa").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || !attivo) return;
  if ("attesaEsci" in b.dataset) esci();
  else if ("attesaCrea" in b.dataset) nuovoPersonaggio();
  else if ("attesaCampagna" in b.dataset) apriChiSei();
  else if (b.dataset.attesaVai) cambiaCampagna(b.dataset.attesaVai);
  else if (b.dataset.attesaRichiama) { b.disabled = true; richiamaPg(b.dataset.attesaRichiama).then(ok => { if (!ok) b.disabled = false; }); }
});
suCarte(() => { if (attivo && !$("vistaAttesa").hidden && attesa && attesa.giocatore) attesaGiocatore(profilo(attivo.id) || attivo); });

/* ---------- entrare ---------- */
/** Dopo il PIN (o se su questo telefono si era già entrati): prima il gruppo della campagna, poi la schermata giusta. */
function entraCome(id, dove = {}) {
  visita++; prossima = null;
  nascondiProfili(); $("vistaAttesa").hidden = true;
  campagna = dove.campagna || campagnaRicordata() || CAMPAGNA_BASE; ricordaCampagna(campagna);
  A = nellaCampagna(arch, campagna); scegliCampagna(campagna); impostaOpzioni(null); impostaOggetti();
  const mia = visita;
  clearTimeout(tApro); tApro = setTimeout(() => mostraAttesa({ testo: "Apro il tavolo…", uscita: false }), 700);
  attivo = { id, nome: id, master: false, personaggi: [], congedati: [], fuori: true };
  ascoltaGruppo(() => { if (mia === visita) apri(id, dove); });
}
function apri(id, dove = {}) {
  clearTimeout(tApro); $("vistaAttesa").hidden = true;
  const p = profilo(id);
  attivo = p || { id, persona: "", nome: id, sotto: "", stemma: stemmaDi(id, "grigio"), master: false, personaggi: [], congedati: [], fuori: true };
  firma = firmaDi(p);
  /* copie di sicurezza e registro degli accessi (il master li vede nella pagina Campagna) */
  avviaCopie({ archivio: A, profilo: attivo });
  if (p && !dove.rientro) registraAccesso(id);
  /* le regole del tavolo e gli oggetti della campagna, decisi dal master */
  if (stopRegole) stopRegole();
  const via = [A.ascolta("campagna/impostazioni", d => impostaOpzioni(d), null, { anchePropri: true }), A.ascolta("campagna/oggetti", d => impostaOggetti(d || {}), null, { anchePropri: true })];
  stopRegole = () => via.forEach(f => f());
  avviaGruppo({ archivio: A, avvisa: toast, conAnnulla: toastConAnnulla, accesso: id });
  avviaChiSei({ accesso: id, campagna, scheda: schedaAttuale, classe: k => { const r = riepilogoPg(k); return !r ? "" : /\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`; }, passa: passaA, esci, nuovoPersonaggio, cambiaCampagna,
    nuovaCampagna: () => apriNuovaCampagna({ accesso: id, avvisa: toast, dopo: cambiaCampagna }) });
  impostaRicerca({ profilo: () => attivo && profilo(attivo.id), nuovoPersonaggio, conto: apriChiSei });
  tieniCarta();
  if (!p) return mostraAttesa({ stemma: attivo.stemma, titolo: attivo.nome, testo: "Questo accesso non è nel gruppo. Chiedi al master di aggiungerti: appena lo fa, questa pagina si apre da sola.",
    azioni: altreCampagne().map(c => tasto(`data-attesa-vai="${esc(c.id)}"`, `Vai a «${esc(c.nome)}»`)).join("") });
  if (!p.master && !p.personaggi.length) return attesaGiocatore(p);
  /* si apre sul personaggio che si stava guardando (su quello toccato all'ingresso, o appena creato) */
  if (dove.personaggio) dove.scheda = p.personaggi.find(k => PERSONAGGI[k] && PERSONAGGI[k].name === dove.personaggio);
  if (dove.scheda && p.personaggi.includes(dove.scheda)) { try { history.replaceState(null, "", "#" + dove.scheda); } catch (_) {} }
  if (p.master) avviaCatalogo({ archivio: A, avvisa: toast, riepilogo: riepilogoPg, conAnnulla: toastConAnnulla, modifica: modificaScheda, personaggi: () => p.personaggi.filter(k => PERSONAGGI[k] && statoScheda(k)).map(k => ({ k, nome: PERSONAGGI[k].name, S: statoScheda(k) })) });
  avviaConsegne({ archivio: A, profilo: p, avvisa: toast, cambiata: () => { ridisegnaAltro(); ridisegnaTavolo(); }, inScontro: () => !!statoScontroBreve(), mostri: aggiungiMostri, quantiCiSono: mostriGiaPresenti, oggetti: aggiungiOggetti });
  avviaAltro({ archivio: A, profilo: p, avvisa: toast, nuovoPersonaggio });
  avviaDiario({ archivio: A, profilo: p, avvisa: toast, cambiata: () => { ridisegnaAltro(); ridisegnaTavolo(); ridisegnaNote(); } });
  avviaTavolo({ diario: () => { vaiSezione("altro"); apriParte("diario"); }, riepilogo: riepilogoPg, schede: () => p.personaggi, apriScheda: apriSchedaMaster, apriPg, nuovoPersonaggio, vai: vaiSezione, scontro: statoScontroBreve,
    stato: statoScheda, colpisci: colpisciPg, cura: curaPg, modifica: modificaScheda, numeri: numeriPg, avvisa: toast, conAnnulla: toastConAnnulla, tornaIndietro: k => { const l = tornaIndietroPg(k); if (l != null) toast(`Tornato al livello ${l}`); },
    salvaSalite: (salite, detto) => A.scrivi("campagna/impostazioni", { ...opzioni(), salite }).then(() => toast(detto || "Fatto: i giocatori vedono il passaggio di livello")).catch(() => toast("Non salvato: controlla la connessione", 4000)) });
  apriScheda({ archivio: A, personaggi: p.personaggi, master: p.master, profilo: p, sezione: dove.sezione === "scontro" ? null : dove.sezione,
    scontro: { apri: () => mostraVista(true), chiudi: () => mostraVista(false), adesso: scontroPerMe }, altro: { apri: mostraAltro },
    tavolo: { apri: mostraTavolo }, bestiario: { apri: mostraBestiario }, oggetti: { apri: mostraOggetti } });
  avviaScontro({ archivio: A, profilo: p, datiIniziativa, datiAttacco, spendiSlot, inizioTurno, bersaglioPg, colpisciPg, usaRisorsa, consumaOggetto, curaPg, pfDi, riepilogo: riepilogoPg, modificaScheda, statoScheda, usaMunizionePg,
    passa: passaDaSolo, aperta: schedaAttuale, rientro: !!dove.rientro, alTavolo: () => vaiSezione("tavolo"), copia: () => salvaVersioni("fine scontro"), avvisa: toast, conAnnulla: toastConAnnulla });
  aperta = true;
  if (dove.sezione === "scontro") vaiSezione("scontro");
  if (dove.scorri) requestAnimationFrame(() => { const p = pagina(); if (p) p.scrollTop = dove.scorri; });
}
/* un giocatore crea un personaggio suo, e gli si apre la scheda; il master sceglie di chi è e resta dov'era */
function nuovoPersonaggio() {
  const io = profilo(attivo.id); if (!io) return;
  apriCreazione({ archivio: A, avvisa: toast, di: io.master ? null : io.id, dopo: k => { if (!io.master) prossima = k; } });
}

/* ---------- uscire, cambiare campagna ---------- */
/** Chiude tutto ciò che riguarda la campagna aperta: ascolti, scontro, scheda. */
async function lascia() {
  visita++; prossima = null; chiudiChiSei();
  clearInterval(tRientro); tRientro = null; clearTimeout(tCarta); clearTimeout(tApro);
  if (stopGruppo) { stopGruppo(); stopGruppo = null; }
  if (stopRegole) { stopRegole(); stopRegole = null; }
  fermaCatalogo(); fermaConsegne(); fermaDiario();
  if (aperta) { aperta = false; fermaScontro(); await chiudiScheda(); }
  $("vistaAttesa").hidden = true;
}
async function esci() {
  await lascia(); await arch.esci(); attivo = null;
  mostraProfili(arch, entraCome);
}
/* la persona è la stessa, e il PIN pure: si passa di là senza riscriverlo */
async function cambiaCampagna(id) {
  if (!attivo || id === campagna) return;
  const chi = attivo.id;
  await lascia(); entraCome(chi, { campagna: id });
}

/* service worker (sw.js): rende l'app installabile e la apre subito, dalla copia; una versione nuova compare da sola (js/aggiorna.js) */
avviaAggiornamenti({ occupata: inMezzo });

const gia = await arch.profiloCorrente();
if (gia) entraCome(gia); else mostraProfili(arch, entraCome);
