/* Cambiare un pezzo di un documento senza riscriverlo tutto. Funzioni pure, provate da test/campi.test.js.
   "personaggi.lia" = la voce lia dentro personaggi, come nei percorsi di Firestore (updateDoc).
   Così due telefoni che cambiano cose diverse dello stesso documento non si cancellano a vicenda. */

/** Al posto di un valore: quella voce va tolta. L'archivio vero lo traduce in deleteField(). */
export const CANCELLA = Symbol("cancella");

/** Il documento con i campi cambiati; quello di prima resta com'era. */
export function conCampi(doc, campi) {
  let out = { ...(doc || {}) };
  for (const [percorso, valore] of Object.entries(campi)) out = metti(out, percorso.split("."), valore);
  return out;
}
function metti(o, [k, ...resto], v) {
  if (resto.length) {
    const dentro = o[k] && typeof o[k] === "object" ? o[k] : null;
    if (!dentro && v === CANCELLA) return o;
    return { ...o, [k]: metti({ ...(dentro || {}) }, resto, v) };
  }
  if (v !== CANCELLA) return { ...o, [k]: v };
  const { [k]: via, ...altri } = o;
  return altri;
}

/** Due valori sono lo stesso valore? L'archivio può ridare le voci di un oggetto in un altro ordine: non conta. */
export function uguali(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && uguali(a[x], b[x]));
}
/** I campi da passare ad aggiorna() per andare da un documento all'altro: solo le voci diverse, CANCELLA per quelle tolte.
    shortcut: ogni voce della scheda va intera (le monete, l'inventario); se due persone cambiano la stessa voce nello stesso momento resta l'ultima. */
export const cambiati = (prima, dopo) => Object.fromEntries([...new Set([...Object.keys(prima), ...Object.keys(dopo)])]
  .filter(k => !uguali(prima[k], dopo[k])).map(k => [k, k in dopo ? dopo[k] : CANCELLA]));
