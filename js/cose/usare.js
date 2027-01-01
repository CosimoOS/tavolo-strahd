/* Usare una cosa dello zaino: contarne le cariche, metterla in sintonia, indossarla. Sono gli stessi pezzi nella pagina dell'oggetto
   (oggetto.js) e in quella dell'attacco che si fa con lui (attacco.js): il conto delle cariche è uno solo. */
import { armaDellInventario, conPronta } from "../regole/attacchi.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { aCariche, tornaUsi } from "../regole/oggetti.js";
import { conMassimo } from "../regole/pf.js";
import { cambiaSintonia, indossaOggetto, maxSintonia, rigaZaino } from "../regole/zaino.js";
import { interr, lista } from "../disegno/pezzi.js";
import { esc, isola, parte } from "./pagina.js";

export const frase = (...v) => v.filter(Boolean).join(". ");
/** La pagina parla a chi porta l'oggetto; al master che guarda la scheda di un altro parla di lui. */
export const parla = (ctx, tu, altro) => ctx.master ? altro : tu;

/** Gli interruttori di una cosa: pronta, in sintonia, addosso. v: [nome, attributi, acceso?, che cosa vuol dire finché è spento]. */
export const interruttori = (ctx, v) => v.length ? isola(ctx, lista(v.map(([n, att, si, s]) => `<div class="riga ferma"><span><b>${n}</b>${s && !si ? `<small>${esc(s)}</small>` : ""}</span>${interr(att, si, n)}</div>`))) : "";
/** «Pronta», per l'arma scritta così nell'inventario: vuoto se non è un'arma. att: l'attributo dell'interruttore. */
export function interruttorePronta(ctx, t, att) {
  const a = ctx.catalogo || !t ? null : armaDellInventario(ctx.S, ctx.X, t);
  return a ? ["Pronta", att, a.pronta, a.n ? "Riposta: non è tra gli attacchi." : "Non è tra gli attacchi. Accendendola ci va, con i suoi numeri già scritti."] : null;
}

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
/** L'interruttore «pronta» dell'arma scritta così: la mette tra gli attacchi, o la ripone com'è. Falso se l'app non sa i suoi numeri: allora si
    scrivono a mano, e non cambia niente. */
export function impugna(ctx, p, t) {
  const era = armaDellInventario(ctx.S, ctx.X, t), si = !(era && era.pronta), N = conPronta(ctx.S, t, si), nome = rigaZaino(t, []).nome; if (N === ctx.S) return false;
  cambiaQui(ctx, p, { weapons: N.weapons }, si ? `${nome}: adesso è tra gli attacchi` : `${nome}: non è più tra gli attacchi`); return true;
}
