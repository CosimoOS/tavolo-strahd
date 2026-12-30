/* Le scelte fatte salendo di livello: rivedere, correggere, togliere e aggiungere ciò che si è scelto (sottoclasse, stile, maestrie, talenti…),
   e la carta che si gira quando il livello è fatto. I conti stanno in regole/percorso.js, regole/aumenti.js e regole/scelte.js.

   ctx: la scheda aperta { C: le regole del personaggio, S: il suo stato, X: i suoi numeri, salva(statoNuovo, motivo),
        conAnnulla(statoNuovo, testo, motivo): scrive e lascia «Annulla» per qualche secondo } */
import { finestra, vibra } from "./passi.js";
import { invito, tieniPosto } from "./schermo.js";
import { icona } from "./icone.js";
import { asiHtml, asiScritto, asiTocco, talentoInVista } from "./aumento.js";
import { calcola } from "./regole/base.js";
import { aElenco, completa, quanteDi, tocca, piuAvanti } from "./regole/scelte.js";
import { applica, chiaveRiga, conAggiunta, mancanti, opzioniRiga, siToglie, togliRiga } from "./regole/percorso.js";
import { cambiaAsi, etichettaAsi, prontoAsi, riconosciAsi, statoAsi, voceAsi } from "./regole/aumenti.js";
import { confronta, inBreve } from "./regole/confronta.js";
import { daScegliere, fraseMancanti } from "./regole/magieScelte.js";
import { aiPunti } from "./regole/testo.js";
export { chiaveRiga };

function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const NUMERI = ["", "una", "due", "tre", "quattro", "cinque"];
/* dove e quando si è fatta la scelta: si legge sotto al suo nome */
const daDove = r => r.mano ? "a mano" : r.classe ? `${r.nomeClasse}, ${r.livello}° livello` : r.livello ? `livello ${r.livello}` : "";

/** Una scelta da fare: tra righe con la descrizione, tra pulsanti quando bastano i nomi, o scritta a mano.
    sotto(id): qualcosa da mostrare sotto l'opzione scelta (cosa porta una sottoclasse). */
export function sceltaHtml(c, { opzioni: o, valore: v, testo = "", msg = "", titolo = true, sotto = () => "" }) {
  const elenco = aElenco(c), n = quanteDi(c, o), presi = elenco ? (Array.isArray(v) ? v : []) : (v == null ? [] : [v]);
  const campo = segnaposto => `<input class="sel-talento" type="text" data-sc-testo="${esc(c.id)}" value="${esc(testo)}" placeholder="${esc(segnaposto)}" aria-label="${esc(c.titolo)}" maxlength="60" autocomplete="off">`;
  const tasto = (x, classe, dentro) => `<button type="button"${classe ? ` class="${classe}"` : ""} data-sc="${esc(c.id)}" data-v="${esc(x.id)}" aria-pressed="${presi.includes(x.id)}">${dentro}</button>`;
  let h = `<div class="choice">${titolo ? `<div class="lbl">${esc(c.titolo)}${elenco && n > 1 ? ` <small>${presi.length} di ${n}</small>` : ""}</div>` : elenco && n > 1 ? `<div class="lbl">${presi.length} di ${n}</div>` : ""}`;
  if (c.tipo === "testo") h += campo(c.segnaposto || "Scrivi qui");
  else if (!o.length) h += `<div class="hint">Per ora non c'è niente tra cui scegliere: puoi andare avanti.</div>`;
  else if (o.some(x => x.testo)) h += `<div class="opz-righe">${o.map(x => tasto(x, "opz-riga", `<span><b>${esc(x.nome)}</b>${x.testo ? `<small>${esc(x.testo)}</small>` : ""}${x.nota ? `<small class="opz-nota">${esc(x.nota)}</small>` : ""}</span>`) + (presi.includes(x.id) ? sotto(x.id) : "")).join("")}</div>`;
  else h += `<div class="seg">${o.map(x => tasto(x, "", esc(x.nome))).join("")}</div>`;
  if (c.tipo === "sottoclasse" && v === "altra") h += campo("Il suo nome");
  if (msg) h += `<div class="hint opz-msg" role="status">${esc(msg)}</div>`;
  return h + `</div>`;
}
/** Cosa porta la sottoclasse toccata: per intero ciò che si ha subito, solo i nomi di quello che arriverà.
    lv: il livello di classe da cui si guarda (salendo, quello nuovo); senza, quello di adesso. */
export function portaHtml(C, S, classe, chiave, lv) {
  const voci = C.cosaPorta(S, classe, chiave, lv); if (!voci.length) return "";
  const ora = voci.filter(v => v.ora), poi = voci.filter(v => !v.ora);
  return `<div class="porta">${ora.map(v => `<p><b>${esc(v.nome)}</b> ${esc(v.testo)}</p>`).join("")}
    ${poi.length ? `<p class="poi"><b>Più avanti</b> ${esc(piuAvanti(poi))}</p>` : ""}</div>`;
}
/** Ciò che si dice a chi tocca un'opzione in più quando le ha già scelte tutte. */
export const giaTutte = n => invito(`Ne hai già scelte ${NUMERI[n] || n}: toccane una per toglierla.`);

/** Le righe delle scelte: quelle da fare nella pagina Privilegi, tutte in «Rivedi le scelte». Le alternative facoltative mai prese stanno in fondo, chiuse. */
export function elencoScelte(righe, modifica) {
  const riga = r => {
    const manca = mancanti([r]).length > 0, dove = esc(aiPunti([!manca && r.def.titolo, daDove(r)].filter(Boolean).join(" · ")));
    const dentro = `<span class="riga-t"><b${manca ? ` class="manca"` : ""}>${esc(manca ? r.def.titolo : r.etichetta)}</b><small>${dove}</small></span>`;
    return modifica ? `<button type="button" class="riga riga-scelta" data-scelta="${esc(chiaveRiga(r))}">${dentro}<span class="cosa${manca ? " ora" : ""}">${manca ? "Scegli" : "Cambia"}</span></button>` : `<div class="riga">${dentro}</div>`;
  };
  const facoltativa = r => r.def.predefinita != null && r.valore === r.def.predefinita;
  const altre = righe.filter(facoltativa);
  return righe.filter(r => !facoltativa(r)).map(riga).join("") +
    (altre.length ? `<details class="scelte-altre"><summary>Alternative facoltative <small>${altre.length}</small></summary>${altre.map(riga).join("")}</details>` : "");
}

/* ciò che cambia nei numeri della scheda, detto prima di confermare: così si vede che la scelta funziona davvero */
function effettoHtml(ctx, N) {
  const v = N ? confronta(ctx.C, ctx.S, N) : [];
  return `<p class="cambia-num" role="status">${v.length ? `Con questa scelta: <b>${esc(inBreve(v, 3))}</b>.` : ""}</p>`;
}
/* lo stile si sceglie come una riga con la descrizione: per il disegno è una scelta qualunque */
const perDisegno = d => d.tipo === "stile" ? { ...d, tipo: undefined } : d;
/* di che cosa ha bisogno la finestra dei talenti: la scheda come sarebbe senza la voce che si sta correggendo */
function perAsi(ctx, r = null, solo = "") {
  const S = r ? cambiaAsi(ctx.S, r.indice, null) : ctx.S, X = calcola(ctx.C, S); ctx.C.vediStato(ctx.S);
  return { S, X, magia: ctx.C.magiaDa(ctx.S.level), armature: ctx.C.armature || [], etichette: ctx.C.tags, tasha: ctx.C.opzioni().tasha, aMano: !r || !!r.mano, solo };
}
/* ridisegnando dopo un tocco l'elenco non si muove sotto il dito */
function fermo(disegna) { const corpo = document.querySelector("#passi .passi-corpo"), y = corpo.scrollTop; tieniPosto(corpo, disegna); corpo.scrollTop = y; }
function conTalento(b, disegna) { fermo(disegna); if (b.dataset.tal) talentoInVista(document.querySelector("#passi .passi-corpo")); }

/** La finestra di una scelta: si cambia, o si toglie. avanti: finita questa, passa alla prossima ancora da fare.
    indietro(): torna alla pagina da cui si arriva, con la freccia o con «Annulla». */
export function apriScelta(ctx, chiave, { avanti = false, indietro = null } = {}) {
  let z = null, fatte = 0;
  const trova = () => ctx.C.percorso(ctx.S).find(r => chiaveRiga(r) === z.chiave);
  function apri(k) {
    z = { chiave: k, valore: null, testo: "", msg: "", asi: null };
    const r = trova(); if (!r) return d.chiudi();
    if (r.def.tipo === "asi") { z.asi = statoAsi(r.valore); return disegna(true); }
    const o = opzioniRiga(ctx.C, ctx.S, r), v = r.valore;
    if (r.def.tipo === "testo") z.testo = v || "";
    else if (r.def.tipo === "sottoclasse" && v && !o.some(x => x.id === v)) { z.valore = "altra"; z.testo = v; }
    else z.valore = Array.isArray(v) ? v.slice() : v;
    disegna(true);
  }
  const pronta = (r, o) => z.asi ? prontoAsi(z.asi) : r.def.tipo === "stile" ? o.some(x => x.id === z.valore) : completa(r.def, z.valore, z.testo, o);
  const uguale = r => z.asi ? JSON.stringify(voceAsi(z.asi)) === JSON.stringify(voceAsi(statoAsi(r.valore)))
    : r.def.tipo === "testo" ? z.testo.trim() === (r.valore || "") : r.def.tipo === "sottoclasse" && z.valore === "altra" ? z.testo.trim() === r.valore
    : JSON.stringify([].concat(z.valore ?? []).slice().sort()) === JSON.stringify([].concat(r.valore ?? []).slice().sort());
  /* la scheda come diventerebbe confermando adesso */
  const dopo = r => applica(ctx.C, ctx.S, r, z.asi ? voceAsi(z.asi) : z.valore, z.testo);
  const salvabile = (r, o) => pronta(r, o) && !uguale(r);
  function disegna(nuovo = false) {
    const r = trova(); if (!r) return d.chiudi();
    const o = z.asi ? [] : opzioniRiga(ctx.C, ctx.S, r), sotto = r.def.tipo === "sottoclasse", restano = mancanti(ctx.C.percorso(ctx.S)).length, si = salvabile(r, o);
    d.mostra(`<h2 class="domanda">${esc(r.def.titolo)}</h2>
      <p class="aiuto">${esc([r.mano ? "Scelta a mano" : daDove(r), r.etichetta && "adesso: "].filter(Boolean).join(", "))}${r.etichetta ? `<b>${esc(r.etichetta)}</b>` : ""}</p>
      ${z.asi ? `<div class="choice">${asiHtml(z.asi, perAsi(ctx, r))}</div>` : sceltaHtml(perDisegno(r.def), { opzioni: o, valore: z.valore, testo: z.testo, msg: z.msg, titolo: false, sotto: v => sotto ? portaHtml(ctx.C, ctx.S, r.classe, v) : "" })}
      ${effettoHtml(ctx, si ? dopo(r) : null)}
      ${sotto && r.valore ? `<p class="hint">Se la cambi, le scelte legate a quella di adesso si tolgono e i punti ferita si sistemano da soli. Una copia della scheda resta nello storico.</p>` : ""}
      <div class="fondo">${siToglie(r) ? `<button type="button" class="btn rosso" data-sc-togli>Togli</button>` : ""}<button type="button" class="btn" data-sc-no>${avanti && !uguale(r) || !avanti ? "Annulla" : "Più tardi"}</button>
        <button type="button" class="btn up" data-sc-ok${si ? "" : " disabled"}>${avanti && restano > 1 ? "Salva e continua" : "Salva"}</button></div>`,
      { nuovoPasso: nuovo, passo: avanti ? fatte + 1 : 0, di: avanti && fatte + restano > 1 ? fatte + restano : 0, indietro: !!indietro });
  }
  const d = finestra({
    chiave: "scelta", titolo: ctx.C.name, onIndietro: () => indietro && indietro(),
    onInput: e => {
      const r = trova(); if (!r) return;
      if (z.asi) { if (!asiScritto(z.asi, e.target)) return; }
      else if (e.target.dataset.scTesto) z.testo = e.target.value; else return;
      document.querySelector("#passi [data-sc-ok]").disabled = !salvabile(r, z.asi ? [] : opzioniRiga(ctx.C, ctx.S, r));
    },
    onClick: e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      if ("scNo" in b.dataset) return indietro ? indietro() : d.chiudi();
      const r = trova(); if (!r) return d.chiudi();
      if ("scTogli" in b.dataset) { const N = togliRiga(ctx.C, ctx.S, r); d.chiudi(); return ctx.conAnnulla(N, `Tolto: ${r.etichetta}`, "prima di togliere una scelta"); }
      if (z.asi && asiTocco(z.asi, b)) return conTalento(b, disegna);
      const o = z.asi ? [] : opzioniRiga(ctx.C, ctx.S, r);
      if (b.dataset.sc) {
        const c = perDisegno(r.def), ora = tocca(c, z.valore, b.dataset.v, o);
        z.msg = ora === z.valore && aElenco(c) ? giaTutte(quanteDi(c, o)) : ""; z.valore = ora;
        return fermo(disegna);
      }
      if (!("scOk" in b.dataset)) return;
      if (z.asi) { z.asi = riconosciAsi(z.asi); if (!prontoAsi(z.asi)) return fermo(disegna); }   // era un talento dell'elenco: ora chiede ciò che gli serve
      const N = dopo(r); fatte++;
      if (avanti) { ctx.salva(N, "prima di cambiare una scelta"); const prossima = mancanti(ctx.C.percorso(ctx.S))[0]; if (prossima) return apri(chiaveRiga(prossima)); d.chiudi(); return ctx.avvisa("Scelte fatte"); }
      const cambia = inBreve(confronta(ctx.C, ctx.S, N)), nome = (ctx.C.percorso(N).find(x => chiaveRiga(x) === z.chiave) || {}).etichetta;
      d.chiudi(); ctx.conAnnulla(N, [nome ? `${r.def.titolo}: ${nome}` : "Scelta salvata", cambia].filter(Boolean).join(". "), "prima di cambiare una scelta");
    },
  });
  apri(chiave);
}

/** Aggiungere a mano una scelta che nessun livello ha dato. che: una voce di percorso.js → aggiunte(C, S), oppure { id: "talento" | "punti" }.
    indietro(): torna al menu da cui si arriva. asi: da che cosa si parte (un talento già toccato) · base: la scheda da cui si parte, se
    con questa scelta se ne va qualcos'altro (lo stesso talento scritto a mano). */
export function apriAggiunta(ctx, che, { indietro = null, asi: pronto = null, base = ctx.S } = {}) {
  const asi = che.id === "talento" || che.id === "punti" ? pronto || { ...statoAsi(), mode: che.id === "talento" ? "feat" : "two" } : null, z = { valore: null, asi };
  const TIT = { talento: "Talento", punti: "Aumento dei punteggi" }, titolo = TIT[che.id] || che.titolo;
  const pronta = () => z.asi ? prontoAsi(z.asi) : z.valore != null;
  const dopo = () => z.asi ? cambiaAsi(base, null, voceAsi(z.asi)) : conAggiunta(ctx.C, base, che.id, z.valore, che.classe);
  const spiega = asi ? "In più rispetto a quelli dei livelli: punteggi e punti ferita si aggiornano da soli." : che.id === "stile" ? "In più rispetto a quelli della classe. Quelli che danno un bonus entrano subito nei numeri." : `${che.nomeClasse ? `${che.nomeClasse}. ` : ""}In più rispetto a quelle dei livelli.`;
  const def = { id: che.id, titolo };
  function disegna(nuovo = false) {
    const si = pronta();
    d.mostra(`<h2 class="domanda">${esc(titolo)}</h2><p class="aiuto">${esc(spiega)}</p>
      ${z.asi ? `<div class="choice">${asiHtml(z.asi, perAsi(ctx, null, che.id === "talento" ? "feat" : "punti"))}</div>` : sceltaHtml(def, { opzioni: che.opzioni, valore: z.valore, titolo: false })}
      ${effettoHtml(ctx, si ? dopo() : null)}
      <div class="fondo"><button type="button" class="btn" data-sc-no>Annulla</button><button type="button" class="btn up" data-sc-ok${si ? "" : " disabled"}>Aggiungi</button></div>`, { nuovoPasso: nuovo, indietro: !!indietro });
  }
  const d = finestra({
    chiave: "scelta", titolo: ctx.C.name, onIndietro: () => indietro && indietro(),
    onInput: e => { if (z.asi && asiScritto(z.asi, e.target)) document.querySelector("#passi [data-sc-ok]").disabled = !pronta(); },
    onClick: e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      if ("scNo" in b.dataset) return d.chiudi();
      if (z.asi && asiTocco(z.asi, b)) return conTalento(b, disegna);
      if (b.dataset.sc) { z.valore = tocca(def, z.valore, b.dataset.v, che.opzioni); return fermo(disegna); }
      if (!("scOk" in b.dataset)) return;
      if (z.asi) { z.asi = riconosciAsi(z.asi); if (!prontoAsi(z.asi)) return fermo(disegna); }
      const N = dopo(), cambia = inBreve(confronta(ctx.C, ctx.S, N)), nome = z.asi ? etichettaAsi(voceAsi(z.asi)) : (che.opzioni.find(x => x.id === z.valore) || {}).nome;
      d.chiudi(); ctx.conAnnulla(N, [`${titolo}: ${nome}`, cambia].filter(Boolean).join(". "));
    },
  });
  disegna(true);
}

/** Il livello è fatto: la carta con il numero nuovo, ciò che è cambiato e, se manca qualcosa, il pulsante per finirlo.
    cose: [[nome, valore], …] · nuovi: i nomi dei privilegi arrivati · scegliMagia(classe, parte): apre gli incantesimi
    ancora: c'è già il via per un altro livello (chi raggiunge il gruppo ne fa più di uno di fila); la funzione lo apre */
export function rivelaLivello(ctx, { sopra, cose = [], nuovi = [], scegliMagia, ancora = null }) {
  const magie = ctx.C.magie ? daScegliere(ctx.C.magie(ctx.S.level, ctx.X, ctx.S)) : [], frase = fraseMancanti(magie), una = magie[0];
  const d = finestra({
    chiave: "livello", titolo: ctx.C.name,
    onClick: e => {
      if (e.target.closest("[data-liv-magia]")) { d.chiudi(); scegliMagia(una.classe, una.parte); }
      else if (e.target.closest("[data-liv-ancora]")) { d.chiudi(); ancora(); }
      else if (e.target.closest("[data-liv-ok]")) d.chiudi();
    },
  });
  d.mostra(`<div class="livello-fatto"><div class="lv-stemma" aria-hidden="true"><b class="num">${ctx.S.level}</b></div>
      <h2 class="domanda">Livello ${ctx.S.level}</h2><p class="aiuto">${esc(sopra)}</p></div>
    <ul class="lv-cose">${cose.map(([a, b]) => `<li><span>${esc(a)}</span><b class="num">${esc(b)}</b></li>`).join("")}
      ${nuovi.length ? `<li class="nuovi"><span>Di nuovo hai</span><b>${esc(nuovi.join(", "))}</b></li>` : ""}</ul>
    ${frase ? `<p class="lv-manca">Ti resta da scegliere: ${esc(frase)}.</p>` : ""}
    <div class="fondo colonna">${frase ? `<button type="button" class="btn up" data-liv-magia>${icona("magia")}Scegli gli incantesimi</button>` : ""}${ancora ? `<button type="button" class="btn${frase ? "" : " up"}" data-liv-ancora>Sali al livello ${ctx.S.level + 1}</button>` : ""}<button type="button" class="btn${frase || ancora ? "" : " up"}" data-liv-ok>${frase && !ancora ? "Più tardi" : "Vai alla scheda"}</button></div>`, { tono: "livello" });
  vibra([60, 50, 140]);
}
