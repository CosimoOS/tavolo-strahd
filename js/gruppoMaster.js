/* La sezione «Gruppo» della pagina Campagna, solo per il master: la campagna (nome, quando è iniziata, se è finita),
   i personaggi (chi li gioca, congedarli, crearne di nuovi) e le persone (come si chiamano, il nome con cui entrano).
   Persona e personaggio sono due cose diverse: di qua «Ugo», di là «Rex». I conti stanno in js/regole/gruppo.js,
   il salvataggio e la finestra del congedo in js/gruppo.js; qui ci sono le righe e le finestre del master. */
import { gruppoAttuale, nomeDi, suGruppo, PERSONAGGI } from "./personaggi/index.js";
import { conNome, conInizio, conChiusa, conGiocatore, senzaGiocatore, assegna, senzaPersonaggio, elencoNomi, persona, persone, pulisciAccesso, schedeDi } from "./regole/gruppo.js";
import { dataEstesa } from "./regole/campagne.js";
import { apriCongedo, apriPersona, lo, motivoCongedo, oa, richiamaPg, salvaGruppo } from "./gruppo.js";
import { finestra } from "./passi.js";
import { invito, suComputer } from "./schermo.js";
import { avatar } from "./stemmi.js";
import { icona } from "./icone.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const FRECCIA = icona("destra", "freccia");

let D = { archivio: null, avvisa: () => {}, apriScheda: () => {}, nuovoPersonaggio: () => {}, riepilogo: () => null, accessi: () => [], dominio: "example.com", pinProva: "" };
let W = null;   // la finestra aperta: { tipo, k, f, … }
export function avviaGruppoMaster(d) { D = { ...D, ...d }; }

const nomePg = k => PERSONAGGI[k] ? PERSONAGGI[k].name : k;
const classePg = k => { const r = D.riepilogo(k), C = PERSONAGGI[k]; return r ? (/\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`) : C ? C.classe : ""; };
function sottoPg(g, k) {
  const di = g.personaggi[k].di;
  return [classePg(k), di ? (persona(g, di) ? `giocat${oa(k)} da ${persona(g, di)}` : "manca il nome di chi gioca") : "senza giocatore"].filter(Boolean).join(" · ");
}
const locale = () => D.archivio && D.archivio.modalita === "locale";
const notaAccesso = id => locale() ? `In prova chi aggiungi qui entra con il PIN ${D.pinProva}.`
  : `Perché possa entrare va creato anche il suo accesso in Firebase: ${id || "nome"}@${D.dominio}, con un PIN di sei cifre. Lo fa chi gestisce l'app.`;

/* ---------- la sezione nella pagina Campagna ---------- */
const riga = (attr, testa, titolo, sotto) => `<button class="riga" ${attr} type="button">${testa}<span class="riga-t"><b>${esc(titolo)}</b><small>${esc(sotto)}</small></span>${FRECCIA}</button>`;
export function htmlGruppo() {
  const g = gruppoAttuale(), ids = Object.keys(g.personaggi).filter(k => PERSONAGGI[k]);
  const inGioco = ids.filter(k => !g.personaggi[k].congedo), via = ids.filter(k => g.personaggi[k].congedo);
  const gioca = a => { const v = schedeDi(g, a).filter(k => PERSONAGGI[k]).map(nomePg); return v.length ? `gioca ${elencoNomi(v)}` : "nessun personaggio in gioco"; };
  return `<section class="al-sez gr"><h2>Gruppo</h2>
    <div class="gr-righe">${riga(`data-gr="campagna"`, "", g.nome, [g.chiusa ? "conclusa" : "", g.inizio ? `iniziata il ${dataEstesa(g.inizio)}` : "scrivi quando è iniziata"].filter(Boolean).join(" · "))}
      ${riga(`data-gr="persona"`, "", persona(g, g.master) || "Il tuo nome", persona(g, g.master) ? "Master: sei tu" : "Scrivilo: i giocatori lo leggono all'ingresso")}</div>
    <p class="lbl-sez">Personaggi</p>
    ${inGioco.length ? `<div class="gr-righe">${inGioco.map(k => riga(`data-gr="pg" data-k="${esc(k)}"`, avatar(PERSONAGGI[k].stemma, { classe: "av" }), nomePg(k), sottoPg(g, k))).join("")}</div>` : `<p class="hint">Nessun personaggio in gioco. Li crei tu, oppure ognuno crea il suo dal proprio telefono.</p>`}
    <div class="al-azioni"><button class="btn up" data-gr="nuovo-pg" type="button">Nuovo personaggio</button></div>
    ${via.length ? `<p class="lbl-sez">Congedati</p>
      <div class="gr-righe">${via.map(k => riga(`data-gr="pg" data-k="${esc(k)}"`, avatar(PERSONAGGI[k].stemma, { classe: "av" }), nomePg(k), motivoCongedo(k))).join("")}</div>` : ""}
    <p class="lbl-sez">Giocatori</p>
    <div class="gr-righe">${g.giocatori.map(x => riga(`data-gr="giocatore" data-k="${esc(x.id)}"`, "", nomeDi(x.id), `${persona(g, x.id) ? gioca(x.id) : "scrivi come si chiama"} · entra come «${x.id}»`)).join("")}</div>
    ${g.giocatori.length ? "" : `<p class="hint">Ancora nessun giocatore: aggiungi chi gioca, poi ognuno crea il suo personaggio (o lo crei tu).</p>`}
    <div class="al-azioni"><button class="btn" data-gr="nuovo-giocatore" type="button">Aggiungi un giocatore</button></div>
    <p class="hint">All'ingresso ognuno tocca il suo nome e scrive il suo PIN. ${esc(notaAccesso(""))}</p>
  </section>`;
}
/** Le stesse cose per le tabelle del computer (js/pc/campagna.js). registro: gli ultimi accessi, null finché non arrivano. */
export function datiGruppo(registro) {
  const g = gruppoAttuale(), ids = Object.keys(g.personaggi).filter(k => PERSONAGGI[k]);
  const pg = k => { const di = g.personaggi[k].di; return { k, nome: nomePg(k), stemma: PERSONAGGI[k].stemma, classe: classePg(k), motivo: motivoCongedo(k), giocatore: di ? persona(g, di) : "", senzaNome: !!di && !persona(g, di) }; };
  return { g, inGioco: ids.filter(k => !g.personaggi[k].congedo).map(pg), via: ids.filter(k => g.personaggi[k].congedo).map(pg),
    persone: persone(g, k => PERSONAGGI[k] ? PERSONAGGI[k].name : "", registro), nota: notaAccesso("") };
}
/** Un tocco nella sezione Gruppo; vero se era per lei. */
export function clicGruppo(e) {
  const b = e.target.closest("#vistaAltro [data-gr]"); if (!b) return false;
  const az = b.dataset.gr, k = b.dataset.k;
  if (az === "campagna") apriCampagna();
  else if (az === "persona") apriPersona();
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

function apriCampagna() {
  const g = gruppoAttuale();
  apri("campagna", "Campagna");
  W.f.mostra(`<label class="campo-m"><span class="lbl">Nome</span><input id="grNome" type="text" maxlength="60" autocomplete="off" value="${esc(g.nome)}"></label>
    <label class="campo-m"><span class="lbl">Iniziata il</span><input id="grInizio" type="date" value="${esc(g.inizio || "")}"></label>
    <p class="hint">Si leggono all'ingresso, insieme ai nomi di chi gioca.</p>
    <p class="gr-msg" id="grMsg" role="alert"></p>
    <div class="fondo colonna"><button class="btn up" type="button" data-gr-ok>Salva</button>
      <button class="btn link" type="button" data-gr-chiusa>${g.chiusa ? "Riapri la campagna" : "Segna la campagna come conclusa"}</button></div>`);
}

export function apriPg(k) {
  const g = gruppoAttuale(); if (!g.personaggi[k] || !PERSONAGGI[k]) return;
  apri("pg", "Personaggio", { k, di: g.personaggi[k].di });
  disegnaPg();
}
function disegnaPg(nuovoPasso = true) {
  const g = gruppoAttuale(), v = g.personaggi[W.k], C = PERSONAGGI[W.k];
  if (!v || !C) return chiudi();
  const testa = `<div class="gr-chi">${avatar(C.stemma, { classe: "av" })}<div><p class="domanda">${esc(C.name)}</p><p class="aiuto">${esc(sottoPg(g, W.k))}</p></div></div>`;
  const k = W.k, elimina = v.P ? `<button class="btn link rosso" type="button" data-gr-elimina>${W.armato ? invito(`Tocca di nuovo per eliminar${lo(k)}`) : "Elimina"}</button>` : "";
  W.f.mostra(v.congedo
    ? `${testa}<p class="hint">Congedat${oa(k)}${v.congedo.motivo || !v.congedo.dal ? ":" : ""} ${esc(motivoCongedo(k))}. Non compare sul Tavolo, tra le schede di chi ${lo(k)} gioca e nell'iniziativa. La sua scheda resta salvata com'era.</p>
      <div class="fondo colonna"><button class="btn up" type="button" data-gr-richiama>Richiama in gioco</button>${elimina}</div>`
    : `${testa}<p class="lbl-sez">Chi ${lo(k)} gioca</p>
      <div class="seg">${[["", "Nessuno"], ...g.giocatori.map(x => [x.id, nomeDi(x.id)])].map(([id, n]) => `<button type="button" data-gr-di="${esc(id)}" aria-pressed="${W.di === id}">${esc(n)}</button>`).join("")}</div>
      <p class="hint">Chi ${lo(k)} gioca vede e cambia la sua scheda. Con «Nessuno» ${lo(k)} apri solo tu, dal Tavolo.</p>
      <div class="fondo colonna"><button class="btn up" type="button" data-gr-apri>Apri la scheda</button>
        <button class="btn link" type="button" data-gr-congeda>Congeda</button>${elimina}</div>`, { nuovoPasso });
}

/* il gruppo cambia mentre la finestra di un personaggio è aperta (il salvataggio appena fatto, o un altro telefono):
   la finestra mostra subito com'è adesso; se il personaggio non c'è più si chiude */
suGruppo(g => {
  if (!W || W.tipo !== "pg") return;
  if (!g.personaggi[W.k]) return chiudi();
  W.di = g.personaggi[W.k].di; disegnaPg(false);
});

function apriGiocatore(k) {
  const g = gruppoAttuale(); if (k && !g.giocatori.some(y => y.id === k)) return;
  apri("giocatore", k ? "Giocatore" : "Nuovo giocatore", { k, scritto: false });
  disegnaGiocatore(k ? persona(g, k) : "", "");
  if (!k) $("grNome").focus();
}
function disegnaGiocatore(nome, accesso, nuovoPasso = true) {
  const k = W.k, g = gruppoAttuale(), suoi = k ? schedeDi(g, k).filter(x => PERSONAGGI[x]).map(nomePg) : [];
  W.f.mostra(`<label class="campo-m"><span class="lbl">Come si chiama</span><input id="grNome" type="text" maxlength="30" autocomplete="off" autocapitalize="words" value="${esc(nome)}"></label>
    <p class="hint">Il nome della persona, non del personaggio. Basta quello di battesimo: all'ingresso lo vede chiunque abbia il link. Se vuole, se lo cambia dal suo telefono.</p>
    ${k ? `<p class="aiuto">Entra come «${esc(k)}». ${suoi.length ? `Gioca ${esc(elencoNomi(suoi))}.` : "Non ha personaggi in gioco."}</p>`
      : `<label class="campo-m"><span class="lbl">Nome d'accesso</span><input id="grAccesso" type="text" maxlength="24" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(accesso)}"></label>
        <p class="hint">Serve all'app per riconoscere la persona: lettere minuscole, numeri e trattini. Dopo non si cambia.</p>`}
    ${k && suComputer() ? htmlEntrate(D.accessi(k)) : ""}
    <p class="hint" id="grNota">${esc(notaAccesso(k || accesso))}</p>
    <p class="gr-msg" id="grMsg" role="alert"></p>
    <div class="fondo colonna"><button class="btn up" type="button" data-gr-ok>${k ? "Salva" : "Aggiungi al gruppo"}</button>
      ${k ? `<button class="btn link rosso" type="button" data-gr-togli>${W.armato ? invito("Tocca di nuovo per confermare") : "Togli dal gruppo"}</button>` : ""}</div>`, { nuovoPasso });
}
/* sul computer la tabella dei giocatori mostra solo l'ultimo accesso: gli altri stanno qui (sul telefono sono in fondo alla pagina) */
const htmlEntrate = v => v.length ? `<p class="lbl-sez">Ultimi accessi</p><ul class="cp-entrate">${v.map(x => `<li><b>${esc(new Date(x.t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</b>${esc(x.da)}</li>`).join("")}</ul>` : "";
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
  const g = gruppoAttuale(), ha = a => b.hasAttribute(a), msg = t => { $("grMsg").textContent = t; };
  if (W.tipo === "campagna") {
    if (ha("data-gr-ok")) {
      const n = $("grNome").value.trim(); if (!n) { msg("Il nome non può restare vuoto."); $("grNome").focus(); return; }
      if (await salvaGruppo(conInizio(conNome(g, n), $("grInizio").value), "Campagna salvata")) chiudi();
    } else if (ha("data-gr-chiusa")) {
      if (await salvaGruppo(conChiusa(g, !g.chiusa), g.chiusa ? "Campagna riaperta" : "Campagna conclusa: resta tutta salvata, e la riapri quando vuoi")) chiudi();
    }
  } else if (W.tipo === "pg") {
    const k = W.k, nome = nomePg(k), mia = W;
    if (b.dataset.grDi != null) {
      const di = b.dataset.grDi, prima = g.personaggi[k].di; if (di === W.di) return;
      W.di = di; disegnaPg(false);   // si vede subito; se il salvataggio non riesce torna com'era
      if (!(await salvaGruppo(assegna(g, k, di), di ? `${nome}: giocat${oa(k)} da ${persona(g, di) || di}` : `${nome}: senza giocatore`)) && W === mia) { W.di = prima; disegnaPg(false); }
    } else if (ha("data-gr-apri")) { chiudi(); D.apriScheda(k); }
    else if (ha("data-gr-congeda")) { chiudi(); apriCongedo(k); }
    else if (ha("data-gr-richiama")) { if (await richiamaPg(k)) chiudi(); }
    else if (ha("data-gr-elimina")) {
      if (!arma(() => disegnaPg(false))) return;
      if (await salvaGruppo(senzaPersonaggio(g, k), `${nome}: eliminat${oa(k)}`)) chiudi();
    }
  } else if (W.tipo === "giocatore") {
    const nome = $("grNome").value.trim();
    if (ha("data-gr-ok")) {
      if (W.k) { if (await salvaGruppo(conGiocatore(g, { id: W.k, nome }), "Nome salvato")) chiudi(); return; }
      const id = pulisciAccesso($("grAccesso").value);
      if (!nome && !id) { msg("Scrivi come si chiama."); $("grNome").focus(); return; }
      if (!id) { msg("Scrivi il nome d'accesso: lettere, numeri e trattini."); $("grAccesso").focus(); return; }
      if (id === g.master) { msg("Quel nome d'accesso è del master: scegline un altro."); return; }
      if (g.giocatori.some(x => x.id === id)) { msg(`«${id}» c'è già: scegli un altro nome d'accesso.`); return; }
      if (await salvaGruppo(conGiocatore(g, { id, nome }), `${nome || id} è nel gruppo`)) chiudi();
    } else if (ha("data-gr-togli")) {
      if (!arma(() => disegnaGiocatore($("grNome").value, "", false))) return;
      if (await salvaGruppo(senzaGiocatore(g, W.k), `${nomeDi(W.k)}: non è più nel gruppo`)) chiudi();
    }
  }
}
