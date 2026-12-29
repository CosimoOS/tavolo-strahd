/* Salita di livello decisa dal master (regola del nostro tavolo). Funzioni pure, provate da test/livelli.test.js.
   In campagna/impostazioni:  salitaLibera = i giocatori salgono da soli (spenta);
                              salite = { petrus: 7, … } il livello a cui il master ha dato il via per ogni scheda. */
import { elencoNomi } from "./gruppo.js";

/** Questa scheda può salire adesso? Il master sempre; i giocatori con la salita libera o fino al livello concesso. */
export function puoSalire({ livello, concesso, libera, master }) {
  if (livello >= 20) return false;
  return !!master || !!libera || livello < (concesso || 0);
}
/** Il master dà il via: ogni scheda scelta può arrivare al suo livello più uno. */
export const concedi = (salite, schede) => ({ ...(salite || {}), ...Object.fromEntries(schede.map(s => [s.id, s.livello + 1])) });
/** Il master toglie il via a una scheda. */
export const revoca = (salite, id) => Object.fromEntries(Object.entries(salite || {}).filter(([k]) => k !== id));
/** Chi ha il via ma deve ancora salire. */
export const inAttesa = (salite, schede) => schede.filter(s => s.livello < ((salite || {})[s.id] || 0)).map(s => s.id);

/** Fin dove può salire una scheda: il via del master, o il livello scelto quando il personaggio è nato (finoAl), se è più alto. */
export const viaFino = (salite, id, finoAl) => Math.max((salite || {})[id] || 0, finoAl || 0);
/** Il livello del gruppo: quello della maggior parte; a pari merito il più alto. Senza nessuno, 1. */
export function livelloGruppo(livelli) {
  const quanti = {}; livelli.forEach(l => { quanti[l] = (quanti[l] || 0) + 1; });
  return Object.keys(quanti).map(Number).sort((a, b) => quanti[b] - quanti[a] || b - a)[0] || 1;
}
/** Chi è rimasto indietro (chi torna dopo un po', chi è nato al 1°) e non ha ancora il via per raggiungere gli altri.
    schede: [{ id, livello, finoAl? }] → { gruppo: 7, chi: ["ireena"] } */
export function indietro(schede, salite) {
  const gruppo = livelloGruppo(schede.map(s => s.livello));
  return { gruppo, chi: schede.filter(s => s.livello < gruppo && viaFino(salite, s.id, s.finoAl) < gruppo).map(s => s.id) };
}
/** Come si dice: "Ireena e Rex sono al 6, il gruppo al 7." chi: [{ nome, livello }] */
export function fraseIndietro(chi, gruppo) {
  const livelli = [...new Set(chi.map(c => c.livello))];
  const parti = livelli.map(l => { const nomi = chi.filter(c => c.livello === l).map(c => c.nome); return `${elencoNomi(nomi)} ${nomi.length === 1 ? "è" : "sono"} al ${l}`; });
  return `${elencoNomi(parti)}, il gruppo al ${gruppo}.`;
}
/** Il via fino a un livello preciso, anche più d'uno alla volta. */
export const porta = (salite, ids, livello) => ({ ...(salite || {}), ...Object.fromEntries(ids.map(id => [id, livello])) });

/** Tornare indietro di un livello (un errore nel salire): i campi della scheda com'erano prima, presi dallo storico dei
    livelli (S.history). I PF scendono di quanto scende il massimo. null se non c'è niente da annullare.
    Si può ripetere: ogni volta toglie l'ultimo livello preso nell'app. */
export function livelloPrima(S) {
  const b = (S.history || [])[S.history ? S.history.length - 1 : 0]; if (!b) return null;
  const riduzione = S.riduzione || 0, perso = S.maxhp - b.maxhp;
  return { level: b.level, maxhp: b.maxhp, scores: b.scores, styles: b.styles, asi: b.asi, scelte: b.scelte || [], livelli: b.livelli || null,
    /* la sottoclasse scelta salendo: null = non c'era; assente nelle schede salite prima di questa voce (non si tocca) */
    ...("sottoclassi" in b ? { sottoclassi: b.sottoclassi || null } : {}),
    hp: Math.max(0, Math.min(Math.max(1, b.maxhp - riduzione), S.hp - perso)), dv: Math.min(S.dv || 0, b.level), history: S.history.slice(0, -1) };
}
