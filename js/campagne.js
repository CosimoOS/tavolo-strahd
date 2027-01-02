/* Le campagne sul telefono: quali ce ne sono (le carte di pubblico/…, si leggono anche senza PIN), quale si sta giocando,
   e la finestra per crearne una nuova. I conti stanno in js/regole/campagne.js.
   Le carte viste si tengono sul telefono: la prossima volta l'ingresso è giusto anche se l'archivio non risponde. */
import { CONFIG } from "./config.js";
import { nellaCampagna } from "./archivio.js";
import { GRUPPO_BASE, PERSONAGGI, cartaAttuale, gruppoAttuale, infoScheda } from "./personaggi/index.js";
import { CAMPAGNA_BASE, cartaCampagna, cartaDi, cartaValida, carteUguali, chiaveRicordo, conPersonaDi, nuovaCampagna, nuovoIdCampagna, stemmaSullaCarta, tessere } from "./regole/campagne.js";
import { eMaster, normalizzaGruppo, perArchivio } from "./regole/gruppo.js";
import { finestra } from "./passi.js";
import { avatar } from "./stemmi.js";
import { conChi } from "./disegno/ritratti.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const RICORDO = chiaveRicordo(CONFIG.modalita), SCELTA = RICORDO + "-scelta";
const leggiTelefono = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
const scriviTelefono = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

let arch = null, CARTE = {}, BASE = null, scelta = leggiTelefono(SCELTA) || "";
const ascoltatori = new Set();

/** All'avvio, una volta sola: le carte che il telefono ricorda, poi quelle vere appena arrivano (e a ogni cambiamento). */
export function avviaCampagne(archivio) {
  arch = archivio;
  BASE = cartaCampagna(normalizzaGruppo(null, GRUPPO_BASE), infoScheda);
  const ricordate = leggiTelefono(RICORDO) || {};
  CARTE = Object.fromEntries(Object.entries(ricordate).filter(([, c]) => cartaValida(c)));
  try {
    arch.ascoltaRaccolta("pubblico", lista => {
      const buone = lista.filter(x => cartaValida(x.dati));
      if (!buone.length) return;   // senza rete la raccolta arriva vuota: restano quelle che si conoscono
      CARTE = Object.fromEntries(buone.map(x => [x.id, x.dati])); scriviTelefono(RICORDO, CARTE);
      ascoltatori.forEach(f => f());
    }, () => {});
  } catch (_) {}
}
/** Tutte le carte conosciute. La prima campagna c'è sempre, anche prima che qualcuno ne abbia salvato la carta. */
export const carte = () => ({ [CAMPAGNA_BASE]: BASE, ...CARTE });
/** La campagna che questo telefono sta giocando ("" = non si è ancora scelto). */
export const campagnaRicordata = () => scelta;
export function ricordaCampagna(id) { scelta = id; scriviTelefono(SCELTA, id); }
/* l'ultimo eroe aperto su questo telefono, campagna per campagna: di chi è e come si chiama, le due cose che stanno già sulla carta pubblica */
const ULTIMI = RICORDO + "-ultimi";
export const ultimoRicordato = campagna => (leggiTelefono(ULTIMI) || {})[campagna];
export function ricordaUltimo(accesso, personaggio) {
  const tutti = leggiTelefono(ULTIMI) || {}, c = scelta || CAMPAGNA_BASE, ora = tutti[c];
  if (!ora || ora.accesso !== accesso || ora.personaggio !== personaggio) scriviTelefono(ULTIMI, { ...tutti, [c]: { accesso, personaggio } });
}
/** Chiama f a ogni cambio delle carte; restituisce la funzione per smettere. */
export const suCarte = f => { ascoltatori.add(f); return () => ascoltatori.delete(f); };

/** Lo stemma di un personaggio di un altro. Il telefono di un giocatore legge solo le schede sue: quello che gli altri hanno scelto lo trova sulla carta. */
export function stemmaAltrui(id, nome) {
  const P = PERSONAGGI[id], tutti = gruppoAttuale().personaggi, v = tutti[id]; if (!P) return "";
  // Sulla carta chi è in congedo non c'è: se ne ha più d'uno, quello rimasto non è per forza lui.
  const s = stemmaSullaCarta(CARTE[scelta || CAMPAGNA_BASE], v.di, nome || P.name, Object.values(tutti).filter(x => x.di === v.di).length === 1); return s ? conChi(s, id) : P.stemma;
}

/** La carta segue il gruppo: il telefono del master la tiene giusta tutta, quello di un giocatore solo la sua voce.
    Un salvataggio non riuscito non si ripete uguale: si riprova quando cambia qualcosa, o alla prossima apertura. */
let provata = "";
export async function aggiornaCarta(campagna, accesso) {
  const id = campagna || CAMPAGNA_BASE, salvata = CARTE[id], g = gruppoAttuale(), dm = eMaster(g, accesso);
  const nuova = dm ? cartaAttuale() : conPersonaDi(salvata, g, infoScheda, accesso);
  if (!nuova || (dm && carteUguali(nuova, salvata))) { provata = ""; return; }
  const testo = id + JSON.stringify(nuova); if (testo === provata) return;
  provata = testo;
  await (dm ? arch.scrivi(cartaDi(id), nuova) : arch.aggiorna(cartaDi(id), nuova));
}

/* ---------- una campagna nuova: chi la crea ne è il master ---------- */
let N = null;   // { f, accesso, chi: Set, salvo, dopo, avvisa }
const oggi = () => { const d = new Date(), due = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`; };
export function apriNuovaCampagna({ accesso, avvisa, dopo }) {
  const persone = tessere(cartaAttuale()).filter(t => t.accesso !== accesso);
  N = { accesso, avvisa, dopo, persone, chi: new Set(), salvo: false };
  N.f = finestra({ chiave: "gruppo", titolo: "Nuova campagna", onClick: clic, onChiudi: () => { N = null; }, modificata: () => !!N && !N.salvo && !!($("ncNome") && $("ncNome").value.trim()) });
  N.f.mostra(`<p class="domanda">Una nuova avventura</p><p class="aiuto">Il master sei tu. Schede, scontri e bestiario sono separati da quelli della campagna di adesso, che resta com'è.</p>
    <label class="campo-m"><span class="lbl">Nome</span><input id="ncNome" type="text" maxlength="60" autocomplete="off" autocapitalize="sentences"></label>
    <label class="campo-m"><span class="lbl">Si inizia il</span><input id="ncInizio" type="date" required aria-required="false" value="${oggi()}"></label>
    ${persone.length ? `<p class="lbl-sez">Chi gioca</p><div class="nc-chi">${persone.map(t => `<button type="button" data-nc-chi="${esc(t.accesso)}" aria-pressed="false">${avatar(t.stemma, { classe: "av" })}<span>${esc(t.titolo)}</span></button>`).join("")}</div>
    <p class="hint">Entrano con lo stesso PIN di adesso. Chi non c'è lo aggiungi dopo, dalla pagina Campagna.</p>` : ""}
    <p class="gr-msg" id="ncMsg" role="alert"></p>
    <div class="fondo"><button class="btn up" type="button" data-nc-crea>Crea la campagna</button></div>`);
  $("ncNome").focus();
}
async function clic(e) {
  const b = e.target.closest("button"); if (!N || !b || N.salvo) return;
  if (b.dataset.ncChi) { const a = b.dataset.ncChi; N.chi.has(a) ? N.chi.delete(a) : N.chi.add(a); b.setAttribute("aria-pressed", String(N.chi.has(a))); return; }
  if (!b.hasAttribute("data-nc-crea")) return;
  const nome = $("ncNome").value.trim(), msg = t => { $("ncMsg").textContent = t; };
  if (!nome) { msg("Scrivi il nome della campagna."); $("ncNome").focus(); return; }
  const n = N; n.salvo = true; b.disabled = true; b.textContent = "La creo…";
  try {
    const id = nuovoIdCampagna(nome, Object.keys(carte()));
    const g = nuovaCampagna({ nome, inizio: $("ncInizio").value, master: n.accesso, giocatori: [...n.chi], nomi: gruppoAttuale().nomi });
    /* prima il gruppo, poi la carta: le regole del database lasciano scrivere la carta solo al master di quel gruppo */
    await nellaCampagna(arch, id).scrivi("campagna/gruppo", perArchivio(g));
    const carta = cartaCampagna(g, () => null);
    await arch.scrivi(cartaDi(id), carta);
    CARTE = { ...CARTE, [id]: carta };
    n.f.chiudi(); n.dopo(id);
  } catch (err) {
    if (N !== n) return;
    n.salvo = false; b.disabled = false; b.textContent = "Crea la campagna";
    msg(err && err.solaLettura ? "Non puoi creare campagne con questo accesso." : "Non creata: controlla la connessione.");
  }
}
