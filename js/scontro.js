/* Lo scontro: iniziativa e turni, condivisi in tempo reale fra tutti i telefoni.

   Nell'archivio:
     scontro/attuale            → { stato, id, partecipanti, ordine, turno, round }   (lo scrive il master;
                                  un giocatore può solo far avanzare il turno quando tocca a lui)
     scontro/attuale/tiri/<id>  → il tiro di un personaggio (lo scrive il suo giocatore o il master)

   stato: "chiuso" → nessuno scontro · "tiri" → si tira l'iniziativa · "in corso" → si gioca a turni.
   Ogni scontro ha un id nuovo: i tiri rimasti da uno scontro vecchio non contano più. */
import { gruppoAttuale, PERSONAGGI, PROFILI, suGruppo } from "./personaggi/index.js";
import { CONFIG } from "./config.js";
import { gemma, rombo, stemma, stemmaDi, vociStemma } from "./stemmi.js";
import { inCima } from "./telaio.js";
import { finestra, lasciando, occupata, tastierino, caselleDadi, conSegno, vibra } from "./passi.js";
import { avviaNemici, fermaNemici, statoPreparazione, svuotaScelte, htmlScelte, htmlBestiario, sfogliaBestiario, schieraScelte, infoGruppo, htmlAgisce, capoGruppo, htmlSconfitti, pfGruppo, contaGruppo, nomeGruppo, ritrattoGruppo, statoNemici, clic as clicNemici, input as inputNemici } from "./nemici.js";
import { avviaAttacchi, fermaAttacchi, aggiornaScontro, htmlGiocatore, htmlMaster, danniPerGiocatore, apriReazione, clic as clicAttacco } from "./attacco.js";
import { avviaPossibilita, htmlPossibilita, htmlAttesa, clicPossibilita } from "./possibilita.js";
import { sistemaEvocati, puoIniziare, tuttiHannoTirato, nemiciCaduti, sigle } from "./regole/nemici.js";
import { sg } from "./regole/base.js";
import { tornaAlloScontro, scontroLeggero, partiScontro, delGruppo } from "./regole/battaglia.js";
import { opzioni, suOpzioni } from "./campagna.js";
import { stemmaAltrui, suCarte } from "./campagne.js";
import { cifra } from "./regole/tastiera.js";
import { dopoDi } from "./regole/tavolo.js";
import { elencoNomi } from "./regole/gruppo.js";
import { alCambioSchermo, conMouse, invito, suComputer } from "./schermo.js";
import { metti } from "./disegno/morph.js";
import { aggiungi, comandi, lista, medaglio, momento, riga, scudo, sten, testaStemma, tinte } from "./disegno/pezzi.js";
import { apriSchedaPg, classeDi, comeStaPg, davanti, quantoPf } from "./pagine/gruppo.js";
import { apriPersonaggio } from "./tavolo.js";
import { totaleIniziativa, ordina, pariConPrecedente, avanza, indietro } from "./regole/combattimento.js";
import { chiaveTurno } from "./regole/turno.js";
import { appenaLibero } from "./regole/attesa.js";

const DOC = "scontro/attuale", TIRI = "scontro/attuale/tiri";
const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }

let arch = null, dm = false, miei = [], info = () => null, toast = () => {};
let ascolti = [], SC = null, TIRATI = {}, vista = false, rimandato = null, ultimoAvviso = "", inVolo = false, passato = 0;
let inizioTurno = () => [], pfDi = () => null, riepilogoDi = () => null, copiaFine = () => {}, passaScheda = () => {}, schedaAperta = () => null, alTavolo = () => {};
/* il master cambia le regole del tavolo (scontro leggero o completo): la schermata si ridisegna */
suOpzioni(() => { if (SC) { modoScontro(); if (SC.stato === "in corso") disegna(); } });
[suGruppo, suCarte].forEach(quando => quando(() => { if (SC && SC.stato && SC.stato !== "chiuso") { saltaFuori(); disegna(); } }));   // uno stemma o un ritratto cambiato si vede subito nella fila dei turni
/* la finestra si allarga o si stringe: lo scontro da telefono e quello da computer sono impaginati in modo diverso */
alCambioSchermo(() => { if (SC) { modoScontro(); disegna(); } });
/* la scheda cambia (PF, nome…): la banda in alto si aggiorna */
document.addEventListener("scheda:aggiornata", () => {
  if (!SC) return; modoScontro();
  if (!dm && vista) disegna();   // una condizione o un danno segnati sulla scheda cambiano ciò che si può fare qui
});
/* la scheda di un personaggio cambia (un danno segnato a mano, una cura, i PF temporanei): lo stendardo e il pannello del master la seguono subito */
document.addEventListener("schede:cambiate", () => { if (dm && SC && SC.stato === "in corso") disegna(); });
let chiSono = "", inviando = false, prec = null, congedo = null, visti = new Set(), apertoPer = "";
const secondi = ms => (ms / 1000).toFixed(1).replace(".", ",") + " s";

/* ---------- avvio e arresto (li chiama app.js) ---------- */
export function avviaScontro({ archivio, profilo, datiIniziativa, datiAttacco, spendiSlot, inizioTurno: iniziaTurno, bersaglioPg, colpisciPg, usaRisorsa, consumaOggetto, curaPg, pfDi: pf, riepilogo, modificaScheda, statoScheda, usaMunizionePg, passa, aperta, rientro = false, alTavolo: tornaAlTavolo, copia, avvisa, conAnnulla }) {
  pfDi = pf || (() => null); riepilogoDi = riepilogo || (() => null); copiaFine = copia || (() => {}); modScheda = modificaScheda || (() => {});
  inizioTurno = iniziaTurno || (() => []); passaScheda = passa || (() => {}); schedaAperta = aperta || (() => null); alTavolo = tornaAlTavolo || (() => {});
  arch = archivio; dm = !!profilo.master; miei = dm ? [] : profilo.personaggi.slice();
  info = datiIniziativa; toast = avvisa; SC = null; TIRATI = {};
  /* a chi è già dentro, e rientra da solo perché il gruppo è cambiato, lo scontro di prima non si riapre davanti: resta dov'era */
  if (!rientro) { rimandato = null; ultimoAvviso = ""; apertoPer = ""; }
  guardo = null; preparo = false; fuori.clear(); chiSono = profilo.id; inviando = false; prec = null; clearTimeout(congedo); congedo = null; visti = new Set(); ultimoTimbro = 0;
  ascolti = [
    arch.ascolta(DOC, dati => { SC = dati || { stato: "chiuso" }; aggiornaScontro(SC); if (CONFIG.misura && !dm) misuraMaster(); aggiorna(); },
      () => toast("Scontro non raggiungibile", 5000), { anchePropri: true }),
    arch.ascoltaRaccolta(TIRI, lista => {
      TIRATI = Object.fromEntries(lista.map(t => [t.id, t.dati]));
      if (CONFIG.misura && dm) misuraArrivi(lista);
      aggiorna();
    }),
  ];
  if (dm) avviaNemici({ archivio, aggiorna: () => { disegna(); if (!$("vistaBestiario").hidden) mostraBestiario(); }, scontro: () => SC || { stato: "chiuso" }, scrivi: campi => arch.aggiorna(DOC, { ...campi, ...timbro() }), avvisa, conAnnulla: (detto, fai) => conAnnulla(detto, () => fai(SC)) });
  avviaAttacchi({ archivio, master: dm, avvisa, aggiorna: () => disegna(), datiAttacco, spendiSlot, bersaglio: bersaglioPg, colpisci: colpisciPg,
    scrivi: campi => arch.aggiorna(DOC, { ...campi, ...timbro() }), usa: usaRisorsa, consuma: consumaOggetto, cura: curaPg, modificaScheda, usaMunizione: usaMunizionePg });
  avviaPossibilita({ datiAttacco, statoScheda, modificaScheda, usaMunizione: usaMunizionePg, curaPg, consumaOggetto, avvisa, aggiorna: () => disegna() });
}
export function fermaScontro() {
  ascolti.forEach(stop => stop()); ascolti = [];
  document.body.classList.remove("scontro-leggero");
  if (dm) fermaNemici();
  fermaAttacchi();
  SC = null; mostraVista(false); if (TI) { TI.f.chiudi(true); TI = null; }
}

/** Apre o chiude la vista dello scontro al posto della scheda (la barra dei PF resta). */
export function mostraVista(si) {
  vista = !!si;
  if (!vista) { clearTimeout(congedo); congedo = null; }
  else {   // da Tavolo, Bestiario o Campagna si passa allo scontro
    $("vistaScheda").classList.remove("in-altro", "in-tavolo", "in-bestiario", "in-oggetti");
    $("vistaAltro").hidden = $("vistaTavolo").hidden = $("vistaBestiario").hidden = $("vistaOggetti").hidden = true;
  }
  $("vistaScheda").classList.toggle("in-scontro", vista);
  if (SC) modoScontro();
  $("vistaScontro").hidden = !vista;
  if (vista) inCima();
  document.dispatchEvent(new Event("vista:cambiata"));   // la barra in basso accende la sezione giusta
  disegna();
}

/** Per il Tavolo del master: c'è uno scontro? a che round, e a chi tocca. */
export function statoScontroBreve() {
  if (!SC || SC.stato === "chiuso" || !SC.stato) return null;
  const a = attivo();
  return { stato: SC.stato, round: SC.round, chi: a ? esc(dm ? nomeConConta(a) : a.nome) : "" };
}
/** Per la versione per computer: c'è uno scontro per chi è entrato? Tocca a lui, o deve ancora tirare l'iniziativa? round: solo quando si gioca a turni. */
export function scontroPerMe() {
  if (!SC || !SC.stato || SC.stato === "chiuso" || !(dm || (SC.partecipanti || []).some(p => mio(p.id)))) return null;
  const a = attivo(), tocca = !!(a && mio(a.id)), tira = daTirare().length > 0, dopo = SC.stato === "in corso" ? dopoDi(SC, fuoriGioco).voce : null, chi = v => !v ? "" : mio(v.id) ? "te" : visibile(v) ? nomeConConta(v) : "il master";
  if (SC.stato !== "in corso") return { tocca, tira, round: 0, tinta: "dm", segno: stemma("dm"), titolo: "Iniziativa", sotto: tira ? "tira il tuo d20" : "si aspettano i tiri" };
  return { tocca, tira, round: SC.round, ...segnoDi(a), titolo: tocca ? "Tocca a te" : `Tocca a ${chi(a) || "…"}`, sotto: dopo && dopo.id !== (a || {}).id ? `poi ${mio(dopo.id) ? "tocca a te" : chi(dopo)}` : `round ${SC.round}` };
}
/** Chi combatte, sul suo stendardo: colori e figura. Una creatura è un rombo di ferro (o il verde degli alleati). */
function segnoDi(v) {
  if (!v || !visibile(v)) return { tinta: "ferro", segno: rombo("?", { piatto: true }) };
  if (creature(v)) { const t = lato(v.id) === "alleato" ? "verde" : "ferro"; return { tinta: t, segno: rombo(nomeVoce(v), { piatto: true }) }; }
  const t = (dm || mio(v.id) ? (PERSONAGGI[v.id] || {}).stemma : stemmaAltrui(v.id, v.nome)) || stemmaDi(v.nome, "grigio"); return { tinta: t, segno: stemma(t) };
}
/* ---------- il Bestiario del master, come sezione a sé (barra in basso) ---------- */
export function mostraBestiario() {
  const el = $("vistaBestiario"); if (!el || !dm) return;
  metti(el, `<div class="pag">${htmlBestiario({ inGioco: !!(SC && SC.stato && SC.stato !== "chiuso") })}</div>`);
}
alCambioSchermo(() => { if (!$("vistaBestiario").hidden) mostraBestiario(); });
/* le frecce sfogliano l'elenco del Bestiario, anche mentre si scrive nella ricerca */
$("vistaBestiario").addEventListener("keydown", e => {
  if (!dm || !suComputer() || (e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.metaKey || e.ctrlKey || e.altKey) return;
  const cerca = e.target.id === "nzCerca", riga = e.target.closest('[data-nz="vedi"]'); if (!cerca && !riga) return;
  const id = sfogliaBestiario(e.key === "ArrowDown" ? 1 : -1); if (!id) return;
  e.preventDefault(); mostraBestiario();
  const nuova = [...$("vistaBestiario").querySelectorAll('[data-nz="vedi"]')].find(b => b.dataset.id === id); if (!nuova) return;
  nuova.scrollIntoView({ block: "nearest" }); if (riga) nuova.focus({ preventScroll: true });
});
$("vistaBestiario").addEventListener("click", async e => {
  const n = dm && e.target.closest("[data-nz]"); if (!n) return;
  try { await clicNemici(n, SC || { stato: "chiuso" }, campi => arch.aggiorna(DOC, { ...campi, ...timbro() })); } catch (_) { toast("Non salvato: controlla la connessione", 4000); }
  mostraBestiario();
});
$("vistaBestiario").addEventListener("input", e => { if (dm && inputNemici(e)) mostraBestiario(); });
$("vistaBestiario").addEventListener("change", e => { if (dm && inputNemici(e)) mostraBestiario(); });

/* ---------- chi partecipa ---------- */
/* i personaggi in gioco (chi è congedato no); il conto sta in js/regole/battaglia.js */
const catalogo = () => delGruppo(PROFILI, k => PERSONAGGI[k] && PERSONAGGI[k].name);
/* il modificatore d'iniziativa: dalla scheda per i personaggi, dal bestiario (solo il master) per nemici e alleati */
const nemico = p => p.tipo === "nemico" || p.tipo === "alleato";
const infoDi = p => nemico(p) ? infoGruppo(p.id) : info(p.id);
const tiroDi = id => { const t = TIRATI[id]; return t && SC && t.scontro === SC.id ? t : null; };
const mio = id => miei.includes(id);
const attivo = () => (SC && SC.stato === "in corso" && SC.ordine && SC.ordine[SC.turno]) || null;

/* ---------- chi esce dal gioco a scontro aperto ---------- */
/* un personaggio morto per davvero, o congedato: il suo stendardo lascia la fila e i suoi turni si saltano. Un giocatore può solo passare al
   prossimo: se quello non c'è più, il passo in più lo fa il telefono del master */
const fuoriGioco = v => !!(v && (gruppoAttuale().personaggi[v.id] || {}).congedo), saltati = i => fuoriGioco((SC.ordine || [])[i]);
let saltato = "";
function saltaFuori() {
  if (!dm || !SC || SC.stato !== "in corso" || inVolo || !saltati(SC.turno) || saltato === chiaveTurno(SC)) return;
  const dopo = avanza(SC, SC.ordine.length, saltati); if (saltati(dopo.turno)) return;
  saltato = chiaveTurno(SC); arch.aggiorna(DOC, { ...dopo, ...timbro() }).catch(() => { saltato = ""; });
}
/* ---------- reazioni ai cambiamenti ---------- */
function aggiorna() {
  if (!SC) return;
  /* nuovo round: il telefono del master sposta le creature evocate al posto della loro iniziativa */
  if (dm && SC.stato === "in corso" && (SC.ordine || []).some(v => v.evocati != null && v.evocati < SC.round)) {
    const r = sistemaEvocati(SC); if (r) arch.aggiorna(DOC, { ...r, ...timbro() }).catch(() => {});
  }
  /* lo scontro è appena finito? (prec è lo stato visto l'ultima volta; al primo caricamento non c'è) */
  const finito = !dm && prec && prec !== "chiuso" && SC.stato === "chiuso";
  prec = SC.stato;
  if (finito) salutaFine();
  else if (SC.stato !== "chiuso" && congedo) { clearTimeout(congedo); congedo = null; }   // ne è già iniziato un altro

  controllaSconfitti();
  saltaFuori();
  modoScontro();
  controllaVittoria();
  document.dispatchEvent(new Event("scontro:cambiato"));   // il Tavolo del master si aggiorna
  if (!dm && SC.stato === "chiuso" && vista && !congedo) mostraVista(false);
  /* "Tirate l'iniziativa" (o l'app riaperta a scontro in corso): a chi partecipa e al master si apre da sola
     la schermata dello scontro, una volta per scontro; poi ognuno è libero di guardare la scheda */
  if (SC.stato !== "chiuso" && apertoPer !== SC.id && (dm || (SC.partecipanti || []).some(p => mio(p.id)))) {
    apertoPer = SC.id; if (!vista) mostraVista(true);
  }

  /* finestra del tiro: si apre da sola ai giocatori che devono ancora tirare */
  if (daTirare().length && rimandato !== SC.id && !(TI && TI.f.aperta)) apriTiro();
  else if (!daTirare().length && TI && !TI.master && TI.f.aperta) { TI.f.chiudi(true); TI = null; }

  /* inizio dello scontro e "tocca a te" */
  const a = attivo();
  if (a) {
    const chiave = chiaveTurno(SC);   // di chi è il turno, non a che posto sta: quando un nemico cade i posti cambiano
    if (chiave !== ultimoAvviso) {
      const primo = !ultimoAvviso.startsWith(SC.id + ":");
      ultimoAvviso = chiave;
      if (primo && !vista) mostraVista(true);
      if (mio(a.id) && !vista) mostraVista(true);   // al tuo turno l'app torna da sola allo scontro
      if (mio(a.id)) {
        passaScheda(a.id, () => (attivo() || {}).id === a.id);   // chi ha due personaggi: i PF in alto e «Scheda» sono di quello che gioca adesso
        /* sul telefono di chi gioca: le condizioni con durata scendono di un round */
        const finite = inizioTurno(a.id, chiave);
        /* con la pagina «Tocca a te» (scontro leggero) lo dice già il titolo: si parte dall'alto, e l'avviso resta per le condizioni finite */
        const pagina = scontroLeggero(opzioni()) && vista; if (pagina) inCima();
        if (!pagina || finite.length) toast(pagina ? `Finito: ${finite.join(", ").toLowerCase()}` : `Tocca a te: ${a.nome}${finite.length ? ` · finito: ${finite.join(", ").toLowerCase()}` : ""}`, 6000); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (_) {} }
    }
  }
  disegna();
}
/* ---------- modalità scontro ----------
   Mentre si combatte la cornice mostra una striscia con chi è di turno (js/telaio.js, che lo chiede a scontroPerMe) e, per chi gioca, quando
   comincia il suo turno mentre guarda la scheda si torna da soli allo scontro. */
let eraMioTurno = false;
function modoScontro() {
  const attivoOra = !!(SC && SC.stato !== "chiuso" && (dm || (SC.partecipanti || []).some(p => mio(p.id))));
  document.body.classList.toggle("scontro-leggero", attivoOra && scontroLeggero(opzioni()));
  document.dispatchEvent(new Event("scontro:cambiato"));
  if (!attivoOra) { eraMioTurno = false; return; }
  const a = attivo(), tuo = !!(a && mio(a.id));
  const torna = tornaAlloScontro({ mioTurno: tuo, eraMioTurno, vista }); eraMioTurno = tuo;   // una volta sola
  if (torna && !dm) { mostraVista(true); inCima(); }
}
/* Fine dello scontro per i giocatori: un riquadro "Scontro concluso" per qualche secondo, poi si torna alla scheda.
   Se il master lo annulla mentre si tirava l'iniziativa basta un avviso. */
function salutaFine() {
  if (TI) { TI.f.chiudi(true); TI = null; }
  copiaFine();   // a fine scontro ogni scheda di questo telefono finisce nello storico
  const f = SC.fine || {};
  if (!f.giocato) { toast("Scontro annullato"); return; }
  mostraFine(f);
}
/* ---------- fine dello scontro ----------
   Quando cade l'ultimo nemico (nascosti compresi) il telefono del master propone di chiudere: dopo qualche secondo
   lo scontro si chiude da solo, a meno che il master tocchi "Non è finito". A tutti compare il pannello di fine.
   La domanda aspetta che l'annuncio di chi è caduto abbia finito, e che il master non abbia un'altra finestra davanti. */
let vittoriaRifiutata = "", vittoriaTimer = null, vittoria = null, aTerraDa = 0;
const DOPO_ANNUNCIO = 3400;   // quanto dura annuncia(), qui sotto
const fermaVittoria = () => { clearInterval(vittoriaTimer); vittoriaTimer = null; if (vittoria.aperta) vittoria.chiudi(true); };
const poiVittoria = appenaLibero({ libero: () => !occupata() && Date.now() - aTerraDa >= DOPO_ANNUNCIO, ogni: 300 });
/* di quale scontro, e con quanti nemici, sono tutti a terra: "" se non lo sono */
const tuttiATerra = () => { const st = dm && SC && SC.stato === "in corso" ? statoNemici(SC.id) : null; return st && st.totali && !st.inPiedi ? `${SC.id}:${st.totali}` : ""; };
function controllaVittoria() {
  const chiave = tuttiATerra();
  /* il conto è già partito: se intanto qualcuno torna in piedi (un «Annulla», i rinforzi) o lo scontro finisce altrove, si ferma */
  if (vittoriaTimer) { if (!chiave) fermaVittoria(); return; }
  if (!chiave) { aTerraDa = 0; return; }
  aTerraDa ||= Date.now();
  poiVittoria(() => proponiFine(chiave), () => !vittoriaTimer && vittoriaRifiutata !== chiave && tuttiATerra() === chiave);
}
function proponiFine(chiave) {
  let resta = 8;
  const f = vittoria = finestra({ chiave: "vittoria", titolo: "Fine dello scontro", onChiudi: () => { clearInterval(vittoriaTimer); vittoriaTimer = null; },
    onClick: async e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-non-finito")) { vittoriaRifiutata = chiave; f.chiudi(); toast("Lo scontro continua"); }
      if (b.hasAttribute("data-chiudi-ora")) { f.chiudi(); await chiudiScontro(true); }
    } });
  f.mostra(`${momento(medaglio("teschio", "ferro"), "Tutti i nemici sono a terra", `Lo scontro si chiude da solo tra <b class="conto n">${resta}</b> secondi. Se stanno per arrivare rinforzi, ${invito("tocca")} «Non è finito».`)}
    <div class="fondo"><button class="btn" data-non-finito>Non è finito</button><button class="btn up" data-chiudi-ora>Chiudi ora</button></div>`);
  vittoriaTimer = setInterval(async () => {
    resta--; f.pezzo(".conto", String(resta));
    if (resta <= 0) { clearInterval(vittoriaTimer); vittoriaTimer = null; f.chiudi(true); await chiudiScontro(true); }
  }, 1000);
}
/* chiuderlo a mano vale per tutti e non si annulla: il primo tocco chiede, il secondo (entro quattro secondi) chiude */
let chiude = false, tChiude = 0;
const voceChiudi = (nome, chiede) => [`data-az="chiudi"`, "bandiera", chiude ? chiede : nome, chiude ? "rosso" : "male"];
async function chiudiScontro(vittoria) {
  const fine = { round: SC.round || 1, giocato: SC.stato === "in corso", vittoria: !!vittoria,
    sconfitti: nemiciCaduti(statoNemici(SC.id)), danni: danniPerGiocatore(SC.id) };
  await arch.scrivi(DOC, { stato: "chiuso", fine, ...timbro() });
  if (fine.giocato) copiaFine();
  if (fine.giocato) mostraFine(fine);
}
/* com'è andata: la vittoria con un po' di festa, oppure semplicemente «Scontro concluso» */
function mostraFine(f) {
  const danni = Object.entries(f.danni || {}).sort((a, b) => b[1] - a[1]);
  const fin = finestra({ chiave: "fine", titolo: f.vittoria ? "Vittoria" : "Fine dello scontro", onChiudi: () => {
      if (!SC || SC.stato !== "chiuso") return;
      if (!dm) mostraVista(false);
      else if (suComputer()) alTavolo();   // col telefono il master resta nella sua pagina Scontro (mai su una scheda); sul computer torna al Tavolo, dove si vede com'è uscito il gruppo
    },
    onClick: e => { if (e.target.closest("[data-fine-ok]")) fin.chiudi(); } });
  vibra(f.vittoria ? [80, 60, 80, 60, 160] : 60);
  fin.mostra(`${momento(f.vittoria ? medaglio("corona", "ocra") : medaglio("spade", "grigio"), f.vittoria ? "Vittoria!" : "Scontro concluso",
      `${f.round} round${f.sconfitti ? ` · ${f.sconfitti} ${f.sconfitti === 1 ? "nemico sconfitto" : "nemici sconfitti"}` : ""}`, { festa: f.vittoria })}
    ${danni.length ? `<div class="app isola"><section class="d-voci"><h3>Danni inflitti</h3><ul>${danni.map(([n, d]) => `<li><span>${esc(n)}</span><b class="n">${d}</b></li>`).join("")}</ul></section></div>` : ""}
    <div class="fondo"><button class="btn up" data-fine-ok data-invio>${dm ? (suComputer() ? "Torna al tavolo" : "Chiudi") : "Torna alla scheda"}</button></div>`);
}

/* i miei personaggi in gara che non hanno ancora tirato (per il master: nessuno, tira dalla sua vista) */
function daTirare() {
  if (!SC || SC.stato !== "tiri" || dm) return [];
  return (SC.partecipanti || []).filter(p => mio(p.id) && !tiroDi(p.id) && !png(p));
}

/* ---------- iniziativa automatica dei PNG ----------
   Le creature del master e i seguaci come Ireena non tirano a mano: tira il telefono del master, appena si chiede l'iniziativa.
   È l'unico tiro che fa l'app; attacchi e danni restano dei giocatori e del master. */
const png = p => nemico(p) || !!(PERSONAGGI[p.id] && PERSONAGGI[p.id].png);
const d20 = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % 20) + 1; };
async function tiraPng(idScontro, partecipanti) {
  for (const p of partecipanti.filter(png)) {
    const d = infoDi(p); if (!d) continue;
    const dadi = d.vantaggio ? [d20(), d20()] : [d20()];
    const r = totaleIniziativa({ dadi, mod: d.mod, vantaggio: d.vantaggio });
    await arch.scrivi(`${TIRI}/${p.id}`, { scontro: idScontro, nome: p.nome, tipo: p.tipo, dadi: r.dadi, usato: r.usato, mod: r.mod, tot: r.tot, des: d.des ?? null, auto: true, da: chiSono, inviato: Date.now() });
    await new Promise(ok => setTimeout(ok, 350));   // uno dopo l'altro: si vedono rotolare in fila
  }
}
/* "inviato" è l'ora d'invio: serve solo a misurare il ritardo con ?misura */
async function salvaTiro(p, r) {
  await arch.scrivi(`${TIRI}/${p.id}`, { scontro: SC.id, nome: p.nome, tipo: p.tipo, ...r, da: chiSono, inviato: Date.now() });
}
/* Le modifiche del master portano l'ora d'invio ("inviato"): con ?misura il giocatore vede quanto ci hanno messo.
   Quelle del giocatore (Fine turno) no: le regole gli permettono di cambiare solo turno e round. */
const timbro = () => (dm ? { inviato: Date.now() } : {});
let ultimoTimbro = 0;
function misuraMaster() {
  const primo = !ultimoTimbro, t = SC.inviato || -1;   // al primo caricamento si prende solo nota
  if (t === ultimoTimbro) return;
  ultimoTimbro = t;
  if (!primo && SC.inviato) toast(`Dal master in ${secondi(Date.now() - SC.inviato)}`, 6000);   // al primo caricamento non conta
}
/* Solo per le prove (?misura): il master vede quanto ci ha messo il tiro di un giocatore ad arrivare.
   Le due finestre stanno sullo stesso computer, quindi l'orologio è lo stesso e il conto è esatto. */
function misuraArrivi(lista) {
  const ora = Date.now(), nuovi = [];
  for (const { id, dati } of lista) {
    const k = `${id}:${dati.inviato}`;
    if (!dati.inviato || visti.has(k)) continue;
    visti.add(k);
    if (dati.da !== chiSono && SC && dati.scontro === SC.id) nuovi.push(`${dati.nome} in ${secondi(ora - dati.inviato)}`);
  }
  if (nuovi.length) toast(`Arrivato: ${nuovi.join(" · ")}`, 8000);
}

/* ---------- finestra "Tirate l'iniziativa" (giocatori) ---------- */
/* ---------- tiro d'iniziativa con la griglia dei numeri ----------
   Giocatore: un personaggio alla volta (Rombosogliola, poi Ireena). Master: un tocco su "Tira" per chi gestisce lui. */
let TI = null, modScheda = () => {};
function apriTiro(soloPer = null) {
  const lista = soloPer ? [soloPer] : daTirare(); if (!lista.length) return;
  if (TI && TI.f.aperta && !soloPer) { TI.lista = lista; return disegnaTiro(false); }
  TI = { lista, dadi: [], master: !!soloPer, annuncio: !soloPer };   // ai giocatori prima l'annuncio da solo, poi il tiro
  TI.f = finestra({ chiave: "iniziativa", titolo: soloPer ? "Iniziativa" : "Scontro!", onClick: clicTiro, onChiudi: () => { if (!TI || !TI.master) rimandato = SC && SC.id; TI = null; aggiorna(); } });
  disegnaTiro();
}
function tiroDiTI(p) {
  if (p.tipo === "manuale") { const t = TI.dadi[0]; return t ? { dadi: [], mod: 0, tot: t, des: null } : null; }
  const d = infoDi(p); if (!d) return null;
  const r = totaleIniziativa({ dadi: TI.dadi, mod: d.mod, vantaggio: d.vantaggio || TI.insp });
  return r && { dadi: r.dadi, usato: r.usato, mod: r.mod, tot: r.tot, des: d.des };
}
let annuncioTimer = null;
function disegnaTiro(nuovo = true) {
  const p = TI.lista[0]; if (!p) { TI.f.chiudi(true); TI = null; return; }
  const manuale = p.tipo === "manuale", d = manuale ? null : infoDi(p), n = manuale ? 1 : (d && (d.vantaggio || TI.insp) ? 2 : 1), r = tiroDiTI(p);
  const dopo = TI.lista[1];
  /* ai giocatori si dice cosa sta succedendo: l'annuncio da solo, al centro, per un paio di secondi (o finché non lo tocchi); poi sale il foglio del tiro */
  if (TI.annuncio) {
    const qui = TI;
    TI.f.mostra(momento(medaglio("spade", "cremisi"), "È iniziato uno scontro!", `${esc(p.nome)}, tira l'iniziativa`, { festa: true }), { fase: "annuncio" });
    clearTimeout(annuncioTimer); annuncioTimer = setTimeout(() => { if (TI === qui && TI.annuncio) { TI.annuncio = false; disegnaTiro(true); } }, 2200);
    return;
  }
  const { tinta } = segnoDi(p), come = manuale ? "senza scheda, si scrive il totale" : `iniziativa ${sg(d.mod)}${d.vantaggio ? ", con vantaggio" : ""}`;
  const chiede = scrivibile() ? `Scrivi ${n > 1 ? "i due numeri usciti: conta il più alto" : manuale ? "il totale e premi Invio" : "il numero uscito e premi Invio"}` : `Tocca ${n > 1 ? "i due numeri usciti: conta il più alto" : manuale ? "il totale" : "il numero uscito"}`;
  TI.f.mostra(`${testaStemma(tinta, manuale ? "Totale d'iniziativa" : n > 1 ? "Tira due d20" : "Tira il d20", { sotto: `${p.nome} · ${come}`, argento: dm, piccola: true })}
    ${!manuale && d && d.insp > 0 && !d.vantaggio && !TI.master ? `<button class="extra" data-ini-insp aria-pressed="${!!TI.insp}"><span class="ex-spia"></span><span class="ex-testo">Usa l'ispirazione<small>vantaggio a questo tiro · ne hai ${d.insp}</small></span></button>` : ""}
    <div class="conto-d">${caselleDadi(TI.dadi, n, manuale ? 30 : 20, "ini", { colore: vociStemma(tinta).colore, usato: r && n > 1 ? r.usato : null })}
      <div class="totale">${r ? `<b>${r.tot}</b><span>${manuale ? "il totale" : `${conSegno(r.usato, r.mod)} di iniziativa`}</span>` : `<span>${chiede}</span>`}</div></div>
    ${tastierino(manuale ? 30 : 20, TI.dadi, "data-ini")}
    <div class="fondo"><button class="btn up" data-ini-ok${r ? "" : ` disabled data-perche="Scrivi prima il numero uscito sul d20"`}>${dopo ? `Avanti: ${esc(dopo.nome)}` : "Conferma"}</button></div>`, { nuovoPasso: nuovo });
}
/* dal computer il numero si può scrivere: 1, 4, Invio. Con due dadi (vantaggio) il primo Invio passa al secondo */
const scrivibile = () => suComputer() && conMouse();
document.addEventListener("keydown", e => {
  if (!TI || !TI.f.aperta || !scrivibile() || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const spazio = e.key === "Enter" || e.key === " ", suUnPulsante = document.activeElement && document.activeElement.closest("#passi button");
  if (spazio && suUnPulsante) return;   // il pulsante col fuoco si preme da solo
  if (TI.annuncio) { if (spazio) { e.preventDefault(); clicTiro(e); } return; }
  const p = TI.lista[0]; if (!p) return;
  const facce = p.tipo === "manuale" ? 30 : 20, n = document.querySelectorAll('#passi [data-casella="ini"]').length, vuoto = Array.from({ length: n }, (_, k) => TI.dadi[k]).findIndex(v => !v);
  const i = TI.scrivo ?? (vuoto >= 0 ? vuoto : n - 1);
  if (/^[0-9]$/.test(e.key)) { TI.dadi[i] = cifra(TI.scrivo === i ? TI.dadi[i] : null, +e.key, facce) || ""; TI.scrivo = i; }
  else if (e.key === "Backspace") { TI.dadi[i] = Math.floor((TI.dadi[i] || 0) / 10) || ""; TI.scrivo = i; }
  else if (e.key === "Enter") { e.preventDefault(); TI.scrivo = null; if (vuoto < 0) document.querySelector("#passi [data-ini-ok]")?.click(); return; }
  else return;
  e.preventDefault(); disegnaTiro(false);
});
async function clicTiro(e) {
  if (TI) TI.scrivo = null;
  if (TI && TI.annuncio) { clearTimeout(annuncioTimer); TI.annuncio = false; return disegnaTiro(true); }   // un tocco salta l'annuncio
  const b = e.target.closest("button"); if (!b || b.disabled || !TI) return;
  const p = TI.lista[0], manuale = p.tipo === "manuale", n = manuale ? 1 : (infoDi(p) && (infoDi(p).vantaggio || TI.insp) ? 2 : 1);
  if (b.hasAttribute("data-ini-insp")) { TI.insp = !TI.insp; TI.dadi = TI.dadi.slice(0, TI.insp ? 2 : 1); return disegnaTiro(false); }
  if (b.dataset.ini) { const i = Array.from({ length: n }, (_, k) => TI.dadi[k]).findIndex(v => v == null || v === ""); TI.dadi[i >= 0 ? i : n - 1] = +b.dataset.ini; return disegnaTiro(false); }
  if (b.dataset.casella === "ini") { TI.dadi[+b.dataset.i] = ""; return disegnaTiro(false); }
  if (b.hasAttribute("data-ini-ok")) {
    const r = tiroDiTI(p); if (!r) return;
    if (TI.insp) { modScheda(p.id, St => { St.insp = Math.max(0, (St.insp || 0) - 1); }); TI.insp = false; }
    TI.lista = TI.lista.slice(1); TI.dadi = [];
    try { await salvaTiro(p, r); toast(`${p.nome}: ${r.tot}`); }
    catch (_) { toast("Tiro non salvato: controlla la connessione e riprova", 5000); TI.lista.unshift(p); }
    if (TI) disegnaTiro();
  }
}

/* ---------- la pagina dello scontro ----------
   In cima, appesi in fila, tutti quelli che combattono nell'ordine dei turni: chi agisce scende di più. Sotto, di chi è il turno e che cosa
   serve adesso: al master chi agisce (js/nemici.js per le creature), a chi gioca quello che può fare (js/possibilita.js).
   Toccando uno stendardo il master guarda qualcun altro: sul computer al posto di chi agisce, sul telefono in un foglio. */
let guardo = null;      // computer: { id, turno }, finché dura quel turno
let foglio = null;      // telefono: il foglio aperto su qualcuno
let preparo = false;    // si sta scegliendo chi combatte
const fuori = new Set();   // chi del gruppo NON partecipa (di solito nessuno)
const nelGruppo = () => catalogo().filter(p => !fuori.has(p.id));
function disegna() {
  partenzaAutomatica();
  if (dm) setTimeout(controllaVittoria, 0);   // anche dopo una conferma dei danni: forse era l'ultimo nemico
  if (foglio && foglio.aperta) foglio.rinfresca();
  if (!vista || !SC || congedo) return;   // durante "Scontro concluso" il riquadro resta fermo
  metti($("vistaScontro"), `<div class="pag">${SC.stato === "tiri" ? htmlTiri() : SC.stato === "in corso" ? dm ? turniMaster() : turniGiocatore() : dm && (preparo || statoPreparazione().scelte.length) ? htmlPrepara() : htmlNessuno()}</div>`);
}

/* ---------- da che parte si comincia ---------- */
const htmlNessuno = () => `<div class="vuota" style="padding-top:clamp(90px,24cqh,190px)"><h1>Nessuno scontro</h1>${dm ? `<p class="sotto">Scegli chi combatte e l'app chiede l'iniziativa a tutti.</p><button type="button" class="b pieno" data-az="prepara">Comincia uno scontro</button>` : `<p class="sotto">Quando il master ne comincia uno, si apre da solo.</p>`}</div>`;
/* uno del gruppo: il suo colore e il suo stemma, che si spengono se resta fuori */
const viene = p => { const s = (PERSONAGGI[p.id] || {}).stemma || stemmaDi(p.nome, "grigio"); return `<button type="button" class="viene" data-az="part" data-id="${esc(p.id)}" data-mk="${esc(p.id)}" aria-pressed="${!fuori.has(p.id)}" style="${tinte(s)}">${stemma(s)}<b>${esc(p.nome)}</b></button>`; };
function htmlPrepara() {
  const tutti = catalogo(), dentro = nelGruppo(), st = statoPreparazione(), v = puoIniziare({ gruppo: dentro.length, scelte: st.scelte, modelli: st.modelli });
  return `<div class="prepara"><h1>Nuovo scontro</h1>
    <section><header><h2>Il gruppo</h2><span class="poco">${dentro.length} su ${tutti.length}</span></header><p class="poco">${invito("Tocca")} chi non partecipa per lasciarlo fuori.</p>
      <div class="vengono">${tutti.map(viene).join("")}</div></section>
    <section><header class="in-mezzo"><h2>Le creature</h2>${aggiungi(`data-nz="scegli"`)}</header>${st.scelte.length ? htmlScelte() : `<p class="poco">Ancora nessuna. Le prendi dal bestiario, una per una o a gruppi.</p>`}</section>
    <div class="azioni"><button type="button" class="b" data-az="non-preparo">Lascia perdere</button><button type="button" class="b pieno" data-az="chiedi"${v.ok ? "" : ` disabled data-perche="${esc(v.perche)}"`}>Tirate l'iniziativa</button></div>
    <p class="poco perche">${v.ok ? "Ai giocatori comparirà la richiesta sul telefono." : esc(v.perche)}</p></div>`;
}

/* ---------- chi combatte ---------- */
/* il nome da mostrare: al master quello vero anche per i nascosti (i giocatori i nascosti non li vedono proprio) */
const nomeVoce = v => dm && v.nascosto ? `${nomeGruppo(v.id) || v.nome}` : v.nome;
const visibile = v => dm || !v.nascosto;
const membri = id => (SC.campo || []).filter(c => c.gruppo === id);
/* da che parte sta una voce dei turni: il gruppo dei giocatori, gli alleati del master o i nemici */
function lato(id) {
  const m = membri(id);
  if (!m.length) { const p = (SC.partecipanti || []).find(x => x.id === id); return p && (p.tipo === "nemico" || p.tipo === "alleato") ? p.tipo : "gruppo"; }
  const tipi = new Set(m.filter(c => c.ferite !== "sconfitto").map(c => c.tipo === "alleato" ? "alleato" : "nemico"));
  return tipi.size === 1 ? [...tipi][0] : tipi.size ? "misto" : (m[0].tipo === "alleato" ? "alleato" : "nemico");
}
const creature = v => nemico((SC.partecipanti || []).find(p => p.id === v.id) || {}) || membri(v.id).length > 0;
/* quanti ne restano in piedi di un gruppo; con un solo superstite si usa il suo nome («Lupo 2», non «Lupo ×1») */
function contaDi(v) {
  if (dm) return contaGruppo(v.id);
  const m = membri(v.id); if (!m.length) return null;
  const vivi = m.filter(c => c.ferite !== "sconfitto");
  return { tot: m.length, vivi: vivi.length, nomeVivo: vivi.length === 1 ? vivi[0].nome : null };
}
function nomeConConta(v) {
  const nome = nomeVoce(v), c = contaDi(v), solo = nome.replace(/\s*×\d+$/, "");
  if (!c || c.tot < 2) return nome;
  return c.vivi === 1 && c.nomeVivo ? c.nomeVivo : c.vivi ? `${solo} ×${c.vivi}` : solo;   // con l'ultimo appena caduto il turno passa un attimo dopo: mai «×0»
}
const pfPg = id => dm ? pfDi(id) : null;   // i punti ferita dei compagni li vede il master
/* di chi si vede il pannello: il master sul computer ne sceglie uno, altrimenti chi agisce */
const davantiA = a => { const g = suComputer() && guardo && guardo.turno === chiaveTurno(SC) && (SC.ordine || []).find(v => v.id === guardo.id); return g || a; };
function stendardi() {
  const tiri = SC.stato === "tiri", l = (tiri ? SC.partecipanti || [] : SC.ordine || []).filter(v => visibile(v) && !fuoriGioco(v)), a = attivo(), su = dm && suComputer() && !tiri ? (davantiA(a) || {}).id : null;
  const cr = l.filter(creature), sg2 = sigle(cr.map(nomeConConta)), sigla = new Map(cr.map((v, i) => [v.id, sg2[i]]));
  return `<ul class="turni" data-mk="turni">${l.map(v => {
    const crea = creature(v), t = tiri ? tiroDi(v.id) : null, ini = tiri ? (t ? t.tot : "") : v.tot, ora = !!a && a.id === v.id, nome = nomeConConta(v), { tinta } = segnoDi(v), volto = crea && dm ? ritrattoGruppo(v.id) : "";
    const pf = !crea ? pfPg(v.id) : dm && !tiri ? pfGruppo(v.id) : null, vivi = crea ? (contaDi(v) || {}).vivi : 0;
    const quanto = tiri ? (t ? 1 : 0) : !pf ? 1 : crea ? quantoPf(pf.pf, pf.max) : quantoPf(pf.hp, pf.max);
    const val = tiri ? "" : crea ? (vivi > 1 ? `×${vivi}` : pf ? pf.pf : "") : pf ? pf.hp : "";
    const tocca = dm && !tiri ? `data-az="guarda" data-id="${esc(v.id)}"${suComputer() ? ` aria-pressed="${v.id === su}"` : ""}` : mio(v.id) && v.id !== schedaAperta() ? `data-passa="${esc(v.id)}"` : "";
    return `<li class="${ora ? "ora" : ""}${v.id === su ? " su" : ""}" data-mk="${esc(v.id)}">${sten({ el: tocca ? "button" : "div", cl: `pen${crea && tinta === "ferro" ? " ferro" : ""}`, tinta, quanto,
      att: `${tocca || `role="img"`} title="${esc(nome)}" aria-label="${esc(nome)}${ini !== "" ? `, iniziativa ${ini}` : ", deve ancora tirare"}${ora ? ", di turno" : ""}${pf ? `, ${crea ? pf.pf : pf.hp} punti ferita su ${pf.max}` : ""}"`,
      dentro: `<span class="ini">${ini}</span>${!crea ? stemma(tinta) : volto ? gemma(volto, { piatto: true }) : rombo(sigla.get(v.id), { piatto: true })}<span class="val">${val}</span>` })}<span class="chi-e">${esc(nome)}</span></li>`;
  }).join("")}</ul>`;
}

/* ---------- l'iniziativa ---------- */
function htmlTiri() {
  const parti = (SC.partecipanti || []).filter(visibile), mancano = parti.filter(p => !tiroDi(p.id)), posso = mancano.filter(p => dm || (mio(p.id) && !png(p)));
  const righe = mancano.map(p => riga({ cl: "con-ste", prima: segnoDi(p).segno, n: esc(nomeVoce(p)), s: png(p) ? "tira l'app" : "deve ancora tirare", dopo: posso.includes(p) ? `<button type="button" class="b${dm ? " piccolo" : " pieno"}" data-az="${dm ? "mtira" : "tira"}" data-id="${esc(p.id)}">Tira</button>` : "" }));
  return `${stendardi()}<div class="turno-t"><div><h1>Tirate l'iniziativa</h1><p class="sotto">${mancano.length ? `${mancano.length === 1 ? "Manca" : "Mancano"} ${esc(elencoNomi(mancano.map(nomeVoce)))}` : "Hanno tirato tutti: si comincia"}</p></div></div>
    ${righe.length ? `<section class="stretto">${lista(righe)}<p class="poco" style="margin-top:14px">${dm ? "Quando hanno tirato tutti si parte da soli. Se qualcuno non può farlo dal suo telefono, tira tu al posto suo." : "Quando hanno tirato tutti si parte da soli."}</p></section>` : ""}
    ${dm ? comandi([voceChiudi("Annulla lo scontro", "Annullare davvero?")]) : ""}`;
}

/* sul telefono passare il turno è sempre lì, sotto il pollice: fermo sopra il menu mentre la pagina scorre. Sul computer sta accanto al titolo */
const aFondo = h => `<div class="a-fondo" data-mk="a-fondo">${h}</div>`;
/* ---------- i turni, per il master ---------- */
const poi = () => { const d = dopoDi(SC, fuoriGioco); return `Round ${SC.round}${d.voce && d.voce.id !== (attivo() || {}).id ? `, poi ${visibile(d.voce) ? esc(nomeConConta(d.voce)) : "il master"}` : ""}`; };
const leggero = () => scontroLeggero(opzioni());
/* chi si ha davanti: un personaggio con il cuore, lo scudo e come sta, o una creatura con quello che fa */
function pannello(v, tocca) {
  const o = SC.ordine || [], i = o.findIndex(x => x.id === v.id), pari = i > 0 && pariConPrecedente(o, i);
  const scambia = pari ? [`data-az="scambia" data-i="${i}"`, "ordine", `Passa prima di ${esc(nomeConConta(o[i - 1]))}`] : null;
  if (creature(v)) return htmlAgisce(v.id, SC, { tocca, leggero: leggero(), altro: scambia }) || `<div class="chi-agisce" data-mk="${esc(v.id)}"><h2>${esc(nomeVoce(v))}</h2><p class="poco">A terra.</p></div>`;
  const r = PERSONAGGI[v.id] && riepilogoDi(v.id), id = esc(v.id);
  if (!r) return `<div class="chi-agisce" data-mk="${id}"><h2>${esc(v.nome)}</h2><p class="poco">${PERSONAGGI[v.id] ? "In congedo: per vedere la sua scheda richiama il personaggio dal Tavolo." : "Non ha una scheda: i punti ferita li tiene chi gioca."}</p>${comandi([scambia])}</div>`;
  return `<div class="chi-agisce" data-mk="${id}">${davanti({ segno: stemma(r.stemma, { piena: true }), nome: r.nome, sotto: esc(classeDi(r)), pf: { ora: r.hp, max: r.max, temp: r.temp }, segna: `data-apri="pf@${id}"`, ca: r.ca, difesa: `data-apri="num:ca@${id}"` })}
    ${comeStaPg(v.id)}${comandi([[`data-az="apri-pg" data-id="${id}"`, "scheda", "Apri la scheda"], scambia])}</div>`;
}
function turniMaster() {
  const a = attivo(), chi = davantiA(a), pc = suComputer(), spento = inVolo ? " disabled" : "", primo = SC.round <= 1 && SC.turno === 0;
  const passa = `<div class="coppia"><button type="button" class="b" data-az="indietro"${primo || inVolo ? " disabled" : ""}>Indietro</button><button type="button" class="b pieno" data-az="fine"${spento}>Fine turno</button></div>`;
  const capo = !pc && a && creature(a) ? capoGruppo(a.id) : null;
  return `${stendardi()}<div class="turno-t${capo ? " mio" : ""}"><div><h1>Turno di ${a ? esc(nomeConConta(a)) : "…"}</h1><p class="sotto">${poi()}${capo && capo.sotto ? `<br>${esc(capo.sotto)}` : ""}</p></div>${pc ? passa : capo ? `<div class="ca-t" role="img" aria-label="Classe Armatura ${capo.ca}">${scudo(capo.ca)}</div>` : ""}</div>
    ${partiScontro({ leggero: leggero() }).attacchiMaster ? htmlMaster() : ""}${chi ? pannello(chi, a && chi.id === a.id) : ""}${htmlSconfitti(SC)}
    <section class="fine-s"><header><h2>Lo scontro</h2></header>${comandi([[`data-nz="entra"`, "entra", "Fai entrare qualcuno"], voceChiudi("Chiudi lo scontro", "Chiudere davvero?")])}</section>${pc ? "" : aFondo(passa)}`;
}
/* telefono: un altro della fila, in un foglio. Un personaggio è lo stesso foglio del Tavolo */
function apriGuardo(id) {
  const v = (SC.ordine || []).find(x => x.id === id); if (!v) return;
  if (!creature(v) && PERSONAGGI[id] && riepilogoDi(id)) return apriPersonaggio(id);   // chi è in congedo non ha la scheda caricata
  const vedi = () => { const ora = SC.stato === "in corso" && (SC.ordine || []).find(x => x.id === id); if (!ora) return f.chiudi(true);
    f.mostra(`<div class="app isola argento" style="${tinte("dm")}">${pannello(ora, false)}</div>`, { nuovoPasso: primo }); primo = false; };
  let primo = true;
  const f = foglio = finestra({ chiave: "cosa", titolo: nomeConConta(v), rinfresca: vedi, onChiudi: () => { if (foglio === f) foglio = null; }, onClick: tocco });
  vedi();
}

/* ---------- i turni, per chi gioca ---------- */
/* come stanno le creature che si vedono: solo quelle ferite, con le parole del master */
function comeStanno() {
  const l = (SC.campo || []).filter(c => c.ferite !== "illeso" && c.ferite !== "sconfitto");
  return l.length ? `<section class="stretto"><header><h2>Come stanno</h2></header>${lista(l.map(c => `<div class="riga ferma"><span><b>${esc(c.nome)}</b>${c.subiti && c.pf == null ? `<small>ha preso ${c.subiti} danni</small>` : ""}</span><span class="dopo">${c.pf != null ? `<span class="n">${c.pf}/${c.max}</span>` : esc(c.ferite)}</span></div>`))}</section>` : "";
}
function turniGiocatore() {
  const a = attivo(), parti = partiScontro({ leggero: leggero() }), miei = (SC.ordine || []).filter(v => mio(v.id));
  /* chi ne porta due nello stesso scontro legge per quale dei due tocca a lui: la scheda aperta può essere quella dell'altro */
  const sotto = `${a && mio(a.id) && miei.length > 1 ? `Con ${esc(a.nome)}. ` : ""}${poi()}`;
  const testa = (t, dopo = "", cl = "") => `<div class="turno-t${cl}"><div><h1>${t}</h1><p class="sotto">${sotto}</p></div>${dopo}</div>`;
  const tocca = a && mio(a.id), pc = suComputer(), fine = `<button type="button" class="b rosso" data-az="fine"${inVolo ? ` disabled data-perche="Un attimo: sto passando il turno"` : ""}>Fine turno</button>`;
  const dentro = () => {
    /* scontro leggero: tutto ciò che si può fare. Senza scheda (chi gioca «a mano») resta una nota */
    if (tocca) return testa("Tocca a te", pc ? fine : "", " mio") + (!parti.azioni && htmlPossibilita(a, SC)
      || `<div class="tt">${parti.azioni ? htmlGiocatore(a) : `<p class="poco">Tira i tuoi dadi e segna i punti ferita sulla scheda. Quando hai finito, passa il turno.</p>`}</div>`);
    const titolo = !a || !visibile(a) ? "Turno del master" : `Turno di ${esc(nomeConConta(a))}`, reagisce = miei.length && parti.reazione;
    return `${testa(titolo, reagisce ? `<button type="button" class="b" data-az="reazione">Usa la reazione</button>` : "", " mio")}${miei.length && !reagisce ? htmlAttesa(miei.map(v => ({ id: v.id, nome: v.nome })), SC, schedaAperta()) : ""}`;
  };
  return `<div class="compatta${pc ? "" : " sotto-stretta"}">${stendardi()}${dentro()}${comeStanno()}${tocca && !pc ? aFondo(fine) : ""}</div>`;
}

/* ---------- chi cade ----------
   Una creatura è uscita: un annuncio per tutti. Il suo stendardo se ne va dalla fila da solo. */
let feriteViste = { scontro: null, mappa: {} };
function controllaSconfitti() {
  if (!SC || SC.stato !== "in corso") { feriteViste = { scontro: null, mappa: {} }; return; }
  const campo = SC.campo || [], mappa = Object.fromEntries(campo.map(c => [c.id, c.ferite]));
  const caduti = feriteViste.scontro !== SC.id ? [] : campo.filter(c => c.ferite === "sconfitto" && feriteViste.mappa[c.id] && feriteViste.mappa[c.id] !== "sconfitto");
  feriteViste = { scontro: SC.id, mappa };
  if (caduti.length) annuncia(caduti);
}
/* l'annuncio in alto, per tutti: il suo segno, lo stesso della fila dei turni, si spezza e sotto resta il medaglione; poi sparisce da solo */
function annuncia(caduti) {
  let el = $("annuncio");
  if (!el) { el = document.createElement("div"); el.id = "annuncio"; el.className = "annuncio"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.appendChild(el); }
  const nomi = caduti.map(c => c.nome), uno = nomi.length === 1, alleati = caduti.every(c => c.tipo === "alleato"), campo = SC.campo || [];
  const segno = rombo(nomi[0], { lettera: sigle(campo.map(c => c.nome))[campo.indexOf(caduti[0])] });
  el.innerHTML = `<div class="app isola"><span class="cade" aria-hidden="true">${medaglio(alleati ? "a terra" : "teschio", alleati ? "grigio" : "ferro")}<i>${segno}</i><i>${segno}</i></span>
    <div><b>${esc(elencoNomi(nomi))} ${uno ? "è" : "sono"} a terra</b><small>${uno ? "Esce" : "Escono"} dall'ordine dei turni</small></div></div>`;
  el.classList.remove("vede"); void el.offsetWidth; el.classList.add("vede");
  vibra([40, 30, 90]);
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("vede"), 3200);
}

/* dall'iniziativa al round 1: chi ha tirato entra nell'ordine dei turni */
async function iniziaRound1() {
  const voci = SC.partecipanti.filter(p => tiroDi(p.id)).map(p => { const t = tiroDi(p.id); return { id: p.id, nome: p.nome, tot: t.tot, des: t.des ?? null, ...(p.nascosto ? { nascosto: true } : {}) }; });
  if (voci.length) await arch.aggiorna(DOC, { stato: "in corso", ordine: ordina(voci), turno: 0, round: 1, ...timbro() });
}
/* lo scontro parte da solo quando tutti hanno tirato: lo fa il telefono del master, dopo un attimo per vedere l'ultimo tiro */
let tPartenza = null;
function partenzaAutomatica() {
  if (!dm || !SC || SC.stato !== "tiri" || tPartenza) return;
  if (!tuttiHannoTirato(SC.partecipanti || [], id => !!tiroDi(id))) return;
  const id = SC.id;
  tPartenza = setTimeout(async () => {
    tPartenza = null;
    if (!SC || SC.id !== id || SC.stato !== "tiri" || !tuttiHannoTirato(SC.partecipanti || [], x => !!tiroDi(x))) return;
    try { await iniziaRound1(); } catch (_) { toast("Lo scontro non è partito: controlla la connessione", 5000); }
  }, 1800);
}

/* ---------- pulsanti della vista ---------- */
$("vistaScontro").addEventListener("click", tocco);
/* gli stessi pulsanti stanno nella pagina e, sul telefono, nel foglio aperto su qualcuno */
async function tocco(e) {
  const scrivi = campi => arch.aggiorna(DOC, { ...campi, ...timbro() });
  const at = e.target.closest("[data-at]");
  if (at && !at.disabled) return lasciando(() => clicAttacco(at, attivo(), scrivi).catch(() => toast("Non salvato: controlla la connessione", 4000)));
  const n = dm && e.target.closest("[data-nz]");
  if (n) return clicNemici(n, SC, scrivi).catch(() => toast("Non salvato: controlla la connessione", 4000));
  const tt = e.target.closest("[data-tt]");
  if (tt) { if (!tt.disabled) clicPossibilita(tt); return; }
  const b = e.target.closest("[data-az]"); if (!b || b.disabled) return;
  const az = b.dataset.az;
  /* due tocchi di fila su «Fine turno» passano un turno solo: il secondo cadrebbe già su quello dopo */
  if (az === "fine") { if (inVolo || Date.now() - passato < 700) return; passato = Date.now(); }
  if (az === "prepara" || az === "non-preparo") { preparo = az === "prepara"; if (!preparo) { svuotaScelte(); fuori.clear(); } inCima(); return disegna(); }
  if (az === "part") { const k = b.dataset.id; fuori.has(k) ? fuori.delete(k) : fuori.add(k); return disegna(); }
  if (az === "apri-pg") return lasciando(() => apriSchedaPg(b.dataset.id));
  if (az === "guarda") {
    const id = b.dataset.id; if (suComputer()) { guardo = { id, turno: chiaveTurno(SC) }; return disegna(); }
    if (id === (attivo() || {}).id) return inCima(true);
    return lasciando(() => apriGuardo(id));
  }
  try {
    if (az === "chiedi") {
      const scelti = nelGruppo().map(p => p.id), st = statoPreparazione(), v = puoIniziare({ gruppo: scelti.length, scelte: st.scelte, modelli: st.modelli });
      if (!v.ok) { toast(v.perche, 5000); return; }
      const id = String(Date.now());
      const nem = await schieraScelte(id);
      const partecipanti = [...catalogo().filter(p => scelti.includes(p.id)), ...nem.partecipanti];
      if (!partecipanti.length) { toast("Scegli almeno un partecipante"); return; }
      await arch.scrivi(DOC, { stato: "tiri", id, partecipanti, campo: nem.campo, ordine: [], turno: 0, round: 1, ...timbro() });
      preparo = false; fuori.clear();
      tiraPng(id, partecipanti);
    } else if (az === "reazione") {
      apriReazione((SC.ordine || []).filter(v => mio(v.id)).map(v => ({ id: v.id, nome: v.nome })));
    } else if (az === "tira") {
      rimandato = null; apriTiro();
    } else if (az === "mtira") {
      const p = SC.partecipanti.find(x => x.id === b.dataset.id); if (p) apriTiro(p);
    } else if (az === "fine" || az === "indietro") {
      inVolo = true; disegna();
      const n = (SC.ordine || []).length;
      const dopo = (az === "fine" ? avanza : indietro)(SC, n, dm ? saltati : undefined);
      await arch.aggiorna(DOC, { ...dopo, ...timbro() });
      if (az === "fine" && !suComputer()) inCima();
      if (az === "indietro") toast(`Di nuovo il turno di ${(SC.ordine[dopo.turno] || {}).nome || "…"} (round ${dopo.round})`);
    } else if (az === "scambia") {
      const i = +b.dataset.i, o = SC.ordine.slice();
      [o[i - 1], o[i]] = [o[i], o[i - 1]];
      await arch.aggiorna(DOC, { ordine: o, ...timbro() });
    } else if (az === "chiudi") {
      clearTimeout(tChiude);
      if (!chiude) { chiude = true; tChiude = setTimeout(() => { chiude = false; if (SC && SC.stato !== "chiuso") disegna(); }, 4000); disegna(); return; }
      chiude = false;
      /* "fine" serve a tutti per il pannello di fine: round, nemici sconfitti, danni di ciascuno. Se non era ancora partito, lo dice l'avviso */
      const giocato = SC.stato === "in corso";
      await chiudiScontro(false);
      if (!giocato) toast("Scontro annullato");
    }
  } catch (err) {
    toast(err && err.solaLettura ? "Non è il tuo turno" : "Non salvato: controlla la connessione", 4000);
  } finally {
    if (inVolo) { inVolo = false; disegna(); }
  }
}
