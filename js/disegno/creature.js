/* Il segno di una creatura del master: un rombo del colore della sua specie, con la sua figura (js/regole/specie.js). Se la specie non si sa, il rombo di
   ferro con l'iniziale. Se il master le ha dato un ritratto si vede quello, e se no l'immagine del suo tipo, quando c'è (js/disegno/immagini.js). Nel bestiario ce ne sono centinaia insieme: ogni disegno si scrive una volta sola in cima alla pagina, e le righe lo richiamano. */
import { FIGURE } from "./figure.js";
import { gemma, rombo } from "../stemmi.js";
import { chiaveSpecie, immagineDi, segnoDi } from "../regole/specie.js";
import { IMMAGINI } from "./immagini.js";
import { impostaRitratti, ritrattoDi } from "./ritratti.js";

const FUORI = "M50 7 93 59 50 111 7 59z", DENTRO = "M50 18.500 83.500 59 50 99.500 16.500 59z";
const pronti = new Set();
let casa = null;
function simbolo({ specie, figura, campo, filo }) {
  const id = `cr-${chiaveSpecie(specie)}-${figura.replace(/ /g, "-")}`; if (pronti.has(id)) return id;
  if (!casa) { document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"></svg>`); casa = document.body.firstElementChild; }
  casa.insertAdjacentHTML("beforeend", `<symbol id="${id}" viewBox="0 0 100 118"><path d="${FUORI}" fill="${campo}" stroke="${filo}" stroke-width="5"/><g transform="translate(50 59) scale(.47) translate(-50 -50)" fill="${filo}" style="--pieno:${filo};--incavo:${campo}">${FIGURE[figura]}</g></symbol>`);
  pronti.add(id); return id;
}
/* i nomi-chiave delle creature non si devono confondere con quelli dei personaggi */
const chiave = id => `creatura:${id}`;
/** I ritratti dati dal master: { modello: immagine scritta come testo }. */
export const impostaRitrattiCreature = r => impostaRitratti("creature", Object.fromEntries(Object.entries(r || {}).map(([id, t]) => [chiave(id), t])));
/** Il ritratto di un modello, "" se il master non gliene ha dato uno. */
export const ritrattoCreatura = id => ritrattoDi(chiave(id));
const volto = c => { const suo = ritrattoCreatura(c.id); if (suo) return suo; const k = immagineDi(c, IMMAGINI); return k && `img/creature/${k}.jpg`; };
/** Il segno nelle righe: piatto e leggero. */
export function segno(c) { const v = volto(c); if (v) return gemma(v, { piatto: true }); const s = segnoDi(c); return s ? `<svg class="ste" viewBox="0 0 100 118" aria-hidden="true"><use href="#${simbolo(s)}"/></svg>` : rombo(c.nome, { piatto: true }); }
/** Il segno in testa alla sua pagina: grande, con la luce e il filo interno come gli stemmi. */
export function segnoGrande(c) {
  const v = volto(c); if (v) return gemma(v);
  const s = segnoDi(c); if (!s) return rombo(c.nome);
  const m = "translate(50 59) scale(.44) translate(-50 -50)", d = FIGURE[s.figura], g = (tinta, buco, altro = "") => `<g transform="${m}${altro}" fill="${tinta}" style="--pieno:${tinta};--incavo:${buco}">${d}</g>`;
  return `<svg class="ste" viewBox="0 0 100 118" aria-hidden="true"><path d="${FUORI}" fill="${s.campo}" stroke="${s.filo}" stroke-width="3.600"/><path d="${FUORI}" fill="url(#t-lume)"/><path d="${FUORI}" fill="url(#t-ombra)"/><path d="${DENTRO}" fill="none" stroke="${s.filo}" stroke-width="1.100" opacity=".7"/>
    <g opacity=".42">${g("#000", "transparent", " translate(0 3.600)")}</g>${g(s.filo, s.campo)}</svg>`;
}
