/* La scheda del personaggio. È la logica della scheda originale, quasi riga per riga:
   cambia solo da dove arrivano i dati (archivio.js) e quali personaggi mostra (dipende dal profilo). */
import { COINS, SK, prof, sg, clone, calcola, normalizza, quantita, conQuantita, entro } from "./regole/base.js";
import { talento } from "./regole/talenti.js";
import { stiliPer } from "./regole/stili.js";
import { vantaggioConcentrazione } from "./regole/magia.js";
import { opzioni, suOggetti, suOpzioni } from "./campagna.js";
import { neRestano, usaMunizione } from "./regole/munizioni.js";
import { maxIspirazione } from "./regole/aMano.js";
import { conMassimo, massimo, danno, cura, riduci } from "./regole/pf.js";
import { colpo, statoMorte, notaDanno, anteprimaPf } from "./regole/morte.js";
import { descrivi } from "./regole/modifiche.js";
import { riposo } from "./regole/riposo.js";
import { neRestaAncora } from "./regole/testo.js";
import { conAddosso } from "./regole/numeri.js";
import { segniPuliti, toccaScheda } from "./regole/losanghe.js";
import { confronta, inBreve } from "./regole/confronta.js";
import { difesaDi, perOggetto, quantoCosta, spendiCariche } from "./regole/oggetti.js";
import { mettiDaParte, riprendi, scorda, maxSintonia } from "./regole/zaino.js";
import { apri as apriMoneta, segnaMonete } from "./regole/monete.js";
import { puoSalire, livelloPrima, viaFino } from "./regole/livelli.js";
import { attive, aElenco, opzioniDi, quanteDi, tocca, raccogli, ripulisci } from "./regole/scelte.js";
import { comeNovita, mancanti } from "./regole/percorso.js";
import { altriIncantesimi, conto } from "./regole/magieScelte.js";
import { annuncio, cheArriva, completaPrimo, numeriCambiati, pfDelLivello, sali } from "./regole/salita.js";
import { prontoAsi, riconosciAsi, statoAsi, voceAsi } from "./regole/aumenti.js";
import { differenze, rimetti } from "./regole/annulla.js";
import { datiTurno } from "./regole/datiTurno.js";
import { appenaLibero } from "./regole/attesa.js";
import { titoloFinestra } from "./regole/schermo.js";
import { alCambioSchermo, conMouse, invito, suComputer, tieniPosto } from "./schermo.js";
import { PERSONAGGI, gruppoAttuale, profilo as profiloDi, suGruppo } from "./personaggi/index.js";
import { elencoNomi, persona } from "./regole/gruppo.js";
import { CAMPAGNA_BASE } from "./regole/campagne.js";
import { apriChiSei, chiudiChiSei } from "./chiSei.js";
import { stemma } from "./stemmi.js";
import { versione } from "./copie.js";
import { chiudiPannello, finestra, lasciando, occupata, rivelazione } from "./passi.js";
import { asiHtml, asiScritto, asiTocco, talentoInVista } from "./aumento.js";
import { apriIncantesimi } from "./sceltaIncantesimi.js";
import { apriScelta, chiaveRiga, giaTutte, portaHtml, rivelaLivello, sceltaHtml as disegnaScelta } from "./scelteFinestra.js";
import { testoColpito } from "./regole/battaglia.js";
import { cdConcentrazione } from "./regole/tavolo.js";
import { apriCosa } from "./cose/apri.js";
import { senzaEffetto } from "./cose/effetto.js";
import { rinfresca } from "./cose/pagina.js";
import { contaCatalogo, descrivi as descriviNelCatalogo, segretoDi, suCatalogo, svela } from "./oggettiCampagna.js";
import { appenaNoti } from "./regole/catalogo.js";
import { avviaTelaio, inCima, ripartiDallAlto, telaio } from "./telaio.js";
import { armaSegna, dati as datiPagina, impostaGioco, modoSegna, segnaAperta } from "./pagine/gioco.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const attr = t => esc(t).replace(/"/g, "&quot;");

/* ---------- stato ----------
   ids: i personaggi di questo profilo · cur: quello mostrato · C: le sue regole · S: il suo stato */
let arch = null, ids = [], cur = null, C = null, S = null;
const STATE = {}, LOADED = {};
let ascolti = [], canWrite = true;
const saving = {}, pending = {}, timers = {};
let lastMove = null, floatTimer = null, onScontro = () => {}, onScheda = () => {}, onAltro = () => {};

function D() { return calcola(C, S); }
/* ciò che serve alle finestre che cambiano la scheda: le regole, lo stato di adesso, i numeri e come si salva.
   motivo: se c'è, prima si tiene una copia nello storico */
const ctx = {
  get C() { return C; }, get S() { return S; }, get X() { return D(); },
  salva(N, motivo) { if (motivo) versione(cur, clone(S), motivo, true); Object.assign(S, N); change(); },
  /* come salva, ma lascia «Annulla» per qualche secondo: rimette solo le voci che sono cambiate (regole/annulla.js) */
  conAnnulla(N, testo, motivo) { const prima = clone(S); ctx.salva(N, motivo); ctx.ricorda(testo, prima); },
  /* «Annulla» per una modifica già salvata: prima è la scheda com'era */
  ricorda(testo, prima) { remember(testo, { who: cur, ...differenze(prima, S) }); },
  /* un'arma o un oggetto che adesso non ha più con sé: { arma: id } o { i: posto nello zaino } */
  daParte: quale => metti(quale),
  avvisa: (t, ms) => toast(t, ms),
  /* il master sulla scheda di un altro: un oggetto che il gruppo non conosce, ma il suo catalogo sì → { k, d } */
  segreto: t => perMaster ? segretoDi(t) : null, svela, get master() { return perMaster; },
  /* e uno che non c'è neanche lì: si scrive da qui, e si torna sulla sua pagina. null finché il catalogo non è arrivato */
  get descrivi() { return perMaster && contaCatalogo() ? descriviNelCatalogo : null; },
};

function showFloat(t, undo, ms) {
  $("floatTxt").textContent = t; $("undoHp").hidden = !undo; $("float").classList.toggle("plain", !undo); $("float").hidden = false;
  clearTimeout(floatTimer); floatTimer = setTimeout(hideLast, ms || (undo ? 8000 : 3200));
}
export function toast(t, ms) { showFloat(t, false, ms); }
/** Un avviso con «Annulla» per qualcosa che non è la scheda aperta (il catalogo del master): fai() rimette com'era. */
export function toastConAnnulla(t, fai) { remember(t, { fai }); }
/* come va il salvataggio: si dice solo quando qualcosa non va (gli avvisi li danno già le righe qui sotto) */
let salvata = { state: "ok", txt: "" };
function setSync(state, txt) { salvata = { state, txt }; $("vistaScheda").dataset.salvata = state; $("vistaScheda").classList.toggle("non-salvata", state === "err"); }
let monetaAperta = null;   // le monete: il disegno è fermo, vedi js/regole/monete.js

/* ---------- disegno ----------
   La cornice (stendardo, menu) la disegna js/telaio.js, le pagine js/pagine/gioco.js: una versione sola per telefono e computer. */
function render() { if (!S) return; disegna(); document.dispatchEvent(new Event("scheda:aggiornata")); }
/* tocca solo ciò che è cambiato: il fuoco, lo scorrimento e ciò che si sta scrivendo restano dove sono */
function disegna() {
  if (!document.body.classList.contains("in-scheda")) return;
  telaio(); segnaTitolo();
  if (S && $("purse")) segnaMonete($("purse"), S.coins, monetaAperta);
}
/* i livelli li concede il master (Campagna): si sale solo con il suo via, o se ha acceso la salita libera. avvisi: ciò che la scheda dice in
   cima finché non si fa, in ordine d'importanza (il 1° livello da completare, il livello concesso, una scelta rimasta indietro) */
function datiLivello() {
  const L = S.level, libera = opzioni().salitaLibera, concesso = viaFino(opzioni().salite, cur, C.finoAl), delMaster = !perMaster && !libera && L < concesso;
  const righe = C.percorso ? C.percorso(S) : [], daFare = mancanti(righe), mancano = concesso - L, daMaster = ((opzioni().salite || {})[cur] || 0) >= concesso;
  const sopra = daMaster ? (mancano > 1 ? `Il master ti ha concesso ${mancano} livelli` : "Il master ti ha concesso un livello") : `Parte dal ${concesso}°: ancora ${mancano} ${mancano === 1 ? "livello" : "livelli"}`;
  const avvisi = primoDaFare() ? [{ fa: "primo", sopra: "Il 1° livello non è completo", testo: "Fai le scelte" }] : [
    delMaster && { fa: "sali", sopra, testo: `Sali al livello ${L + 1}` },
    daFare.length && canWrite && { fa: "scelte", sopra: daFare.length === 1 ? "Resta una scelta da fare" : `Restano ${daFare.length} scelte da fare`, testo: daFare[0].def.titolo }].filter(Boolean);
  return { righe, daFare, avvisi, puoSalire: !delMaster && puoSalire({ livello: L, concesso, libera, master: perMaster }),
    puoAnnullare: S.history.length > 0 && (perMaster || !!libera || !!concesso) };
}
/* per il master: una cosa che ha già descritto nel suo catalogo, e che il gruppo non conosce ancora */
const tenuto = r => !r.d && perMaster && !!segretoDi(r.t);
/* gli slot di questo personaggio: [{ liv, max, usati }] */
const slotDi = (L, X) => (C.risorse ? C.risorse(L, X, S) : []).filter(r => /^slot\d$/.test(r.k) && r.max > 0).map(r => ({ liv: +r.k.slice(4), max: r.max, usati: Math.min(r.max, S[r.k] || 0) }));

/* ---------- salvataggio ----------
   Ogni modifica ridisegna subito la scheda; il salvataggio parte mezzo secondo dopo l'ultimo tocco,
   così dieci tocchi veloci diventano una sola scrittura. */
/* una CA scritta che è proprio quella di ciò che si indossa la conta l'app, così segue la scheda (regole/numeri.js). Non mentre la si sta
   cambiando un passo alla volta: tra un numero e l'altro se ne può incontrare uno che torna per caso */
const CA_VISTA = {};
function contaCa(k, subito = false) {
  const St = STATE[k]; if (!St) return;
  if (subito || CA_VISTA[k] === St.ca) Object.assign(St, conAddosso(PERSONAGGI[k], St));
  CA_VISTA[k] = St.ca;
}
function change() {
  /* gli effetti legati alla concentrazione finiscono con lei (o quando ci si concentra su altro) */
  if (S && (S.effetti || []).some(e => e.dura === "conc" && e.perConc !== (S.conc || ""))) S.effetti = S.effetti.filter(e => e.dura !== "conc" || e.perConc === (S.conc || ""));
  const segni = S && segniPuliti(S); if (segni) S.segni = segni;   // dopo un riposo le losanghe ripartono
  contaCa(cur); render(); rinfresca();
  const k = cur;
  if (!LOADED[k] || !canWrite) return;
  clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 500);
}
async function flush(k) {
  delete timers[k];
  if (saving[k]) { pending[k] = true; return; }
  saving[k] = true; setSync("busy", "Salvataggio");
  try { await arch.scrivi("personaggi/" + k, clone(STATE[k])); setSync("ok", "Salvata"); versione(k, STATE[k]); }
  catch (e) {
    if (e && e.solaLettura) { canWrite = false; setSync("err", "Sola lettura"); toast("Questa scheda non è tua: puoi guardarla ma non modificarla", 5000); }
    else { setSync("err", "Non salvata"); toast("Modifica non salvata, riprovo alla prossima", 5000); }
  }
  saving[k] = false;
  if (pending[k]) { pending[k] = false; await flush(k); }
}
/* l'app va in secondo piano o si chiude: quello che aspettava mezzo secondo per essere salvato parte subito
   (chi segna i punti ferita e blocca subito il telefono non deve perdere il cambiamento) */
function salvaInSospeso() { for (const k of Object.keys(timers)) { clearTimeout(timers[k]); flush(k); } }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") salvaInSospeso(); });
addEventListener("pagehide", salvaInSospeso);

/* se il master cambia le regole del tavolo (Tasha), la scheda si ridisegna */
suOpzioni(() => { if (S) { render(); avvisaSalita(); } });
/* il master ha fatto conoscere un oggetto: chi ce l'ha ne legge la descrizione e i numeri lo contano; un avviso lo dice a tutti */
suOggetti((ora, prima) => {
  if (!S) return; render(); rinfresca();
  const v = perMaster ? [] : appenaNoti(prima, ora); if (v.length) toast(v.length === 1 ? `Adesso sapete che cos'è: ${v[0]}` : `Il master vi ha fatto conoscere ${v.length} oggetti`, 6000);
});
/* il master ha scritto o tolto qualcosa nel suo catalogo: lo zaino che sta guardando dice se il gruppo sa che cos'è */
suCatalogo(() => { if (S && perMaster) render(); });
/* una finestra che si è aperta da sola: con una tastiera davanti un Invio di troppo non deve rispondere al posto di chi legge, quindi sul
   computer il fuoco va alla finestra e non al suo pulsante */
function davantiA(finestra, pulsante) { (suComputer() ? $(finestra).firstElementChild : $(pulsante)).focus({ preventScroll: true }); }
/* il master ha dato il via: il passaggio di livello si apre da solo, una volta; poi resta il pulsante "Sali al livello N" */
function avvisaSalita() {
  if (perMaster || !S || !LOADED[cur]) return;
  const t = (opzioni().salite || {})[cur] || 0, chiave = `salita-vista:${arch.campagna && arch.campagna !== CAMPAGNA_BASE ? arch.campagna + ":" : ""}${cur}`;
  /* niente via (o già salito): si dimentica l'avviso visto, così un nuovo via riapre la finestra */
  if (S.level >= t || S.level >= 20) { try { localStorage.removeItem(chiave); } catch (_) {} return; }
  let vista = 0; try { vista = +localStorage.getItem(chiave) || 0; } catch (_) {}
  if (vista >= t) return;
  if (!$("veil").hidden || !$("salitaVeil").hidden || occupata()) return;   // sta facendo altro: riprova al prossimo cambiamento
  try { localStorage.setItem(chiave, t); } catch (_) {}
  $("salitaTit").textContent = `${C.name} sale al livello ${S.level + 1}`; $("salitaOk").textContent = `Sali al livello ${S.level + 1}`;
  $("salitaVeil").hidden = false; davantiA("salitaVeil", "salitaOk");
  try { navigator.vibrate && navigator.vibrate([80, 60, 160]); } catch (_) {}
}
$("salitaOk").onclick = () => { $("salitaVeil").hidden = true; openLevel(); };
$("salitaDopo").onclick = () => { $("salitaVeil").hidden = true; };

const VISTO = {};   // prima lettura di ogni scheda: non è un colpo appena ricevuto

/* ---------- apertura e chiusura ---------- */
export function apriScheda({ archivio, personaggi, scontro, altro, tavolo, bestiario, oggetti, master = false, profilo = null, sezione: daDove = null }) {
  arch = archivio; ids = personaggi.filter(k => PERSONAGGI[k]); canWrite = true; perMaster = master; profiloAtt = profilo;
  onScontro = (scontro && scontro.apri) || (() => {}); onScheda = (scontro && scontro.chiudi) || (() => {}); scontroAdesso = (scontro && scontro.adesso) || (() => null); onAltro = (altro && altro.apri) || (() => {});
  onTavolo = (tavolo && tavolo.apri) || (() => {}); onBestiario = (bestiario && bestiario.apri) || (() => {}); onOggetti = (oggetti && oggetti.apri) || (() => {});
  document.body.classList.toggle("master", master);
  ids.forEach(k => { STATE[k] = clone(PERSONAGGI[k].def); LOADED[k] = false; VISTO[k] = false; });
  document.body.classList.add("in-scheda");
  $("vistaScheda").hidden = false;
  const h = (location.hash || "").slice(1);
  go(ids.includes(h) ? h : ids[0]);
  if (ids.length) setSync("busy", "Caricamento"); else setSync("ok", "Pronta");
  const lento = setTimeout(() => { if (cur && !LOADED[cur]) setSync("err", "Archivio lento"); }, 10000);
  ascolti = ids.map(k => arch.ascolta("personaggi/" + k, (dati, info) => {
    if (dati === null && info.daCache) return;            // cache vuota: aspetto il server prima di decidere
    LOADED[k] = true; if (k === cur) clearTimeout(lento);
    if (timers[k] || saving[k]) return;                    // ho modifiche mie in arrivo: non le sovrascrivo
    const prima = STATE[k] && STATE[k].colpito && STATE[k].colpito.t, primaVolta = !VISTO[k]; VISTO[k] = true;
    const prima2 = STATE[k] && STATE[k].curato && STATE[k].curato.t;
    if (dati) STATE[k] = normalizza(PERSONAGGI[k].def, dati);
    PERSONAGGI[k].vediStato(STATE[k]);                     // nome e tratti cambiati con "Modifica scheda" valgono subito, ovunque
    /* correzioni ai dati vecchi (es. un'arma sistemata): se cambiano qualcosa, la scheda si risalva da sola */
    if (PERSONAGGI[k].correggi && PERSONAGGI[k].correggi(STATE[k]) && canWrite) { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 800); }
    contaCa(k, true);
    /* curato da un compagno (pozione data da un altro giocatore) */
    const cu = STATE[k].curato;
    if (!primaVolta && cu && cu.t !== (prima2 || 0) && Date.now() - cu.t < 60000) toast(`${PERSONAGGI[k].name}: +${cu.n} PF${cu.da ? ` da ${cu.da}` : ", segnati dal master"}`, 6000);
    /* colpito da un attacco del master: avviso, e tiro di concentrazione se serve */
    const c = STATE[k].colpito;
    if (!primaVolta && c && c.t !== prima && Date.now() - c.t < 60000) {
      /* giocatore: una finestra che non si può non vedere; se ne ha già una aperta (sta tirando) o è il master, basta l'avviso */
      if (perMaster || occupata()) toast(`${PERSONAGGI[k].name}: −${c.n} PF${c.da ? ` da ${c.da}` : ", segnati dal master"}`, 6000);
      else {
        const t = testoColpito({ da: c.da, n: c.n, restano: STATE[k].hp, massimo: massimo(STATE[k]), nome: ids.length > 1 ? PERSONAGGI[k].name : "", fallimenti: c.fallimenti || 0, totFallimenti: STATE[k].deathF || 0, morto: !!c.morto });
        const f = finestra({ chiave: "colpito", titolo: "Colpito", onClick: e => { if (e.target.closest("[data-colpito-ok]")) f.chiudi(); } });
        f.mostra(`${rivelazione("danno", t.numero, `<b>${esc(t.frase)}</b><br>${esc(t.sotto)}`)}<div class="fondo"><button class="btn up" data-colpito-ok data-invio>Ho capito</button></div>`, { tono: "rosso" });
      }
      try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (_) {}
      if (k === cur) { S = STATE[k]; controllaConcentrazione(c.n); }
    }
    if (k === cur) { S = STATE[k]; render(); rinfresca(); setSync("ok", dati ? "Sincronizzata" : "Pronta"); avvisaSalita(); }
    document.dispatchEvent(new Event("schede:cambiate"));   // il Tavolo del master si aggiorna
  }, () => {
    clearTimeout(lento); canWrite = false; setSync("err", "Non salvata");
    toast("Archivio non raggiungibile: le modifiche non vengono salvate", 6000);
  }));
  /* il master parte dal suo Tavolo, i giocatori dalla scheda; chi rientra da solo (il gruppo è cambiato) resta dov'era */
  const valide = perMaster ? ["tavolo", "bestiario", "oggetti", "altro", ...PAGINE] : PAGINE;
  vaiA(valide.includes(daDove) ? daDove : perMaster ? "tavolo" : "scheda", false);
}
/** Dove si è adesso: la scheda aperta e la sezione che si vede (servono per rientrare nello stesso punto). */
export const schedaAttuale = () => cur;
export const sezioneAttuale = () => (S || perMaster ? sezione() : null);

/** Salva ciò che è in sospeso e smette di ascoltare l'archivio. */
export async function chiudiScheda() {
  /* senza rete il salvataggio resta in coda sul telefono e non dice mai «fatto»: si esce lo stesso, partirà da solo. Una modifica che
     aspettava la fine del salvataggio di prima parte adesso, dietro a quello */
  const daSalvare = [...new Set([...Object.keys(timers), ...Object.keys(pending).filter(k => pending[k])])];
  await entro(Promise.all(daSalvare.map(k => { clearTimeout(timers[k]); saving[k] = pending[k] = false; return flush(k); })), 1500);
  Object.keys(saving).forEach(k => { saving[k] = false; });
  ascolti.forEach(stop => stop()); ascolti = []; chiudiPannello();
  $("vistaScheda").hidden = true; document.body.classList.remove("in-scheda", "master");
  chiudiChiSei(); viaAnnulla(); S = null; cur = null; C = null;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
}

/** Quello che serve allo scontro per l'iniziativa di un personaggio di questo profilo. */
export function datiIniziativa(k) {
  if (!STATE[k] || !PERSONAGGI[k]) return null;
  const X = calcola(PERSONAGGI[k], STATE[k]);
  return { mod: X.ini, des: X.scores.des, vantaggio: !!PERSONAGGI[k].ready(X.L), insp: Math.min(STATE[k].insp || 0, maxIspirazione(PERSONAGGI[k], STATE[k])) };
}

/** Tutto ciò che serve a un personaggio di questo telefono per giocare il suo turno (js/regole/datiTurno.js). */
export const datiAttacco = k => STATE[k] && PERSONAGGI[k] ? datiTurno(PERSONAGGI[k], STATE[k], opzioni()) : null;
/** La scheda com'è adesso, solo da leggere: la pagina «Tocca a te» la confronta prima e dopo, per poter annullare. */
export const statoScheda = k => STATE[k] || null;
/** Una scheda rimessa da una copia (pagina Campagna): questo telefono la ricarica subito. Senza, la prossima modifica
    fatta qui sovrascriverebbe la copia appena rimessa con lo stato vecchio. */
export function ricaricaScheda(k, dati) {
  if (!STATE[k] || !PERSONAGGI[k] || !dati) return;
  clearTimeout(timers[k]); delete timers[k];
  STATE[k] = normalizza(PERSONAGGI[k].def, clone(dati)); contaCa(k, true);
  if (k === cur) { S = STATE[k]; render(); }
}
/** Una copia nello storico di tutte le schede di questo telefono (a fine scontro, per esempio). */
export function salvaVersioni(motivo) { ids.forEach(k => { if (STATE[k] && LOADED[k]) versione(k, STATE[k], motivo, true); }); }
/** Cambia la scheda di un personaggio di questo telefono dallo scontro (azioni del turno, reazione, concentrazione…) e salva. */
export function modificaScheda(k, fn) {
  const St = STATE[k]; if (!St) return;
  fn(St); salvaDopo(k);
}
/** Segna un uso di una risorsa (es. il Dardo caotico dell'armatura), o quante cariche costa un incantesimo di un oggetto, e salva. */
export function usaRisorsa(k, chiave, quanti = 1) {
  const St = STATE[k]; if (!St || !chiave) return;
  St[chiave] = (St[chiave] || 0) + (quanti || 1); salvaDopo(k);
}
/** Un oggetto in meno nell'equipaggiamento (pozione bevuta, acqua santa lanciata). */
export function consumaOggetto(k, nome) {
  const St = STATE[k]; if (!St) return;
  const i = St.inv.findIndex(t => quantita(t).nome.toLowerCase() === quantita(nome).nome.toLowerCase() || t.toLowerCase().includes(nome.toLowerCase()));
  if (i < 0) return;
  const q = quantita(St.inv[i]);
  St.inv = q.n > 1 ? St.inv.map((t, j) => j === i ? conQuantita(q.nome, q.n - 1) : t) : St.inv.filter((_, j) => j !== i);
  salvaDopo(k);
}
/** Un tiro con un'arma a distanza: toglie una munizione dalla sua scorta (se è da contare) e salva.
    Restituisce { nome, restano, finite } per l'avviso, o null se l'arma non usa munizioni da contare. */
export function usaMunizionePg(k, wid) {
  const St = STATE[k], w = St && St.weapons.find(x => x.id === wid); if (!w) return null;
  const r = usaMunizione(St, w, opzioni().munizioniInfinite); if (!r) return null;
  if (!r.finite) { Object.assign(St, r.cambia); salvaDopo(k); }
  return r;
}
/** Cura un personaggio (pozione): PF fino al massimo; da 0 PF si riparte e i tiri contro la morte si azzerano. */
export function curaPg(k, n, da) {
  const St = STATE[k]; if (!St) return null;
  if (St.hp === 0) { St.deathS = 0; St.deathF = 0; }
  St.hp = cura(St, n).hp; St.curato = { n, da, t: Date.now() };
  salvaDopo(k); return St.hp;
}
function salvaDopo(k) { if (k === cur) change(); else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 300); } }
/** PF di un personaggio, per la banda in alto durante lo scontro. */
export function pfDi(k) { const St = STATE[k], P = PERSONAGGI[k]; return St && P ? { nome: P.name, hp: St.hp, max: massimo(St), temp: St.temp || 0, stemma: P.stemma } : null; }
/** Per gli attacchi del master: nome, CA e resistenze di un personaggio (il telefono del master ha tutte le schede). */
export function bersaglioPg(k) {
  const St = STATE[k], P = PERSONAGGI[k]; if (!St || !P) return null;
  if (P.vediStato) P.vediStato(St);
  const X = calcola(P, St);
  return { id: k, nome: P.name, ca: X.ca, res: X.res, hp: St.hp, maxhp: massimo(St) };
}
/** Il master colpisce un personaggio: tolti i PF (prima quelli temporanei) e salvato.
    "colpito" avvisa il telefono del giocatore, che mostra chi l'ha colpito e chiede la concentrazione. */
export function colpisciPg(k, n, da, { critico = false } = {}) {
  const St = STATE[k]; if (!St) return null;
  const r = colpo(St, n, { critico }); Object.assign(St, r.cambia);
  St.colpito = { n, da, t: Date.now(), ...(r.fallimenti ? { fallimenti: r.fallimenti } : {}), ...(r.morto ? { morto: true } : {}) };
  if (k === cur) change(); else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 300); }
  return St.hp;
}
/** Segna uno slot usato (per la Punizione divina) e salva la scheda. */
export function spendiSlot(k, liv) {
  const St = STATE[k]; if (!St) return;
  St["slot" + liv] = (St["slot" + liv] || 0) + 1;
  if (k === cur) change();
  else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 500); }
}

/* ---------- navigazione ----------
   Le voci e la cornice stanno in js/telaio.js. Chi gioca ha le pagine della sua scheda, e lo scontro quando il master lo chiama; il master ha
   Tavolo, Scontro, Bestiario, Oggetti e Campagna, e apre le schede dal Tavolo. */
let perMaster = false, profiloAtt = null, onTavolo = () => {}, onBestiario = () => {}, onOggetti = () => {}, scontroAdesso = () => null;
const PAGINE = ["scheda", "magia", "abilita", "privilegi", "zaino", "note"];
const TITOLI = { scheda: "", magia: "Incantesimi", abilita: "Abilità", privilegi: "Privilegi", zaino: "Zaino", note: "Note", scontro: "Scontro", tavolo: "Tavolo", bestiario: "Bestiario", oggetti: "Oggetti", altro: "Campagna" };
/* la pagina Incantesimi serve a chi ne lancia: per la classe, per un oggetto o per un dono */
const haMagia = () => !!(C && (altriIncantesimi(S).length || (C.magie && C.magie(S.level, D(), S).length)));
/** La sezione che si vede adesso. */
function sezione() {
  const v = $("vistaScheda");
  return v.classList.contains("in-altro") ? "altro" : v.classList.contains("in-tavolo") ? "tavolo" : v.classList.contains("in-bestiario") ? "bestiario" : v.classList.contains("in-oggetti") ? "oggetti"
    : v.classList.contains("in-scontro") ? "scontro" : v.dataset.pagina;
}
/* c'è una scheda davanti: per chi gioca sempre (anche nello scontro), per il master solo quando ne sta guardando una */
const davanti = () => !!S && (!perMaster || PAGINE.includes(sezione()));
function go(k) {
  if (!ids.includes(k)) k = ids[0];
  if (!k) { cur = null; C = null; S = null; disegna(); return; }   // il master di una campagna appena nata: nessuna scheda, solo il Tavolo
  if (k !== cur) { chiudiPannello(); armaSegna(""); ripartiDallAlto(); }
  cur = k; C = PERSONAGGI[k]; S = STATE[k]; viaAnnulla();
  render(); avvisaSalita();
  try { if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k); } catch (_) {}
}
/** Passa a una sezione: le pagine della scheda, "scontro", "tavolo", "bestiario", "oggetti", "altro". */
function vaiA(sez, chiudiScontro = true) {
  const v = $("vistaScheda"), era = sezione();
  if (sez !== era && !(PAGINE.includes(sez) && PAGINE.includes(era))) chiudiPannello();   // la pagina di fianco era di un'altra cosa
  v.classList.remove("in-altro", "in-tavolo", "in-bestiario", "in-oggetti"); if (sez !== era) { armaSegna(""); ripartiDallAlto(); }
  if (sez === "scontro") onScontro();
  else {
    if (chiudiScontro) onScheda();
    if (sez === "altro") { v.classList.add("in-altro"); onAltro(); }
    else if (sez === "tavolo") { v.classList.add("in-tavolo"); onTavolo(); }
    else if (sez === "bestiario") { v.classList.add("in-bestiario"); onBestiario(); }
    else if (sez === "oggetti") { v.classList.add("in-oggetti"); onOggetti(); }
    else v.dataset.pagina = sez;
  }
  disegna(); if (sezione() !== era) inCima();
}
/* il titolo della finestra: per il master è la sezione in cui si trova, non l'ultima scheda aperta */
function segnaTitolo() { document.title = titoloFinestra({ master: perMaster, sezione: sezione(), nome: C ? C.name : "", titoli: TITOLI }); }
["vista:cambiata", "scontro:cambiato", "schede:cambiate"].forEach(ev => document.addEventListener(ev, disegna));
/* toccare la pagina in cui si è già riporta in cima, come nelle app del telefono */
function vaiDalMenu(sez) { if (sez === sezione()) return inCima(true); lasciando(() => vaiA(sez)); }
/* la finestra passa dal telefono al computer o al contrario (si allarga, l'iPad gira): ogni sezione si rimette com'è fatta lì */
alCambioSchermo(() => { if (document.body.classList.contains("in-scheda") && !$("vistaScheda").hidden) { if (suComputer() === false && sezione() === "privilegi") disegna(); vaiA(sezione(), false); disegna(); } });
window.addEventListener("hashchange", () => { if (S) go(location.hash.slice(1)); });
/** Il master apre una scheda dal Tavolo. */
export function apriSchedaMaster(k) { lasciando(() => { go(k); vaiA("scheda"); inCima(); }); }
/** Per il Tavolo e la pagina Campagna: andare a una sezione. */
export function vaiSezione(sez) { vaiA(sez); inCima(); }
/** I numeri di un personaggio qualunque (js/regole/base.js, calcola). */
export const numeriPg = k => STATE[k] && PERSONAGGI[k] ? calcola(PERSONAGGI[k], STATE[k]) : null;
/** Per il Tavolo del master: come sta un personaggio (PF, CA, condizioni, concentrazione). */
export function riepilogoPg(k) {
  const St = STATE[k], P = PERSONAGGI[k]; if (!St || !P) return null;
  const X = calcola(P, St);
  return { id: k, nome: P.name, stemma: P.stemma, classe: P.classe, livello: X.L, hp: St.hp, max: massimo(St), maxhp: St.maxhp, tornaA: (St.history || []).length ? St.history[St.history.length - 1].level : null, riduzione: St.riduzione || 0, temp: St.temp || 0,
    finoAl: P.finoAl || 0, ca: X.ca, effetti: (St.effetti || []).filter(e => !e.mano).map(e => e.nome === descrivi(e) ? e.nome : `${e.nome}: ${descrivi(e)}`), conds: (St.conds || []).slice(), durate: { ...(St.durate || {}) }, conc: St.conc || "", morte: statoMorte(St), successi: St.deathS || 0, fallimenti: St.deathF || 0, pp: X.pp,
    ini: X.ini, vel: X.vel, passive: X.passive, ts: X.saves, tsComp: X.tsComp };
}

/* ---------- chi sei ---------- */
/* il profilo si rilegge ogni volta: il nome della persona può cambiare mentre la scheda è aperta */
const io = () => (profiloAtt && profiloDi(profiloAtt.id)) || profiloAtt;
/** Chi gioca il personaggio davanti (se ha scritto il suo nome). */
export const chiGioca = () => { const g = gruppoAttuale(), di = cur && g.personaggi[cur] ? g.personaggi[cur].di : ""; return di ? persona(g, di) : ""; };
suGruppo(disegna);
/** Passa a un'altra scheda restando sulla stessa pagina: chi gioca tra le sue (Rombosogliola ↔ Ireena), il master tra tutte. */
export function passaA(k) { if (k === cur || !ids.includes(k)) return; lasciando(() => { const sez = sezione(); go(k); if (PAGINE.includes(sez)) vaiA(sez, false); }); }
/** Comincia il turno di un altro dei propri personaggi e l'app ci passa da sola: ma non sotto una finestra aperta (un livello, un tiro, i PF, un
    oggetto da scegliere), che parla ancora di quello di prima. ancora(): vero finché ha senso passarci. */
const FINESTRE = ["veil", "salitaVeil", "concVeil", "pfVeil"];
const quandoSiPuo = appenaLibero({ libero: () => !occupata() && FINESTRE.every(id => $(id).hidden) });
export function passaDaSolo(k, ancora = () => true) { quandoSiPuo(() => passaA(k), () => !!S && k !== cur && ids.includes(k) && ancora()); }
/* ---------- toccare una cosa ----------
   Ogni numero, attacco, risorsa, privilegio della scheda si apre toccandolo: prima che cos'è, poi si corregge o si toglie (js/cose/). */
$("vistaScheda").addEventListener("click", e => {
  const el = e.target.closest("[data-apri]"), via = e.target.closest("[data-eff-togli]"), [che, di] = el ? el.dataset.apri.split("@") : [];
  if (di && canWrite) return apriDi(di, che);   // dal Tavolo o dallo scontro: come sta un altro, senza aprirne la scheda
  if (!S || !(el || via)) return;
  /* sul computer si clicca tutta la riga: un comando che ci sta dentro (una losanga, «Lancia», un +) fa il suo mestiere e basta */
  const comando = e.target.closest("button, input, label, .pips"); if (el && comando && comando !== el && el.contains(comando) && !comando.dataset.apri) return;
  if (!canWrite) { toast("Archivio non raggiungibile: adesso non si può modificare", 5000); return; }
  if (via) { const era = (S.effetti || []).find(x => x.id === via.dataset.effTogli); if (era) ctx.conAnnulla(senzaEffetto(S, era.id), `Tolto: ${era.nome}`); return; }
  apriDallaScheda(el.dataset.apri);
});
/** Apre la pagina di una cosa della scheda (js/cose/apri.js dice quali). */
export function apriDallaScheda(che) { if (S) lasciando(() => { apriCosa(ctx, che); accendi(che); }); }
/* la riga della cosa aperta di fianco resta accesa (solo sul computer: sul telefono il foglio la copre) */
function accendi(che) { if (segnaAperta(document.body.classList.contains("pannello-aperto") ? che : "")) ridisegnaTutto(); }
document.addEventListener("pannello:chiuso", () => { if (segnaAperta("")) ridisegnaTutto(); });
const ridisegnaTutto = () => { if (perMaster) avvisaSchede(); else disegna(); };
const avvisaSchede = () => document.dispatchEvent(new Event("schede:cambiate"));
/** Per il master: la scheda di chiunque, da cambiare senza aprirla (js/cose/stato.js: condizioni, concentrazione, temporanei, indebolimento…). */
export function ctxDi(k) {
  const c = { get C() { return PERSONAGGI[k]; }, get S() { return STATE[k]; }, get X() { return calcola(PERSONAGGI[k], STATE[k]); }, daTavolo: true, get master() { return perMaster; },
    salva(N, motivo) {
      if (motivo) versione(k, clone(STATE[k]), motivo, true);
      modificaScheda(k, St => { Object.assign(St, N); if ((St.effetti || []).some(e => e.dura === "conc" && e.perConc !== (St.conc || ""))) St.effetti = St.effetti.filter(e => e.dura !== "conc" || e.perConc === (St.conc || ""));
        const segni = segniPuliti(St); if (segni) St.segni = segni; });
      contaCa(k); avvisaSchede(); rinfresca();
    },
    conAnnulla(N, testo, motivo) { const prima = clone(STATE[k]); c.salva(N, motivo); c.ricorda(testo, prima); },
    ricorda(testo, prima) { const d = differenze(prima, STATE[k]); remember(`${PERSONAGGI[k].name}: ${testo}`, { fai: () => { modificaScheda(k, St => { rimetti(St, d); }); avvisaSchede(); rinfresca(); } }); },
    avvisa: (t, ms) => toast(t, ms), segreto: t => perMaster ? segretoDi(t) : null, svela, apri: che => apriDi(k, che) };
  return c;
}
/** Apre una cosa della scheda di k restando dove si è. */
export function apriDi(k, che) { if (STATE[k]) lasciando(() => { apriCosa(ctxDi(k), che); accendi(`${che}@${k}`); }); }
/** La scheda aperta, per chi la deve leggere (la ricerca): le regole, lo stato e i numeri. */
export const schedaDavanti = () => S ? { C, S, X: D() } : null;

/* ---------- PF e annulla ---------- */
function hideLast() { lastMove = null; $("float").hidden = true; }
/* cambiando scheda si toglie solo l'avviso con «Annulla» (vale per la scheda di prima); un messaggio semplice finisce da solo */
function viaAnnulla() { if (!$("float").hidden && !$("undoHp").hidden) hideLast(); else lastMove = null; }
const snap = () => ({ who: cur, era: { hp: S.hp, temp: S.temp, riduzione: S.riduzione || 0, riduzioneFino: S.riduzioneFino || "", deathS: S.deathS, deathF: S.deathF }, nuove: [] });
/* prima: { who, era: { voce: com'era }, nuove: [voci che non c'erano] } */
function remember(label, prima) { lastMove = prima; showFloat(label, true); }
/* Danno, Cura, Temporanei: si apre un tastierino grande (niente tastiera del telefono, niente numeri al contrario) */
let pfModo = null, pfVal = "";
const PF_TESTI = { danno: ["Danno", "Quanti PF in meno? Prima si tolgono i temporanei."], cura: ["Cura", "Quanti PF in più? Non si supera il massimo."], temp: ["Punti ferita temporanei", "Quanti PF temporanei ci sono adesso? Zero li toglie."],
  massimo: ["Massimo ridotto", "Di quanto è ridotto il massimo dei PF (un morso, una maledizione)? Scegli se finisce al riposo lungo o resta finché non lo togli. Zero lo toglie."] };
let pfFino = "";
const mostraFino = () => document.querySelectorAll("#pfFino [data-pf-fino]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pfFino === pfFino)));
$("pfFino").addEventListener("click", e => { const b = e.target.closest("[data-pf-fino]"); if (!b) return; pfFino = b.dataset.pfFino; mostraFino(); });
function apriPf(modo) {
  if (!S) return;
  pfModo = modo; pfVal = "";
  $("pfTit").textContent = PF_TESTI[modo][0]; $("pfIntro").textContent = PF_TESTI[modo][1];
  $("pfOk").className = `btn ${modo === "danno" ? "dmg" : modo === "cura" ? "heal" : "up"}`;
  if (modo === "massimo" && S.riduzione) pfVal = String(S.riduzione);
  $("pfFino").hidden = modo !== "massimo"; pfFino = S.riduzioneFino === "riposo" ? "riposo" : ""; mostraFino();
  mostraPf(); $("pfVeil").hidden = false;
}
function mostraPf() {
  $("pfNum").textContent = pfVal || "0"; $("pfOk").disabled = !pfVal && pfModo !== "temp" && pfModo !== "massimo";
  /* sotto il numero: che cosa succede se confermi ("Da 52 a 45 PF", "a terra", "il massimo"…) */
  const a = anteprimaPf(S, pfModo, parseInt(pfVal, 10) || 0);
  $("pfDopo").textContent = a.testo; $("pfDopo").classList.toggle("male", a.tono === "male");
}
function applicaPf(modo, n) {
  const prima = snap();
  if (modo === "danno") {
    if (!n) return;
    /* un avviso solo, con "Annulla" sempre accanto: dice anche se sei finito a terra, i fallimenti presi e la concentrazione persa */
    const r = colpo(S, n); Object.assign(S, r.cambia);
    const persa = controllaConcentrazione(n, { muto: true }); if (persa) prima.era.conc = persa;   // con «Annulla» torna anche quella
    change(); remember(notaDanno({ n, aTerra: S.hp === 0 && prima.era.hp > 0, fallimenti: r.fallimenti, totFallimenti: S.deathF || 0, morto: r.morto, concentrazione: persa }), prima);
  } else if (modo === "cura") {
    if (!n) return;
    if (S.hp === 0) { S.deathS = 0; S.deathF = 0; } S.hp = cura(S, n).hp; change(); remember(`+${n} PF`, prima);
  } else if (modo === "massimo") {
    Object.assign(S, riduci(S, n)); S.riduzioneFino = S.riduzione ? pfFino : ""; change(); remember(S.riduzione ? `Massimo ridotto di ${S.riduzione}${S.riduzioneFino === "riposo" ? ", fino al riposo lungo" : ""}` : "Massimo tornato normale", prima);
  } else { S.temp = n; change(); remember(S.temp ? `+${S.temp} PF temporanei` : "PF temporanei tolti", prima); }
}
/* Danno e Cura sullo stendardo: si tocca, si scrive quanto, si conferma. Con il dito (e nel foglio dei PF) si apre il tastierino grande */
export function segnaPf(m) {
  if (!S) return; if (!conMouse()) return apriPf(m);
  armaSegna(m); disegna(); const i = document.querySelector("#app [data-quanti]"); if (i) i.focus({ preventScroll: true });
}
const lascia = () => { armaSegna(""); disegna(); };
$("vistaScheda").addEventListener("submit", e => {
  if (!e.target.closest("[data-segna-form]")) return; e.preventDefault();
  const n = Math.max(0, Math.min(999, parseInt(e.target.querySelector("[data-quanti]")?.value, 10) || 0)), m = modoSegna(); armaSegna("");
  if (n && m) applicaPf(m, n); else disegna();
});
$("vistaScheda").addEventListener("keydown", e => { if (e.key === "Escape" && e.target.closest("[data-segna-form]")) { e.stopPropagation(); lascia(); } });
$("pfTasti").addEventListener("click", e => {
  const b = e.target.closest("[data-pf]"); if (!b) return;
  const v = b.dataset.pf;
  if (v === "c") pfVal = ""; else if (v === "x") pfVal = pfVal.slice(0, -1); else if (pfVal.length < 3) pfVal = (pfVal === "0" ? "" : pfVal) + v;
  mostraPf();
});
$("pfNo").onclick = () => { $("pfVeil").hidden = true; };
$("pfOk").onclick = () => { const n = parseInt(pfVal, 10) || 0; $("pfVeil").hidden = true; applicaPf(pfModo, n); };
$("pfVeil").addEventListener("click", e => { if (e.target === $("pfVeil")) $("pfVeil").hidden = true; });
/* dal computer si può anche scrivere con la tastiera */
document.addEventListener("keydown", e => {
  if ($("pfVeil").hidden) return;
  if (/^[0-9]$/.test(e.key) && pfVal.length < 3) { pfVal = (pfVal === "0" ? "" : pfVal) + e.key; mostraPf(); }
  else if (e.key === "Backspace") { pfVal = pfVal.slice(0, -1); mostraPf(); }
  else if (e.key === "Enter") { if (document.activeElement.closest("#pfVeil button")) return; e.preventDefault(); $("pfOk").click(); }   // il pulsante col fuoco si preme da solo
  else if (e.key === "Escape") $("pfVeil").hidden = true;
});
$("undoHp").onclick = () => {
  if (lastMove && lastMove.fai) { const { fai } = lastMove; hideLast(); fai(); return toast("Annullato"); }
  if (!lastMove || lastMove.who !== cur) return hideLast();
  clearTimeout(floatTimer); rimetti(S, lastMove);
  $("concVeil").hidden = true;   // annullato il danno, non c'è più niente da tirare
  hideLast(); change(); toast("Annullato");
};

/* ---------- concentrazione ----------
   Chi si concentra su un incantesimo e subisce danni fa un tiro salvezza su Costituzione: CD 10 o metà dei danni, se di più.
   A 0 PF la concentrazione finisce da sola: la funzione restituisce il nome dell'incantesimo perso (muto: senza avviso, lo dice chi chiama). */
function controllaConcentrazione(n, { muto = false } = {}) {
  if (!S || !S.conc || n <= 0) return "";
  if (S.hp === 0) { const era = S.conc; S.conc = ""; change(); if (!muto) toast(`A 0 PF: concentrazione su ${era} persa`, 5000); return era; }
  const X = D(), cd = cdConcentrazione(n);
  const conVantaggio = vantaggioConcentrazione(S);
  $("concTxt").textContent = `${C.name} ha subito ${n} danni mentre si concentra su ${S.conc}.`;
  $("concCd").textContent = `CD ${cd}`;
  $("concTs").textContent = `il tuo tiro: d20 ${sg(X.saves.cos)}${conVantaggio.length ? `, con vantaggio (${conVantaggio.join(", ")})` : ""}`;
  $("concVeil").hidden = false; davantiA("concVeil", "concTenuta");
  return "";
}
$("concTenuta").onclick = () => { $("concVeil").hidden = true; };
$("concPersa").onclick = () => { $("concVeil").hidden = true; const era = S.conc; S.conc = ""; change(); toast(`Concentrazione su ${era} persa`); };

/** Inizio del turno di un personaggio (lo chiama lo scontro sul telefono di chi lo gioca):
    le condizioni con una durata scendono di un round; quelle arrivate a zero finiscono. Restituisce i nomi finiti. */
export function inizioTurno(k, chiave) {
  const St = STATE[k]; if (!St || !St.durate || !Object.keys(St.durate).length) return [];
  if (chiave && St.turnoContato === chiave) return [];   // già contato (per esempio dopo aver ricaricato la pagina)
  St.turnoContato = chiave || "";
  const finite = [];
  const durate = {};
  for (const [c, n] of Object.entries(St.durate)) { if (n - 1 <= 0) finite.push(c); else durate[c] = n - 1; }
  St.durate = durate;
  if (finite.length) St.conds = St.conds.filter(c => !finite.includes(c));
  if (k === cur) change(); else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 500); }
  return finite;
}

/* ---------- riposi ----------
   Che cosa torna e che cosa finisce lo dice regole/riposo.js. L'avviso dice che cosa è successo e lascia «Annulla»: un riposo premuto per
   sbaglio cancellava slot spesi e punti ferita senza rimedio. */
export function riposa(quale) { const era = clone(S), r = riposo(C, S, quale); Object.assign(S, r.campi); change(); ctx.ricorda(r.testo, era); }

/* ---------- passaggio di livello ----------
   Cosa arriva al nuovo livello (dalla classe) e cosa si sceglie: punteggi o talento, stile di combattimento,
   opzioni della classe e della sottoclasse, e quelle del Calderone di Tasha se il master le usa.
   La stessa finestra completa il 1° livello di un personaggio appena creato (pick.primo): lì entrano solo le scelte.
   I conti stanno in regole/scelte.js (le scelte) e regole/salita.js (cosa cambia sulla scheda). */
let pick = null;
/* la scheda «a livello zero»: il passo che parte da lì è quello del 1° livello */
const aZero = () => ({ ...S, level: 0, livelli: null });
/* la scheda da cui si parte: quella vera, o quella a livello zero per il 1° livello da completare */
const daDove = () => pick.primo ? aZero() : S;
/* la sottoclasse che si sta scegliendo in questa finestra (una di quelle scritte): così si vede subito cosa porta */
const sottoInCorso = () => { const v = pick.scelte.sottoclasse; return v && v !== "altra" ? v : undefined; };
/* cosa porta il livello in più nella classe scelta (per chi ha una sola classe, sempre quella) */
const passo = () => C.passo(daDove(), pick.classe, sottoInCorso());
/* chi sceglie: tutte le abilità, quelle in cui ha competenza, quelle già con la maestria e quelle prese in questa stessa finestra */
const chiSceglie = (scelte = pick.scelte) => ({ abilita: SK.map(s => s[0]), competenti: D().skills.filter(x => x.p).map(x => x.n), maestrie: C.maestrie(S),
  appena: Object.keys(scelte).filter(id => /^abilita/.test(id)).flatMap(id => scelte[id] || []) });
/* «Nuova classe…» toccata, e la classe ancora da dire: finché non si sa quale, non c'è niente da raccontare né da chiedere */
const senzaClasse = () => !!pick.nuova && !pick.classe;
/* un personaggio appena creato ha ancora da fare le scelte del 1° livello (stile, nemico prescelto, sottoclasse…)? */
function primoDaFare() {
  if (!S.daCompletare || !canWrite) return false;
  const st = C.passo(aZero(), C.classeId);
  return !!st.stile || attive(st.scelte, {}).some(c => c.tipo !== "cambio-stile");
}
/* le scelte ancora vuote per la classe che sale. L'aumento già scelto resta: vale per qualunque classe.
   Uno stile aggiunto a mano prima del livello che lo dà si trova già scelto */
function daCapo(classe, nuova = false) {
  pick = { primo: pick.primo, asi: pick.asi, nuova, classe, style: null, scelte: {}, testi: {}, msg: {}, togli: "", metti: "" };
  const st = passo(); pick.asi = st.asi ? pick.asi || statoAsi() : null; pick.style = (st.stile && st.stilePronto) || null;
}
function openLevel(primo) {
  primo = primo === true;
  pick = { primo }; daCapo(primo ? C.classeId : C.classiPerLivello(S)[0].id);
  $("lvTitle").textContent = `${C.name}\u00a0· ${primo ? "1°\u00a0livello" : `livello\u00a0${S.level + 1}`}`;
  $("lvIntro").textContent = primo ? "Mancano le scelte del 1° livello. Conferma e la scheda si aggiorna da sola." : "Ecco cosa cambia. Conferma e la scheda si aggiorna da sola.";
  riepilogoLivello(); renderChoice(); $("veil").hidden = false;
  $("veil").firstElementChild.scrollTop = $("lvChoice").scrollTop = 0; $("lvOk").focus({ preventScroll: true });   // si parte sempre dall'alto, anche se l'ultima volta era scorsa
}
/* che cosa darà il livello dopo questo, nella stessa classe: la scheda sale per finta, con la sottoclasse che si sta scegliendo */
function prossimo(st) {
  if (S.level + (pick.primo ? 0 : 1) >= 20) return null;
  const sotto = sottoInCorso(), dopo = pick.primo ? { ...S, sottoclassi: { ...(S.sottoclassi || {}), ...(sotto ? { [st.id]: sotto } : {}) } } : sali(S, st, { sottoclasse: sotto }, C.livelliDopo(S, st.id)).stato;
  return annuncio(C.passo(dopo, st.id));
}
function riepilogoLivello() {
  if (senzaClasse()) { $("lvChanges").innerHTML = ""; $("lvChanges").hidden = true; return; }
  const st = passo(), rows = [];
  /* ciò che porta la sottoclasse scelta in questa finestra si legge sotto il suo nome, non una seconda volta in cima */
  const senza = st.scelte.some(c => c.tipo === "sottoclasse") ? C.passo(daDove(), pick.classe) : st;
  const nuove = pick.primo ? [] : st.novita.slice(0, senza.novita.length), poi = prossimo(st);
  if (pick.primo) {
    const pf = Math.max(0, st.pfExtra - senza.pfExtra);
    if (pf) rows.push(["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pf}`]);
  } else {
    const L = S.level + 1, X = D(), P2 = prof(L), dopo = C.livelliDopo(S, st.id);
    const dadi = dopo ? [C.dadiVita(S), C.dadiVita({ ...S, livelli: dopo })] : [`${S.level}d${st.dado}`, `${L}d${st.dado}`];
    rows.push(["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pfDelLivello(S, st)}`], ["Dadi vita", `${dadi[0]} → ${dadi[1]}`]);
    if (P2 !== X.P) rows.push(["Bonus di competenza", `${sg(X.P)} → ${sg(P2)}`]);
  }
  $("lvChanges").innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join("") +
    nuove.map(([a, b]) => `<li class="new"><span>${esc(a)}</span><span class="nuovo-t">${esc(suComputer() ? b.replace("qui sotto", "qui accanto") : b)}</span></li>`).join("") +   // lì le scelte sono a destra
    (poi ? `<li class="poi"><span>${esc(poi[0])}</span><span class="nuovo-t">${esc(poi[1])}</span></li>` : "");
  $("lvChanges").hidden = !rows.length && !nuove.length && !poi;
}
/* una scelta della classe: lo stesso disegno della finestra delle scelte (scelteFinestra.js) */
const sceltaHtml = (c, chi, st) => disegnaScelta(c, { opzioni: opzioniDi(c, chi), valore: pick.scelte[c.id], testo: pick.testi[c.id] || "", msg: pick.msg[c.id] || "",
  sotto: v => c.tipo === "sottoclasse" ? portaHtml(C, S, st.id, v, st.livello) : "" });
const seg = (attr, voci, attivo) => `<div class="seg">${voci.map(([v, t, dis]) => `<button ${attr}="${esc(v)}" aria-pressed="${attivo === v}"${dis ? " disabled" : ""}>${esc(t)}</button>`).join("")}</div>`;
/* lo stile di combattimento: una riga per stile, con quello che fa. Quello già aggiunto a mano sta tra gli altri, scelto */
const stileDef = st => ({ id: "stile", titolo: S.styles.some(x => x !== st.stilePronto) ? "Stile di combattimento aggiuntivo" : "Stile di combattimento" });
const stiliDa = st => stiliPer(st.id, S.styles.filter(x => x !== st.stilePronto), opzioni().tasha).map(x => ({ id: x.nome, nome: x.nome, testo: x.testo }));
function renderChoice() {
  const opz = opzioni(), st = passo(); let h = "";
  /* prima si sceglie quale classe sale: una delle proprie, oppure una nuova (multiclasse). Si possono prendere tutte: di quelle che il manuale
     non darebbe si legge che cosa servirebbe, come per i talenti. Sul computer sono tutte in vista, con una riga che le presenta */
  const nuove = pick.primo ? [] : C.classiNuove(S);
  if (!pick.primo && (C.multiclasse || nuove.length)) {
    h += `<div class="choice quale-classe"><div class="lbl">Quale classe sale di livello?</div>` +
      seg("data-classe", [...C.classiPerLivello(S).map(c => [c.id, `${c.nome} ${c.livello} → ${c.livello + 1}`]), ...(nuove.length ? [["+", "Nuova classe…"]] : [])], pick.nuova ? "+" : pick.classe);
    if (pick.nuova) {
      const c = nuove.find(x => x.id === pick.classe), largo = suComputer();
      if (!largo) h += `<select id="clNuova" class="sel-talento" aria-label="Classe nuova"><option value="">Scegli la classe…</option>${nuove.map(x =>
        `<option value="${x.id}"${x.ok ? "" : " disabled"}${x === c ? " selected" : ""}>${esc(x.nome)}${x.inArrivo ? " (in arrivo)" : x.manca ? ` (servirebbe ${esc(x.manca)})` : ""}</option>`).join("")}</select>`;
      h += `<div class="hint">${largo || !c ? "Parti dal 1° livello di una seconda classe. Il manuale chiede almeno 13 in certe caratteristiche: dove ti manca qualcosa c'è scritto, e decide il master."
        : c.manca ? `Il manuale chiederebbe ${esc(c.manca)}: se il master è d'accordo, puoi prenderla lo stesso.` : `${esc(c.testo)} Parti dal suo 1° livello.`}</div>`;
    }
    h += `</div>`;
    if (pick.nuova && suComputer()) h += disegnaScelta({ id: "classe-nuova", titolo: "Classe nuova" }, { valore: pick.classe || null,
      opzioni: nuove.filter(x => x.ok).map(x => ({ id: x.id, nome: x.nome, testo: x.testo, nota: x.manca ? `Servirebbe ${x.manca}` : "" })) });
  }
  if (senzaClasse()) { tieniPosto($("veil"), () => { $("lvChoice").innerHTML = h; }); $("lvOk").disabled = true; return; }
  if (st.asi) h += `<div class="choice"><div class="lbl">Aumento dei punteggi o talento</div>${asiHtml(pick.asi, { S, X: D(), magia: C.magiaDa(S.level + 1), armature: C.armature || [], etichette: C.tags, tasha: opz.tasha })}</div>`;
  if (st.stile) h += disegnaScelta(stileDef(st), { opzioni: stiliDa(st), valore: pick.style });
  const chi = chiSceglie();
  attive(st.scelte, pick.scelte).forEach(c => {
    if (c.tipo === "cambio-stile") {
      h += disegnaScelta({ id: "stile-via", titolo: c.titolo }, { opzioni: [{ id: "", nome: "Non cambiare" }, ...S.styles.map(x => ({ id: x, nome: `Cambia ${x}` }))], valore: pick.togli || "" })
        + (pick.togli ? disegnaScelta({ id: "stile-nuovo", titolo: `Al posto di ${pick.togli}` }, { opzioni: stiliPer(st.id, S.styles, opz.tasha).map(x => ({ id: x.nome, nome: x.nome, testo: x.testo })), valore: pick.metti || null }) : "");
      return;
    }
    h += sceltaHtml(c, chi, st);
  });
  if (opz.tasha === false && st.asi) h += `<p class="hint">Le opzioni del Calderone di Tasha sono spente: le accende il master.</p>`;
  tieniPosto($("veil"), () => { $("lvChoice").innerHTML = h; }); $("lvOk").disabled = !choiceDone();
}
function choiceDone() {
  if (senzaClasse()) return false;
  const st = passo();
  if (st.asi && !prontoAsi(pick.asi)) return false;
  if (st.stile && !pick.style) return false;
  if (!raccogli(st.scelte, pick, chiSceglie()).completa) return false;
  if (pick.togli && !pick.metti) return false;
  return true;
}
function confirmLevel() {
  if (pick.asi) pick.asi = riconosciAsi(pick.asi);   // scritto a mano il nome di un talento dell'elenco: diventa quello, e può chiedere altro
  if (!choiceDone()) return renderChoice();
  const st = passo(), r = raccogli(st.scelte, pick, chiSceglie());
  const fatto = { stile: pick.style || null, cambio: { togli: pick.togli, metti: pick.metti }, voci: r.voci, sottoclasse: r.sottoclasse };
  if (pick.primo) {
    /* il 1° livello da completare: entrano le scelte (e i PF della sottoclasse), il livello resta quello */
    versione(cur, clone(S), "prima di completare il 1° livello", true);
    const era = fotografia(), { stato } = completaPrimo(S, st, fatto, C.passo(daDove(), pick.classe).pfExtra);
    Object.assign(S, stato);
    $("veil").hidden = true; change(); mostraLivello(era, st, "Il personaggio è pronto.");
    return;
  }
  versione(cur, clone(S), "prima di salire di livello", true);
  if (st.asi) fatto.asi = voceAsi(pick.asi);
  const era = { ...fotografia(), stile: st.stilePronto }, { stato } = sali(S, st, fatto, C.livelliDopo(S, st.id));
  Object.assign(S, stato);
  $("veil").hidden = true; change(); mostraLivello(era, st, C.multiclasse ? `${st.nome} al ${st.livello}° livello: ecco cosa è cambiato.` : "Ecco cosa è cambiato.", fatto.cambio);
}
/* la carta di fine salita: i numeri di prima a confronto con quelli di adesso, i privilegi nuovi e gli incantesimi da scegliere */
function fotografia() { const X = D(); return { maxhp: S.maxhp, P: X.P, ca: X.ca, perAzione: X.perAzione, ini: X.ini, vel: X.vel, scores: { ...S.scores }, slot: slotDi(X.L, X), talenti: (S.asi || []).length }; }
function mostraLivello(era, st, sopra, cambio) {
  const cose = numeriCambiati(era, fotografia()), nuovi = cheArriva(st, { cambio, gia: era.stile,
    talenti: S.asi.slice(era.talenti).filter(a => a.feat).map(a => (talento(a.feat) || { nome: a.feat }).nome),
    scelte: C.percorso(S).filter(r => r.classe === st.id && r.livello === st.livello && r.valore != null && r.valore !== r.def.predefinita).map(comeNovita) });
  const ancora = !perMaster && S.level < viaFino(opzioni().salite, cur, C.finoAl);
  rivelaLivello(ctx, { sopra, cose, nuovi, ancora: ancora ? () => openLevel() : null, scegliMagia: (classe, parte) => { vaiA("magia"); apriIncantesimi(ctx, classe, parte); } });
}
/* tornare indietro di un livello: i conti stanno in regole/livelli.js; vale per la scheda aperta e, dal Tavolo, per il master */
function applicaLivelloPrima(St) {
  const c = livelloPrima(St); if (!c) return false;
  const { livelli, ...resto } = c; Object.assign(St, resto);
  if (livelli) St.livelli = livelli; else delete St.livelli;
  return true;
}
function undoLevel() {
  if (!applicaLivelloPrima(S)) return;
  change(); toast(`${C.femminile ? "Tornata" : "Tornato"} al livello ${S.level}`);
}
/** Il master, dal Tavolo, fa tornare indietro di un livello un personaggio (un errore nel salire). Si può ripetere. */
export function tornaIndietroPg(k) {
  const St = STATE[k]; if (!St || !applicaLivelloPrima(St)) return null;
  salvaDopo(k); return St.level;
}
$("lvCancel").onclick = () => { $("veil").hidden = true; };
$("veil").addEventListener("click", e => { if (e.target === $("veil")) $("veil").hidden = true; });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("veil").hidden) $("veil").hidden = true; });
$("lvOk").onclick = confirmLevel;
function annullaLivello(u) {
  const b = S.history[S.history.length - 1]; if (!b) return;
  if (u.dataset.armed) { delete u.dataset.armed; u.textContent = "Annulla l'ultimo livello"; undoLevel(); }
  else { u.dataset.armed = "1"; u.textContent = invito(`Tocca di nuovo per tornare al ${b.level}`); setTimeout(() => { delete u.dataset.armed; u.textContent = "Annulla l'ultimo livello"; }, 4000); }
}
$("lvChoice").addEventListener("change", e => {
  if (e.target.id === "clNuova") { daCapo(e.target.value, true); riepilogoLivello(); renderChoice(); }
});
$("lvChoice").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.classe) { const nuova = b.dataset.classe === "+"; daCapo(nuova ? "" : b.dataset.classe, nuova); riepilogoLivello(); }
  else if (pick.asi && asiTocco(pick.asi, b)) { /* cambiato l'aumento o il talento */ }
  else if (b.dataset.sc === "stile") pick.style = b.dataset.v;
  else if (b.dataset.sc === "stile-via") Object.assign(pick, { togli: b.dataset.v, metti: "" });
  else if (b.dataset.sc === "stile-nuovo") pick.metti = b.dataset.v;
  else if (b.dataset.sc === "classe-nuova") { daCapo(b.dataset.v, true); riepilogoLivello(); }
  else if (b.dataset.sc) {
    const c = attive(passo().scelte, pick.scelte).find(x => x.id === b.dataset.sc); if (!c) return;
    const o = opzioniDi(c, chiSceglie()), prima = pick.scelte[c.id], dopo = tocca(c, prima, b.dataset.v, o), n = quanteDi(c, o);
    /* già scelte tutte: lo si dice, invece di non fare niente */
    pick.msg = dopo === prima && aElenco(c) ? { [c.id]: giaTutte(n) } : {};
    const fatte = { ...pick.scelte, [c.id]: dopo }; pick.scelte = ripulisci(passo().scelte, fatte, chiSceglie(fatte));   // cambiata un'abilità, la maestria su quella se ne va
    if (c.tipo === "sottoclasse") riepilogoLivello();   /* la sottoclasse porta novità, scelte e a volte punti ferita */
  }
  else return;
  renderChoice(); if (b.dataset.tal) talentoInVista($("lvChoice"));
});
/* ciò che si scrive a mano (il nome di una sottoclasse, un incantesimo): senza ridisegnare, o il cursore scapperebbe */
$("lvChoice").addEventListener("input", e => {
  if (pick.asi && asiScritto(pick.asi, e.target)) { $("lvOk").disabled = !choiceDone(); return; }
  const id = e.target.dataset && e.target.dataset.scTesto; if (!id) return;
  pick.testi = { ...pick.testi, [id]: e.target.value }; $("lvOk").disabled = !choiceDone();
});

/* ---------- da parte: un oggetto perso, rubato o prestato, che può tornare ---------- */
/* che cosa è cambiato nei numeri rispetto a com'era la scheda, come frase a sé («CA da 21 a 12.») */
const cambiato = era => { const v = inBreve(confronta(C, era, S)); return v ? ` ${v}.` : ""; };
function metti(quale) {
  const arma = quale.arma && S.weapons.find(w => w.id === quale.arma), t = arma ? arma.n : S.inv[quale.i], pezzo = difesaDi(S, t), era = clone(S), r = mettiDaParte(S, quale, Date.now());
  Object.assign(S, conMassimo(era, { ...S, ...r.campi })); change();
  ctx.ricorda(`${r.nome}: da parte.${cambiato(era)} ${pezzo && !Array.isArray(S.indossati) ? "La CA è scritta a mano: correggila da «Modifica»." : "Quando torna, «Riprendi» è in fondo allo zaino."}`, era);
}
function riprendiOggetto(id) {
  const era = clone(S), r = riprendi(S, id, C); if (!r) return;
  Object.assign(S, conMassimo(era, { ...S, ...r.campi })); change();
  const come = [r.indossato && "addosso", r.sintonia && "in sintonia"].filter(Boolean);
  ctx.ricorda(`${r.nome}: di nuovo con te${come.length ? `, ${elencoNomi(come)}` : ""}.${cambiato(era)}${r.sintoniaPiena ? ` La sintonia no: hai già ${maxSintonia(S, C)} oggetti.` : ""}`, era);
}
/* un comando che non si annulla: il primo tocco chiede, il secondo (entro pochi secondi) conferma */
function dueTocchi(b) {
  if (b.dataset.armed) return true;
  const prima = b.innerHTML;
  b.dataset.armed = "1"; b.textContent = "Togli?"; b.classList.add("armed");
  setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.innerHTML = prima; b.classList.remove("armed"); } }, 3500);
  return false;
}

/* la prima scelta rimasta indietro: fatta quella, si passa alla prossima */
function primaScelta() { const r = mancanti(C.percorso(S))[0]; if (r) apriScelta(ctx, chiaveRiga(r), { avanti: true }); }
/* una condizione che finisce prima del tempo, dalla sua × (computer) */
function togliCondizione(c) {
  const durate = { ...(S.durate || {}) }; delete durate[c];
  ctx.conAnnulla({ conds: S.conds.filter(x => x !== c), durate }, `Tolta: ${c}`);
}
/** Dalla ricerca: mette una condizione (e chiede per quanto dura, nella colonna di destra) o toglie quella che c'è. */
export function segnaCondizione(c) {
  if (S.conds.includes(c)) return togliCondizione(c);
  lasciando(() => { ctx.conAnnulla({ conds: [...S.conds, c] }, `Segnata: ${c}`); apriDallaScheda("cond"); });
}

/* ---------- tocchi sulla scheda ---------- */
$("vistaScheda").addEventListener("click", e => {
  /* le losanghe di un altro (l'ispirazione, dal Tavolo e dallo scontro) */
  const pa = e.target.closest("[data-chi] .pip[data-k]");
  if (pa) { const c = ctxDi(pa.closest("[data-chi]").dataset.chi); return c.salva(toccaScheda(c.S, pa.dataset.k, +pa.closest(".pips").dataset.max, +pa.dataset.i, pa.hasAttribute("data-avere"))); }
  if (!S) return;
  /* losanghe: si tocca una disponibile per spenderla, una usata per riaverla; le altre restano come sono (regole/losanghe.js) */
  const p = e.target.closest(".pip[data-k]");
  if (p) {
    Object.assign(S, toccaScheda(S, p.dataset.k, +p.closest(".pips").dataset.max, +p.dataset.i, p.hasAttribute("data-avere"))); change(); return;
  }
  /* "Lancia": lo slot si spende da solo (il più basso libero, dal livello dell'incantesimo in su) e la concentrazione si segna */
  const la = e.target.closest("[data-lancia]");
  if (la) {
    const X = D(), liv = +la.dataset.liv, slot = slotDi(X.L, X).find(x => x.liv >= liv && x.usati < x.max);
    if (!slot) { toast(slotDi(X.L, X).some(x => x.liv >= liv) ? "Slot finiti per questo livello: tornano col riposo lungo" : `Non hai ancora slot di ${liv}° livello`, 4000); return; }
    const era = clone(S), conc = la.hasAttribute("data-conc-l"), prima = S.conc;
    S["slot" + slot.liv] = (S["slot" + slot.liv] || 0) + 1;
    if (conc) S.conc = la.dataset.lancia;
    change();
    ctx.ricorda(`${la.dataset.lancia} · slot di ${slot.liv}°${conc ? (prima && prima !== S.conc ? ` · finisce ${prima}` : " · concentrazione") : ""}`, era);   // un tocco per sbaglio non costa uno slot
    return;
  }
  /* un incantesimo di un oggetto: spende le cariche dell'oggetto; se non bastano lo dice e non succede niente */
  const lo = e.target.closest("[data-lancia-ogg]");
  if (lo) {
    const g = perOggetto(S).find(x => x.k === lo.dataset.da), i = g && g.lista.find(x => x.n === lo.dataset.lanciaOgg); if (!i) return;
    const r = spendiCariche(S, i); if (r.perche) { toast(r.perche, 4000); return; }
    const era = clone(S), prima = S.conc; Object.assign(S, r.campi); if (i.conc) S.conc = i.n; change();
    ctx.ricorda(`${i.n} · ${quantoCosta(i)}, ${neRestaAncora(r.restano)}${i.conc ? (prima && prima !== i.n ? ` · finisce ${prima}` : " · concentrazione") : ""}`, era);
    return;
  }
  const dp = e.target.closest(".pip[data-dk]");
  if (dp) { Object.assign(S, toccaScheda(S, dp.dataset.dk, 3, +dp.dataset.i, true)); change(); return; }
  if (e.target.closest("[data-conc-fine]")) { ctx.conAnnulla({ conc: "" }, `Finita la concentrazione su ${S.conc}`); return; }
  const cc = e.target.closest("[data-conc]");
  if (cc) { ctx.conAnnulla({ conc: cc.dataset.conc }, `Concentrazione: ${cc.dataset.conc}${S.conc && S.conc !== cc.dataset.conc ? ` · finisce ${S.conc}` : ""}`); return; }
  const ic = e.target.closest("[data-inc]");
  if (ic) { apriIncantesimi(ctx, ic.dataset.inc); return; }
  const sce = e.target.closest("[data-scelta]");
  if (sce) { apriScelta(ctx, sce.dataset.scelta); return; }
  const fa = e.target.closest("[data-fa]");
  if (fa) return ({ sali: () => openLevel(), primo: () => openLevel(true), scelte: primaScelta, annullaLiv: () => annullaLivello(fa) }[fa.dataset.fa] || (() => {}))();
  const po = e.target.closest("[data-pool]");
  if (po) { const k = po.dataset.pool; S[k] = Math.max(0, Math.min(+po.dataset.max, (S[k] || 0) - +po.dataset.n)); change(); return; }
  const ex = e.target.closest("[data-exh]");
  if (ex) { S.exh = Math.max(0, Math.min(6, S.exh + +ex.dataset.exh)); change(); return; }
  const mu = e.target.closest("[data-mun]");
  if (mu) {
    const id = mu.dataset.mun, d = +mu.dataset.d;
    if (id === "comuni") S.ammo = Math.max(0, (S.ammo || 0) + d);
    else { const m = (S.munizioni || []).find(x => x.id === id); if (m) Object.assign(S, neRestano(S, id, m.n + d)); }   // anche nello zaino, se sta lì
    change(); return;
  }
  const ca = e.target.closest("[data-coin-apri]");
  if (ca) { monetaAperta = apriMoneta(monetaAperta, ca.dataset.coinApri); segnaMonete($("purse"), S.coins, monetaAperta); return; }
  const co = e.target.closest("[data-coin]");
  if (co) { const k = co.dataset.coin; S.coins[k] = Math.max(0, (S.coins[k] || 0) + +co.dataset.step); change(); return; }
  if (e.target.closest("[data-ca-mano]")) { delete S.indossati; delete S.caContata; change(); toast(`La CA torna quella scritta a mano: ${D().ca}`, 3600); return; }
  const ri = e.target.closest("[data-riprendi]");
  if (ri) { riprendiOggetto(ri.dataset.riprendi); return; }
  const sco = e.target.closest("[data-scorda]");
  if (sco) { if (dueTocchi(sco)) { S.daParte = scorda(S, sco.dataset.scorda); change(); } return; }
});
/* la cornice: il menu, l'altro personaggio, chi sei, i punti ferita. Vale anche per il master senza schede */
$("vistaScheda").addEventListener("click", e => {
  const vai = e.target.closest("[data-vai]");
  if (vai) return vai.classList.contains("spenta") ? toast(`${C.name} non lancia incantesimi. Uno dato da un oggetto si mette da «Aggiungi», sotto il nome`, 4500) : vaiDalMenu(vai.dataset.vai);
  const pg = e.target.closest("#app [data-passa]"); if (pg) return passaA(pg.dataset.passa);
  const se = e.target.closest("[data-segna]"); if (se) return se.dataset.segna ? segnaPf(se.dataset.segna) : lascia();
  if (e.target.closest("[data-conto]")) return apriChiSei();
  if (e.target.closest("[data-chiudi-pannello]")) return lasciando(chiudiPannello);
});
$("vistaScheda").addEventListener("input", e => {
  if (!S) return; const el = e.target;
  if (el.id === "notes") { S.notes = el.value; change(); }
  else if (/^c_/.test(el.id) && COINS.some(([k]) => "c_" + k === el.id)) { S.coins[el.id.slice(2)] = Math.max(0, parseInt(el.value, 10) || 0); change(); }
});

/* ---------- la cornice e le pagine ---------- */
Object.assign(ctx, { applicaPf: (m, n) => applicaPf(m, n), apriMassimo: () => apriPf("massimo"), riposa: q => riposa(q), chiGioca, togliCondizione, apri: che => apriDallaScheda(che), conto: () => apriChiSei(), segnaPf: m => apriPf(m) });
impostaGioco({ ctx, tenuto, livello: datiLivello, scrive: () => canWrite, altro: altroPg });
/* l'altro personaggio di chi gioca, se ne ha due in gioco */
function altroPg() { const k = !perMaster && ids.length > 1 && ids.find(x => x !== cur); return k ? { k, ...pfDi(k) } : null; }
avviaTelaio({ sezione, master: () => perMaster, davanti, dati: datiPagina, altro: altroPg, haMagia, lotta: () => { const q = scontroAdesso(); return !!(q && q.round); },
  io: () => { const p = io() || {}; return { nome: p.persona || p.nome || "" }; },
  diretta: () => {
    if (perMaster && davanti()) return { vai: "tavolo", tinta: "dm", segno: stemma("dm"), titolo: "Torna al tavolo", sotto: `Stai guardando ${C.name}` };
    const q = scontroAdesso(), qui = sezione() === "scontro"; if (!q || (qui && (perMaster || !suComputer()))) return null;
    return { vai: "scontro", qui, tinta: q.tinta, segno: q.segno, titolo: qui ? "Scontro" : q.titolo, sotto: qui && q.round ? `round ${q.round}` : q.sotto };
  } });
