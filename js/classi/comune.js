/* Pezzi in comune tra le classi. */

/* slot dei "mezzi incantatori" (paladino, ranger) per livello: [1°, 2°, 3°, 4°, 5°] */
const MEZZO = [[], [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3],
  [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
export const slotMezzo = l => MEZZO[Math.max(0, Math.min(20, l))];
/** L'artefice: come gli altri mezzi incantatori, ma con due slot già al 1° livello. */
export const slotArtefice = l => l < 1 ? [] : slotMezzo(Math.max(2, l));
/* slot di chi lancia per un terzo (Cavaliere Mistico, Mistificatore Arcano): dal 3° livello, mai oltre il 4° */
const TERZO = [[], [], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1]];
export const slotTerzo = l => TERZO[Math.max(0, Math.min(20, l))];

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

/* i numeri e le parole che tornano nei testi delle sottoclassi. X: i numeri del personaggio (calcola) */
export const cdDi = (X, ...car) => 8 + X.P + Math.max(...car.map(c => X.M[c]));
export const volte = n => n === 1 ? "una volta" : `${n} volte`;
export const almeno1 = n => Math.max(1, n);
/** «3 volte per riposo lungo.», come frase a sé. */
export const perRiposo = (n, riposo = "lungo") => `${n === 1 ? "Una volta" : `${n} volte`} per riposo ${riposo}.`;
/** I dadi con il modificatore: «1d8+3», «1d8» se è zero. */
export const conMod = (dadi, n) => n ? `${dadi}${n > 0 ? "+" : "−"}${Math.abs(n)}` : dadi;
/** Il dado delle arti marziali del monaco. */
export const dadoArti = l => l >= 17 ? 10 : l >= 11 ? 8 : l >= 5 ? 6 : 4;
/** I dadi di energia psionica del Guerriero Psionico e della Lama Spirituale: il doppio del bonus di competenza, sempre più grandi. */
export const dadoPsi = l => l >= 17 ? 12 : l >= 11 ? 10 : l >= 5 ? 8 : 6;
export const energiaPsionica = (k, l, X) => ({ k, nome: `Dadi di energia psionica (d${dadoPsi(l)})`, una: "dado di energia psionica", testo: "Per i poteri psionici · riposo lungo", max: 2 * X.P, riposo: "lungo" });
export const recuperoPsionico = k => ({ k, nome: "Recupero psionico", testo: "Azione bonus: recuperi un dado di energia psionica già speso · riposo breve", max: 1, riposo: "breve" });

/** Colpi benedetti (Tasha) al posto di Colpo divino o di Incantesimi potenti: la scelta del chierico all'8° livello. */
export const colpiBenedetti = (S, opz) => !!(opz && opz.tasha) && scelta(S || {}, "colpi-benedetti") === "si";

/** Una sottoclasse scritta come dati invece che come codice.
      per: { livello: [[nome, testo, dettaglio?], …] }
        testo      ciò che dice la finestra quando si arriva a quel livello
        dettaglio  ciò che dice la scheda, quando serve altro: un testo, una funzione (L, X, S) => testo con i numeri del
                   personaggio, oppure null se nella scheda non aggiunge una voce (fa crescere un privilegio già scritto)
                   (o una funzione che dà null: la scelta fatta l'ha tolta)
      pronti: { livello: [nomi] } gli incantesimi sempre pronti da quel livello
      prontiScelti: (L, S) => [nomi] quelli che dipendono da una scelta (il trucchetto del Dominio della Natura)
      voci: (L, X, S, opz) => [[nome, testo], …] le voci in più che dipendono dalle scelte fatte (le manovre, le rune…)
    Tutto il resto (nome, testo, scelte, risorse, armature…) passa così com'è. */
const inOrdine = o => Object.keys(o).map(Number).sort((a, b) => a - b);
export function compatta({ per = {}, pronti = null, prontiScelti = null, voci = null, ...resto }) {
  return {
    ...resto,
    novita: l => (per[l] || []).map(([nome, testo]) => [nome, testo]),
    privilegi: (L, X, S, opz) => [...inOrdine(per).filter(l => l <= L).flatMap(l => per[l]).filter(v => v[2] !== null)
      .map(([nome, testo, d]) => [nome, typeof d === "function" ? d(L, X, S || {}, opz || {}) : d || testo]).filter(v => v[1] !== null), ...(voci ? voci(L, X, S || {}, opz || {}) : [])],
    ...(pronti || prontiScelti ? { incantesimiPronti: (L, S) => [...inOrdine(pronti || {}).filter(l => l <= L).flatMap(l => pronti[l]), ...(prontiScelti ? prontiScelti(L, S || {}) : [])] } : {}),
  };
}

/** Gli incantesimi che una sottoclasse tiene sempre pronti, detti a ogni livello in cui ne arrivano e raccolti in una voce sola
    della scheda. nome: «Incantesimi di dominio», «Incantesimi del giuramento»…; pronti e per: come in compatta, a cui si passano. */
export function conPronti(nome, pronti, per, conto = "senza contare tra i preparati") {
  const tutte = { ...per }, [primo, ...poi] = inOrdine(pronti), e = nomi => nomi.length > 1 ? `${nomi.slice(0, -1).join(", ")} e ${nomi[nomi.length - 1]}` : nomi[0];
  const dopo = poi.length ? `; altri ${poi.length > 1 ? "arrivano" : "due arrivano"} al ${e(poi.map(l => `${l}°`))} livello` : "";
  const pronto = nomi => nomi.length > 1 ? "sempre pronti" : "sempre pronto";
  tutte[primo] = [[nome, `${e(pronti[primo])}: ${pronto(pronti[primo])}, ${conto}${dopo}.`, L => `Sempre pronti, ${conto}: ${inOrdine(pronti).filter(l => l <= L).flatMap(l => pronti[l]).join(", ")}.`], ...(per[primo] || [])];
  poi.forEach(l => { tutte[l] = [[nome, `${pronti[l].length > 1 ? "Sempre pronti" : "Sempre pronto"} anche ${e(pronti[l])}.`, null], ...(per[l] || [])]; });
  return { pronti, per: tutte };
}
