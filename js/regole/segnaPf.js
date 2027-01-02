/* Segnare i punti ferita: il tastierino, e che cosa cambia sulla scheda confermando. Vale per chi gioca e per il master sulla scheda di un altro.
   Che cosa succederà, mentre si scrive, lo dice anteprimaPf in morte.js. Funzioni pure, provate da test/segnaPf.test.js. */
import { cura, massimo, riduci } from "./pf.js";
import { colpo, notaDanno } from "./morte.js";

/** Il numero dopo un tasto: una cifra, «x» toglie l'ultima, «c» ricomincia. Tre cifre al massimo, senza zeri davanti. */
export function battuta(v, tasto) {
  if (tasto === "c") return "";
  if (tasto === "x") return v.slice(0, -1);
  if (!/^\d$/.test(tasto)) return v;
  return v === "0" ? tasto : v.length < 3 ? v + tasto : v;
}

/** I danni che si prendono davvero: la metà per chi resiste, arrotondata per difetto. */
export const presi = (n, resiste) => resiste ? Math.floor(n / 2) : n;

/** Un potere che ridà punti ferita a chi lo usa: che cosa si tira. Null per gli altri. */
export const dadoDiCura = (C, S, k) => k === "re" && C.energie ? { detto: `Tira 1d10 e aggiungi ${C.energie(S.level)}` } : null;

/** { cambia, detto, tiro } oppure null se non c'è niente da segnare. modo: "danno", "cura", "temp" (il numero prende il posto di quello che c'era)
    o "massimo" (di quanto è ridotto; fino: "riposo" se finisce col riposo lungo). tiro: ci si concentrava e bisogna tirare per non perderla. */
export function segnaPf(S, modo, n, { fino = "" } = {}) {
  if (modo === "danno") {
    if (!n) return null;
    const r = colpo(S, n), giu = r.cambia.hp === 0, persa = giu && S.conc ? S.conc : "";
    return { cambia: { ...r.cambia, ...(persa ? { conc: "" } : {}) }, tiro: !!S.conc && !giu,
      detto: notaDanno({ n, aTerra: giu && S.hp > 0, fallimenti: r.fallimenti, totFallimenti: r.cambia.deathF || 0, morto: r.morto, concentrazione: persa }) };
  }
  if (modo === "cura") {
    if (!n || S.hp >= massimo(S)) return null;
    return { cambia: { ...cura(S, n), ...(S.hp === 0 ? { deathS: 0, deathF: 0 } : {}) }, detto: `+${n} PF`, tiro: false };
  }
  if (modo === "temp") return n === (S.temp || 0) ? null : { cambia: { temp: n }, detto: n ? `${n} PF ${n === 1 ? "temporaneo" : "temporanei"}` : "PF temporanei tolti", tiro: false };
  const r = riduci(S, n), fine = r.riduzione ? fino : "";
  if (r.riduzione === (S.riduzione || 0) && fine === (S.riduzioneFino || "")) return null;
  return { cambia: { ...r, riduzioneFino: fine }, detto: r.riduzione ? `Massimo ridotto di ${r.riduzione}${fine === "riposo" ? ", fino al riposo lungo" : ""}` : "Massimo tornato normale", tiro: false };
}
