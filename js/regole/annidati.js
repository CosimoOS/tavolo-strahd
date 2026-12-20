/* Elenchi dentro elenchi. Funzioni pure, provate da test/annidati.test.js.
   L'archivio vero (Firestore) rifiuta un elenco messo direttamente dentro un altro elenco: [["Lingue", "Comune"]].
   Le righe «titolo, testo» della scheda sono fatte proprio così. Quindi, solo al confine con Firestore (js/archivio.js):
   prima di scrivere ogni elenco interno diventa { _elenco: [...] }, e leggendo torna com'era.
   Chi non ha elenchi annidati resta identico: i documenti già salvati non cambiano. */
const CHIAVE = "_elenco";
const semplice = v => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };

/** Prima di scrivere: nessun elenco resta direttamente dentro un altro. */
export function incarta(v, dentroElenco = false) {
  if (Array.isArray(v)) { const a = v.map(x => incarta(x, true)); return dentroElenco ? { [CHIAVE]: a } : a; }
  if (v && typeof v === "object" && semplice(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, incarta(x)]));
  return v;
}

/** Dopo aver letto: gli elenchi incartati tornano elenchi. */
export function scarta(v) {
  if (Array.isArray(v)) return v.map(scarta);
  if (v && typeof v === "object" && semplice(v)) {
    const chiavi = Object.keys(v);
    if (chiavi.length === 1 && chiavi[0] === CHIAVE && Array.isArray(v[CHIAVE])) return v[CHIAVE].map(scarta);
    return Object.fromEntries(chiavi.map(k => [k, scarta(v[k])]));
  }
  return v;
}
