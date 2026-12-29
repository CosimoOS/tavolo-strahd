/* Un effetto in corso: un bonus che va e viene, un valore messo a mano, una resistenza, un promemoria.
   Si aggiunge, si corregge toccandolo, si toglie. Le regole stanno in regole/modifiche.js. */
import { COSE, TIPI_DANNO, aggiungiEffetto, cambiaEffetto, coseDi, descrivi, togliEffetto } from "../regole/modifiche.js";
import { chiave, portati } from "../regole/armature.js";
import { rigaZaino } from "../regole/zaino.js";
import { conMassimo } from "../regole/pf.js";
import { inBreve, confronta } from "../regole/confronta.js";
import { numero } from "../regole/numeri.js";
import { apriPagina, esc } from "./pagina.js";

const DURATE = { sempre: "finché lo togli", riposo: "fino al riposo lungo", conc: "con la concentrazione" };
/** Un effetto legato a un oggetto vale solo finché lo porti: indossato o in sintonia, e ancora nello zaino. */
const vale = (S, e) => e.dura !== "oggetto" || portati(S).includes(e.oggetto);
/* il nome di un oggetto com'è scritto nello zaino (se non c'è più, quello ricordato) */
const nomeOggetto = (S, k) => { const t = S.inv.find(x => chiave(x) === k), n = String(k || ""); return t ? rigaZaino(t, []).nome : n.charAt(0).toUpperCase() + n.slice(1); };

/** La riga di un effetto, nella scheda e nella pagina di un numero: si tocca per correggerlo, «Togli» lo toglie subito. */
export function rigaEffetto(ctx, e) {
  const { S } = ctx, spento = !vale(S, e), cosa = descrivi(e), quale = e.dura === "oggetto" && nomeOggetto(S, e.oggetto);
  const dura = quale ? (spento ? `spento: non porti ${quale}` : `finché porti ${quale}`) : e.dura === "conc" && e.perConc ? `finché dura ${e.perConc}` : DURATE[e.dura] || DURATE.sempre;
  return `<div class="eff-riga${spento ? " spento" : ""}"><button type="button" class="riga-t apre" data-apri="eff:${esc(e.id)}"><b>${esc(e.nome)}</b><small>${e.nome === cosa ? "" : `${esc(cosa)} · `}${esc(dura)}</small></button>
    <button class="btn link" type="button" data-eff-togli="${esc(e.id)}" aria-label="Togli ${esc(e.nome)}">Togli</button></div>`;
}
/** Le cose che un effetto può cambiare, divise per gruppo come le vuole un modulo. ok: quali tenere. */
export const gruppiCose = (ok = () => true) => { const v = COSE.filter(ok); return [...new Set(v.map(c => c.gruppo))].map(g => [g, v.filter(c => c.gruppo === g).map(c => [c.id, c.nome])]); };
/* i PF seguono il massimo quando l'effetto lo cambia */
const conPf = (S, effetti) => conMassimo(S, { ...S, effetti });

/** Che cosa cambia, come e di quanto: gli stessi campi per un effetto in corso e per il bonus di un oggetto. e: com'è scritto adesso, se c'è.
    → { campi, valori(cosa: già scelta), cambia(v, campo), manca(v), dati(v): { cosa, come, n, testo } } */
export function campiCosa(ctx, e = null) {
  const di = v => coseDi(v.cosa) || {}, passo = v => di(v).passo || 1, inTesto = v => !!di(v).testo, come = v => di(v).soloFisso ? "fisso" : inTesto(v) ? "piu" : v.come, preciso = v => !inTesto(v) && come(v) !== "piu";
  /* il numero com'è adesso: da lì si parte per scriverne un altro (nel catalogo del master non c'è una scheda: si parte da 10) */
  const adesso = v => { const X = ctx.X, x = X && numero(ctx.C, ctx.S, X, v.cosa); return x ? x.valore : X ? 0 : 10; };
  const tipi = v => v.cosa === "nores" && ctx.X ? [...new Set([...ctx.X.res, ...(e && e.cosa === "nores" ? [e.testo] : [])])] : TIPI_DANNO;
  const partenza = v => { const f = di(v).soloFisso; v.come = f ? "fisso" : "piu"; v.n = f ? adesso(v) : passo(v); v.tipo = inTesto(v) && v.cosa !== "nota" ? tipi(v)[0] || "" : ""; };
  return {
    campi: [
      { id: "cosa", tipo: "scelta", etichetta: "Che cosa cambia", gruppi: gruppiCose() },
      { id: "come", tipo: "seg", etichetta: "Come", opzioni: [["piu", "Più o meno"], ["fisso", "Diventa"], ["almeno", "Almeno"]], aiuto: v => v.come === "almeno" ? "Se è già più alto non cambia." : "", se: v => !inTesto(v) && di(v).fisso && !di(v).soloFisso },
      { id: "n", tipo: "numero", etichetta: v => !preciso(v) ? "Quanto in più, o in meno" : come(v) === "almeno" ? "Sale fino a" : "Il numero diventa", segno: v => !preciso(v), passo, min: v => preciso(v) ? 0 : -60, max: v => v.cosa === "pf" ? 300 : 60, se: v => !inTesto(v) },
      { id: "tipo", tipo: "scelta", etichetta: v => v.cosa === "nores" ? "Quale resistenza non hai più" : "A quale danno resisti", opzioni: v => { const t = tipi(v); return t.length ? t.map(x => [x, x]) : [["", "Adesso non ne hai"]]; }, se: v => v.cosa === "res" || v.cosa === "nores" },
      { id: "nota", tipo: "area", etichetta: "Che cosa ricordare", righe: 3, max: 300, segnaposto: "Es. la notte non recupera i PF finché non spezza la maledizione", se: v => v.cosa === "nota" },
    ],
    valori(cosa) {
      if (e) return { cosa: e.cosa, come: ["fisso", "almeno"].includes(e.come) ? e.come : "piu", n: +e.n || 0, tipo: e.cosa === "nota" ? "" : e.testo || "", nota: e.cosa === "nota" ? e.testo || "" : "" };
      const v = { cosa: coseDi(cosa) ? cosa : "ca", nota: "" }; partenza(v); return v;
    },
    cambia(v, k) { if (k === "cosa") partenza(v); else if (k === "come") v.n = v.come === "piu" ? passo(v) : adesso(v); },
    manca: v => v.cosa === "nota" ? (v.nota.trim() ? "" : "Scrivi che cosa c'è da ricordare.") : inTesto(v) ? (v.tipo ? "" : "Non c'è una resistenza da togliere.") : !preciso(v) && !v.n ? "Un bonus di zero non cambia niente: porta il numero più su o più giù." : "",
    dati: v => ({ cosa: v.cosa, come: come(v), n: inTesto(v) ? 0 : v.n, testo: v.cosa === "nota" ? v.nota.trim() : inTesto(v) ? v.tipo : "" }),
  };
}
/** La scheda senza quell'effetto. */
export const senzaEffetto = (S, id) => conPf(S, togliEffetto(S, id));

/** Apre un effetto: id di uno che c'è già, o null per uno nuovo. cosa: già scelta (il numero da cui si arriva). */
export function apriEffetto(ctx, id = null, { cosa = "ca", indietro = null } = {}) {
  const { S } = ctx, e = id && (S.effetti || []).find(x => x.id === id), che = campiCosa(ctx, e);
  const oggetti = [...new Map(S.inv.map(t => [chiave(t), rigaZaino(t, []).nome]))];
  const durate = [["sempre", "Finché lo tolgo io"], ["riposo", "Fino al riposo lungo"], ...(S.conc || (e && e.dura === "conc") ? [["conc", `Finché dura ${(e && e.perConc) || S.conc || "la concentrazione"}`]] : []), ...(oggetti.length ? [["oggetto", "Finché porto un oggetto"]] : [])];
  const dati = v => ({ nome: v.nome, ...che.dati(v), dura: v.dura, perConc: v.dura === "conc" ? (e && e.perConc) || S.conc || "" : "", oggetto: v.dura === "oggetto" ? v.oggetto : "" });
  return apriPagina(ctx, {
    indietro,
    modulo: {
      titolo: e ? e.nome : "Un bonus o un effetto", si: e ? "Salva" : "Aggiungi",
      aiuto: e ? "" : "Un incantesimo, una pozione, un oggetto, una condizione del master: finché c'è, i numeri lo contano. Quando lo togli tornano com'erano.",
      campi: [
        ...che.campi,
        { id: "dura", tipo: "scelta", etichetta: "Quanto dura", opzioni: durate },
        { id: "oggetto", tipo: "scelta", etichetta: "Quale oggetto", opzioni: oggetti, se: v => v.dura === "oggetto", aiuto: "Vale mentre lo indossi o è in sintonia: se lo togli o lo perdi si spegne da solo, e torna quando lo riprendi." },
        { id: "nome", tipo: "testo", etichetta: "Come si chiama", max: 40, segnaposto: v => v.cosa === "nota" ? "Maledizione, promessa, licantropia…" : "Scudo della fede, pozione, benedizione…" },
      ],
      valori: () => ({ ...che.valori(cosa), dura: (e && e.dura) || "sempre", oggetto: (e && e.oggetto) || (oggetti[0] || [""])[0], nome: !e || e.nome === descrivi(e) ? "" : e.nome }),
      cambia: che.cambia,
      manca: v => che.manca(v) || (v.dura === "oggetto" && !v.oggetto ? "Scegli l'oggetto." : ""),
      dopo: v => conPf(ctx.S, e ? cambiaEffetto(ctx.S, e.id, dati(v)) : aggiungiEffetto(ctx.S, dati(v))),
      detto: (v, N) => { const fatto = N.effetti.find(x => x.id === (e ? e.id : N.effetti.at(-1).id)); return [fatto.nome, inBreve(confronta(ctx.C, ctx.S, N))].filter(Boolean).join(". "); },
      ...(e ? { togli: { nome: "Togli", dopo: () => senzaEffetto(ctx.S, e.id), detto: `Tolto: ${e.nome}` } } : {}),
    },
  });
}

/** I numeri corretti a mano (il + e il − della loro pagina), tutti insieme: si riportano com'erano uno per uno. */
export function apriCorrezioni(ctx, apriNumero, { indietro = null } = {}) {
  const qui = () => apriCorrezioni(ctx, apriNumero, { indietro }), mie = () => (ctx.S.effetti || []).filter(e => e.mano);
  return apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Numeri corretti a mano</h2><p class="aiuto">La differenza rispetto a quello che calcola l'app resta anche salendo di livello.</p>
      ${mie().length ? `<div class="cosa-lista">${mie().map(e => `<div class="eff-riga"><button type="button" class="riga-t apre" data-c-num="${esc(e.cosa)}"><b>${esc(descrivi(e))}</b></button><button type="button" class="btn link" data-eff-togli="${esc(e.id)}">Riporta com'era</button></div>`).join("")}</div>` : `<p class="cosa-nota">Nessuno: li calcola tutti l'app.</p>`}`,
    tocco(b, p) {
      if (b.dataset.cNum) apriNumero(ctx, b.dataset.cNum, { indietro: qui });
      else if (b.dataset.effTogli) { ctx.salva(senzaEffetto(ctx.S, b.dataset.effTogli)); p.disegna(); }
      else return false;
      return true;
    },
  });
}
