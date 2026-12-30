/* «Modifica scheda»: il nome, le classi con i loro livelli e i numeri di base, in un modulo solo. Funzioni pure, provate da test/chi.test.js.
   v: { nome, tags, c0, l0, c1, l1…  le classi e i loro livelli (c vuota: nessuna)
        segue  i PF massimi seguono i livelli
        for…car, maxhp, ca, vel (metri), sintonia, insp (quante al massimo) } */
import { AB } from "./abilita.js";
import { conLimite, conMano, maxIspirazione } from "./aMano.js";
import { calcola } from "./base.js";
import { conClassi } from "./classiAMano.js";
import { pulisciIdentita, pulisciNumeri } from "./identita.js";
import { conNumero } from "./numeri.js";
import { maxSintonia } from "./zaino.js";

/** I posti per le classi nel modulo: più di così non ne ha nessuno. */
export const POSTI = [0, 1, 2, 3, 4];
const metri = S => parseFloat(String(S.speed || "9").replace(",", ".")) || 0;
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* la CA che si legge sulla scheda, senza i bonus che vanno e vengono: quella scritta, o quella che l'app conta da ciò che si indossa */
const caFerma = (C, S) => { const { ca } = calcola(C, { ...S, effetti: (S.effetti || []).filter(e => e.mano) }); if (C.vediStato) C.vediStato(S); return ca; };

/** Com'è la scheda adesso, da mettere nel modulo. */
export function valoriChi(C, S) {
  const sue = C.classiPerLivello(S).filter(c => c.livello > 0);
  return { nome: C.name, tags: C.tags.join(", "), ...Object.fromEntries(POSTI.flatMap(i => [["c" + i, sue[i] ? sue[i].id : ""], ["l" + i, sue[i] ? sue[i].livello : 1]])), segue: true,
    ...Object.fromEntries(AB.map(k => [k, S.scores[k]])), maxhp: S.maxhp, ca: caFerma(C, S), vel: metri(S), sintonia: maxSintonia(S, C), insp: maxIspirazione(C, S) };
}
/* le classi scritte, nell'ordine; la stessa due volte si somma */
function classiDi(v) {
  const r = [];
  POSTI.forEach(i => { const id = v["c" + i], lv = Math.round(+v["l" + i]) || 0; if (!id || lv < 1) return; const c = r.find(x => x.id === id); if (c) c.lv += lv; else r.push({ id, lv }); });
  return r;
}
/** Che cosa manca per salvare, in parole; "" se è a posto. */
export function mancaChi(C, S, v) {
  const lv = classiDi(v).reduce((n, r) => n + r.lv, 0);
  return !String(v.nome || "").trim() ? "Il nome non può restare vuoto." : !lv ? "Scegli almeno una classe." : lv > 20 ? `I livelli sono ${lv} in tutto: il massimo è 20.` : "";
}
/** La scheda con ciò che è stato scritto. Quello che non si è toccato resta com'era. */
export function conChi(C, S, v) {
  const prima = valoriChi(C, S), righe = classiDi(v); if (mancaChi(C, S, v)) return null;
  let N = uguali(righe, classiDi(prima)) ? S : conClassi(C, S, righe, { pf: v.segue !== false });
  const diversi = pulisciNumeri(N, { scores: Object.fromEntries(AB.map(k => [k, v[k]])), maxhp: v.maxhp !== prima.maxhp ? v.maxhp : N.maxhp, speed: v.vel !== prima.vel ? v.vel : null });
  N = { ...N, ...diversi };
  /* dopo le caratteristiche: se non la si è toccata le segue, se la si è scritta vale quel numero (più i bonus del momento) */
  if (v.ca != null && v.ca !== "" && v.ca !== prima.ca) N = conNumero(C, N, "ca", +v.ca + calcola(C, N).ca - caFerma(C, N));
  const chi = pulisciIdentita({ ...(v.nome.trim() !== prima.nome ? { name: v.nome } : {}), ...(v.tags !== prima.tags ? { tags: v.tags } : {}) });
  if (Object.keys(chi).length) N = { ...N, chi: { ...(N.chi || {}), ...chi } };
  if (v.sintonia !== prima.sintonia) N = conMano(N, "sintonia", "max", v.sintonia === maxSintonia({ ...N, mano: null }, C) ? null : v.sintonia);
  if (v.insp !== prima.insp) N = conLimite(N, "insp", v.insp === maxIspirazione(C, conLimite(N, "insp", null)) ? null : v.insp);
  if (C.vediStato) C.vediStato(S);                                // le regole tornano a guardare la scheda vera
  return N;
}
