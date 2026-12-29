/* Regole di base della 5e: funzioni pure, cioè ricevono dati e restituiscono numeri.
   Non toccano lo schermo né l'archivio, così si possono provare con i test (cartella test/). */

export const AB = ["for", "des", "cos", "int", "sag", "car"];
export const ABN = { for: "For", des: "Des", cos: "Cos", int: "Int", sag: "Sag", car: "Car" };
export const ABL = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };

export { STYLES } from "./stili.js";
import { talento } from "./talenti.js";
import { conModifiche } from "./modifiche.js";

export const CONDS = ["Accecato", "Affascinato", "Afferrato", "Assordato", "Avvelenato", "Incapacitato", "Invisibile",
  "Paralizzato", "Pietrificato", "Prono", "Spaventato", "Stordito", "Trattenuto"];

export const COINS = [["mo", "Oro", [-10, -1, 1, 10]], ["ma", "Argento", [-1, 1]], ["mr", "Rame", [-1, 1]],
  ["me", "Electrum", [-1, 1]], ["mp", "Platino", [-1, 1]]];

export const SK = ["Acrobazia:des", "Addestrare animali:sag", "Arcano:int", "Atletica:for", "Furtività:des", "Indagare:int",
  "Inganno:car", "Intimidire:car", "Intrattenere:car", "Intuizione:sag", "Medicina:sag", "Natura:int", "Percezione:sag",
  "Persuasione:car", "Rapidità di mano:des", "Religione:int", "Sopravvivenza:sag", "Storia:int"].map(s => s.split(":"));

/** Modificatore di una caratteristica: 10-11 → 0, 14 → +2, 20 → +5. */
export const mod = sc => Math.floor((sc - 10) / 2);
/** Bonus di competenza per livello: +2 ai livelli 1-4, +3 ai 5-8, e così via. */
export const prof = l => 2 + Math.floor((l - 1) / 4);
/** Numero con segno: 3 → "+3", -1 → "−1" (il meno vero, largo come il più: in colonna i numeri restano allineati). */
export const sg = n => (n >= 0 ? "+" : "−") + Math.abs(n);
export const clone = o => JSON.parse(JSON.stringify(o));

/** Danno medio di un attacco: serve solo per ordinare la lista. 1d8+5 → 9,5. */
export const dannoMedio = a => a.dice[0] * (a.dice[1] + 1) / 2 + a.mod;

/**
 * Tutti i valori derivati di una scheda.
 * C = regole del personaggio (js/personaggi/…), S = stato salvato (PF, punteggi, armi…).
 */
export function calcola(C, S) {
  if (C.vediStato) C.vediStato(S);                     // le regole dei multiclasse leggono i livelli di ogni classe
  const L = S.level, P = prof(L), M = {};
  /* effetti dei talenti presi: competenze nei tiri salvezza e nelle abilità, iniziativa, Percezione passiva */
  const tal = (S.asi || []).filter(a => a.feat).map(a => ({ a, t: talento(a.feat) })).filter(x => x.t);
  const tsExtra = tal.filter(x => x.t.effetti && x.t.effetti.ts && x.a.scelta).map(x => x.a.scelta);
  const abExtra = tal.flatMap(x => x.a.abilita || []);
  const somma = k => tal.reduce((n, x) => n + ((x.t.effetti || {})[k] || 0), 0);
  /* gli effetti in corso (bonus temporanei, valori messi a mano) si applicano sopra i numeri veri della scheda */
  const E = conModifiche(S, C.caBonus ? C.caBonus(L) : 0, C.caSenza ? C.caSenza(L) : null, C.resOggetto, C.resistenze ? C.resistenze(L, S) : []);
  AB.forEach(k => M[k] = mod(E.scores[k]));
  const half = Math.ceil(P / 2), ath = C.athlete(L);
  /* maestria: competenza doppia; factotum: metà competenza (per difetto) alle prove senza competenza, iniziativa compresa */
  const maestrie = C.maestrie ? C.maestrie(S) : [], fact = C.factotum && C.factotum(L) ? Math.floor(P / 2) : 0;
  const tsClasse = C.tsExtra ? C.tsExtra(L) : [];
  const saves = {};
  const aura = C.saveBonus ? C.saveBonus(L, M) : 0;   // es. Aura di protezione del paladino
  AB.forEach(k => saves[k] = M[k] + (C.saves.includes(k) || tsExtra.includes(k) || tsClasse.includes(k) ? P : 0) + aura + E.bonus.ts);
  const prove = C.bonusProve ? C.bonusProve(L, M) : {};   // es. il Viandante Fatato: la Saggezza a tutte le prove di Carisma
  const skills = SK.map(([n, a]) => {
    const p = C.skills.includes(n) || abExtra.includes(n), m = p && maestrie.includes(n);
    let v = M[a] + (p ? P : 0) + (m ? P : 0) + (prove[a] || 0);
    if (!p && ath && ["for", "des", "cos"].includes(a)) v += half; else if (!p) v += fact;
    return { n, a, p, m, v };
  });
  const ini = M.des + (ath ? half : fact) + (prove.des || 0) + somma("ini") + (C.bonusIni ? C.bonusIni(L, P, M) : 0) + E.bonus.ini;
  /* prove passive: 10 più il bonus dell'abilità. Il +5 di Osservatore vale per Percezione e Indagare */
  const passiva = (n, extra = 0) => 10 + skills.find(s => s.n === n).v + extra;
  const passive = { percezione: passiva("Percezione", somma("pp")), indagare: passiva("Indagare", somma("pp")), intuizione: passiva("Intuizione") }, pp = passive.percezione;
  /* arti marziali: il colpo senz'armi prende il dado della classe e la migliore tra Forza e Destrezza */
  const marziale = C.senzArmi ? C.senzArmi(L) : null;
  /* le armi della scheda e quelle che dà la sottoclasse; chi se ne era già scritta una con lo stesso nome tiene la sua */
  const nomeArma = a => (a.n || "").trim().toLowerCase(), proprie = (C.armiProprie ? C.armiProprie(L, S) : []).filter(a => !S.weapons.some(w => nomeArma(w) === nomeArma(a)));
  const atk = [...S.weapons, ...proprie.map(a => ({ ...a, propria: true }))].map(a0 => {
    const a = marziale && /^colpo senz.armi$/i.test((a0.n || "").trim()) ? { ...a0, dice: marziale.dadi.slice(), ab: marziale.ab || a0.ab, note: "arti marziali" } : a0;
    const m = a.ab === "fin" ? Math.max(M.for, M.des) : M[a.ab], g = +a.magic || 0;
    return {
      ...a,
      d: [a.t, a.note].filter(Boolean).join(" · "),
      hit: m + P + g + C.roleHit + (a.adjHit || 0) + (a.ranged && S.styles.includes("Tiro") ? 2 : 0) + E.bonus.colpire,
      mod: m + g + (a.adjDmg || 0) + E.bonus.danni,
    };
  });
  return { L, P, M, saves, skills, ini, pp, passive, atk, ca: E.ca, vel: E.vel, res: E.res, scores: E.scores, segni: E.segni, bonus: E.bonus, voci: E.voci };
}

/** Attacchi in ordine dal danno medio più alto al più basso; a parità, chi colpisce meglio. */
export const attacchiOrdinati = X => [...X.atk].sort((a, b) => dannoMedio(b) - dannoMedio(a) || b.hit - a.hit);

/**
 * Unisce i dati salvati con i valori di partenza del personaggio,
 * così un campo mancante (scheda vecchia) non rompe niente.
 */
export function normalizza(def, v) {
  const s = Object.assign(clone(def), clone(v));
  s.coins = Object.assign({}, def.coins, v.coins || {});
  s.scores = Object.assign({}, def.scores, v.scores || {});
  if (!Array.isArray(s.weapons)) s.weapons = clone(def.weapons);
  if (!Array.isArray(s.attuned)) s.attuned = clone(def.attuned);
  if (!Array.isArray(s.res)) s.res = clone(def.res);
  if (!Array.isArray(s.inv)) s.inv = clone(def.inv);
  if (!Array.isArray(s.history)) s.history = [];
  if (!Array.isArray(s.asi)) s.asi = [];
  if (!Array.isArray(s.styles)) s.styles = [];
  s.conds = (s.conds || []).filter(c => CONDS.includes(c));
  return s;
}

/* ---------- quantità degli oggetti ----------
   Un oggetto si scrive "Lancia ×3" (o "10 torce", come nei dati vecchi). Le misure non sono quantità: "15 metri di corda" resta com'è. */
const MISURE = /^(metri|m|cm|kg|g|litri|l|piedi|libbre)\b/i;
export function quantita(t) {
  const s = String(t || "").trim();
  let m = s.match(/^(.+?)\s*[×x]\s*(\d+)$/);
  if (m) return { nome: m[1].trim(), n: +m[2] };
  m = s.match(/^(\d+)\s+(.+)$/);
  if (m && !MISURE.test(m[2])) return { nome: m[2].trim(), n: +m[1] };
  return { nome: s, n: 1 };
}
export const conQuantita = (nome, n) => n > 1 ? `${nome} ×${n}` : nome;
/** Aggiunge un oggetto all'equipaggiamento: se c'è già (stesso nome), ne aumenta il numero. Restituisce il nuovo elenco. */
export function aggiungiOggetto(inv, testo) {
  const nuovo = quantita(testo), i = inv.findIndex(t => quantita(t).nome.toLowerCase() === nuovo.nome.toLowerCase());
  if (i < 0) return [...inv, conQuantita(nuovo.nome, nuovo.n)];
  const q = quantita(inv[i]);
  return inv.map((t, k) => k === i ? conQuantita(q.nome, q.n + nuovo.n) : t);
}
