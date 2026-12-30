/* I riposi. Che cosa torna, che cosa finisce e che cosa si dice a chi gioca, in un conto solo. Funzioni pure, provate da test/riposo.test.js.
   riposo(C, S, "breve" | "lungo") → { campi: ciò che cambia nella scheda, testo: la frase per l'avviso } */
import { calcola } from "./base.js";
import { elencoNomi } from "./gruppo.js";
import { dopoRiposoLungo as effettiDopo } from "./modifiche.js";
import { ricarica } from "./oggetti.js";
import { dopoRiposoLungo } from "./pf.js";

const MASSIMO_NOMI = 3;
/* le risorse che tornano ed erano state spese: { campi, nomi } */
function risorse(C, S, quale, X) {
  if (!C.tornaCon) return { campi: {}, nomi: [] };
  const L = S.level, tutte = [...(C.risorse ? C.risorse(L, X, S) : []), ...(C.contate ? C.contate(L, X, S) : [])], spese = C.tornaCon(quale, L, X, S).filter(k => S[k] > 0);
  const slot = spese.some(k => /^slot\d$/.test(k)), nomi = spese.filter(k => !/^slot\d$/.test(k)).map(k => (tutte.find(r => r.k === k) || {}).nome).filter(Boolean);
  return { campi: Object.fromEntries(spese.map(k => [k, 0])), nomi: [...(slot ? ["gli slot incantesimo"] : []), ...nomi] };
}
/* una risorsa che non torna tutta (alLungo: quante se ne hanno dopo un riposo lungo; finite, un riposo breve ne ridà una): { k: quante risultano spese } */
function aMeta(C, S, quale, X) {
  return Object.fromEntries((C.risorse ? C.risorse(S.level, X, S) : []).filter(r => r.alLungo && (quale === "lungo" || (S[r.k] || 0) >= r.max)).map(r => [r.k, Math.max(0, r.max - (quale === "lungo" ? r.alLungo : 1))]));
}
const chi = nomi => nomi.length <= MASSIMO_NOMI ? elencoNomi(nomi) : `${nomi.slice(0, MASSIMO_NOMI - 1).join(", ")} e altre ${nomi.length - MASSIMO_NOMI + 1} cose`;

export function riposo(C, S, quale, tira) {
  const X = calcola(C, S), r = risorse(C, S, quale, X), o = tira ? ricarica(S, quale, tira) : ricarica(S, quale), campi = { ...r.campi, ...aMeta(C, S, quale, X), ...o.campi };
  const coda = o.detti.map(t => `. ${t}`).join("");
  if (quale === "breve") {
    const nomi = r.nomi.length || !Object.keys(campi).length ? r.nomi : ["ciò che avevi speso"], uno = nomi.length === 1 && !/^gli /.test(nomi[0]);
    return { campi, testo: `Riposo breve: ${nomi.length ? `${uno ? "torna" : "tornano"} ${chi(nomi)}` : "non c'era niente da ricaricare"}${coda}` };
  }
  const dadi = Math.min(S.dv || 0, Math.max(1, Math.floor(S.level / 2)));
  Object.assign(campi, dopoRiposoLungo(S), { effetti: effettiDopo(S), conc: "", dv: (S.dv || 0) - dadi, deathS: 0, deathF: 0, exh: Math.max(0, (S.exh || 0) - 1) });
  const resta = "riduzione" in campi ? campi.riduzione : S.riduzione;
  return { campi, testo: `Riposo lungo: PF pieni${dadi ? ` e ${dadi} ${dadi === 1 ? "dado" : "dadi"} vita di nuovo pronti` : ""}${resta ? ` · il massimo resta ridotto di ${resta}` : ""}${coda}` };
}
