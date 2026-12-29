/* I testi piccoli della scheda: come stanno su una riga stretta. */

const N = "\u00a0", CORTO = 22;

/** Le righe di dati separate da « · » vanno a capo tra un dato e l'altro: un dato corto resta intero ("CD 13", "+5 per colpire"),
    in uno lungo resta unito almeno il numero con la sua unità ("9 m", "10 minuti"). */
export const aiPunti = t => String(t || "").split(" · ")
  .map(p => p.length <= CORTO ? p.replaceAll(" ", N) : p.replace(/(\d) (?=(m|km|kg|mo|ma|mr|me|minut[oi]|or[ae]|round|giorn[oi])\b)/g, `$1${N}`)).join(" · ");
