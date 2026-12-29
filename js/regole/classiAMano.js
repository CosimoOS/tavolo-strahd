/* Classi e livelli scritti a mano, senza passare dalla salita. Funzioni pure, provate da test/aMano.test.js.
   righe: [{ id: "guerriero", lv: 6 }, { id: "paladino", lv: 1 }], nell'ordine in cui si sono prese. */
import { mod, clone } from "./base.js";
import { pfTalenti } from "./aumenti.js";

/** La scheda con quelle classi. pf: i PF massimi seguono i livelli (la media del dado più la Costituzione, e ciò che danno razza e
    talenti); se no restano quelli scritti. null se non c'è nessuna classe o si passa il 20. */
export function conClassi(C, S, righe, { pf = true } = {}) {
  const tenute = righe.filter(r => r.lv > 0), level = tenute.reduce((n, r) => n + r.lv, 0);
  if (!tenute.length || level > 20) return null;
  const N = clone(S), sola = tenute.length === 1 && tenute[0].id === C.classeDiPartenza;
  N.level = level; N.livelli = sola ? null : Object.fromEntries(tenute.map(r => [r.id, r.lv]));
  /* una classe che non c'è più si porta via la sua sottoclasse */
  const sotto = Object.fromEntries(Object.entries(S.sottoclassi || {}).filter(([id]) => tenute.some(r => r.id === id)));
  N.sottoclassi = Object.keys(sotto).length ? sotto : null;
  /* «Annulla l'ultimo livello» deve tornare indietro, mai avanti */
  N.history = (S.history || []).filter(h => h.level < level);
  if (pf) {
    const prima = Object.fromEntries(C.classiPerLivello(S).map(c => [c.id, c.livello])), ora = Object.fromEntries(tenute.map(r => [r.id, r.lv]));
    const inPiu = mod(S.scores.cos) + pfTalenti(S) + (C.pfRazza || 0);
    const pfDi = (id, lv) => lv * (C.pfMediaDi(id) + inPiu);
    const diff = [...new Set([...Object.keys(prima), ...Object.keys(ora)])].reduce((t, id) => t + pfDi(id, ora[id] || 0) - pfDi(id, prima[id] || 0), 0)
      + C.pfSottoclassi(N) - C.pfSottoclassi(S);
    N.maxhp = Math.max(1, S.maxhp + diff); N.hp = diff > 0 ? S.hp + diff : Math.min(S.hp, N.maxhp);
  }
  N.dv = Math.min(S.dv || 0, level);
  return N;
}
