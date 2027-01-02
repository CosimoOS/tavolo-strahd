/* Il Diario del gruppo, senza schermo: che cos'è una voce, chi propone, chi pubblica. La pagina sta in js/diario.js.
   Chi gioca propone (proposte/<il suo accesso>/voci/<ora>), il master sceglie che cosa pubblicare (diario/<ora>). Le note personali restano
   sulla scheda e qui non arrivano mai da sole. Chi può fare che cosa lo decide firestore.rules, non questo file.
   Ogni passaggio è una transazione: serve la rete, e senza dà errore invece di dire «fatto». */
export const DIARIO = "diario";
export const PROPOSTE = accesso => `proposte/${accesso}/voci`;
export const MASSIMO = { titolo: 60, testo: 600, spunto: 160 };   // gli stessi numeri sono in firestore.rules

export const pulita = v => Object.fromEntries(Object.entries(MASSIMO).map(([k, n]) => [k, String(v[k] || "").trim().slice(0, n)]));
/** Che cosa manca per mandarla, o "" se è a posto. */
export const manca = v => { const p = pulita(v); return !p.titolo ? "Scrivi un titolo" : !p.testo ? "Scrivi che cosa è successo" : ""; };

const recenti = l => l.sort((a, b) => b.t - a.t);
/** Le voci da mostrare, la più recente per prima. */
export const voci = raccolta => recenti(raccolta.filter(x => x.dati && x.dati.titolo && !x.dati.tolta).map(x => ({ ...x.dati, id: x.id })));
/** Le proposte che aspettano il master, da { accesso: raccolta }, la più vecchia per prima. */
export const daLeggere = perChi => Object.entries(perChi).flatMap(([da, r]) => voci(r).filter(v => v.stato === "proposta").map(v => ({ ...v, da }))).sort((a, b) => a.t - b.t);

const dove = p => `${PROPOSTE(p.da)}/${p.id}`;
/** Chi gioca manda una proposta al master. */
export const proponi = (a, accesso, v, t = Date.now()) => a.transazione([`${PROPOSTE(accesso)}/${t}`], ([c]) => c ? null : [{ dati: { ...pulita(v), t, stato: "proposta" } }]);
/** Il master pubblica: una voce nuova, una proposta (che si pubblica una volta sola) o la correzione di una voce che c'è già. Falso se intanto è cambiata. */
export function pubblica(a, v, { voce, proposta, t = Date.now() } = {}) {
  if (voce) return a.transazione([`${DIARIO}/${voce.id}`], ([c]) => !c || c.tolta ? null : [{ campi: pulita(v) }]);
  if (proposta) return a.transazione([`${DIARIO}/${t}`, dove(proposta)], ([c, p]) => c || !p || p.stato !== "proposta" ? null : [{ dati: { ...pulita(v), t, da: proposta.da } }, { campi: { stato: "pubblicata" } }]);
  return a.transazione([`${DIARIO}/${t}`], ([c]) => c ? null : [{ dati: { ...pulita(v), t } }]);
}
/** Il master non la pubblica. */
export const rifiuta = (a, p) => a.transazione([dove(p)], ([c]) => !c || c.stato !== "proposta" ? null : [{ campi: { stato: "no" } }]);
/** Il master toglie una voce: il testo se ne va, resta il segno che c'era. */
export const togli = (a, v) => a.transazione([`${DIARIO}/${v.id}`], ([c]) => c ? [{ dati: { t: c.t, tolta: true } }] : null);
