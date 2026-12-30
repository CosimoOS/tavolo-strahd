/* Come sta il personaggio, e chi è: i fogli che si aprono dallo stendardo e dalle sue sei caselle.
     io         il nome, la razza, chi lo gioca, lo stemma      stemma   figura e colore
     pf         punti ferita, temporanei, il massimo ridotto    temp     solo i temporanei
     cond       condizioni (con la durata) ed effetti in corso  conc     la concentrazione
     indeb      l'indebolimento, livello per livello            riposo   che cosa torna, prima di farlo
     sezioni    come si divide lo zaino
   Valgono per la scheda aperta e, dal Tavolo, per quella di chiunque: ctx dice di chi. */
import { CONDS } from "../regole/base.js";
import { COSA_FA, LIVELLI_INDEB } from "../regole/condizioni.js";
import { massimo } from "../regole/pf.js";
import { riposo } from "../regole/riposo.js";
import { nuovaSezione, rinominaSezione, sezioniDi, spostaSezione, togliSezione } from "../regole/sezioni.js";
import { esc, fatti, ico, passi, stemma, tinte } from "../disegno/pezzi.js";
import { sceltaStemma, toccoStemma } from "../disegno/sceltaStemma.js";
import { rigaEffetto, senzaEffetto, apriEffetto } from "./effetto.js";
import { apriPagina } from "./pagina.js";

const voci = (t, l) => `<div class="d-voci">${t ? `<h3>${t}</h3>` : ""}<ul>${l.map(([n, v]) => `<li><span>${n}</span>${/</.test(v) ? v : `<span>${v}</span>`}</li>`).join("")}</ul></div>`;
/* i pezzi nuovi dentro la finestra: stessi colori e stessi caratteri delle pagine */
const isola = (ctx, h) => `<div class="app isola" style="${tinte(ctx.C.stemma)}">${h}</div>`;
const titolo = (ctx, t) => `<h2>${t}</h2>${ctx.daTavolo ? `<p class="poco">${esc(ctx.C.name)}</p>` : ""}`;
const apri = (ctx, c) => apriPagina(ctx, { ...c, vedi: p => isola(ctx, c.vedi(p)) });
/* chi legge è chi gioca, o il master che guarda la scheda di un altro */
const tu = (ctx, a, b) => ctx.master ? b : a;

const FOGLI = {
  io: ctx => ({
    vedi() {
      const { C } = ctx, chi = ctx.chiGioca ? ctx.chiGioca() : "", [razza, ...resto] = C.tags;
      return `<div class="ste-g">${stemma(C.stemma, { piena: true })}</div>${titolo(ctx, esc(C.name))}<p class="sotto">${esc([C.classe, C.sub].filter(Boolean).join(", "))}</p>
        ${voci("", [razza && ["Razza", esc(razza)], resto.length && ["In breve", esc(resto.join(", "))], chi && ["Chi gioca", esc(chi)], ["Stemma", `<button type="button" class="b piccolo" data-stato="stemma">Cambia</button>`]].filter(Boolean))}
        ${ctx.conto ? `<button type="button" class="b largo" data-stato="conto">${tu(ctx, "Personaggi e campagne", "Chi sei e campagne")}</button>` : ""}`;
    },
    comandi: () => [{ id: "chi", nome: "Modifica", tono: "up", fai: () => ctx.apri("chi") }],
    tocco(b, p) { const q = b.dataset.stato; if (q === "stemma") apriStato(ctx, "stemma", "", { indietro: () => apriStato(ctx, "io") }); else if (q === "conto") { p.chiudi(); ctx.conto(); } else return false; return true; },
  }),
  stemma: ctx => ({
    vedi: () => `<div class="ste-t"><div class="ste-g">${stemma(ctx.C.stemma, { piena: true })}</div><div><h2>Stemma</h2><p class="poco">${esc(ctx.C.name)}</p></div></div>${sceltaStemma(ctx.C.stemma)}`,
    tocco(b, p) { const s = toccoStemma(ctx.C.stemma, b, ctx.C.name); if (!s) return false; ctx.salva({ chi: { ...(ctx.S.chi || {}), stemma: s } }); p.disegna(); return true; },
  }),
  pf: ctx => ({
    vedi() {
      const { S, X } = ctx, mx = massimo(S);
      return `${titolo(ctx, "Punti ferita")}${fatti([[`${S.hp}<span class="u">su ${mx}</span>`, "adesso"], [S.temp || 0, "temporanei"]])}
        <div class="coppia"><button type="button" class="b" data-stato="danno">Danno</button><button type="button" class="b" data-stato="cura">Cura</button></div>
        ${X.res.length ? `<p class="cosa"><b>Resiste a: ${esc(X.res.map(r => r.toLowerCase()).join(", "))}.</b> Di quei danni segna la metà.</p>` : ""}
        ${voci("", [["PF temporanei", `<button type="button" class="b piccolo" data-stato="temp">Cambia</button>`], [`Massimo dei PF${S.riduzione ? `<small class="poco"> ridotto di ${S.riduzione}${S.riduzioneFino === "riposo" ? ", fino al riposo lungo" : ""}</small>` : ""}`, `<button type="button" class="b piccolo" data-stato="massimo">${S.riduzione ? "Cambia" : "Riduci"}</button>`]])}`;
    },
    tocco(b) { const q = b.dataset.stato; if (!q) return false; if (q === "temp") apriStato(ctx, "temp", "", { indietro: () => apriStato(ctx, "pf") }); else ctx.segnaPf(q); return true; },
  }),
  temp: ctx => ({
    vedi: () => `${titolo(ctx, "PF temporanei")}<p class="sotto">Si consumano per primi. Non si sommano: se ne arrivano altri, ${tu(ctx, "tieni", "valgono")} i più alti.</p>${voci("", [[tu(ctx, "Quanti ne hai", "Quanti ne ha"), passi(`data-piu="-1"${ctx.S.temp ? "" : " disabled"}`, `data-piu="1"`, ctx.S.temp || 0)]])}
      <div class="svelti">${[5, 10].map(n => `<button type="button" class="b piccolo" data-piu="${n}">+${n}</button>`).join("")}${ctx.S.temp ? `<button type="button" class="b piccolo" data-piu="-999">Azzera</button>` : ""}</div>`,
    tocco(b, p) { if (!b.dataset.piu) return false; ctx.salva({ temp: Math.max(0, Math.min(999, (ctx.S.temp || 0) + +b.dataset.piu)) }); p.disegna(); return true; },
  }),
  indeb: ctx => ({
    vedi: () => { const n = ctx.S.exh || 0; return `${titolo(ctx, "Indebolimento")}${voci("", [["Livello", passi(`data-piu="-1"${n ? "" : " disabled"}`, `data-piu="1"${n < 6 ? "" : " disabled"}`, n)]])}<ol class="indeb">${[...LIVELLI_INDEB, "si muore"].map((x, i) => `<li${i < n ? ` class="si"` : ""}><span class="n">${i + 1}</span>${esc(x)}</li>`).join("")}</ol><p class="cosa">Un riposo lungo, con cibo e acqua, ne toglie uno.</p>`; },
    tocco(b, p) { if (!b.dataset.piu) return false; ctx.salva({ exh: Math.max(0, Math.min(6, (ctx.S.exh || 0) + +b.dataset.piu)) }); p.disegna(); return true; },
  }),
  conc: ctx => ({
    vedi: () => `${titolo(ctx, "Concentrazione")}<p class="detto">${ctx.S.conc ? `In corso su <b>${esc(ctx.S.conc)}</b>.` : "Nessuna. Si accende da sola quando si lancia un incantesimo che la chiede."}</p><p class="cosa"><b>Quando subisci danni.</b> Tiro salvezza su Costituzione, CD 10 o la metà del danno se è di più.</p>`,
    comandi: () => ctx.S.conc ? [{ id: "persa", nome: "È finita", fai: p => p.fatto({ conc: "" }, `Finita la concentrazione su ${ctx.S.conc}`) }] : [],
  }),
  /* messa una condizione si può dire per quanto dura: i round scendono da soli a ogni turno di chi ce l'ha */
  cond: ctx => { let nuova = ""; const DUR = [[0, "Senza durata"], [1, "Fino al suo prossimo turno"], [10, "1 minuto"]]; return {
    vedi() {
      const { S } = ctx, dur = S.durate || {}, eff = S.effetti || [];
      return `${titolo(ctx, "Condizioni ed effetti")}<div class="chips">${CONDS.map(c => `<button type="button" class="chip" aria-pressed="${S.conds.includes(c)}" data-cond="${esc(c)}">${esc(c)}${dur[c] ? ` <span class="n">${dur[c]}</span>` : ""}</button>`).join("")}</div>
        ${nuova && S.conds.includes(nuova) ? `<div class="d-voci"><h3>${esc(nuova)}: per quanto?</h3><div class="chips">${DUR.map(([n, t]) => `<button type="button" class="chip" aria-pressed="${(dur[nuova] || 0) === n}" data-dura="${n}">${t}</button>`).join("")}</div></div>` : ""}
        ${S.conds.map(c => `<p class="cosa"><b>${esc(c)}.</b> ${esc(COSA_FA[c] || "")}${dur[c] ? ` Ancora ${dur[c]} round.` : ""}</p>`).join("")}
        <div class="d-voci"><h3>Effetti in corso</h3>${eff.length ? eff.map(e => rigaEffetto(ctx, e)).join("") : `<p class="poco">Un bonus, una pozione, una maledizione: finché li segni qui i numeri li contano.</p>`}</div>`;
    },
    comandi: () => [{ id: "eff", nome: "Aggiungi un effetto", fai: () => apriEffetto(ctx, null, { indietro: () => apriStato(ctx, "cond") }) }],
    tocco(b, p) {
      const { S } = ctx, d = b.dataset, dur = { ...(S.durate || {}) };
      if (d.cond) { const c = d.cond, ha = S.conds.includes(c); delete dur[c]; nuova = ha ? "" : c; ctx.salva({ conds: ha ? S.conds.filter(x => x !== c) : [...S.conds, c], durate: dur }); }
      else if (d.dura != null) { if (+d.dura) dur[nuova] = +d.dura; else delete dur[nuova]; ctx.salva({ durate: dur }); }
      else if (d.effTogli) ctx.salva(senzaEffetto(S, d.effTogli));
      else if ((d.apri || "").startsWith("eff:")) { apriEffetto(ctx, d.apri.slice(4), { indietro: () => apriStato(ctx, "cond") }); return true; }
      else return false;
      p.disegna(); return true;
    } }; },
  riposo: (ctx, quale) => ({
    vedi() {
      const { S, C } = ctx, lungo = quale === "lungo", r = riposo(C, S, quale, () => 1), nomi = C.contate(S.level, ctx.X, S).filter(x => r.campi[x.k] != null && r.campi[x.k] < (S[x.k] || 0)).map(x => x.nome), slot = Object.keys(r.campi).some(k => /^slot\d$/.test(k) && S[k]);
      const torna = [lungo && S.hp < massimo({ ...S, ...r.campi }) && "Tutti i punti ferita", slot && "Gli slot incantesimo", ...nomi.map(esc), lungo && S.exh && "Un livello di indebolimento in meno"].filter(Boolean);
      const via = lungo ? [S.conc && `La concentrazione su ${esc(S.conc)}`, S.temp && "I PF temporanei"].filter(Boolean) : [];
      return `${titolo(ctx, lungo ? "Riposo lungo" : "Riposo breve")}<p class="sotto">${lungo ? "Almeno otto ore, una volta al giorno." : "Almeno un'ora senza fare niente di faticoso."}</p>
        <div class="d-voci"><h3>Che cosa torna</h3>${torna.length ? `<ul>${torna.map(t => `<li><span>${t}</span></li>`).join("")}</ul>` : `<p class="poco">Non c'è niente da ricaricare.</p>`}</div>
        ${via.length ? voci("Che cosa finisce", via.map(t => [t, "<span></span>"])) : ""}
        ${lungo ? "" : `<p class="cosa"><b>Vuoi curarti?</b> Tira i dadi vita che decidi di spendere, segnali tra le risorse e scrivi la cura.</p>`}`;
    },
    comandi: () => [{ id: "fai", nome: quale === "lungo" ? "Fai il riposo lungo" : "Fai il riposo breve", tono: "up", fai: p => { p.chiudi(); ctx.riposa(quale); } }],
  }),
  sezioni: ctx => { let scritto = ""; const muovi = N => ctx.salva({ sezioni: N.sezioni, dove: N.dove || {} }); return {
    vedi() {
      const l = sezioniDi(ctx.S);
      return `<h2>Le sezioni</h2><p class="sotto">Nell'ordine in cui le vedi nello zaino. Il nome si cambia scrivendoci sopra.</p><ul class="sez">${l.map((s, i) => `<li><input value="${esc(s.nome)}" maxlength="40" aria-label="Nome della sezione" data-nome-di="${esc(s.id)}"><button type="button" data-sez-su="${esc(s.id)}" aria-label="Più su"${i ? "" : " disabled"}>${ico("su")}</button><button type="button" data-sez-giu="${esc(s.id)}" aria-label="Più giù"${i < l.length - 1 ? "" : " disabled"}>${ico("giu")}</button><button type="button" data-sez-via="${esc(s.id)}" aria-label="Togli ${esc(s.nome)}"${l.length > 1 ? "" : " disabled"}>${ico("chiudi")}</button></li>`).join("")}</ul>
        <div class="campo scrivi-n"><input placeholder="Una sezione nuova" maxlength="40" aria-label="Il nome della sezione nuova" data-nome-sez value="${esc(scritto)}"><button type="button" class="b" data-sez-crea>Aggiungi</button></div>
        <p class="cosa">Togliendo una sezione le cose non si perdono: tornano dove starebbero da sole.</p>`;
    },
    scritto(el) { if ("nomeSez" in el.dataset) scritto = el.value; },
    cambio(el) { if (el.dataset.nomeDi) muovi(rinominaSezione(ctx.S, el.dataset.nomeDi, el.value)); },
    tocco(b, p) {
      const d = b.dataset, S = ctx.S;
      if (d.sezSu) muovi(spostaSezione(S, d.sezSu, -1)); else if (d.sezGiu) muovi(spostaSezione(S, d.sezGiu, 1)); else if (d.sezVia) muovi(togliSezione(S, d.sezVia));
      else if ("sezCrea" in d) { if (!scritto.trim()) { ctx.avvisa("Scrivi prima come si chiama"); return true; } muovi(nuovaSezione(S, scritto)); scritto = ""; } else return false;
      p.disegna(); return true;
    } }; },
};
export const eStato = tipo => Object.hasOwn(FOGLI, tipo);
export const apriStato = (ctx, tipo, id = "", { indietro = null } = {}) => apri(ctx, { indietro, ...FOGLI[tipo](ctx, id) });

/** «Dove sta»: le sezioni dello zaino per la pagina di un oggetto. t: com'è scritto nello zaino. */
export const doveSta = (ctx, ora, aggiungi) => `<div class="app isola dove" style="${tinte(ctx.C.stemma)}"><div class="d-voci"><h3>Dove sta</h3><div class="chips">${sezioniDi(ctx.S).map(s => `<button type="button" class="chip" aria-pressed="${ora === s.id}" data-dove="${esc(s.id)}">${esc(s.nome)}</button>`).join("")}<button type="button" class="chip nuova" data-dove-nuova>${ico("piu")}Nuova</button></div>${aggiungi ? `<div class="campo scrivi-n"><input placeholder="Come si chiama" maxlength="40" aria-label="Il nome della sezione" data-dove-nome><button type="button" class="b" data-dove-crea>Crea</button></div>` : ""}</div></div>`;
