/* I ritratti che questo telefono conosce, per nome-chiave. Li mette qui chi legge il gruppo (js/personaggi/index.js) e, per il master, chi legge il bestiario
   (js/nemici.js). Lo stemma di chi ha un ritratto porta il suo nome-chiave in fondo alla parola («pesce@rombosogliola»): così ogni posto dell'app che
   disegna uno stemma mostra il ritratto senza saperlo (js/stemmi.js), e chi non ce l'ha resta com'era. */
import { pronto, soloStemma, valido } from "../regole/ritratti.js";
import { CLASSI_PRONTE } from "./immagini.js";

const elenchi = new Map();
/** Dove sta un ritratto pronto; "" se questa versione dell'app non ce l'ha: allora resta lo stemma. */
export const indirizzoPronto = (testo, ci = CLASSI_PRONTE) => ci.includes(pronto(testo)) ? `img/classi/${pronto(testo)}.jpg` : "";
/* nelle pagine si scrive un indirizzo corto, non le migliaia di lettere dell'immagine: si fa una volta sola per ogni immagine */
function indirizzo(testo) {
  if (pronto(testo)) return indirizzoPronto(testo);
  if (typeof document === "undefined") return testo;
  try {
    const p = testo.indexOf(","), b = atob(testo.slice(p + 1)), byte = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) byte[i] = b.charCodeAt(i);
    return URL.createObjectURL(new Blob([byte], { type: testo.slice(5, testo.indexOf(";")) }));
  } catch (_) { return ""; }
}
/** I ritratti di un elenco ({ chi: testo }), al posto di quelli che aveva. */
export function impostaRitratti(elenco, chi) {
  const prima = elenchi.get(elenco) || new Map(), ora = new Map();
  Object.entries(chi || {}).forEach(([id, testo]) => {
    if (!valido(testo)) return; const p = prima.get(id), r = p && p.testo === testo ? p : { testo, dove: indirizzo(testo) }; if (r.dove) ora.set(id, r);
  });
  elenchi.set(elenco, ora);
}
/** L'indirizzo dell'immagine di qualcuno, "" se non ne ha una. */
export function ritrattoDi(chi) { for (const e of elenchi.values()) { const r = e.get(chi); if (r) return r.dove; } return ""; }
/** La parola del suo stemma, con di chi è solo se ha un ritratto. */
export const conChi = (parola, chi) => ritrattoDi(chi) ? `${soloStemma(parola)}@${chi}` : parola;
