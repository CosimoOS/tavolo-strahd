/* Che cosa cambia nei numeri della scheda con una modifica: si legge prima di confermare («Spada lunga: danni da 1d8+4 a 1d8+6»)
   e nell'avviso dopo. Funzioni pure, provate da test/confronta.test.js. */
import { ABL, AB } from "./abilita.js";
import { calcola, sg } from "./base.js";
import { elencoNomi } from "./gruppo.js";
import { massimo } from "./pf.js";
import { danniScritti } from "./attacchi.js";

const critico = n => n >= 20 ? "20" : `${n}–20`;

/** Le differenze tra la scheda S e la scheda N: [{ nome, da, a }], prima ciò che si usa di più. */
export function confronta(C, S, N) {
  const B = calcola(C, N), A = calcola(C, S), out = [];            // per ultima quella vera: le regole del personaggio ricordano l'ultima vista
  const metti = (nome, da, a) => { if (da !== a) out.push({ nome, da: String(da), a: String(a) }); };
  metti("PF massimi", massimo(S), massimo(N)); metti("CA", A.ca, B.ca);
  B.atk.forEach(b => { const a = A.atk.find(x => x.id === b.id && x.n === b.n); if (!a) return; metti(`${b.n}: per colpire`, sg(a.hit), sg(b.hit)); metti(`${b.n}: danni`, danniScritti(a) || "nessuno", danniScritti(b) || "nessuno"); });
  metti("Attacchi per azione", A.perAzione, B.perAzione); metti("Critico con", critico(A.critMin), critico(B.critMin));
  AB.forEach(k => metti(ABL[k], A.scores[k], B.scores[k]));
  metti("Bonus di competenza", sg(A.P), sg(B.P)); metti("Iniziativa", sg(A.ini), sg(B.ini)); metti("Velocità", A.vel, B.vel);
  /* tutti e sei i tiri salvezza della stessa quantità: una riga sola */
  const ts = AB.map(k => B.saves[k] - A.saves[k]);
  if (ts[0] && ts.every(n => n === ts[0])) out.push({ nome: "Tutti i tiri salvezza", da: "", a: sg(ts[0]) });
  else AB.forEach(k => metti(`Tiro salvezza su ${ABL[k]}`, sg(A.saves[k]), sg(B.saves[k])));
  const res = X => [...new Set((X.res || []).map(t => t.toLowerCase()))], prima = res(A), dopo = res(B);
  const righe = [["Resisti a", dopo.filter(t => !prima.includes(t))], ["Non resisti più a", prima.filter(t => !dopo.includes(t))]];
  righe.filter(r => r[1].length).forEach(([nome, v]) => out.push({ nome, da: "", a: elencoNomi(v) }));
  B.skills.forEach((s, i) => metti(s.n, sg(A.skills[i].v), sg(s.v))); metti("Percezione passiva", A.pp, B.pp);
  const incA = C.magie ? C.magie(A.L, A, S) : [];
  (C.magie ? C.magie(B.L, B, N) : []).forEach(m => { const a = incA.find(x => x.id === m.id); if (a) { metti("CD degli incantesimi", a.cd, m.cd); metti("Per colpire con gli incantesimi", sg(a.colpire), sg(m.colpire)); } });
  if (C.vediStato) C.vediStato(S);
  return out;
}
/** Le prime differenze in una frase: «CA da 18 a 19, Iniziativa da +2 a +7 e altri 3 numeri». Quelle lunghe riempiono il posto prima:
    trenta lettere l'una, così un avviso resta su due righe. */
export function inBreve(v, quante = 2) {
  const dette = [];
  for (const x of v.slice(0, quante)) { const t = x.da ? `${x.nome} da ${x.da} a ${x.a}` : `${x.nome} ${x.a}`; if (dette.length && [...dette, t].join(", ").length > quante * 30) break; dette.push(t); }
  const resto = v.length - dette.length;
  return dette.join(", ") + (resto > 0 ? ` e ${resto === 1 ? "un altro numero" : `altri ${resto} numeri`}` : "");
}
