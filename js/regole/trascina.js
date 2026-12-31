/* Il foglio che sale dal basso si tira giù col dito, come nelle app del telefono. Qui solo i conti: il gesto lo ascolta js/passi.js. */

/** Il dito sta tirando giù il foglio, o sta scorrendo quello che c'è dentro? scorso: di quanto il contenuto è già sceso. */
export const afferra = ({ dx, dy, scorso, maniglia = false }) => dy > 0 && dy >= Math.abs(dx) && (maniglia || scorso <= 0);

/** Lasciato lì, si chiude o torna su? giu e alto in punti, velocita in punti al millesimo (negativa: stava risalendo). */
export const chiude = ({ giu, alto, velocita }) => velocita > -0.2 && (giu > alto * 0.33 || (giu > 24 && velocita > 0.45));
