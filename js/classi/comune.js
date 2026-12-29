/* Pezzi in comune tra le classi. */

/* slot dei "mezzi incantatori" (paladino, ranger) per livello: [1°, 2°, 3°, 4°, 5°] */
const MEZZO = [[], [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3],
  [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
export const slotMezzo = l => MEZZO[Math.max(0, Math.min(20, l))];

/** Righe "Slot di N° livello" per le risorse della scheda. */
export const risorseSlot = (L, testo = "riposo lungo") =>
  slotMezzo(L).map((n, i) => ({ k: "slot" + (i + 1), nome: `Slot di ${i + 1}° livello`, testo, max: n, riposo: "lungo" }));

/** L'ultima scelta fatta per una certa opzione (es. "preda" del Cacciatore), o null. */
export const scelta = (S, id) => {
  const v = (S.scelte || []).filter(x => x.id === id);
  return v.length ? v[v.length - 1].valore : null;
};
/** Tutte le scelte fatte per un'opzione che si ripete (es. i nemici prescelti). */
export const scelteTutte = (S, id) => (S.scelte || []).filter(x => x.id === id).map(x => x.valore);

/** Una scelta da proporre nel passaggio di livello. */
export const opzione = (id, titolo, opzioni, extra = {}) => ({ id, titolo, opzioni, ...extra });
/** I valori di una scelta in cui se ne prendono più d'una (es. le due abilità della maestria), tutti in fila. */
export const scelteElenco = (S, id) => (S.scelte || []).filter(x => x.id === id).flatMap(x => [].concat(x.valore));

/** Una sottoclasse scritta come dati invece che come codice.
      per: { livello: [[nome, testo, dettaglio?], …] }
        testo      ciò che dice la finestra quando si arriva a quel livello
        dettaglio  ciò che dice la scheda, quando serve altro: un testo, una funzione (L, X, S) => testo con i numeri del
                   personaggio, oppure null se nella scheda non aggiunge una voce (fa crescere un privilegio già scritto)
      pronti: { livello: [nomi] } gli incantesimi sempre pronti da quel livello
    Tutto il resto (nome, testo, scelte, risorse, armature…) passa così com'è. */
export function compatta({ per = {}, pronti = null, ...resto }) {
  const inOrdine = o => Object.keys(o).map(Number).sort((a, b) => a - b);
  return {
    ...resto,
    novita: l => (per[l] || []).map(([nome, testo]) => [nome, testo]),
    privilegi: (L, X, S) => inOrdine(per).filter(l => l <= L).flatMap(l => per[l]).filter(v => v[2] !== null)
      .map(([nome, testo, d]) => [nome, typeof d === "function" ? d(L, X, S || {}) : d || testo]),
    ...(pronti ? { incantesimiPronti: L => inOrdine(pronti).filter(l => l <= L).flatMap(l => pronti[l]) } : {}),
  };
}
