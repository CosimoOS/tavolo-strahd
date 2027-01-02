/* I testi piccoli della scheda: come stanno su una riga stretta. */

const N = "\u00a0", CORTO = 22;

/** In una frase il numero va a capo insieme alla sua unità: «da entro 1,5 m», mai «1,5» in fondo a una riga e «m» all'inizio di quella dopo. */
export const conUnita = t => String(t || "").replace(/(\d) (?=(m|km|kg|mo|ma|mr|me|minut[oi]|or[ae]|round|giorn[oi])\b)/g, `$1${N}`);

/** Le righe di dati separate da « · » vanno a capo tra un dato e l'altro, con il punto in fondo alla riga: un dato corto resta intero ("CD 13", "+5 per colpire"),
    in uno lungo resta unito almeno il numero con la sua unità ("9 m", "10 minuti"). */
export const aiPunti = t => String(t || "").split(" · ")
  .map(p => p.length <= CORTO ? p.replaceAll(" ", N) : conUnita(p)).join(`${N}· `);

/** Il +1 scritto in fondo al nome («Pugnale +1»), staccato: accanto al nome c'è già il suo quadratino, e non si legge due volte. → [nome, "+1" o ""] */
export const staccaPiu = nome => { const t = String(nome || ""), m = /^(.*\S) (\+\d)$/.exec(t); return m ? [m[1], m[2]] : [t, ""]; };

/** Quante cariche: «1 carica», «2 cariche», e su quante: «1 carica su 3». */
export const cariche = (n, max = null) => `${n} ${n === 1 ? "carica" : "cariche"}${max == null ? "" : ` su ${max}`}`;
/** Quante ne restano dopo averne usata una: «ne restano 2», «ne resta 1», «non ne restano». */
export const neRestaAncora = n => !n ? "non ne restano" : n === 1 ? "ne resta 1" : `ne restano ${n}`;
/** Un titolo come «Arco lungo · freccia +1»: se va su due righe, il puntino resta in fondo alla prima. */
export const puntoInFondo = t => String(t || "").replace(/ · /g, `${N}· `);
/** Quante lettere ha la parola più lunga di un titolo: una parola sola non va a capo, e accanto a un medaglione deve starci (css/telaio.css). */
export const parolaPiuLunga = t => Math.max(0, ...String(t || "").replace(/<[^>]*>/g, " ").split(/[\s-]+/).map(p => p.length));
/** Quanto è larga la riga più lunga di un nome che ha posto per due righe: una sola finché intero non supera il tetto, se no divise dove
    vengono più corte. quanto(t): la larghezza di un testo. */
export function largoSuDue(t, quanto, tetto) {
  const p = String(t || "").trim().split(/\s+/).map(x => x || "?"), intero = quanto(p.join(" ")); if (intero <= tetto) return intero;
  return Math.min(intero, ...p.slice(1).map((_, i) => Math.max(quanto(p.slice(0, i + 1).join(" ")), quanto(p.slice(i + 1).join(" ")))));
}

export const maiuscola = t => t ? t[0].toUpperCase() + t.slice(1) : "";
