/* Un numero della scheda: quanto vale, da dove viene, e che cosa succede quando lo si cambia a mano.
   I numeri di partenza (punteggi, PF massimi, velocità, CA scritta) si cambiano loro. Gli altri li calcola l'app: lì la differenza
   diventa una correzione a mano (modifiche.js), che continua a valere salendo di livello. Funzioni pure, provate da test/numeroAMano.test.js. */
import { ABL, SK } from "./abilita.js";
import { calcola, clone, sg } from "./base.js";
import { coseDi, correggi, correzione, effettiSu, pezziPf } from "./modifiche.js";
import { massimo, massimoPieno } from "./pf.js";

const tondo = n => Math.round(n * 10) / 10;
const somma = p => tondo(p.reduce((t, x) => t + x[1], 0));
const metri = t => parseFloat(String(t || "0").replace(",", ".")) || 0;
export const scriviMetri = n => `${String(tondo(n)).replace(".", ",")} m`;
const LIMITI = { ca: [1, 40], vel: [0, 60], pf: [1, 999], pp: [1, 40], comp: [0, 12], attacchi: [1, 10], critico: [2, 20], cd: [1, 40] };

/* che cosa vale adesso e di che pezzi è fatto */
function pezzi(C, S, X, cosa, classe) {
  if (X.da[cosa]) return X.da[cosa];
  if (X.scores[cosa] != null) return [["Punteggio della scheda", S.scores[cosa]], ...X.pezzi(cosa, S.scores[cosa])];
  if (cosa === "pf") return [["Punti ferita della scheda", S.maxhp], ...pezziPf(S), ["Massimo ridotto", massimo(S) - massimoPieno(S)]].filter(x => x[1]);
  if (cosa === "cd" || cosa === "magia") {
    const m = C.magie(X.L, X, S), una = m.find(x => x.id === classe) || m[0];
    return una ? una.da[cosa === "cd" ? "cd" : "colpire"] : null;
  }
  return X.pezzi(cosa);   // "a tutti gli attacchi", "a tutti i tiri salvezza": di suo vale zero
}
/* quelli che stanno scritti sulla scheda, e come si scrivono */
const SCRITTI = {
  pf: (N, d, S) => { N.maxhp = Math.max(1, S.maxhp + d); N.hp = S.hp >= massimo(S) ? massimo(N) : Math.min(S.hp, massimo(N)); },
  vel: (N, d, S) => { N.speed = scriviMetri(Math.max(0, metri(S.speed || "9 m") + d)); },
  ca: (N, d, S) => { N.ca = S.ca + d; },
};
const scrittoSu = (S, cosa) => cosa === "ca" ? !Array.isArray(S.indossati) : cosa in SCRITTI || cosa in S.scores;
/* un numero che in questo momento decide qualcos'altro (un oggetto, un effetto): quello che si scrive a mano va sopra, non al suo posto */
const fissato = (S, cosa) => effettiSu(S).eff.some(e => e.cosa === cosa && (e.come === "fisso" || e.come === "almeno"));

/** { cosa, nome, valore, testo: come si legge, voci: [[da dove viene, quanto]], passo, min, max, segno,
      scritto: è un numero della scheda (se no lo calcola l'app), corretto: quanto gli si è aggiunto a mano } — null se il personaggio non ce l'ha.
    classe: per CD e tiro per colpire con gli incantesimi, di quale classe. */
export function numero(C, S, X, cosa, classe) {
  const c = coseDi(cosa), voci = c && pezzi(C, S, X, cosa, classe); if (!voci) return null;
  const valore = somma(voci), [min, max] = LIMITI[cosa] || (cosa in S.scores ? [1, 30] : [-20, 40]);
  const testo = cosa === "vel" ? scriviMetri(valore) : cosa === "critico" ? (valore >= 20 ? "20" : `${valore}–20`) : c.segno || ["ts", "colpire", "danni"].includes(cosa) ? sg(valore) : String(valore);
  return { cosa, nome: c.nome, valore, testo, voci, passo: c.passo || 1, min, max, segno: !!c.segno, scritto: scrittoSu(S, cosa) && !fissato(S, cosa), corretto: (correzione(S, cosa) || { n: 0 }).n };
}
/** La caratteristica da cui parte un tiro salvezza o un'abilità, per nome. */
export const caratteristicaDi = cosa => ABL[cosa.startsWith("ts:") ? cosa.slice(3) : (SK.find(([n]) => "ab:" + n === cosa) || [])[1]] || "";

/** La scheda in cui quel numero vale n (dentro i suoi limiti). Quella di partenza non si tocca. */
export function conNumero(C, S, cosa, n, classe) {
  const N = clone(S), ora = numero(C, S, calcola(C, S), cosa, classe); if (!ora || !Number.isFinite(+n)) return N;
  const d = tondo(Math.min(ora.max, Math.max(ora.min, +n)) - ora.valore); if (!d) return N;
  if (!ora.scritto) N.effetti = correggi(S, cosa, tondo(ora.corretto + d));
  else if (cosa in S.scores) N.scores[cosa] = S.scores[cosa] + d;
  else SCRITTI[cosa](N, d, S);
  return N;
}
/** La scheda con quel numero di nuovo com'è di suo, senza correzioni a mano. */
export const senzaCorrezione = (S, cosa) => ({ ...clone(S), effetti: correggi(S, cosa, 0) });
