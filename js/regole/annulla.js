/* «Annulla» dopo una modifica: si ricordano solo le voci della scheda che sono cambiate, così nel frattempo il resto (i PF che
   toglie il master, una pozione bevuta) può andare avanti e non torna indietro con loro. Funzioni pure, provate da test/annulla.test.js. */
import { clone } from "./base.js";

const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Che cosa è cambiato tra due versioni della scheda → { era: { voce: com'era }, nuove: [voci che prima non c'erano] } */
export function differenze(prima, dopo) {
  const era = {}, nuove = [];
  Object.keys(prima).forEach(k => { if (!uguali(prima[k], dopo[k])) era[k] = clone(prima[k]); });
  Object.keys(dopo).forEach(k => { if (!(k in prima)) nuove.push(k); });
  return { era, nuove };
}
/** Rimette sulla scheda S (che cambia) solo quelle voci. */
export function rimetti(S, { era, nuove }) {
  nuove.forEach(k => { delete S[k]; });
  return Object.assign(S, clone(era));
}
