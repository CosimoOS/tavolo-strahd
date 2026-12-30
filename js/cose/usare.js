/* Usare una cosa dello zaino: contarne le cariche, metterla in sintonia, indossarla. Sono gli stessi pezzi nella pagina dell'oggetto
   (oggetto.js) e in quella dell'attacco che si fa con lui (attacco.js): il conto delle cariche è uno solo. */
import { confronta, inBreve } from "../regole/confronta.js";
import { aCariche, tornaUsi } from "../regole/oggetti.js";
import { conMassimo } from "../regole/pf.js";
import { cambiaSintonia, indossaOggetto, maxSintonia } from "../regole/zaino.js";
import { esc, parte } from "./pagina.js";

export const frase = (...v) => v.filter(Boolean).join(". ");
/** La pagina parla a chi porta l'oggetto; al master che guarda la scheda di un altro parla di lui. */
export const parla = (ctx, tu, altro) => ctx.master ? altro : tu;

/** Il titoletto delle cariche: «Cariche», «Usi» per le cose comuni, «Si usa una volta» se è una sola. */
export const titoloCariche = (d, max) => max === 1 ? "Si usa una volta" : aCariche(d) ? "Cariche" : "Usi";
/** Quante ne restano, con − e +, e quando tornano. d: che cos'è l'oggetto · uso: { k, max, restano } */
export function caricheHtml(d, { k, max, restano }) {
  const una = aCariche(d) ? "carica" : "uso";
  return parte(titoloCariche(d, max), `<div class="cosa-num"><button type="button" class="btn step" data-o-usa="1" aria-label="Spendi: 1 ${una}"${restano ? "" : " disabled"}>−</button><b class="num" aria-live="polite">${restano}<small> di ${max}</small></b><button type="button" class="btn step" data-o-usa="-1" aria-label="Rimetti: 1 ${una}"${restano < max ? "" : " disabled"}>+</button></div>
      <p class="cosa-nota centro" data-k="${esc(k)}">${esc(tornaUsi({ ...d.usi, max }, aCariche(d)))}.</p>`);
}
/** Toccato − o +: che cosa cambia sulla scheda (si contano quelle spese). */
export const spese = ({ k, max, restano }, n) => ({ [k]: Math.max(0, Math.min(max, max - restano + n)) });

/** La scheda cambia e la pagina resta aperta: un avviso dice che cosa è cambiato nei numeri. */
export function cambiaQui(ctx, p, N, detto) {
  const M = conMassimo(ctx.S, { ...ctx.S, ...N }), v = inBreve(confronta(ctx.C, ctx.S, M));
  ctx.salva(M); p.disegna(); ctx.avvisa(frase(detto, v), 4000);
}
/** Mette in sintonia la cosa scritta così nello zaino, o le toglie la sintonia. Se i posti sono finiti lo dice, e non cambia niente. */
export function sintonia(ctx, p, t, nome) {
  const max = maxSintonia(ctx.S, ctx.C), q = cambiaSintonia(ctx.S.attuned || [], t, max);
  if (q.esito === "piena") return ctx.avvisa(`${parla(ctx, "Hai", "Ha")} già ${max} ${max === 1 ? "oggetto" : "oggetti"} in sintonia: prima toglila a un altro.`, 4500);
  cambiaQui(ctx, p, { attuned: q.inSintonia }, q.esito === "messa" ? `In sintonia: ${nome}` : `Sintonia tolta: ${nome}`);
}
/** Indossa la cosa al posto i dello zaino, o se la toglie. */
export function indossa(ctx, p, i) { const q = indossaOggetto(ctx.S, i); cambiaQui(ctx, p, q.campi, q.messo ? `Addosso: ${q.nome}` : `Tolto di dosso: ${q.nome}`); }
