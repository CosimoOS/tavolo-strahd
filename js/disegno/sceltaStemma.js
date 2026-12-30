/* Scegliere uno stemma: la figura e il colore. Lo stesso pezzo per chi crea un personaggio e per chi lo cambia dopo. */
import { COLORI_STEMMA, FIGURE_STEMMA, stemmaDi, tinte, vociStemma } from "../stemmi.js";
import { FIGURE } from "./figure.js";
import { esc } from "./pezzi.js";

const parola = f => f.replaceAll("-", " ");
export const sceltaStemma = tipo => { const v = vociStemma(tipo);
  return `<div class="figure" role="group" aria-label="La figura">${FIGURE_STEMMA.map(f => `<button type="button" aria-pressed="${v.figura === f}" data-figura="${f}" aria-label="${esc(parola(f))}" title="${esc(parola(f))}"><svg viewBox="0 0 100 100" aria-hidden="true">${FIGURE[f]}</svg></button>`).join("")}</div>
    <div class="colori" role="group" aria-label="Il colore">${COLORI_STEMMA.map(c => `<button type="button" aria-pressed="${v.colore === c}" data-colore="${c}" aria-label="${c}" title="${c}"><i style="${tinte(c)}"></i></button>`).join("")}</div>`; };
/** Un tocco sulla scelta → lo stemma nuovo, null se il tocco non era suo. nome: per chi non ha ancora una figura, l'iniziale. */
export function toccoStemma(tipo, b, nome = "") {
  const v = vociStemma(tipo), { figura, colore } = b.dataset; if (!figura && !colore) return null;
  return stemmaDi(figura || v.figura || nome, colore || v.colore);
}
