/* Salire di livello e completare il 1° livello: cosa cambia sulla scheda. Funzioni pure, provate da test/salita.test.js.
   La finestra del livello (scheda.js) raccoglie le scelte; qui si scrivono sulla scheda.

   st     cosa porta il livello: C.passo(S, classe, sottoclasse scelta) → { id, pfMedia, pfExtra, … }
   fatto  ciò che si è scelto: { asi?, stile?, cambio?: { togli, metti }, voci?: [{ id, valore }], sottoclasse? }
            asi: { abil: ["for", "cos"], step: 1 }  oppure  { feat: "robusto", scelta?: "sag", abilita?: ["Atletica"] } */
import { mod, clone } from "./base.js";
import { talento } from "./talenti.js";

/** PF massimi che i talenti danno a ogni livello (Robusto). */
export const pfTalenti = S => (S.asi || []).reduce((n, a) => n + (((talento(a.feat) || {}).effetti || {}).pfLivello || 0), 0);

/** I PF massimi che porta il livello, prima di ogni scelta: per l'anteprima nella finestra. */
export const pfDelLivello = (S, st) => st.pfMedia + (st.pfExtra || 0) + mod(S.scores.cos) + pfTalenti(S);

/* stile, cambio di stile, scelte e sottoclasse: uguali per la salita e per il 1° livello da completare */
function conScelte(N, st, fatto, livello) {
  if (fatto.stile) N.styles = [...N.styles, fatto.stile];
  if (fatto.cambio && fatto.cambio.togli && fatto.cambio.metti) N.styles = N.styles.map(x => x === fatto.cambio.togli ? fatto.cambio.metti : x);
  N.scelte = [...(N.scelte || []), ...(fatto.voci || []).map(v => ({ livello, classe: st.id, id: v.id, valore: v.valore }))];
  if (fatto.sottoclasse) N.sottoclassi = { ...(N.sottoclassi || {}), [st.id]: fatto.sottoclasse };
}

/** La scheda dopo il passaggio di livello. livelli: i livelli per classe dopo la salita (C.livelliDopo), null per chi ha
    una classe sola. → { stato: la scheda nuova (quella di partenza non si tocca), pf: i PF massimi guadagnati } */
export function sali(S, st, fatto = {}, livelli = null) {
  const N = clone(S), L = S.level + 1, cosPrima = mod(S.scores.cos), talentiPrima = pfTalenti(S);
  const prima = { level: S.level, maxhp: S.maxhp, scores: clone(S.scores), styles: clone(S.styles), asi: clone(S.asi || []),
    scelte: clone(S.scelte || []), livelli: clone(S.livelli || null), sottoclassi: clone(S.sottoclassi || null) };
  N.asi = N.asi || [];
  const a = fatto.asi;
  if (a && a.feat) {
    const t = talento(a.feat), ab = t && t.piu1 ? (t.piu1.length === 1 ? t.piu1[0] : a.scelta) : null;
    if (ab) N.scores[ab] = Math.min(20, N.scores[ab] + 1);
    N.asi.push({ level: L, feat: a.feat, ...(ab ? { scelta: ab } : {}), ...(a.abilita && a.abilita.length ? { abilita: a.abilita.slice() } : {}) });
  } else if (a && a.abil) {
    a.abil.forEach(k => { N.scores[k] = Math.min(20, N.scores[k] + a.step); });
    N.asi.push({ level: L, abil: a.abil.slice(), step: a.step });
  }
  conScelte(N, st, fatto, L);
  if (livelli) N.livelli = livelli;
  /* PF: media del dado + Costituzione (+ ciò che danno razza e sottoclasse); se la Costituzione è salita conta anche per i
     livelli già fatti, e così un talento che dà PF a ogni livello */
  const cos = mod(N.scores.cos), talenti = pfTalenti(N);
  const pf = st.pfMedia + (st.pfExtra || 0) + cos + (cos - cosPrima) * S.level + talenti + (talenti - talentiPrima) * S.level;
  N.level = L; N.maxhp = S.maxhp + pf; N.hp = S.hp + pf; N.history = [...(S.history || []), prima].slice(-10);
  return { stato: N, pf };
}

/** Completare il 1° livello di un personaggio appena creato: entrano solo le scelte (stile, opzioni, sottoclasse) e i PF
    che la sottoclasse dà in più. Il livello non cambia e nello storico non resta niente.
    st: C.passo({ ...S, level: 0 }, classe, sottoclasse scelta); pfBase: il pfExtra dello stesso passo senza sottoclasse
    (quello della razza, già contato quando il personaggio è nato). */
export function completaPrimo(S, st, fatto = {}, pfBase = 0) {
  const N = clone(S), pf = Math.max(0, (st.pfExtra || 0) - pfBase);
  conScelte(N, st, fatto, 1);
  N.maxhp = S.maxhp + pf; N.hp = S.hp + pf;
  /* false e non tolto: una chiave che manca tornerebbe al valore di partenza del personaggio (vero) */
  N.daCompletare = false;
  return { stato: N, pf };
}
