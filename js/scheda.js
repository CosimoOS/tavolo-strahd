/* La scheda del personaggio. È la logica della scheda originale, quasi riga per riga:
   cambia solo da dove arrivano i dati (archivio.js) e quali personaggi mostra (dipende dal profilo). */
import { COINS, clone, calcola, normalizza, quantita, conQuantita, entro } from "./regole/base.js";
import { opzioni, suOggetti, suOpzioni } from "./campagna.js";
import { neRestano, usaMunizione } from "./regole/munizioni.js";
import { maxIspirazione } from "./regole/aMano.js";
import { conMassimo, massimo, cura } from "./regole/pf.js";
import { colpo, statoMorte } from "./regole/morte.js";
import { segnaPf } from "./regole/segnaPf.js";
import { descrivi } from "./regole/modifiche.js";
import { conCondizione, dettoConcentrazione, velocitaOra } from "./regole/condizioni.js";
import { dadiDelRiposo, riposo, riposoConDadi } from "./regole/riposo.js";
import { neRestaAncora } from "./regole/testo.js";
import { conAddosso } from "./regole/numeri.js";
import { segniPuliti, toccaScheda } from "./regole/losanghe.js";
import { confronta, inBreve } from "./regole/confronta.js";
import { difesaDi, nomeOggetto, perOggetto, quantoCosta, spendiCariche } from "./regole/oggetti.js";
import { mettiDaParte, riprendi, scorda, maxSintonia } from "./regole/zaino.js";
import { apri as apriMoneta, segnaMonete } from "./regole/monete.js";
import { puoSalire, livelloPrima, viaFino } from "./regole/livelli.js";
import { mancanti } from "./regole/percorso.js";
import { altriIncantesimi, conto } from "./regole/magieScelte.js";
import { primoDaFare } from "./regole/salita.js";
import { slotDi } from "./regole/tabelle.js";
import { differenze, rimetti } from "./regole/annulla.js";
import { datiTurno } from "./regole/datiTurno.js";
import { appenaLibero } from "./regole/attesa.js";
import { titoloFinestra } from "./regole/schermo.js";
import { alCambioSchermo, invito, suComputer } from "./schermo.js";
import { PERSONAGGI, gruppoAttuale, profilo as profiloDi, suGruppo } from "./personaggi/index.js";
import { elencoNomi, persona } from "./regole/gruppo.js";
import { CAMPAGNA_BASE } from "./regole/campagne.js";
import { ricordaUltimo } from "./campagne.js";
import { apriChiSei, chiudiChiSei } from "./chiSei.js";
import { cuore, momento, stemma } from "./disegno/pezzi.js";
import { versione } from "./copie.js";
import { creaSincronia, cursoreDopo } from "./sincronia.js";
import { chiudiPannello, finestra, lasciando, occupata } from "./passi.js";
import { apriIncantesimi } from "./sceltaIncantesimi.js";
import { apriScelta, chiaveRiga } from "./scelteFinestra.js";
import { annunciaLivello, apriLivello } from "./salita.js";
import { testoColpito } from "./regole/battaglia.js";
import { apriCosa } from "./cose/apri.js";
import { apriConcentrazione } from "./cose/stato.js";
import { apriArma } from "./cose/attacco.js";
import { senzaEffetto } from "./cose/effetto.js";
import { rinfresca } from "./cose/pagina.js";
import { impugna, indossa } from "./cose/usare.js";
import { contaCatalogo, descrivi as descriviNelCatalogo, segretoDi, suCatalogo, svela } from "./oggettiCampagna.js";
import { appenaNoti } from "./regole/catalogo.js";
import { PAGINE, avviaTelaio, entra, inCima, muoviVoce, telaio } from "./telaio.js";
import { dati as datiPagina, impostaGioco, segnaAperta } from "./pagine/gioco.js";
import { apriGruppo } from "./disegno/mosse.js";
import { applicaPg } from "./pagine/gruppo.js";
import { apriAddio } from "./gruppo.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const attr = t => esc(t).replace(/"/g, "&quot;");

/* ---------- stato ----------
   ids: i personaggi di questo profilo · cur: quello mostrato · C: le sue regole · S: il suo stato */
let arch = null, ids = [], cur = null, C = null, S = null;
const STATE = {}, LOADED = {};
let ascolti = [], canWrite = true;
let vistaNote = "personali";   // la pagina Note: le proprie, o il «diario» del gruppo
const SINC = {}, timers = {}, nonVa = {};   // SINC: ogni scheda e l'archivio (js/sincronia.js) · nonVa: l'ultimo salvataggio non è riuscito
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
function render() {
  if (!S) return; disegna();
  /* la nota è cambiata altrove mentre il cursore era qui: il disegno non tocca un campo in uso, ma restare al testo vecchio lo rimetterebbe nell'archivio */
  const t = $("notes"); if (t && t.value !== (S.notes || "")) { const d = S.notes || "", [a, b] = [t.selectionStart, t.selectionEnd].map(x => cursoreDopo(t.value, d, x)); t.value = d; t.setSelectionRange(a, b); }
  document.dispatchEvent(new Event("scheda:aggiornata"));
}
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
  const avvisi = canWrite && primoDaFare(C, S) ? [{ fa: "primo", sopra: "Il 1° livello non è completo", testo: "Fai le scelte" }] : [
    delMaster && { fa: "sali", sopra, testo: `Sali al livello ${L + 1}` },
    daFare.length && canWrite && { fa: "scelte", sopra: daFare.length === 1 ? "Resta una scelta da fare" : `Restano ${daFare.length} scelte da fare`, testo: daFare[0].def.titolo }].filter(Boolean);
  return { righe, daFare, avvisi, puoSalire: !delMaster && puoSalire({ livello: L, concesso, libera, master: perMaster }),
    puoAnnullare: S.history.length > 0 && (perMaster || !!libera || !!concesso) };
}
/* per il master: una cosa che ha già descritto nel suo catalogo, e che il gruppo non conosce ancora */
const tenuto = r => !r.d && perMaster && !!segretoDi(r.t);

/* ---------- salvataggio ----------
   Ogni modifica ridisegna subito la scheda; il salvataggio parte mezzo secondo dopo l'ultimo tocco,
   così dieci tocchi veloci diventano una sola scrittura. Che cosa si scrive, e come si unisce a ciò che arriva, lo sa js/sincronia.js. */
function unisciA(k) {
  /* la bozza della nota: solo di questa persona, in questa campagna; la prova ha la sua */
  const voce = `dnd-nota:${arch.modalita === "locale" ? "prova:" : ""}${(profiloAtt || {}).id || ""}:${arch.campagna || ""}:${k}`;
  const bozza = { leggi: () => { try { return JSON.parse(localStorage.getItem(voce)); } catch (_) { return null; } },
    scrivi: v => { try { if (v) localStorage.setItem(voce, JSON.stringify(v)); else localStorage.removeItem(voce); } catch (_) {} } };
  const y = creaSincronia({ arch, p: "personaggi/" + k, bozza, viva: () => SINC[k] === y, leggi: d => normalizza(PERSONAGGI[k].def, d), ora: () => STATE[k],
    conta: N => { const P = PERSONAGGI[k]; P.vediStato(N); const r = { ...N, ...conAddosso(P, N) }; P.vediStato(STATE[k]); return r; },   // le regole tornano a guardare la scheda vera
    metti: N => { if (SINC[k] !== y) return; STATE[k] = N; if (k === cur) S = N; PERSONAGGI[k].vediStato(N); } });   // nome e tratti cambiati con «Modifica scheda» valgono subito, ovunque
  return y;
}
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
  clearTimeout(timers[k]); delete timers[k];
  const y = SINC[k]; if (!y || !y.daMandare) return;
  setSync("busy", "Salvataggio");
  try {
    await y.salva(); if (SINC[k] !== y) return;
    nonVa[k] = false; if (!y.sospesa) setSync("ok", "Salvata");
    if (y.daMandare && !timers[k]) timers[k] = setTimeout(() => flush(k), 1000);   // la scheda l'aveva appena creata un altro telefono
    versione(k, STATE[k]);
  } catch (e) {
    if (SINC[k] !== y) return;
    if (e && e.solaLettura) { canWrite = false; setSync("err", "Sola lettura"); toast("Questa scheda non è tua: puoi guardarla ma non modificarla", 5000); }
    else {
      setSync("err", "Non salvata"); if (!nonVa[k]) toast("Non ancora salvata: riprovo da solo", 5000);
      nonVa[k] = true; if (!timers[k]) timers[k] = setTimeout(() => flush(k), 8000);
    }
  }
  if (k === cur && sezione() === "note") render();   // «Salvato», o che cosa non va
}
/* l'app va in secondo piano o si chiude: quello che aspettava mezzo secondo per essere salvato parte subito
   (chi segna i punti ferita e blocca subito il telefono non deve perdere il cambiamento) */
function salvaInSospeso() { Object.keys(timers).forEach(flush); }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") salvaInSospeso(); });
addEventListener("pagehide", salvaInSospeso);
addEventListener("online", salvaInSospeso);

/* se il master cambia le regole del tavolo (Tasha), la scheda si ridisegna */
suOpzioni(() => { if (S) { render(); avvisaSalita(); } });
/* il master ha fatto conoscere un oggetto: chi ce l'ha ne legge la descrizione e i numeri lo contano; un avviso lo dice a tutti */
suOggetti((ora, prima) => {
  if (!S) return; render(); rinfresca();
  const v = perMaster ? [] : appenaNoti(prima, ora); if (v.length) toast(v.length === 1 ? `Adesso sapete che cos'è: ${v[0]}` : `Il master vi ha fatto conoscere ${v.length} oggetti`, 6000);
});
/* il master ha scritto o tolto qualcosa nel suo catalogo: lo zaino che sta guardando dice se il gruppo sa che cos'è */
suCatalogo(() => { if (S && perMaster) render(); });
/* il master ha dato il via: il passaggio di livello si annuncia da solo, una volta; poi resta la riga «Sali al livello N» sulla scheda. Se c'è
   già una finestra davanti aspetta che si chiuda */
const poiAnnuncio = appenaLibero({ libero: () => !occupata() });
function avvisaSalita() {
  if (perMaster || !S || !LOADED[cur]) return;
  const k = cur, fino = () => (opzioni().salite || {})[k] || 0, t = fino(), chiave = `salita-vista:${arch.campagna && arch.campagna !== CAMPAGNA_BASE ? arch.campagna + ":" : ""}${k}`;
  /* niente via (o già salito): si dimentica l'avviso visto, così un nuovo via riapre la finestra */
  if (S.level >= t || S.level >= 20) { try { localStorage.removeItem(chiave); } catch (_) {} return; }
  let vista = 0; try { vista = +localStorage.getItem(chiave) || 0; } catch (_) {}
  if (vista >= t) return;
  poiAnnuncio(() => { try { localStorage.setItem(chiave, t); } catch (_) {} annunciaLivello(ctx, () => openLevel()); }, () => cur === k && !!S && S.level < fino());
}

const VISTO = {};   // prima lettura di ogni scheda: non è un colpo appena ricevuto

/* ---------- apertura e chiusura ---------- */
export function apriScheda({ archivio, personaggi, scontro, altro, tavolo, bestiario, oggetti, master = false, profilo = null, sezione: daDove = null }) {
  arch = archivio; ids = personaggi.filter(k => PERSONAGGI[k]); canWrite = true; perMaster = master; profiloAtt = profilo;
  onScontro = (scontro && scontro.apri) || (() => {}); onScheda = (scontro && scontro.chiudi) || (() => {}); scontroAdesso = (scontro && scontro.adesso) || (() => null); onAltro = (altro && altro.apri) || (() => {});
  onTavolo = (tavolo && tavolo.apri) || (() => {}); onBestiario = (bestiario && bestiario.apri) || (() => {}); onOggetti = (oggetti && oggetti.apri) || (() => {});
  document.body.classList.toggle("master", master); vistaNote = "personali";
  ids.forEach(k => { STATE[k] = clone(PERSONAGGI[k].def); LOADED[k] = false; VISTO[k] = false; nonVa[k] = false; SINC[k] = unisciA(k); });
  document.body.classList.add("in-scheda");
  $("vistaScheda").hidden = false;
  const h = (location.hash || "").slice(1);
  go(ids.includes(h) ? h : ids[0]);
  if (ids.length) setSync("busy", "Caricamento"); else setSync("ok", "Pronta");
  const lento = setTimeout(() => { if (cur && !LOADED[cur]) setSync("err", "Archivio lento"); }, 10000);
  ascolti = ids.map(k => arch.ascolta("personaggi/" + k, (dati, info) => {
    if (dati === null && info.daCache) return;            // cache vuota: aspetto il server prima di decidere
    LOADED[k] = true; if (k === cur) clearTimeout(lento);
    const prima = STATE[k] && STATE[k].colpito && STATE[k].colpito.t, primaVolta = !VISTO[k]; VISTO[k] = true;
    const prima2 = STATE[k] && STATE[k].curato && STATE[k].curato.t, prima3 = ((STATE[k] || {}).dalMaster || {}).t;
    const diversa = SINC[k].arrivato(dati);                // si unisce a ciò che qui non è ancora partito
    if (SINC[k].nota.come === "salvo" && canWrite && !timers[k]) timers[k] = setTimeout(() => flush(k), 500);   // una bozza rimasta sul telefono
    if (!diversa) { if (k === cur && !SINC[k].sospesa) setSync("ok", "Sincronizzata"); if (k === cur && sezione() === "note") render(); return; }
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
        f.mostra(`${momento(cuore(STATE[k].hp / massimo(STATE[k]), STATE[k].hp, { cl: "scende" }), t.numero, `<b>${esc(t.frase)}</b><br>${esc(t.sotto)}`)}<div class="fondo"><button class="btn up" data-colpito-ok data-invio>Ho capito</button></div>`, { tono: "rosso" });
      }
      try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (_) {}
      if (k === cur) { S = STATE[k]; controllaConcentrazione(c.n); }
    }
    if (k === cur) { S = STATE[k]; render(); rinfresca(); setSync("ok", dati ? "Sincronizzata" : "Pronta"); avvisaSalita(); }
    const dm = STATE[k].dalMaster; if (!primaVolta && !perMaster && dm && dm.t !== prima3 && Date.now() - dm.t < 60000) dalMaster(k, dm);
    document.dispatchEvent(new Event("schede:cambiate"));   // il Tavolo del master si aggiorna
  }, () => {
    clearTimeout(lento); canWrite = false; setSync("err", "Non salvata");
    toast("Archivio non raggiungibile: le modifiche non vengono salvate", 6000);
  }, { anchePropri: true }));
  /* il master parte dal suo Tavolo, i giocatori dalla scheda; chi rientra da solo (il gruppo è cambiato) resta dov'era */
  const valide = perMaster ? ["tavolo", "bestiario", "oggetti", "altro", ...PAGINE] : PAGINE;
  vaiA(valide.includes(daDove) ? daDove : perMaster ? "tavolo" : "scheda", false);
}
/* un riposo o l'ispirazione che il master ha dato a tutto il gruppo (js/insieme.js). Dopo un riposo breve, a chi è ferito si chiede se vuole
   spendere dei dadi vita: è l'unica cosa che decide chi gioca */
function dalMaster(k, { che, testo }) {
  if (che === "breve" && k === cur && canWrite && !occupata() && S.hp < massimo(S) && dadiDelRiposo(C, S).restano) return apriDallaScheda("riposo:dadi");
  toast(`${PERSONAGGI[k].name}: ${testo.replace(/^(Riposo \w+): /, (_, x) => `${x.toLowerCase()}, `)}`, 6000);
}
/** Dove si è adesso: la scheda aperta e la sezione che si vede (servono per rientrare nello stesso punto). */
export const schedaAttuale = () => cur;
export const sezioneAttuale = () => (S || perMaster ? sezione() : null);

/** Salva ciò che è in sospeso e smette di ascoltare l'archivio. */
export async function chiudiScheda() {
  /* senza rete il salvataggio resta in coda sul telefono e non dice mai «fatto»: si esce lo stesso, partirà da solo (le note dalla loro bozza) */
  await entro(Promise.all(Object.keys(timers).map(flush)), 1500);
  Object.keys(timers).forEach(k => { clearTimeout(timers[k]); delete timers[k]; }); Object.keys(SINC).forEach(k => { delete SINC[k]; });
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
  SINC[k].rimessa(clone(dati)); contaCa(k, true);
  if (k === cur) render();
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
const TITOLI = { scheda: "", azioni: "Azioni", magia: "Incantesimi", abilita: "Abilità", privilegi: "Privilegi", zaino: "Inventario", note: "Note", scontro: "Scontro", tavolo: "Tavolo", bestiario: "Bestiario", oggetti: "Oggetti", altro: "Campagna" };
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
  if (k !== cur) chiudiPannello();
  cur = k; C = PERSONAGGI[k]; S = STATE[k]; viaAnnulla();
  render(); avvisaSalita();
  try { if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k); } catch (_) {}
}
/** Passa a una sezione: le pagine della scheda, "scontro", "tavolo", "bestiario", "oggetti", "altro". */
function vaiA(sez, chiudiScontro = true) {
  const v = $("vistaScheda"), era = sezione();
  if (sez !== era && !(PAGINE.includes(sez) && PAGINE.includes(era))) chiudiPannello();   // la pagina di fianco era di un'altra cosa
  v.classList.remove("in-altro", "in-tavolo", "in-bestiario", "in-oggetti");
  if (sez === "scontro") onScontro();
  else {
    if (chiudiScontro) onScheda();
    if (sez === "altro") { v.classList.add("in-altro"); onAltro(); }
    else if (sez === "tavolo") { v.classList.add("in-tavolo"); onTavolo(); }
    else if (sez === "bestiario") { v.classList.add("in-bestiario"); onBestiario(); }
    else if (sez === "oggetti") { v.classList.add("in-oggetti"); onOggetti(); }
    else v.dataset.pagina = sez;
  }
  disegna(); if (sezione() !== era) { inCima(); entra(era, sezione()); }
}
/* il titolo della finestra: per il master è la sezione in cui si trova, non l'ultima scheda aperta */
function segnaTitolo() { if (C && !perMaster && profiloAtt) ricordaUltimo(profiloAtt.id, C.name); document.title = titoloFinestra({ master: perMaster, sezione: sezione(), nome: C ? C.name : "", titoli: TITOLI }); }
["vista:cambiata", "scontro:cambiato", "schede:cambiate"].forEach(ev => document.addEventListener(ev, disegna));
/* durante uno scontro le azioni sono quelle del turno: «Azioni» porta lì */
const doveVa = sez => sez === "azioni" && !perMaster && scontroAdesso() ? "scontro" : sez;
/* toccare la pagina in cui si è già riporta in cima, come nelle app del telefono */
function vaiDalMenu(voce) { const sez = doveVa(voce); if (sez === sezione()) return inCima(true); lasciando(() => vaiA(sez)); }
/* la finestra passa dal telefono al computer o al contrario (si allarga, l'iPad gira): ogni sezione si rimette com'è fatta lì */
alCambioSchermo(() => { if (document.body.classList.contains("in-scheda") && !$("vistaScheda").hidden) { if (suComputer() === false && sezione() === "privilegi") disegna(); vaiA(sezione(), false); disegna(); } });
window.addEventListener("hashchange", () => { if (S) go(location.hash.slice(1)); });
/** Il master apre una scheda dal Tavolo. */
export function apriSchedaMaster(k) { lasciando(() => { go(k); vaiA("scheda"); inCima(); }); }
/** Per il Tavolo, la pagina Campagna e la ricerca: andare a una sezione. */
export function vaiSezione(sez) { vaiA(doveVa(sez)); inCima(); }
/** I numeri di un personaggio qualunque (js/regole/base.js, calcola). */
export const numeriPg = k => STATE[k] && PERSONAGGI[k] ? calcola(PERSONAGGI[k], STATE[k]) : null;
/** Per il Tavolo del master: come sta un personaggio (PF, CA, condizioni, concentrazione). */
export function riepilogoPg(k) {
  const St = STATE[k], P = PERSONAGGI[k]; if (!St || !P) return null;
  const X = calcola(P, St);
  return { id: k, nome: P.name, stemma: P.stemma, classe: P.classe, livello: X.L, hp: St.hp, max: massimo(St), maxhp: St.maxhp, tornaA: (St.history || []).length ? St.history[St.history.length - 1].level : null, riduzione: St.riduzione || 0, temp: St.temp || 0,
    finoAl: P.finoAl || 0, ca: X.ca, effetti: (St.effetti || []).filter(e => !e.mano).map(e => e.nome === descrivi(e) ? e.nome : `${e.nome}: ${descrivi(e)}`), conds: (St.conds || []).slice(), durate: { ...(St.durate || {}) }, conc: St.conc || "", morte: statoMorte(St), successi: St.deathS || 0, fallimenti: St.deathF || 0, pp: X.pp,
    ini: X.ini, vel: velocitaOra({ ...St, vel: X.vel }).metri, passive: X.passive, ts: X.saves, tsComp: X.tsComp };
}

/* ---------- chi sei ---------- */
/* il profilo si rilegge ogni volta: il nome della persona può cambiare mentre la scheda è aperta */
const io = () => (profiloAtt && profiloDi(profiloAtt.id)) || profiloAtt;
/** Chi gioca il personaggio davanti (se ha scritto il suo nome). */
export const chiGioca = () => { const g = gruppoAttuale(), di = cur && g.personaggi[cur] ? g.personaggi[cur].di : ""; return di ? persona(g, di) : ""; };
/* un ritratto messo, tolto o rimesso con «Annulla» si vede anche nel foglio aperto */
suGruppo(() => { disegna(); rinfresca(); });
/** Passa a un'altra scheda restando sulla stessa pagina: chi gioca tra le sue (Rombosogliola ↔ Ireena), il master tra tutte. */
export function passaA(k) { if (k === cur || !ids.includes(k)) return; lasciando(() => { const sez = sezione(); go(k); if (PAGINE.includes(sez)) vaiA(sez, false); }); }
/** Comincia il turno di un altro dei propri personaggi e l'app ci passa da sola: ma non sotto una finestra aperta (un livello, un tiro, i PF, un
    oggetto da scegliere), che parla ancora di quello di prima. ancora(): vero finché ha senso passarci. */
const quandoSiPuo = appenaLibero({ libero: () => !occupata() });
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
    /* un colpo o una cura segnati dal master arrivano anche sul telefono di chi gioca, con il suo avviso (js/pagine/gruppo.js) */
    applicaPf(modo, n, opz) { if (perMaster && (modo === "danno" || modo === "cura")) return applicaPg(k, modo, n); const r = segnaPf(STATE[k], modo, n, opz); if (r) c.conAnnulla(r.cambia, r.detto); },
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
/* prima: { who, era: { voce: com'era }, nuove: [voci che non c'erano] } */
function remember(label, prima) { lastMove = prima; showFloat(label, true); }
/* danno, cura, temporanei e massimo ridotto, dal foglio dei PF (js/cose/pf.js): un avviso solo, con «Annulla» accanto, che dice anche se si è
   finiti a terra, i fallimenti presi e la concentrazione persa */
function applicaPf(modo, n, { con = null, ...opz } = {}) {
  const r = segnaPf(S, modo, n, opz); if (!r) return;
  ctx.conAnnulla({ ...r.cambia, ...(con ? con.cambia : {}) }, con ? `${con.nome}: ${r.detto}` : r.detto); if (r.tiro) controllaConcentrazione(n);
}
/** Apre il foglio dei PF della scheda davanti: danno, cura o temp. */
export function apriPf(modo) { if (!S) return; if (!canWrite) return toast("Archivio non raggiungibile: adesso non si può modificare", 5000); apriDallaScheda(`pf:${modo}`); }
$("undoHp").onclick = () => {
  if (lastMove && lastMove.fai) { const { fai } = lastMove; hideLast(); fai(); return toast("Annullato"); }
  if (!lastMove || lastMove.who !== cur) return hideLast();
  clearTimeout(floatTimer); rimetti(S, lastMove);
  daTirare = null;   // annullato il danno, non c'è più niente da tirare: il foglio, se è aperto, si chiude da sé
  hideLast(); change(); toast("Annullato");
};

/* ---------- concentrazione ----------
   Chi si concentra su un incantesimo e subisce danni fa un tiro salvezza su Costituzione: CD 10 o metà dei danni, se di più. La domanda
   arriva quando il foglio dei PF è sceso e il cuore si è mosso, e mai sopra a un'altra finestra. A 0 PF la concentrazione finisce da sola. */
let daTirare = null;
const poiConcentrazione = appenaLibero({ libero: () => !occupata() });
function controllaConcentrazione(n) {
  if (!S || !S.conc || n <= 0) return;
  if (S.hp === 0) { const era = S.conc; S.conc = ""; change(); return toast(`A 0 PF: concentrazione su ${era} persa`, 5000); }
  const k = cur, questo = daTirare = {}, vale = () => daTirare === questo && cur === k && !!S && !!S.conc;
  setTimeout(() => poiConcentrazione(() => lasciando(() => apriConcentrazione(ctx, n, { vale })), vale), 750);
}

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
export function riposa(quale, dadi) { const era = clone(S), r = dadi && quale === "breve" ? riposoConDadi(C, S, dadi) : riposo(C, S, quale); Object.assign(S, r.campi); change(); ctx.ricorda(r.testo, era); }

/* ---------- passaggio di livello ----------
   L'annuncio, le scelte e la carta finale sono una finestra sola (salita.js), i conti stanno in regole/salita.js: qui c'è quando si apre e dove
   si va dopo. */
function openLevel(primo) {
  apriLivello(ctx, { primo: primo === true, ancora: () => !perMaster && S.level < viaFino(opzioni().salite, cur, C.finoAl),
    allaMagia: (classe, parte) => { vaiA("magia"); apriIncantesimi(ctx, classe, parte); } });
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
function annullaLivello(u) {
  const b = S.history[S.history.length - 1]; if (!b) return;
  if (u.dataset.armed) { delete u.dataset.armed; u.textContent = "Annulla l'ultimo livello"; undoLevel(); }
  else { u.dataset.armed = "1"; u.textContent = invito(`Tocca di nuovo per tornare al ${b.level}`); setTimeout(() => { delete u.dataset.armed; u.textContent = "Annulla l'ultimo livello"; }, 4000); }
}

/* ---------- da parte: un oggetto perso, rubato o prestato, che può tornare ---------- */
/* che cosa è cambiato nei numeri rispetto a com'era la scheda, come frase a sé («CA da 21 a 12.») */
const cambiato = era => { const v = inBreve(confronta(C, era, S)); return v ? ` ${v}.` : ""; };
function metti(quale) {
  const arma = quale.arma && S.weapons.find(w => w.id === quale.arma), t = arma ? arma.n : S.inv[quale.i], pezzo = difesaDi(S, t), era = clone(S), r = mettiDaParte(S, quale, Date.now());
  Object.assign(S, conMassimo(era, { ...S, ...r.campi })); change();
  ctx.ricorda(`${r.nome}: da parte.${cambiato(era)} ${pezzo && !Array.isArray(S.indossati) ? "La CA è scritta a mano: si cambia dallo scudo." : "Quando torna, «Riprendi» è in fondo all'inventario."}`, era);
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
  ctx.conAnnulla(conCondizione(S, c), `Tolta: ${c}`);
}
/** Dalla ricerca: mette una condizione (e chiede per quanto dura, nella colonna di destra) o toglie quella che c'è. */
export function segnaCondizione(c) {
  if (S.conds.includes(c)) return togliCondizione(c);
  lasciando(() => { const N = conCondizione(S, c); ctx.conAnnulla(N, dettoConcentrazione(S, N, c) || `Segnata: ${c}`); apriDallaScheda("cond"); });
}

/* ---------- tocchi sulla scheda ---------- */
const SULLA_PAGINA = { disegna() {} };   // la pagina si ridisegna da sola quando la scheda cambia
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
    const liv = +la.dataset.liv, tutti = slotDi(C, S, D()), slot = tutti.find(x => x.liv >= liv && x.restano > 0);
    if (!slot) { toast(tutti.some(x => x.liv >= liv) ? "Slot finiti per questo livello: tornano col riposo lungo" : `Non hai ancora slot di ${liv}° livello`, 4000); return; }
    const era = clone(S), conc = la.hasAttribute("data-conc-l"), prima = S.conc;
    S[slot.k] = (S[slot.k] || 0) + 1;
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
  const gr = e.target.closest("[data-gruppo]");
  if (gr) { apriGruppo(gr.dataset.gruppo); return disegna(); }
  const fa = e.target.closest("[data-fa]");
  if (fa) return ({ sali: () => openLevel(), primo: () => openLevel(true), scelte: primaScelta, annullaLiv: () => annullaLivello(fa), rivive: () => ctx.applicaPf("cura", 1), addio: () => apriAddio(cur) }[fa.dataset.fa] || (() => {}))();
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
  /* gli interruttori dell'inventario: addosso, e pronta. Di un'arma che l'app non conosce si scrivono prima i numeri */
  const ad = e.target.closest("[data-addosso]");
  if (ad) return indossa(ctx, SULLA_PAGINA, +ad.dataset.addosso);
  const pr = e.target.closest("[data-pronta]");
  if (pr) { const t = pr.dataset.pronta; if (!impugna(ctx, SULLA_PAGINA, t)) apriArma(ctx, null, { daOggetto: t, nome: nomeOggetto(t) }); return; }
  const ri = e.target.closest("[data-riprendi]");
  if (ri) { riprendiOggetto(ri.dataset.riprendi); return; }
  const sco = e.target.closest("[data-scorda]");
  if (sco) { if (dueTocchi(sco)) { S.daParte = scorda(S, sco.dataset.scorda); change(); } return; }
});
/* col dito il menu risponde appena lo si tocca, non quando il dito si alza: è quel decimo di secondo che fa sembrare lenta un'app.
   Il clic che arriva subito dopo è dello stesso tocco, e non conta */
let giaToccata = null;
$("vistaScheda").addEventListener("pointerdown", e => {
  giaToccata = null; if (e.pointerType !== "touch" || !e.isPrimary) return;
  const vai = e.target.closest("#barra [data-vai]:not(.spenta)"); if (!vai) return;
  giaToccata = vai; vaiDalMenu(vai.dataset.vai); muoviVoce(vai.dataset.vai);
});
["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => { if (giaToccata) setTimeout(() => { giaToccata = null; }, 350); }));
/* la cornice: il menu, l'altro personaggio, chi sei, i punti ferita. Vale anche per il master senza schede */
$("vistaScheda").addEventListener("click", e => {
  const vai = e.target.closest("[data-vai]");
  if (vai && vai === giaToccata) return void (giaToccata = null);
  if (vai) return vai.classList.contains("spenta") ? toast(`${C.name} non lancia incantesimi. Uno dato da un oggetto si mette da «Aggiungi», nella Scheda`, 4500) : (vaiDalMenu(vai.dataset.vai), muoviVoce(vai.dataset.vai));
  const pg = e.target.closest("#app [data-passa]"); if (pg) return passaA(pg.dataset.passa);
  if (e.target.closest("[data-conto]")) return apriChiSei();
  if (e.target.closest("[data-chiudi-pannello]")) return lasciando(chiudiPannello);
  const vista = e.target.closest("[data-note]"); if (vista) { vistaNote = vista.dataset.note; return render(); }
  /* due versioni della stessa nota: si sceglie, e solo allora si salva */
  const tieni = e.target.closest("[data-nota-tieni]"); if (tieni && canWrite) { SINC[cur].scegli(tieni.dataset.notaTieni); change(); $("notes").focus(); }
});
$("vistaScheda").addEventListener("input", e => {
  if (!S) return; const el = e.target;
  if (el.id === "notes") { S.notes = el.value; SINC[cur].toccata(); change(); }
  else if (/^c_/.test(el.id) && COINS.some(([k]) => "c_" + k === el.id)) { S.coins[el.id.slice(2)] = Math.max(0, parseInt(el.value, 10) || 0); change(); }
});

/* ---------- la cornice e le pagine ---------- */
Object.assign(ctx, { applicaPf, riposa, chiGioca, togliCondizione, apri: che => apriDallaScheda(che), conto: () => apriChiSei() });
impostaGioco({ ctx, tenuto, livello: datiLivello, scrive: () => canWrite, altro: altroPg, haMagia, nota: () => SINC[cur] ? SINC[cur].nota : { come: "salvata", altra: null }, vistaNote: () => vistaNote });
/** È arrivata una voce del Diario: se si sta guardando la pagina Note, si ridisegna. */
export const ridisegnaNote = () => { if (S && sezione() === "note") render(); };
/* l'altro personaggio di chi gioca, se ne ha due in gioco */
function altroPg() { const k = !perMaster && ids.length > 1 && ids.find(x => x !== cur); return k ? { k, ...pfDi(k) } : null; }
avviaTelaio({ sezione, scrive: () => canWrite, master: () => perMaster, davanti, dati: datiPagina, altro: altroPg, haMagia, lotta: () => { const q = scontroAdesso(); return !!(q && q.round); },
  io: () => { const p = io() || {}; return { nome: p.persona || p.nome || "" }; },
  diretta: () => {
    if (perMaster && davanti()) return { vai: "tavolo", tinta: "dm", segno: stemma("dm"), titolo: "Torna al tavolo", sotto: suComputer() ? C.name : `Stai guardando ${C.name}` };
    const q = scontroAdesso(); return !q || sezione() === "scontro" ? null : { vai: "scontro", tinta: q.tinta, segno: q.segno, titolo: q.titolo, sotto: q.sotto };
  } });
