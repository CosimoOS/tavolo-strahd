/* Come sta il personaggio, e chi è: i fogli che si aprono dallo stendardo e dalle sue sei caselle.
     io         il nome, la razza, chi lo gioca                 stemma   il ritratto, la figura e il colore
     cond       condizioni (con la durata) ed effetti in corso  conc     la concentrazione
     indeb      l'indebolimento, livello per livello            riposo   che cosa torna, prima di farlo
     sint       gli oggetti in sintonia, e quanti posti        sezioni  come si divide l'inventario
   Valgono per la scheda aperta e, dal Tavolo, per quella di chiunque: ctx dice di chi. I punti ferita hanno il loro foglio in js/cose/pf.js. */
import { CONDS } from "../regole/base.js";
import { elencoNomi } from "../regole/gruppo.js";
import { vantaggioConcentrazione } from "../regole/magia.js";
import { cdConcentrazione, serveSulDado } from "../regole/tavolo.js";
import { COSA_FA, LIVELLI_INDEB, conCondizione, conDurata, dettoConcentrazione, spiega, vociDurata } from "../regole/condizioni.js";
import { conPosti, conSintonia } from "../regole/inventario.js";
import { massimo } from "../regole/pf.js";
import { figuraCondizione, figuraIncantesimo } from "../regole/qualeFigura.js";
import { cheTorna, dadiDelRiposo } from "../regole/riposo.js";
import { nuovaSezione, rinominaSezione, sezioniDi, spostaSezione, togliSezione } from "../regole/sezioni.js";
import { conUnita, parolaPiuLunga } from "../regole/testo.js";
import { maxSintonia, rigaZaino } from "../regole/zaino.js";
import { magicoDi, nomeMagico } from "../disegno/mosse.js";
import { FR, FREGIO, esc, fatti, ico, interr, lista, medaglio, passi, riga, scelta, segno, stemma, tinte } from "../disegno/pezzi.js";
import { CLASSI_PRONTE } from "../disegno/immagini.js";
import { indirizzoPronto, ritrattoDi } from "../disegno/ritratti.js";
import { sceltaStemma, toccoStemma } from "../disegno/sceltaStemma.js";
import { puoCongedare as suo, salvaRitratto } from "../gruppo.js";
import { daPronto, nomePronto, prontiPer, soloStemma } from "../regole/ritratti.js";
import { scudoVuoto, vociStemma } from "../stemmi.js";
import { rigaEffetto, senzaEffetto, apriEffetto } from "./effetto.js";
import { apriOggetto } from "./oggetto.js";
import { apriPagina, isola, testaCon, titolo } from "./pagina.js";
import { apriRitratto, scegliImmagine } from "./ritratto.js";
import { sintonia } from "./usare.js";

const voci = (t, l, cl = "") => `<div class="d-voci${cl}">${t ? `<h3>${t}</h3>` : ""}<ul>${l.map(([n, v]) => `<li><span>${n}</span>${/</.test(v) ? v : `<span>${v}</span>`}</li>`).join("")}</ul></div>`;
const apri = (ctx, c) => apriPagina(ctx, { ...c, vedi: p => isola(ctx, c.vedi(p)) });
/* chi legge è chi gioca, o il master che guarda la scheda di un altro */
const tu = (ctx, a, b) => ctx.master ? b : a;
/* i visi già fatti, uno o più per classe: si tocca quello che piace. Finché non ce ne sono non si vede niente */
const ritrattiPronti = C => CLASSI_PRONTE.length ? `<div class="pronti" role="group" aria-label="Ritratti pronti">${prontiPer(C.classe, CLASSI_PRONTE).map(k => { const dove = indirizzoPronto(daPronto(k));
  return `<button type="button" data-pronto="${k}" aria-pressed="${ritrattoDi(C.id) === dove}" aria-label="${nomePronto(k)}" title="${nomePronto(k)}"><img src="${dove}" alt="" loading="lazy" decoding="async" width="352" height="352"></button>`; }).join("")}</div>` : "";
const coloreDi = ctx => vociStemma(ctx.C.stemma).colore;
/* da zero a sei, con il cursore: lo stesso nel foglio dell'indebolimento e in quello delle condizioni */
const quantoIndeb = ctx => scelta(k => `data-inde="${k}"`, [0, 1, 2, 3, 4, 5, 6].map(k => [k, k, k ? `Livello ${k}` : "Nessuno"]), ctx.S.exh || 0);

const FOGLI = {
  io: ctx => ({
    vedi() {
      const { C } = ctx, chi = ctx.chiGioca ? ctx.chiGioca() : "", [razza, ...resto] = C.tags;
      /* il viso e lo stemma vero, uno accanto all'altro. Senza viso, il suo posto si tocca per darglielo */
      const viso = ritrattoDi(C.id) ? stemma(C.stemma, { piena: true }) : suo(C.id) ? `<button type="button" class="senza-viso" data-stato="stemma">${scudoVuoto}<span>${ico("piu")}Ritratto</span></button>` : "";
      const classe = [/\d/.test(C.classe) ? C.classe : `${C.classe} ${ctx.X.L}`, C.sub].filter(Boolean), chiE = [razza && ["Razza", esc(razza)], resto.length && ["In breve", esc(resto.join(", "))], chi && ["Chi gioca", esc(chi)]].filter(Boolean);
      return `<div class="ste-t"><div class="viso-e-stemma">${viso ? `${viso}<i></i>` : ""}${stemma(soloStemma(C.stemma), { piena: true })}</div><div><h2 style="--lettere:${Math.max(1, parolaPiuLunga(C.name))}">${esc(C.name)}</h2><p class="poco">${esc(classe.join(/·/.test(classe[0]) ? ", " : " · "))}</p></div></div>${FREGIO}
        ${chiE.length ? voci("", chiE, " carta") : ""}
        ${voci("", [["Ritratto e stemma", `<button type="button" class="b piccolo" data-stato="stemma">Cambia</button>`], ctx.conto && [`<button type="button" class="vai" data-stato="conto">${tu(ctx, "Personaggi e campagne", "Chi sei e campagne")}</button>`, FR]].filter(Boolean), " carta")}`;
    },
    comandi: () => [{ id: "chi", nome: "Modifica", tono: "up", fai: () => ctx.apri("chi") }],
    tocco(b, p) { const q = b.dataset.stato; if (q === "stemma") apriStato(ctx, "stemma", "", { indietro: () => apriStato(ctx, "io") }); else if (q === "conto") { p.chiudi(); ctx.conto(); } else return false; return true; },
  }),
  stemma: ctx => ({
    vedi() {
      const { C } = ctx, ha = !!ritrattoDi(C.id);
      return `<div class="ste-t"><div class="ste-g">${stemma(C.stemma, { piena: true })}</div><div><h2>Ritratto e stemma</h2><p class="poco">${esc(C.name)}</p></div></div>
        ${suo(C.id) ? `<section><h3>Ritratto</h3><p class="poco">${ha ? "Lo vede tutto il gruppo, al posto dello stemma." : `Un'immagine al posto dello stemma: la vede tutto il gruppo.${CLASSI_PRONTE.length ? " Tua, oppure una di queste." : ""}`}</p>
          <div class="azioni">${scegliImmagine(ha ? "Cambia immagine" : "Scegli un'immagine")}${ha ? `<button type="button" class="b" data-stato="senza">Togli</button>` : ""}</div>${ritrattiPronti(C)}</section>` : ""}
        <section><h3>Stemma${ha ? stemma(soloStemma(C.stemma)) : ""}</h3>${ha ? `<p class="poco">Dà i colori alla scheda, e si vede all'ingresso, dove il ritratto non c'è.</p>` : ""}${sceltaStemma(C.stemma)}</section>`;
    },
    tocco(b, p) {
      if (b.dataset.stato === "senza") { salvaRitratto(ctx.C.id, "").then(() => p.disegna()); return true; }
      if (b.dataset.pronto) { salvaRitratto(ctx.C.id, daPronto(b.dataset.pronto)).then(() => p.disegna()); return true; }
      const s = toccoStemma(ctx.C.stemma, b, ctx.C.name); if (!s) return false; ctx.salva({ chi: { ...(ctx.S.chi || {}), stemma: s } }); p.disegna(); return true;
    },
    cambio(el) { const f = el.dataset.immagine !== undefined && el.files[0]; el.value = ""; if (f) apriRitratto(ctx, f, { si: t => salvaRitratto(ctx.C.id, t), indietro: () => apriStato(ctx, "stemma", "", { indietro: () => apriStato(ctx, "io") }) }); },
  }),
  indeb: ctx => ({ sulPosto: true,
    vedi: () => { const n = ctx.S.exh || 0; return `${titolo(ctx, "Indebolimento")}${quantoIndeb(ctx)}<ol class="indeb">${[...LIVELLI_INDEB, "si muore"].map((x, i) => `<li${i < n ? ` class="si"` : ""}><span class="n">${i + 1}</span>${esc(x)}</li>`).join("")}</ol><p class="cosa">Ogni livello si aggiunge ai precedenti. Un riposo lungo, con cibo e acqua, ne toglie uno.</p>`; },
    tocco(b, p) { if (!b.dataset.inde) return false; ctx.salva({ exh: +b.dataset.inde }); p.disegna(); return true; },
  }),
  conc: ctx => ({
    vedi() {
      const su = ctx.S.conc, van = vantaggioConcentrazione(ctx.S);
      return `<div class="ste-t">${medaglio(su ? figuraIncantesimo({ n: su }) : "mirino", coloreDi(ctx), { usi: su ? null : 0 })}<div>${titolo(ctx, "Concentrazione")}<p class="poco">${su ? esc(su) : "nessuna"}</p></div></div>
        ${su ? "" : `<p class="cosa">Si accende da sola quando si lancia un incantesimo che la chiede.</p>`}
        <p class="cosa"><b>${tu(ctx, "Quando subisci danni.", "Quando subisce danni.")}</b> Tiro salvezza su Costituzione, ${segno(ctx.X.saves.cos)} sul d20${van.length ? `, con vantaggio (${esc(elencoNomi(van))})` : ""}. La CD è 10, o la metà del danno se è di più.</p>
        <p class="cosa"><b>Finisce anche</b> lanciando un altro incantesimo che la chiede, a 0 PF, o quando non si può più agire.</p>`;
    },
    comandi: () => ctx.S.conc ? [{ id: "persa", nome: "È finita", fai: p => p.fatto({ conc: "" }, `Finita la concentrazione su ${ctx.S.conc}`) }] : [],
  }),
  /* accesa una condizione, sotto si legge che cosa comporta e si può dire per quanto: i round scendono da soli a ogni turno di chi ce l'ha */
  cond: ctx => ({ sulPosto: true,
    vedi() {
      const { S } = ctx, dur = S.durate || {}, eff = S.effetti || [], col = coloreDi(ctx), n = S.exh || 0, tutte = [...CONDS, ...S.conds.filter(c => !CONDS.includes(c))], ha = c => S.conds.includes(c);
      return `${titolo(ctx, "Condizioni ed effetti")}<div class="cond-g" data-mk="g">${tutte.map(c => `<button type="button" class="cond" data-cond="${esc(c)}" aria-pressed="${ha(c)}">${medaglio(figuraCondizione(c), col, { usi: +ha(c), piatto: true })}<span>${esc(c)}</span></button>`).join("")}</div>
        <div class="cond-l" data-mk="l">${tutte.filter(ha).map(c => `<div class="cond-d" data-mk="c ${esc(c)}"><p><b>${esc(c)}.</b> ${esc(conUnita(COSA_FA[c]))}</p>${scelta(k => `data-dura="${k}" data-di="${esc(c)}"`, vociDurata(dur[c] || 0), dur[c] || 0)}</div>`).join("")}</div>
        <div class="inde" data-mk="inde"><div class="inde-t"><h3>Indebolimento</h3><p class="poco">${n ? `livello ${n}` : "nessuno"}</p></div>${quantoIndeb(ctx)}</div>
        <div class="cond-l" data-mk="i">${n ? `<div class="cond-d"><p>${esc(spiega({ exh: n })[0].testo)}</p></div>` : ""}</div>
        <div class="d-voci" data-mk="eff"><h3>Effetti in corso</h3>${eff.length ? eff.map(e => rigaEffetto(ctx, e)).join("") : `<p class="poco">Un bonus, una pozione, una maledizione: finché li segni qui i numeri li contano.</p>`}</div>`;
    },
    comandi: () => [{ id: "eff", nome: "Aggiungi un effetto", fai: () => apriEffetto(ctx, null, { indietro: () => apriStato(ctx, "cond") }) }],
    tocco(b, p) {
      const { S } = ctx, d = b.dataset;
      if (d.cond) {
        const N = conCondizione(S, d.cond), detto = dettoConcentrazione(S, N, d.cond);
        if (detto) ctx.conAnnulla(N, detto); else ctx.salva(N);
      }
      else if (d.dura) ctx.salva(conDurata(S, d.di, +d.dura));
      else if (d.inde) ctx.salva({ exh: +d.inde });
      else if (d.effTogli) ctx.salva(senzaEffetto(S, d.effTogli));
      else if ((d.apri || "").startsWith("eff:")) { apriEffetto(ctx, d.apri.slice(4), { indietro: () => apriStato(ctx, "cond") }); return true; }
      else return false;
      p.disegna(); return true;
    } }),
  /* gli oggetti in sintonia: quanti posti, chi li occupa, che cosa potrebbe occuparli */
  sint: ctx => ({ sulPosto: true,
    vedi() {
      const { S, C } = ctx, v = conSintonia(S), max = maxSintonia(S, C), n = (S.attuned || []).length, col = coloreDi(ctx), mano = ((S.mano || {}).sintonia || {}).max != null;
      return `${titolo(ctx, "In sintonia")}<p class="sotto">${n > max ? `${n} oggetti per ${max} ${max === 1 ? "posto" : "posti"}: ${n - max === 1 ? "uno è" : `${n - max} sono`} di troppo.` : `${n} ${n === 1 ? "posto occupato" : "posti occupati"} su ${max}.`}</p>
        ${v.length ? `<div class="sint-l">${lista(v.map(r => riga({ cl: "mossa roba-n", apre: `data-sint-apri="${r.i}"`, prima: medaglio(r.figura, col, { piatto: true, usi: +r.sintonia }), n: nomeMagico(r.nome, magicoDi(r)), s: esc(r.detto), dopo: `<span class="dopo">${interr(`data-sint="${r.i}"`, r.sintonia, `${r.nome}: in sintonia`)}</span>` })))}</div>` : `<p class="poco">Nell'inventario non c'è niente che la chieda.</p>`}
        <div class="d-voci"><ul><li><span>Quanti posti${mano ? `<small class="poco">Corretto a mano</small>` : ""}</span>${passi(`data-posti="-1"${max > 0 ? "" : " disabled"}`, `data-posti="1"${max < 20 ? "" : " disabled"}`, max)}</li></ul></div>
        <p class="cosa"><b>Come si fa.</b> Un riposo breve dedicato a quell'oggetto, uno per volta. Finisce se resta lontano più di 30 metri per un giorno intero, se chi lo porta muore, se lo prende in sintonia qualcun altro, o con un altro riposo breve quando si decide di lasciarlo.</p>`;
    },
    tocco(b, p) {
      const d = b.dataset, { S } = ctx;
      if (d.sint) { const t = S.inv[+d.sint]; sintonia(ctx, p, t, rigaZaino(t, []).nome); }
      else if (d.sintApri) apriOggetto(ctx, +d.sintApri, { indietro: () => apriStato(ctx, "sint") });
      else if (d.posti) { ctx.salva({ mano: conPosti(S, ctx.C, maxSintonia(S, ctx.C) + +d.posti).mano }); p.disegna(); }
      else return false;
      return true;
    } }),
  /* nel riposo breve si spendono i dadi vita: quanti lo dice chi gioca, li tira al tavolo e scrive quanti PF hanno fatto in tutto.
     quale: "breve", "lungo" o "dadi" (il riposo breve l'ha già dato il master a tutto il gruppo: restano solo i dadi da spendere) */
  riposo: (ctx, quale) => { let dadi = 0, pf = ""; return { sulPosto: true,
    vedi() {
      const { S, C } = ctx, lungo = quale === "lungo", soloDadi = quale === "dadi", fatto = ((S.dalMaster || {}).testo || "").replace(/^Riposo breve: (.)/, (_, x) => x.toUpperCase()), torna = cheTorna(C, S, quale).map(t => esc(t[0].toUpperCase() + t.slice(1)));
      const conDadi = !lungo && S.hp < massimo(S) ? dadiDelRiposo(C, S, dadi) : null;
      const via = lungo ? [S.conc && `La concentrazione su ${esc(S.conc)}`, S.temp && "I PF temporanei"].filter(Boolean) : [];
      return `${lungo ? `<div class="campo-notte">` : ""}${titolo(ctx, lungo ? "Riposo lungo" : "Riposo breve")}<p class="sotto">${soloDadi ? `Il master ha fatto riposare il gruppo.${fatto ? ` ${esc(fatto)}.` : ""}` : lungo ? "Almeno otto ore, una volta al giorno." : "Almeno un'ora senza fare niente di faticoso."}</p>${lungo ? `</div>${FREGIO}` : ""}
        ${soloDadi ? "" : `<div class="d-voci"><h3>Che cosa torna</h3>${torna.length ? `<ul>${torna.map(t => `<li><span>${t}</span></li>`).join("")}</ul>` : `<p class="poco">Non c'è niente da ricaricare.</p>`}</div>`}
        ${via.length ? voci("Che cosa finisce", via.map(t => [t, "<span></span>"])) : ""}
        ${conDadi && conDadi.restano ? `<div class="d-voci"><h3>Vuoi curarti?</h3><ul><li><span>Dadi vita da spendere</span>${passi(`data-dadi="-1"${dadi ? "" : " disabled"}`, `data-dadi="1"${dadi < conDadi.restano ? "" : " disabled"}`, dadi, `di ${conDadi.restano}`)}</li>${dadi ? `<li><label for="pf-dadi">Quanti PF fanno in tutto<small class="poco">${conDadi.detto}</small></label><span class="campo"><input id="pf-dadi" inputmode="numeric" maxlength="3" placeholder="0" data-pf-dadi value="${pf}"></span></li>` : ""}</ul></div>` : ""}`;
    },
    scritto(el) { if ("pfDadi" in el.dataset) { pf = el.value.replace(/\D/g, ""); el.value = pf; } },
    tocco(b, p) { if (!b.dataset.dadi) return false; dadi = Math.max(0, dadi + +b.dataset.dadi); p.disegna(); return true; },
    comandi: () => [{ id: "fai", nome: quale === "dadi" ? (dadi ? "Curati" : "Non ne spendo") : quale === "lungo" ? "Fai il riposo lungo" : "Fai il riposo breve", tono: "up", fai: p => {
      if (quale === "dadi" && !dadi) return p.chiudi();
      if (dadi && !+pf) { const i = document.getElementById("pf-dadi"); if (i) i.focus(); return ctx.avvisa("Scrivi quanti PF fanno i dadi"); }
      p.via(); ctx.riposa(quale === "lungo" ? quale : "breve", dadi ? { dadi, pf: +pf } : null); } }],
  }; },
  sezioni: ctx => { let scritto = ""; const muovi = N => ctx.salva({ sezioni: N.sezioni, dove: N.dove || {} }); return {
    vedi() {
      const l = sezioniDi(ctx.S);
      return `<h2>Le sezioni</h2><p class="sotto">Nell'ordine in cui le vedi nell'inventario. Il nome si cambia scrivendoci sopra.</p><ul class="sez">${l.map((s, i) => `<li><input value="${esc(s.nome)}" maxlength="40" aria-label="Nome della sezione" data-nome-di="${esc(s.id)}"><button type="button" data-sez-su="${esc(s.id)}" aria-label="Più su"${i ? "" : " disabled"}>${ico("su")}</button><button type="button" data-sez-giu="${esc(s.id)}" aria-label="Più giù"${i < l.length - 1 ? "" : " disabled"}>${ico("giu")}</button><button type="button" data-sez-via="${esc(s.id)}" aria-label="Togli ${esc(s.nome)}"${l.length > 1 ? "" : " disabled"}>${ico("chiudi")}</button></li>`).join("")}</ul>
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

/** Un danno mentre ci si concentra: che cosa serve sul dado e com'è andata; il tiro si fa al tavolo. Se non c'è più niente da tirare (il danno
    annullato, la concentrazione già finita) il foglio si chiude da sé: vale() lo dice. Chiuso senza rispondere, la concentrazione resta. */
export function apriConcentrazione(ctx, danni, { vale = () => true } = {}) {
  const su = ctx.S.conc, cd = cdConcentrazione(danni);
  return apriPagina(ctx, {
    vedi() {
      if (!vale() || ctx.S.conc !== su) throw new Error("niente da tirare");
      const bonus = ctx.X.saves.cos, { serve, detto } = serveSulDado(cd, bonus), van = vantaggioConcentrazione(ctx.S);
      return testaCon(ctx, figuraIncantesimo({ n: su }), "Concentrazione", { sotto: su, dopo: `<p class="cosa">${tu(ctx, "Hai", "Ha")} subito ${danni === 1 ? "un danno" : `${danni} danni`}: tiro salvezza su Costituzione${van.length ? `, <b>con vantaggio</b> (${esc(elencoNomi(van))})` : ""}.</p>
        <p class="serve">${esc(detto).replace(/\d+(?= )/, x => `<b class="n">${x}</b>`)}</p>${fatti([[cd, "CD"], [segno(bonus), "Costituzione"]])}` });
    },
    comandi: () => { const giu = serveSulDado(cd, ctx.X.saves.cos).serve > 20; return [
      { id: "persa", nome: "Persa", tono: giu ? "up" : "", fai: p => { p.via(); ctx.conAnnulla({ conc: "" }, `Concentrazione su ${su} persa`); } },
      { id: "tenuta", nome: "Mantenuta", tono: giu ? "" : "up", fai: p => p.via() }]; },
  });
}

/** «Dove sta»: le sezioni dello zaino per la pagina di un oggetto. t: com'è scritto nello zaino. */
export const doveSta = (ctx, ora, aggiungi) => `<div class="app isola dove" style="${tinte(ctx.C.stemma)}"><div class="d-voci"><h3>Dove sta</h3><div class="chips">${sezioniDi(ctx.S).map(s => `<button type="button" class="chip" aria-pressed="${ora === s.id}" data-dove="${esc(s.id)}">${esc(s.nome)}</button>`).join("")}<button type="button" class="chip nuova" data-dove-nuova>${ico("piu")}Nuova</button></div>${aggiungi ? `<div class="campo scrivi-n"><input placeholder="Come si chiama" maxlength="40" aria-label="Il nome della sezione" data-dove-nome><button type="button" class="b" data-dove-crea>Crea</button></div>` : ""}</div></div>`;
