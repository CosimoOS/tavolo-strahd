/* «Le tue scelte»: rivedere e correggere ciò che si è scelto salendo di livello (sottoclasse, stile, maestrie…),
   e la carta che si gira quando il livello è fatto. I conti stanno in regole/percorso.js e regole/scelte.js.

   ctx: la scheda aperta { C: le regole del personaggio, S: il suo stato, X: i suoi numeri, salva(statoNuovo, motivo) } */
import { finestra, vibra } from "./passi.js";
import { invito } from "./schermo.js";
import { icona } from "./icone.js";
import { aElenco, completa, quanteDi, tocca } from "./regole/scelte.js";
import { mancanti, opzioniRiga, applica } from "./regole/percorso.js";
import { daScegliere, fraseMancanti } from "./regole/magieScelte.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const NUMERI = ["", "una", "due", "tre", "quattro", "cinque"];
export const chiaveRiga = r => [r.classe, r.livello, r.def.id].join("|");

/** Una scelta da fare: tra righe con la descrizione, tra pulsanti quando bastano i nomi, o scritta a mano.
    sotto(id): qualcosa da mostrare sotto l'opzione scelta (cosa porta una sottoclasse). */
export function sceltaHtml(c, { opzioni: o, valore: v, testo = "", msg = "", titolo = true, sotto = () => "" }) {
  const elenco = aElenco(c), n = quanteDi(c, o), presi = elenco ? (Array.isArray(v) ? v : []) : (v == null ? [] : [v]);
  const campo = segnaposto => `<input class="sel-talento" type="text" data-sc-testo="${esc(c.id)}" value="${esc(testo)}" placeholder="${esc(segnaposto)}" aria-label="${esc(c.titolo)}" maxlength="60" autocomplete="off">`;
  const tasto = (x, classe, dentro) => `<button type="button"${classe ? ` class="${classe}"` : ""} data-sc="${esc(c.id)}" data-v="${esc(x.id)}" aria-pressed="${presi.includes(x.id)}">${dentro}</button>`;
  let h = `<div class="choice">${titolo ? `<div class="lbl">${esc(c.titolo)}${elenco && n > 1 ? ` <small>${presi.length} di ${n}</small>` : ""}</div>` : elenco && n > 1 ? `<div class="lbl">${presi.length} di ${n}</div>` : ""}`;
  if (c.tipo === "testo") h += campo(c.segnaposto || "Scrivi qui");
  else if (!o.length) h += `<div class="hint">Per ora non c'è niente tra cui scegliere: puoi andare avanti.</div>`;
  else if (o.some(x => x.testo)) h += `<div class="opz-righe">${o.map(x => tasto(x, "opz-riga", `<span><b>${esc(x.nome)}</b>${x.testo ? `<small>${esc(x.testo)}</small>` : ""}</span>`) + (presi.includes(x.id) ? sotto(x.id) : "")).join("")}</div>`;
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
    ${poi.length ? `<p class="poi"><b>Più avanti</b> ${poi.map(v => `${esc(v.nome)} (${v.livello}°)`).join(", ")}</p>` : ""}</div>`;
}
/** Ciò che si dice a chi tocca un'opzione in più quando le ha già scelte tutte. */
export const giaTutte = n => invito(`Ne hai già scelte ${NUMERI[n] || n}: toccane una per toglierla.`);

/** Le righe di «Le tue scelte» per la pagina Abilità. Le alternative facoltative mai prese stanno in fondo, chiuse. */
export function elencoScelte(righe, modifica) {
  const riga = r => {
    const manca = mancanti([r]).length > 0, dove = `${esc(r.def.titolo)} · ${esc(r.nomeClasse)}, ${r.livello}° livello`;
    const dentro = `<span class="riga-t"><b${manca ? ` class="manca"` : ""}>${manca ? "Da scegliere" : esc(r.etichetta)}</b><small>${dove}</small></span>`;
    return modifica ? `<button type="button" class="riga riga-scelta" data-scelta="${esc(chiaveRiga(r))}">${dentro}<span class="cosa${manca ? " ora" : ""}">${manca ? "Scegli" : "Cambia"}</span></button>` : `<div class="riga">${dentro}</div>`;
  };
  const facoltativa = r => r.def.predefinita != null && r.valore === r.def.predefinita;
  const altre = righe.filter(facoltativa);
  return righe.filter(r => !facoltativa(r)).map(riga).join("") +
    (altre.length ? `<details class="scelte-altre"><summary>Alternative facoltative <small>${altre.length}</small></summary>${altre.map(riga).join("")}</details>` : "");
}

/** La finestra di una scelta. avanti: finita questa, passa alla prossima ancora da fare. */
export function apriScelta(ctx, chiave, { avanti = false } = {}) {
  let z = null, fatte = 0;
  const trova = () => ctx.C.percorso(ctx.S).find(r => chiaveRiga(r) === z.chiave);
  function apri(k) {
    z = { chiave: k, valore: null, testo: "", msg: "" };
    const r = trova(); if (!r) return d.chiudi();
    const o = opzioniRiga(ctx.C, ctx.S, r), v = r.valore;
    if (r.def.tipo === "testo") z.testo = v || "";
    else if (r.def.tipo === "sottoclasse" && v && !o.some(x => x.id === v)) { z.valore = "altra"; z.testo = v; }
    else z.valore = Array.isArray(v) ? v.slice() : v;
    disegna(true);
  }
  const pronta = (r, o) => r.def.tipo === "stile" ? o.some(x => x.id === z.valore) : completa(r.def, z.valore, z.testo, o);
  const uguale = r => r.def.tipo === "testo" ? z.testo.trim() === (r.valore || "") : r.def.tipo === "sottoclasse" && z.valore === "altra" ? z.testo.trim() === r.valore
    : JSON.stringify([].concat(z.valore ?? []).slice().sort()) === JSON.stringify([].concat(r.valore ?? []).slice().sort());
  function disegna(nuovo = false) {
    const r = trova(); if (!r) return d.chiudi();
    const o = opzioniRiga(ctx.C, ctx.S, r), sotto = r.def.tipo === "sottoclasse", restano = mancanti(ctx.C.percorso(ctx.S)).length;
    const def = r.def.tipo === "stile" ? { ...r.def, tipo: undefined } : r.def;
    d.mostra(`<h2 class="domanda">${esc(r.def.titolo)}</h2>
      <p class="aiuto">${esc(r.nomeClasse)}, ${r.livello}° livello${r.etichetta ? `. Adesso: <b>${esc(r.etichetta)}</b>` : ""}</p>
      ${sceltaHtml(def, { opzioni: o, valore: z.valore, testo: z.testo, msg: z.msg, titolo: false, sotto: v => sotto ? portaHtml(ctx.C, ctx.S, r.classe, v) : "" })}
      ${sotto && r.valore ? `<p class="hint">Se la cambi, le scelte legate a quella di adesso si tolgono e i punti ferita si sistemano da soli. Una copia della scheda resta nello storico.</p>` : ""}
      <div class="fondo"><button type="button" class="btn" data-sc-no>${avanti && !uguale(r) || !avanti ? "Annulla" : "Più tardi"}</button>
        <button type="button" class="btn up" data-sc-ok${pronta(r, o) && !uguale(r) ? "" : " disabled"}>${avanti && restano > 1 ? "Salva e continua" : "Salva"}</button></div>`,
      { nuovoPasso: nuovo, passo: avanti ? fatte + 1 : 0, di: avanti && fatte + restano > 1 ? fatte + restano : 0 });
  }
  const d = finestra({
    chiave: "scelta", titolo: ctx.C.name,
    onInput: e => { if (!e.target.dataset.scTesto) return; z.testo = e.target.value; const r = trova(); if (r) document.querySelector("#passi [data-sc-ok]").disabled = !pronta(r, opzioniRiga(ctx.C, ctx.S, r)) || uguale(r); },
    onClick: e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      if ("scNo" in b.dataset) return d.chiudi();
      const r = trova(); if (!r) return d.chiudi();
      const o = opzioniRiga(ctx.C, ctx.S, r);
      if (b.dataset.sc) {
        const c = r.def.tipo === "stile" ? { ...r.def, tipo: undefined } : r.def, dopo = tocca(c, z.valore, b.dataset.v, o);
        z.msg = dopo === z.valore && aElenco(c) ? giaTutte(quanteDi(c, o)) : ""; z.valore = dopo;
        const corpo = document.querySelector("#passi .passi-corpo"), y = corpo.scrollTop; disegna(); corpo.scrollTop = y; return;
      }
      if ("scOk" in b.dataset) {
        ctx.salva(applica(ctx.C, ctx.S, r, z.valore, z.testo), "prima di cambiare una scelta"); fatte++;
        const prossima = avanti && mancanti(ctx.C.percorso(ctx.S))[0];
        if (prossima) return apri(chiaveRiga(prossima));
        const nome = (ctx.C.percorso(ctx.S).find(x => chiaveRiga(x) === z.chiave) || {}).etichetta;
        d.chiudi(); ctx.avvisa(nome ? `${r.def.titolo}: ${nome}` : "Scelta salvata"); }
    },
  });
  apri(chiave);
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
