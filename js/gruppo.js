/* Cambiare il gruppo dall'app: il salvataggio e le finestre che servono sia al giocatore sia al master
   (come ti chiami, congedare un personaggio, richiamarlo). I conti stanno in js/regole/gruppo.js.
   Si salvano solo i campi cambiati (campagna/gruppo): se due telefoni toccano cose diverse nello stesso momento, valgono tutte e due.
   Un giocatore può cambiare solo il suo nome e i personaggi suoi: lo controllano anche le regole del database. */
import { PERSONAGGI, gruppoAttuale, gruppoSalvato, suGruppo } from "./personaggi/index.js";
import { congeda, conPersona, conRitratto, differenza, eMaster, motivoCopia, perArchivio, persona, puoCambiare, richiama, STORICO_GRUPPO } from "./regole/gruppo.js";
import { senzaRitratti } from "./regole/ritratti.js";
import { versione } from "./copie.js";
import { finestra } from "./passi.js";
import { testaStemma } from "./disegno/pezzi.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
export const PERCORSO_GRUPPO = "campagna/gruppo";

let D = { archivio: null, avvisa: () => {}, conAnnulla: () => {}, accesso: "" };
export function avviaGruppo({ archivio, avvisa, conAnnulla, accesso }) { D = { archivio, avvisa, conAnnulla, accesso }; }
const sonoMaster = () => eMaster(gruppoAttuale(), D.accesso);

/** Salva il gruppo nuovo g. Prima, quello di adesso finisce nello storico (solo dal telefono del master, che lo può rimettere):
    un personaggio eliminato per sbaglio si riprende da «Copie di sicurezza», come una scheda. Restituisce vero se è salvato. */
export async function salvaGruppo(g, fatto) {
  const prima = gruppoAttuale(), campi = differenza(prima, g);
  if (!Object.keys(campi).length) return true;
  /* la prima volta dopo l'aggiornamento il gruppo non è ancora nell'archivio, e può metterlo solo il master */
  if (!sonoMaster() && !gruppoSalvato()) { D.avvisa("Prima deve entrare il master, una volta sola: poi riprova", 6000); return false; }
  try {
    const testo = x => JSON.stringify(senzaRitratti(x));   // le copie non tengono i ritratti: se è cambiato solo quello, sarebbe la stessa di prima
    if (sonoMaster() && testo(prima) !== testo(g)) await versione(STORICO_GRUPPO, perArchivio(prima), motivoCopia(fatto), true);
    try { await D.archivio.aggiorna(PERCORSO_GRUPPO, campi); }
    catch (e) {
      /* il gruppo non è ancora nell'archivio (la prima volta dopo l'aggiornamento): solo il master può metterlo intero */
      if (!sonoMaster() || (e && e.solaLettura)) throw e;
      await D.archivio.scrivi(PERCORSO_GRUPPO, perArchivio(g));
    }
    if (fatto) D.avvisa(fatto);
    return true;
  } catch (e) { D.avvisa(e && e.solaLettura ? "Non puoi cambiare questa cosa: chiedi al master" : "Non salvato: controlla la connessione", 5000); return false; }
}

/* «congedato» o «congedata»: come il personaggio vuole essere chiamato nei messaggi */
export const oa = k => PERSONAGGI[k] && PERSONAGGI[k].femminile ? "a" : "o";
export const lo = k => PERSONAGGI[k] && PERSONAGGI[k].femminile ? "la" : "lo";
const nomePg = k => PERSONAGGI[k] ? PERSONAGGI[k].name : k;
/** "rapita · dal 28 dicembre": perché un personaggio adesso non gioca. */
export function motivoCongedo(k) {
  const c = (gruppoAttuale().personaggi[k] || {}).congedo; if (!c) return "";
  const dal = c.dal ? `dal ${new Date(c.dal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "";
  return [c.motivo, dal].filter(Boolean).join(" · ") || "adesso non gioca";
}
export const puoCongedare = k => puoCambiare(gruppoAttuale(), D.accesso, k);

/* ---------- le finestre ---------- */
let W = null;   // la finestra aperta: { tipo, k, motivo, f }
const apri = (tipo, titolo, altro) => { W = { tipo, ...altro, f: finestra({ chiave: "gruppo", titolo, onClick: clic, onChiudi: () => { W = null; } }) }; };
const chiudi = () => { if (W) W.f.chiudi(); };

/** Il ritratto di un personaggio ("" lo toglie): lo vede tutto il gruppo al posto dello stemma. Con «Annulla». Vero se è salvato. */
export async function salvaRitratto(k, testo) {
  const era = (gruppoAttuale().personaggi[k] || {}).ritratto || "", si = await salvaGruppo(conRitratto(gruppoAttuale(), k, testo));
  if (si) D.conAnnulla(`${testo ? "Ritratto nuovo" : "Tolto il ritratto"}: ${nomePg(k)}`, () => { salvaGruppo(conRitratto(gruppoAttuale(), k, era)); });
  return si;
}
/** «Come ti chiami?»: il nome della persona che gioca, non del personaggio. */
export function apriPersona() {
  apri("persona", "Il tuo nome");
  W.f.mostra(`<p class="domanda">Come ti chiami?</p><p class="aiuto">Il tuo nome, non quello del personaggio: si legge all'ingresso, sul Tavolo del master e sulle tue schede.</p>
    <label class="campo-m"><span class="lbl">Nome</span><input id="gpNome" type="text" maxlength="30" autocomplete="given-name" autocapitalize="words" spellcheck="false" value="${esc(persona(gruppoAttuale(), D.accesso))}"></label>
    <p class="hint">Basta il nome di battesimo, o un soprannome: all'ingresso lo vede chiunque abbia il link.</p>
    <div class="fondo"><button class="btn up" type="button" data-gp-ok>Salva</button></div>`);
  $("gpNome").focus();
}

const MOTIVI = k => [["rapit" + oa(k), "Rapit" + oa(k)], ["in viaggio", "In viaggio"], ["mort" + oa(k), "Mort" + oa(k)], ["", "Altro"]];
/** «Dire addio»: tre fallimenti contro la morte. Un passo solo: o torna in vita (rivive, se chi guarda può segnarlo), o esce dal gioco tra i caduti. */
export function apriAddio(k, rivive) {
  const C = PERSONAGGI[k]; if (!C || !puoCongedare(k)) return;
  apri("congedo", "La morte", { k, motivo: "mort" + oa(k), scritto: "", rivive });
  W.f.mostra(`${testaStemma(C.stemma, `Dire addio a ${C.name}?`, { argento: sonoMaster() })}
    <p class="aiuto">La sua scheda resta salvata tra i caduti, con la storia e gli oggetti: si può sempre riaprire, se un giorno torna. Poi chi ${lo(k)} giocava può creare un personaggio nuovo, al livello del gruppo.</p>
    <div class="fondo${rivive ? " colonna" : ""}"><button class="btn" type="button" ${rivive ? "data-gp-rivive" : "data-gp-no"}>${rivive ? `È tornat${oa(k)} in vita, con 1 PF` : "Annulla"}</button><button class="btn up" type="button" data-gp-congeda>Dire addio</button></div>`);
}
/** «Congeda»: un personaggio che adesso non gioca. Il perché è facoltativo, e si può scrivere a parole proprie. */
export function apriCongedo(k) {
  if (!puoCongedare(k)) return;
  apri("congedo", "Congeda", { k, motivo: null, scritto: "" });
  disegnaCongedo();
}
function disegnaCongedo(nuovoPasso = true) {
  const { k, motivo } = W, C = PERSONAGGI[k]; if (!C) return chiudi();
  W.f.mostra(`${testaStemma(C.stemma, `Congedare ${C.name}?`, { argento: sonoMaster() })}
    <p class="aiuto">Finché è congedat${oa(k)} non compare tra le schede, sul Tavolo e nell'iniziativa. La sua scheda resta salvata com'è: ${lo(k)} richiami quando vuoi.</p>
    <p class="lbl-sez">Perché adesso non gioca</p>
    <div class="seg">${MOTIVI(k).map(([v, t]) => `<button type="button" data-gp-motivo="${esc(v)}" aria-pressed="${motivo === v}">${t}</button>`).join("")}</div>
    ${motivo === "" ? `<label class="campo-m"><span class="lbl">Cos'è successo</span><input id="gpAltro" type="text" maxlength="40" autocomplete="off" value="${esc(W.scritto)}"></label>` : ""}
    <div class="fondo"><button class="btn" type="button" data-gp-no>Annulla</button><button class="btn up" type="button" data-gp-congeda>Congeda</button></div>`, { nuovoPasso });
}
/** Rimette in gioco un personaggio congedato. */
export const richiamaPg = k => salvaGruppo(richiama(gruppoAttuale(), k), `${nomePg(k)} torna in gioco`);

async function clic(e) {
  const b = e.target.closest("button"); if (!W || !b || b.disabled) return;
  const ha = a => b.hasAttribute(a);
  if (ha("data-gp-no")) return chiudi();
  if (W.tipo === "persona" && ha("data-gp-ok")) {
    const n = $("gpNome").value;
    if (await salvaGruppo(conPersona(gruppoAttuale(), D.accesso, n), n.trim() ? `Piacere, ${n.trim()}` : "Nome tolto")) chiudi();
  } else if (W.tipo === "congedo") {
    if (ha("data-gp-rivive")) { const fai = W.rivive; chiudi(); return fai(); }
    if (ha("data-gp-motivo")) { W.motivo = b.dataset.gpMotivo; disegnaCongedo(false); if (W.motivo === "") $("gpAltro").focus(); }
    else if (ha("data-gp-congeda")) {
      const k = W.k, motivo = W.motivo === "" ? $("gpAltro").value : W.motivo || "";
      if (await salvaGruppo(congeda(gruppoAttuale(), k, { motivo, dal: Date.now() }), /^mort[oa]$/.test(motivo) ? `${nomePg(k)} è tra i caduti` : `${nomePg(k)}: congedat${oa(k)}`)) chiudi();
    }
  }
}
document.addEventListener("keydown", e => { if (e.key === "Enter" && W && (e.target.id === "gpNome" || e.target.id === "gpAltro")) { e.preventDefault(); const b = document.querySelector("#passi [data-gp-ok],#passi [data-gp-congeda]"); if (b) b.click(); } });
/* il personaggio che si stava congedando non c'è più (l'ha tolto il master): la finestra si chiude */
suGruppo(g => { if (W && W.tipo === "congedo" && !g.personaggi[W.k]) chiudi(); });
