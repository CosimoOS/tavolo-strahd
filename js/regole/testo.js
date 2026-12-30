/* I testi piccoli della scheda: come stanno su una riga stretta. */

const N = "\u00a0", CORTO = 22;

/** Le righe di dati separate da « · » vanno a capo tra un dato e l'altro, con il punto in fondo alla riga: un dato corto resta intero ("CD 13", "+5 per colpire"),
    in uno lungo resta unito almeno il numero con la sua unità ("9 m", "10 minuti"). */
export const aiPunti = t => String(t || "").split(" · ")
  .map(p => p.length <= CORTO ? p.replaceAll(" ", N) : p.replace(/(\d) (?=(m|km|kg|mo|ma|mr|me|minut[oi]|or[ae]|round|giorn[oi])\b)/g, `$1${N}`)).join(`${N}· `);

/** Quante cariche: «1 carica», «2 cariche», e su quante: «1 carica su 3». */
export const cariche = (n, max = null) => `${n} ${n === 1 ? "carica" : "cariche"}${max == null ? "" : ` su ${max}`}`;
/** Quante ne restano dopo averne usata una: «ne restano 2», «ne resta 1», «non ne restano». */
export const neRestaAncora = n => !n ? "non ne restano" : n === 1 ? "ne resta 1" : `ne restano ${n}`;
