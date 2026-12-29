/* Aumenti dei punteggi e talenti: segnarli, cambiarli, toglierli. Funzioni pure, provate da test/aMano.test.js e test/salita.test.js.
   S.asi = [{ level, abil: ["for", "cos"], step: 1 }  oppure  { level, feat: "robusto", scelta?: "sag", abilita?: ["Atletica"] }]
     feat    il nome-chiave di un talento dell'elenco (talenti.js), o il nome di uno inventato (testo: che cosa fa)
     mano    aggiunto a mano, non salendo di livello
     piu     quanto è salita davvero ogni caratteristica, se il tetto di 20 ne ha mangiato un pezzo: così togliendolo torna com'era */
import { mod, clone } from "./base.js";
import { ABL } from "./abilita.js";
import { TALENTI, talento } from "./talenti.js";

/** PF massimi che i talenti danno a ogni livello (Robusto). */
export const pfTalenti = S => (S.asi || []).reduce((n, a) => n + (((talento(a.feat) || {}).effetti || {}).pfLivello || 0), 0);

/* le caratteristiche che la voce alza, e di quanto secondo il manuale */
const pieno = a => {
  if (a.abil) return Object.fromEntries(a.abil.map(k => [k, a.step || 1]));
  const t = talento(a.feat), k = t && t.piu1 ? (t.piu1.length === 1 ? t.piu1[0] : a.scelta) : null;
  return k ? { [k]: 1 } : {};
};

/** Applica la voce ai punteggi di N (che cambia) e restituisce com'è da scrivere in N.asi. */
export function mettiAsi(N, a, level) {
  const t = talento(a.feat), alza = pieno(a), piu = {};
  Object.entries(alza).forEach(([k, n]) => { const prima = N.scores[k]; N.scores[k] = Math.max(prima, Math.min(20, prima + n)); piu[k] = N.scores[k] - prima; });
  const voce = a.feat
    ? { level, feat: a.feat, ...(t && Object.keys(alza)[0] ? { scelta: Object.keys(alza)[0] } : a.scelta && t ? { scelta: a.scelta } : {}), ...(a.abilita && a.abilita.length ? { abilita: a.abilita.slice() } : {}), ...(!t && a.testo ? { testo: String(a.testo).trim() } : {}) }
    : { level, abil: a.abil.slice(), step: a.step };
  return Object.entries(alza).some(([k, n]) => piu[k] !== n) ? { ...voce, piu } : voce;
}

/** Aggiunge (i null), cambia o toglie (a null) una voce di S.asi: punteggi e PF massimi seguono. La scheda di partenza non si tocca. */
export function cambiaAsi(S, i, a) {
  const N = clone(S), vecchia = i == null ? null : (S.asi || [])[i]; N.asi = N.asi || [];
  if (vecchia) Object.entries(vecchia.piu || pieno(vecchia)).forEach(([k, n]) => { N.scores[k] -= n; });
  if (a) {
    const voce = mettiAsi(N, a, vecchia ? vecchia.level : S.level); if (!vecchia || vecchia.mano) voce.mano = true;
    if (vecchia) N.asi[i] = voce; else N.asi.push(voce);
  } else if (vecchia) N.asi.splice(i, 1);
  const pf = (mod(N.scores.cos) - mod(S.scores.cos) + pfTalenti(N) - pfTalenti(S)) * S.level;
  N.maxhp = Math.max(1, S.maxhp + pf); N.hp = pf > 0 ? S.hp + pf : Math.min(S.hp, N.maxhp);
  return N;
}

/** Come si legge: "Forza +2", "Forza +1 e Costituzione +1", "Resiliente (Saggezza)". */
export function etichettaAsi(a) {
  if (!a.feat) return (a.abil || []).map(k => `${ABL[k]} +${a.step}`).join(" e ");
  const t = talento(a.feat), tra = [a.scelta && ABL[a.scelta], ...(a.abilita || [])].filter(Boolean);
  return (t ? t.nome : a.feat) + (tra.length ? ` (${tra.join(", ")})` : "");
}

/* ---------- la finestra che li fa scegliere (js/aumento.js) ----------
   Il suo stato: { mode: "two" (+1 a due) | "one" (+2 a una) | "uno" (+1 a una, solo a mano) | "feat" (talento),
                   sel: le caratteristiche toccate, feat: la chiave del talento o "+" per uno scritto a mano, featAb, abilita, nome, testo } */
export const MODI_ASI = { two: { quante: 2, step: 1 }, one: { quante: 1, step: 2 }, uno: { quante: 1, step: 1 } };

/** Lo stato della finestra per una voce della scheda (o vuoto). */
export function statoAsi(v = null) {
  const z = { mode: "two", sel: [], feat: "", featAb: null, abilita: [], nome: "", testo: "" };
  if (!v) return z;
  if (!v.feat) return { ...z, mode: v.abil.length === 2 ? "two" : v.step === 2 ? "one" : "uno", sel: v.abil.slice() };
  return talento(v.feat) ? { ...z, mode: "feat", feat: v.feat, featAb: v.scelta || null, abilita: (v.abilita || []).slice() }
    : { ...z, mode: "feat", feat: "+", nome: v.feat, testo: v.testo || "" };
}
/** Chi scrive a mano il nome di un talento che è nell'elenco intende quello: così prende i suoi effetti, e chiede ciò che gli serve. */
export function riconosciAsi(a) {
  const suo = a.mode === "feat" && a.feat === "+" && TALENTI.find(t => t.nome.toLowerCase() === a.nome.trim().toLowerCase());
  return suo ? { ...a, feat: suo.id, nome: "", testo: "" } : a;
}
/** C'è tutto quello che serve? */
export function prontoAsi(a) {
  if (a.mode !== "feat") return a.sel.length === MODI_ASI[a.mode].quante;
  if (a.feat === "+") return !!a.nome.trim();
  const t = talento(a.feat); if (!t) return false;
  return !(t.piu1 && t.piu1.length > 1 && !a.featAb) && !((t.effetti || {}).abilita && a.abilita.length !== t.effetti.abilita);
}
/** La voce da scrivere sulla scheda (la passano a sali e a cambiaAsi). */
export function voceAsi(z) {
  const a = riconosciAsi(z);
  if (a.mode !== "feat") return { abil: a.sel.slice(), step: MODI_ASI[a.mode].step };
  if (a.feat === "+") return { feat: a.nome.replace(/\s+/g, " ").trim(), ...(a.testo.trim() ? { testo: a.testo.trim() } : {}) };
  return { feat: a.feat, ...(a.featAb ? { scelta: a.featAb } : {}), ...(a.abilita.length ? { abilita: a.abilita.slice() } : {}) };
}
