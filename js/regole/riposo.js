/* I riposi. Che cosa torna, che cosa finisce e che cosa si dice a chi gioca, in un conto solo. Funzioni pure, provate da test/riposo.test.js.
   riposo(C, S, "breve" | "lungo") → { campi: ciò che cambia nella scheda, testo: la frase per l'avviso }
   riposoConDadi(C, S, { dadi, pf }) → lo stesso, con un riposo breve in cui si spendono dadi vita: li tira chi gioca, e scrive quanti PF fanno */
import { calcola } from "./base.js";
import { elencoNomi } from "./gruppo.js";
import { dopoRiposoLungo as effettiDopo } from "./modifiche.js";
import { ricarica } from "./oggetti.js";
import { cura, dopoRiposoLungo, massimo } from "./pf.js";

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

/* quello che torna con un riposo: { campi, torna: «torna Azione impetuosa», coda: ciò che dicono gli oggetti } */
function ricaricato(C, S, quale, tira) {
  const X = calcola(C, S), r = risorse(C, S, quale, X), o = tira ? ricarica(S, quale, tira) : ricarica(S, quale), campi = { ...r.campi, ...aMeta(C, S, quale, X), ...o.campi };
  const nomi = r.nomi.length || !Object.keys(campi).length ? r.nomi : ["ciò che avevi speso"], uno = nomi.length === 1 && !/^gli /.test(nomi[0]);
  return { campi, torna: nomi.length ? `${uno ? "torna" : "tornano"} ${chi(nomi)}` : "", coda: o.detti.map(t => `. ${t}`).join("") };
}

/** Che cosa torna davvero con quel riposo, una voce per cosa: ["tutti i punti ferita", "gli slot incantesimo", "Azione impetuosa"…]. Le cose con un
    nome cominciano con la maiuscola. Vuoto: non c'è niente da recuperare. */
export function cheTorna(C, S, quale) {
  const lungo = quale === "lungo", { campi } = riposo(C, S, quale, () => 1), torna = k => campi[k] != null && campi[k] < (S[k] || 0);
  return [lungo && S.hp < massimo({ ...S, ...campi }) && "tutti i punti ferita", Object.keys(campi).some(k => /^slot\d$/.test(k) && S[k]) && "gli slot incantesimo",
    ...(C.contate ? C.contate(S.level, calcola(C, S), S) : []).filter(x => torna(x.k)).map(x => x.nome), lungo && S.exh && "un livello di indebolimento in meno"].filter(Boolean);
}

/** I dadi vita durante un riposo breve: quanti ne restano, e che cosa si tira spendendone n. cos: il modificatore di Costituzione. */
export function dadiDelRiposo(C, S, n = 0, cos = null) {
  const X = cos === null ? calcola(C, S) : null, r = X && C.contate ? C.contate(S.level, X, S).find(r => r.k === "dv") : null, piu = n * (X ? X.M.cos : cos), tipi = C.dadi(S).map(([d]) => `d${d}`);
  const tira = tipi.length === 1 ? `Tira ${n}${tipi[0]}` : `Tira ${n === 1 ? "un dado" : `${n} dadi`} (${tipi.join(" o ")})`;
  return { restano: Math.max(0, (r ? r.max : S.level) - (S.dv || 0)), detto: n ? `${tira}${piu ? ` e ${piu > 0 ? "aggiungi" : "togli"} ${Math.abs(piu)}` : ""}` : "" };
}

/** Che cosa ridà ogni dado vita speso: «1d10 + 2», o «1d10 + 2 o 1d8 + 2» per chi ha due classi. */
export const perDado = (C, S) => { const m = calcola(C, S).M.cos; return C.dadi(S).map(([d]) => `1d${d}${m ? ` ${m > 0 ? "+" : "−"} ${Math.abs(m)}` : ""}`).join(" o "); };
/** Quanti dadi vita spesi ridà al massimo un riposo lungo: metà dei livelli, almeno uno. */
export const dadiColLungo = S => Math.max(1, Math.floor(S.level / 2));

export function riposoConDadi(C, S, { dadi = 0, pf = 0 } = {}) {
  const n = Math.min(dadi, dadiDelRiposo(C, S).restano); if (!n) return riposo(C, S, "breve");
  const r = ricaricato(C, S, "breve"), campi = { ...r.campi, dv: (S.dv || 0) + n, ...(pf ? cura(S, pf) : {}), ...(pf && S.hp === 0 ? { deathS: 0, deathF: 0 } : {}) };
  return { campi, testo: `Riposo breve: ${pf ? `+${pf} PF con ` : "spesi "}${n} ${n === 1 ? "dado" : "dadi"} vita${r.torna ? `, ${r.torna}` : ""}${r.coda}` };
}

export function riposo(C, S, quale, tira) {
  const { campi, torna, coda } = ricaricato(C, S, quale, tira);
  if (quale === "breve") return { campi, testo: `Riposo breve: ${torna || "non c'era niente da ricaricare"}${coda}` };
  const dadi = Math.min(S.dv || 0, dadiColLungo(S));
  Object.assign(campi, dopoRiposoLungo(S), { effetti: effettiDopo(S), conc: "", dv: (S.dv || 0) - dadi, deathS: 0, deathF: 0, exh: Math.max(0, (S.exh || 0) - 1) });
  const resta = "riduzione" in campi ? campi.riduzione : S.riduzione;
  return { campi, testo: `Riposo lungo: PF pieni${dadi ? ` e ${dadi} ${dadi === 1 ? "dado" : "dadi"} vita di nuovo pronti` : ""}${resta ? ` · il massimo resta ridotto di ${resta}` : ""}${coda}` };
}
