/* La sezione «Gruppo» della pagina Campagna, solo per il master: il nome della campagna, i personaggi
   (chi li gioca, metterli via, crearne di nuovi) e i giocatori (il nome con cui entrano).
   I conti stanno in js/regole/gruppo.js; qui ci sono le righe, le finestre e il salvataggio (campagna/gruppo). */
import { gruppoAttuale, suGruppo, PERSONAGGI } from "./personaggi/index.js";
import { conNome, conGiocatore, senzaGiocatore, assegna, archivia, senzaPersonaggio, perArchivio, pulisciAccesso, STORICO_GRUPPO, motivoCopia } from "./regole/gruppo.js";
import { versione } from "./copie.js";
import { finestra } from "./passi.js";
import { avatar } from "./stemmi.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML; }
const FRECCIA = `<svg class="freccia" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
const PERCORSO = "campagna/gruppo";

let D = { archivio: null, avvisa: () => {}, apriScheda: () => {}, nuovoPersonaggio: () => {}, riepilogo: () => null, dominio: "example.com", pinProva: "" };
let W = null;   // la finestra aperta: { tipo, k, f, … }
export function avviaGruppo(d) { D = { ...D, ...d }; }

/** Salva il gruppo. Prima, il gruppo com'era finisce nello storico: un personaggio eliminato per sbaglio
    si riprende da «Copie di sicurezza», come una scheda. */
export async function salvaGruppo(g, fatto) {
  if (g === gruppoAttuale()) return true;   // niente da cambiare
  try {
    await versione(STORICO_GRUPPO, perArchivio(gruppoAttuale()), motivoCopia(fatto), true);
    await D.archivio.scrivi(PERCORSO, perArchivio(g));
    if (fatto) D.avvisa(fatto);
    return true;
  } catch (_) { D.avvisa("Non salvato: controlla la connessione", 5000); return false; }
}

const nomeGiocatore = (g, id) => (g.giocatori.find(x => x.id === id) || {}).nome || id;
const quanti = (g, id) => Object.values(g.personaggi).filter(v => v.di === id && !v.archiviato).length;
function sottoPg(g, k) {
  const r = D.riepilogo(k), C = PERSONAGGI[k], di = g.personaggi[k].di;
  const classe = r ? (/\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`) : C ? C.classe : "";
  return `${classe} · ${di ? `di ${nomeGiocatore(g, di)}` : "senza giocatore"}`;
}
const locale = () => D.archivio && D.archivio.modalita === "locale";
/* «lo gioca» o «la gioca», «messo via» o «messa via»: come il personaggio vuole essere chiamato nei messaggi */
const lo = k => PERSONAGGI[k] && PERSONAGGI[k].femminile ? "la" : "lo";
const oa = k => PERSONAGGI[k] && PERSONAGGI[k].femminile ? "a" : "o";
const notaAccesso = id => locale() ? `In prova i giocatori aggiunti qui entrano con il PIN ${D.pinProva}.`
  : `Perché possa entrare va creato anche il suo accesso in Firebase: ${id || "nome"}@${D.dominio}, con un PIN di sei cifre. Lo fa chi gestisce l'app.`;

/* ---------- la sezione nella pagina Campagna ---------- */
const riga = (attr, testa, titolo, sotto) => `<button class="riga" ${attr} type="button">${testa}<span class="riga-t"><b>${esc(titolo)}</b><small>${esc(sotto)}</small></span>${FRECCIA}</button>`;
export function htmlGruppo() {
  const g = gruppoAttuale(), ids = Object.keys(g.personaggi).filter(k => PERSONAGGI[k]);
  const inGioco = ids.filter(k => !g.personaggi[k].archiviato), via = ids.filter(k => g.personaggi[k].archiviato);
  return `<section class="al-sez gr"><h2>Gruppo</h2>
    <div class="gr-righe">${riga(`data-gr="nome"`, "", g.nome, "Il nome della campagna, come si legge all'ingresso")}</div>
    <p class="lbl-sez">Personaggi</p>
    <div class="gr-righe">${inGioco.map(k => riga(`data-gr="pg" data-k="${esc(k)}"`, avatar(PERSONAGGI[k].stemma, { classe: "av" }), PERSONAGGI[k].name, sottoPg(g, k))).join("")}</div>
    <div class="al-azioni"><button class="btn up" data-gr="nuovo-pg" type="button">Nuovo personaggio</button></div>
    ${via.length ? `<p class="hint">Messi via: tocca un nome per rimetterlo in gioco.</p>
      <div class="al-chips">${via.map(k => `<button class="chip" data-gr="pg" data-k="${esc(k)}" type="button">${esc(PERSONAGGI[k].name)}</button>`).join("")}</div>` : ""}
    <p class="lbl-sez">Giocatori</p>
    <div class="gr-righe">${g.giocatori.map(x => { const n = quanti(g, x.id);
      return riga(`data-gr="giocatore" data-k="${esc(x.id)}"`, "", x.nome, `entra come «${x.id}» · ${n === 0 ? "nessun personaggio" : n === 1 ? "1 personaggio" : `${n} personaggi`}`); }).join("")}</div>
    ${g.giocatori.length ? "" : `<p class="hint">Ancora nessun giocatore: aggiungine uno, poi dagli un personaggio.</p>`}
    <div class="al-azioni"><button class="btn" data-gr="nuovo-giocatore" type="button">Aggiungi un giocatore</button></div>
    <p class="hint">All'ingresso ognuno tocca il suo personaggio e scrive il suo PIN. ${esc(notaAccesso(""))}</p>
  </section>`;
}
/** Un tocco nella sezione Gruppo; vero se era per lei. */
export function clicGruppo(e) {
  const b = e.target.closest("#vistaAltro [data-gr]"); if (!b) return false;
  const az = b.dataset.gr, k = b.dataset.k;
  if (az === "nome") apriNome();
  else if (az === "pg") apriPg(k);
  else if (az === "giocatore") apriGiocatore(k);
  else if (az === "nuovo-giocatore") apriGiocatore(null);
  else if (az === "nuovo-pg") D.nuovoPersonaggio();
  return true;
}

/* ---------- le finestre ---------- */
const apri = (tipo, titolo, altro = {}) => { W = { tipo, armato: false, ...altro, f: finestra({ chiave: "gruppo", titolo, onClick: clic, onChiudi: () => { W = null; } }) }; return W; };
const chiudi = () => { if (W) W.f.chiudi(); };
/* i comandi che tolgono qualcosa vogliono due tocchi: il primo arma, il secondo (entro quattro secondi) fa */
function arma(ridisegna) {
  if (W.armato) return true;
  const mia = W; W.armato = true; ridisegna();
  setTimeout(() => { if (W === mia && W.armato) { W.armato = false; ridisegna(); } }, 4000);
  return false;
}

function apriNome() {
  apri("nome", "Campagna");
  W.f.mostra(`<p class="domanda">Come si chiama la campagna?</p><p class="aiuto">Si legge all'ingresso, sopra le tessere dei personaggi.</p>
    <label class="campo-m"><span class="lbl">Nome</span><input id="grNome" type="text" maxlength="60" autocomplete="off" value="${esc(gruppoAttuale().nome)}"></label>
    <div class="fondo"><button class="btn up" type="button" data-gr-ok>Salva</button></div>`);
}

function apriPg(k) {
  const g = gruppoAttuale(); if (!g.personaggi[k] || !PERSONAGGI[k]) return;
  apri("pg", "Personaggio", { k, di: g.personaggi[k].di });
  disegnaPg();
}
function disegnaPg(nuovoPasso = true) {
  const g = gruppoAttuale(), v = g.personaggi[W.k], C = PERSONAGGI[W.k];
  if (!v || !C) return chiudi();
  const testa = `<div class="gr-chi">${avatar(C.stemma, { classe: "av" })}<div><p class="domanda">${esc(C.name)}</p><p class="aiuto">${esc(sottoPg(g, W.k))}</p></div></div>`;
  const k = W.k, elimina = v.P ? `<button class="btn link rosso" type="button" data-gr-elimina>${W.armato ? `Tocca di nuovo per eliminar${lo(k)}` : "Elimina"}</button>` : "";
  W.f.mostra(v.archiviato
    ? `${testa}<p class="hint">È stat${oa(k)} mess${oa(k)} via: non compare all'ingresso né sul Tavolo. La sua scheda resta salvata com'era.</p>
      <div class="fondo colonna"><button class="btn up" type="button" data-gr-rimetti>Rimetti in gioco</button>${elimina}</div>`
    : `${testa}<p class="lbl-sez">Chi ${lo(k)} gioca</p>
      <div class="seg">${[["", "Nessuno"], ...g.giocatori.map(x => [x.id, x.nome])].map(([id, n]) => `<button type="button" data-gr-di="${esc(id)}" aria-pressed="${W.di === id}">${esc(n)}</button>`).join("")}</div>
      <p class="hint">Chi ${lo(k)} gioca ${lo(k)} trova all'ingresso e può cambiare la sua scheda. Con «Nessuno» ${lo(k)} apri solo tu, dal Tavolo.</p>
      <div class="fondo colonna"><button class="btn up" type="button" data-gr-apri>Apri la scheda</button>
        <button class="btn link" type="button" data-gr-via>Metti via</button>${elimina}</div>`, { nuovoPasso });
}

/* il gruppo cambia mentre la finestra di un personaggio è aperta (il salvataggio appena fatto, o un altro telefono):
   la finestra mostra subito com'è adesso; se il personaggio non c'è più si chiude */
suGruppo(g => {
  if (!W || W.tipo !== "pg") return;
  if (!g.personaggi[W.k]) return chiudi();
  W.di = g.personaggi[W.k].di; disegnaPg(false);
});

function apriGiocatore(k) {
  const g = gruppoAttuale(), x = k ? g.giocatori.find(y => y.id === k) : null; if (k && !x) return;
  apri("giocatore", k ? "Giocatore" : "Nuovo giocatore", { k, scritto: false });
  disegnaGiocatore(x ? x.nome : "", "");
  if (!k) $("grNome").focus();
}
function disegnaGiocatore(nome, accesso, nuovoPasso = true) {
  const k = W.k;
  W.f.mostra(`<label class="campo-m"><span class="lbl">Nome</span><input id="grNome" type="text" maxlength="30" autocomplete="off" value="${esc(nome)}"></label>
    ${k ? `<p class="aiuto">Entra come «${esc(k)}». Ha ${quanti(gruppoAttuale(), k) === 1 ? "1 personaggio" : `${quanti(gruppoAttuale(), k)} personaggi`}.</p>`
      : `<label class="campo-m"><span class="lbl">Nome d'accesso</span><input id="grAccesso" type="text" maxlength="24" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(accesso)}"></label>
        <p class="hint">Serve se non trova la sua tessera all'ingresso: lettere minuscole, numeri e trattini. Dopo non si cambia.</p>`}
    <p class="hint" id="grNota">${esc(notaAccesso(k || accesso))}</p>
    <p class="gr-msg" id="grMsg" role="alert"></p>
    <div class="fondo colonna"><button class="btn up" type="button" data-gr-ok>${k ? "Salva" : "Aggiungi al gruppo"}</button>
      ${k ? `<button class="btn link rosso" type="button" data-gr-togli>${W.armato ? "Tocca di nuovo per toglierlo" : "Togli dal gruppo"}</button>` : ""}</div>`, { nuovoPasso });
}
/* giocatore nuovo: il nome d'accesso si propone da solo dal nome, finché non lo si scrive a mano */
document.addEventListener("input", e => {
  if (!W || W.tipo !== "giocatore" || W.k) return;
  if (e.target.id === "grAccesso") W.scritto = true;
  else if (e.target.id === "grNome" && !W.scritto) $("grAccesso").value = pulisciAccesso(e.target.value);
  else return;
  $("grNota").textContent = notaAccesso(pulisciAccesso($("grAccesso").value));
  $("grMsg").textContent = "";
});

async function clic(e) {
  if (!W) return;
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const g = gruppoAttuale(), ha = a => b.hasAttribute(a);
  if (W.tipo === "nome") {
    if (!ha("data-gr-ok")) return;
    const n = $("grNome").value.trim();
    if (!n) { D.avvisa("Il nome non può restare vuoto"); $("grNome").focus(); return; }
    if (await salvaGruppo(conNome(g, n), "Nome della campagna salvato")) chiudi();
  } else if (W.tipo === "pg") {
    const k = W.k, nome = PERSONAGGI[k] ? PERSONAGGI[k].name : k, mia = W;
    if (b.dataset.grDi != null) {
      const di = b.dataset.grDi, prima = g.personaggi[k].di; if (di === W.di) return;
      W.di = di; disegnaPg(false);   // si vede subito; se il salvataggio non riesce torna com'era
      if (!(await salvaGruppo(assegna(g, k, di), di ? `${nome}: ${lo(k)} gioca ${nomeGiocatore(g, di)}` : `${nome}: senza giocatore`)) && W === mia) { W.di = prima; disegnaPg(false); }
    } else if (ha("data-gr-apri")) { chiudi(); D.apriScheda(k); }
    else if (ha("data-gr-via")) {
      const n = archivia(g, k, true);
      if (n === g) { D.avvisa("Almeno un personaggio deve restare in gioco", 4000); return; }
      if (await salvaGruppo(n, `${nome}: mess${oa(k)} via`)) chiudi();
    } else if (ha("data-gr-rimetti")) { if (await salvaGruppo(archivia(g, k, false), `${nome} torna in gioco`)) chiudi(); }
    else if (ha("data-gr-elimina")) {
      const n = senzaPersonaggio(g, k);
      if (n === g) { D.avvisa("Almeno un personaggio deve restare in gioco", 4000); return; }
      if (!arma(() => disegnaPg(false))) return;
      if (await salvaGruppo(n, `${nome}: eliminat${oa(k)}`)) chiudi();
    }
  } else if (W.tipo === "giocatore") {
    const msg = t => { $("grMsg").textContent = t; }, nome = $("grNome").value.trim();
    if (ha("data-gr-ok")) {
      if (!nome) { msg("Scrivi il nome del giocatore."); $("grNome").focus(); return; }
      if (W.k) { if (await salvaGruppo(conGiocatore(g, { id: W.k, nome }), "Giocatore salvato")) chiudi(); return; }
      const id = pulisciAccesso($("grAccesso").value);
      if (!id) { msg("Scrivi il nome d'accesso: lettere, numeri e trattini."); $("grAccesso").focus(); return; }
      if (id === g.master) { msg("Quel nome d'accesso è del master: scegline un altro."); return; }
      if (g.giocatori.some(x => x.id === id)) { msg(`«${id}» c'è già: scegli un altro nome d'accesso.`); return; }
      if (await salvaGruppo(conGiocatore(g, { id, nome }), `${nome} è nel gruppo`)) chiudi();
    } else if (ha("data-gr-togli")) {
      if (!arma(() => disegnaGiocatore($("grNome").value, "", false))) return;
      if (await salvaGruppo(senzaGiocatore(g, W.k), `${nomeGiocatore(g, W.k)} non è più nel gruppo`)) chiudi();
    }
  }
}
