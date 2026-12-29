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
