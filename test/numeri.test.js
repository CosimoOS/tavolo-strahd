/* Ogni numero della scheda dice da dove viene, e ognuno si può correggere a mano, uno per uno.
   Regola: la somma dei pezzi È il numero. Se un giorno un bonus entra nel conto senza dirlo, qui si vede. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, clone, normalizza, SK, AB } from "../js/regole/base.js";
import { COSE, coseDi, descrivi, cambiaEffetto, aggiungiEffetto } from "../js/regole/modifiche.js";

const { rombosogliola, ireena, petrus, rex } = PERSONAGGI;
const metri = t => parseFloat(String(t).replace(",", "."));
const somma = p => p.reduce((t, x) => t + x[1], 0);
const eff = (cosa, come, n, extra = {}) => ({ id: "e" + cosa + n, nome: "Prova", cosa, come, n, dura: "sempre", ...extra });
const con = (P, extra) => normalizza(P.def, extra);
/* tutti i numeri con i loro pezzi: [chiave, valore, pezzi] */
const tutti = X => [
  ...AB.map(k => ["ts:" + k, X.saves[k], X.da["ts:" + k]]), ...X.skills.map(s => ["ab:" + s.n, s.v, X.da["ab:" + s.n]]),
  ["ini", X.ini, X.da.ini], ["pp", X.pp, X.da.pp], ["comp", X.P, X.da.comp], ["ca", X.ca, X.da.ca], ["vel", metri(X.vel), X.da.vel],
  ...X.atk.flatMap(a => [[a.n + " colpire", a.hit, a.da.colpire], [a.n + " danni", a.mod, a.da.danni]]),
];
const torna = (X, chi) => tutti(X).forEach(([k, v, p]) => {
  assert.ok(Array.isArray(p), `${chi}: ${k} non dice da dove viene`);
  assert.equal(Math.round(somma(p) * 10) / 10, v, `${chi}: ${k} vale ${v} ma i pezzi fanno ${JSON.stringify(p)}`);
  p.forEach(x => assert.ok(x[0] && x[1], `${chi}: ${k} ha un pezzo senza nome o a zero ${JSON.stringify(p)}`));
});

test("la somma dei pezzi è il numero: i nostri personaggi, con e senza effetti addosso", () => {
  for (const P of [rombosogliola, ireena, petrus, rex]) {
    torna(calcola(P, P.def), P.name);
    const S = con(P, { effetti: [eff("ts", "piu", 1), eff("ini", "fisso", 9), eff("ab:Furtività", "piu", 5), eff("ts:sag", "fisso", 7), eff("ca", "piu", 2), eff("vel", "piu", 1.5),
      eff("comp", "piu", 1), eff("for", "fisso", 21), eff("colpire", "piu", 1), eff("danni", "piu", 2), eff("pp", "piu", 5)] });
    torna(calcola(P, S), P.name + " con effetti");
  }
});

test("la somma dei pezzi è il numero: tutte le classi e sottoclassi, a più livelli", () => {
  for (const [classe, cl] of Object.entries(CLASSI)) for (const sotto of [null, ...Object.keys(cl.sottoclassi || {})]) for (const L of [1, 5, 7, 11, 20]) {
    const P = { id: "x", name: "X", classe, stemma: "P", tags: [], kv: [], skills: ["Atletica", "Percezione"], def: { level: L, maxhp: 10, hp: 10, ca: 13, speed: "9 m",
      scores: { for: 16, des: 14, cos: 14, int: 12, sag: 15, car: 17 }, styles: ["Duellare", "Tiro"], asi: [{ feat: "allerta", level: 4 }, { feat: "osservatore", scelta: "sag", level: 8 }],
      history: [], scelte: [], weapons: [{ id: "w1", n: "Stocco", ab: "fin", dice: [1, 8], magic: 1, adjHit: 1, adjDmg: -1 }, { id: "w2", n: "Arco", ab: "des", dice: [1, 6], ranged: true }],
      coins: {}, res: [], attuned: [], inv: ["Scudo"], conds: [], indossati: [], ...(sotto ? { sottoclassi: { [classe]: sotto } } : {}) } };
    torna(calcola(componi(P, CLASSI, () => ({ tasha: true })), P.def), `${classe}/${sotto || "—"} ${L}`);
  }
});

test("un pezzo si legge: la caratteristica, la competenza, l'arma magica, lo stile", () => {
  const S = con(rombosogliola, { styles: ["Difesa", "Duellare"] }), a = calcola(rombosogliola, S).atk.find(x => x.n === "Ascia da battaglia");
  assert.deepEqual(a.da.danni, [["Forza", 5], ["Duellare", 2]]);
  assert.deepEqual(a.da.colpire, [["Forza", 5], ["Competenza", 3]]);
});

/* ---------- un numero alla volta ---------- */
test("ogni numero preso da solo può avere un bonus o un valore fisso: un tiro salvezza, un'abilità, la passiva", () => {
  const X0 = calcola(rombosogliola, rombosogliola.def), v = (X, n) => X.skills.find(s => s.n === n).v;
  const X = calcola(rombosogliola, con(rombosogliola, { effetti: [eff("ts:sag", "piu", 2), eff("ab:Furtività", "fisso", 11), eff("pp", "piu", 3)] }));
  assert.equal(X.saves.sag, X0.saves.sag + 2); assert.equal(X.saves.car, X0.saves.car, "gli altri restano");
  assert.equal(v(X, "Furtività"), 11); assert.equal(v(X, "Acrobazia"), v(X0, "Acrobazia"));
  assert.equal(X.pp, X0.pp + 3);
  assert.ok(X.segni["ts:sag"] && X.segni["ab:Furtività"] && X.segni.pp && !X.segni["ts:car"]);
});

test("un bonus alla Percezione arriva anche alla Percezione passiva", () => {
  const X0 = calcola(rex, rex.def), X = calcola(rex, con(rex, { effetti: [eff("ab:Percezione", "piu", 4)] }));
  assert.equal(X.pp, X0.pp + 4);
});

test("il bonus di competenza cambiato a mano arriva a tutto ciò che lo usa", () => {
  const X0 = calcola(rombosogliola, rombosogliola.def), X = calcola(rombosogliola, con(rombosogliola, { effetti: [eff("comp", "piu", 1)] }));
  assert.equal(X.P, X0.P + 1); assert.equal(X.saves.for, X0.saves.for + 1); assert.equal(X.atk[0].hit, X0.atk[0].hit + 1); assert.equal(X.saves.car, X0.saves.car);
});

test("attacchi per azione e critico si cambiano a mano", () => {
  const X0 = calcola(rombosogliola, rombosogliola.def);
  assert.equal(X0.perAzione, rombosogliola.attacks(6)); assert.equal(X0.critMin, rombosogliola.critMin(6));
  const X = calcola(rombosogliola, con(rombosogliola, { effetti: [eff("attacchi", "piu", 1), eff("critico", "fisso", 18)] }));
  assert.equal(X.perAzione, X0.perAzione + 1); assert.equal(X.critMin, 18);
  assert.equal(calcola(rombosogliola, con(rombosogliola, { effetti: [eff("attacchi", "fisso", 0)] })).perAzione, 1, "mai meno di uno");
});

test("la CD e il bonus degli incantesimi si cambiano a mano, e dicono da dove vengono", () => {
  const m = S => petrus.magie(S.level, calcola(petrus, S), S)[0], prima = m(petrus.def);
  const dopo = m(con(petrus, { effetti: [eff("cd", "piu", 1), eff("magia", "fisso", 9)] }));
  assert.equal(dopo.cd, prima.cd + 1); assert.equal(dopo.colpire, 9);
  assert.equal(somma(prima.da.cd), prima.cd); assert.equal(somma(dopo.da.colpire), 9);
});

test("Mobile conta nella velocità", () => {
  const X = calcola(rombosogliola, con(rombosogliola, { asi: [{ feat: "mobile", level: 4 }] }));
  assert.equal(metri(X.vel), metri(calcola(rombosogliola, rombosogliola.def).vel) + 3);
});

test("l'elenco delle cose che un effetto può cambiare è diviso in gruppi, e ci sono tutti i numeri", () => {
  const id = COSE.map(c => c.id);
  AB.forEach(k => assert.ok(id.includes(k) && id.includes("ts:" + k)));
  SK.forEach(([n]) => assert.ok(id.includes("ab:" + n)));
  ["ca", "vel", "ini", "pf", "pp", "comp", "ts", "colpire", "danni", "attacchi", "critico", "cd", "magia", "res", "nores", "nota"].forEach(k => assert.ok(id.includes(k), k));
  assert.equal(new Set(id).size, id.length, "nessun doppione");
  assert.ok(COSE.every(c => c.gruppo));
  assert.equal(coseDi("ab:Furtività").nome, "Furtività"); assert.equal(coseDi("ts:sag").nome, "Tiro salvezza su Saggezza");
});

test("chi cambia tanti numeri insieme non può avere un valore fisso; un numero solo sì", () => {
  const fisso = id => !!coseDi(id).fisso;
  ["ts", "colpire", "danni", "res", "nores", "nota"].forEach(k => assert.equal(fisso(k), false, k));
  ["ca", "vel", "for", "ini", "ts:for", "ab:Storia", "pp", "comp", "attacchi", "critico", "cd", "magia"].forEach(k => assert.equal(fisso(k), true, k));
});

test("le parole dei nuovi effetti", () => {
  assert.equal(descrivi({ cosa: "ts:sag", come: "piu", n: 2 }), "Tiro salvezza su Saggezza +2");
  assert.equal(descrivi({ cosa: "ab:Furtività", come: "fisso", n: 11 }), "Furtività +11");
  assert.equal(descrivi({ cosa: "critico", come: "fisso", n: 19 }), "Critico con 19–20");
  assert.equal(descrivi({ cosa: "critico", come: "fisso", n: 20 }), "Critico con 20");
  assert.equal(descrivi({ cosa: "nota", testo: "Hex: svantaggio alle prove di Forza" }), "Hex: svantaggio alle prove di Forza");
});

test("un promemoria non cambia nessun numero", () => {
  const S = con(rombosogliola, { effetti: [{ id: "e1", nome: "Maledetto", cosa: "nota", testo: "svantaggio a colpire", dura: "sempre" }] });
  const X = calcola(rombosogliola, S), X0 = calcola(rombosogliola, rombosogliola.def);
  assert.deepEqual([X.ca, X.ini, X.saves, X.segni], [X0.ca, X0.ini, X0.saves, {}]);
});

test("un effetto già scritto si corregge senza rifarlo", () => {
  const S = { effetti: aggiungiEffetto({ effetti: [] }, { cosa: "ca", come: "piu", n: 2, nome: "Scudo della fede", dura: "conc" }) };
  const dopo = cambiaEffetto(S, S.effetti[0].id, { n: 3, dura: "sempre" });
  assert.deepEqual(dopo, [{ id: "e1", cosa: "ca", come: "piu", n: 3, nome: "Scudo della fede", dura: "sempre" }]);
  assert.equal(S.effetti[0].n, 2, "quello di partenza non cambia");
  /* chi non gli aveva dato un nome aveva il nome di ciò che fa: segue il numero nuovo */
  const T = { effetti: aggiungiEffetto({ effetti: [] }, { cosa: "ca", come: "piu", n: 2 }) };
  assert.equal(cambiaEffetto(T, "e1", { n: 4 })[0].nome, "CA +4");
});

/* ---------- competenze e maestrie, una per una ---------- */
test("la competenza in un tiro salvezza si mette e si toglie a mano", () => {
  const X0 = calcola(rombosogliola, rombosogliola.def);
  const X = calcola(rombosogliola, con(rombosogliola, { mano: { ts: { sag: true, for: false } } }));
  assert.equal(X.saves.sag, X0.saves.sag + X0.P); assert.equal(X.saves.for, X0.saves.for - X0.P);
  assert.deepEqual([X.tsComp.sag, X.tsComp.for, X0.tsComp.for], [true, false, true]);
});

test("il talento Resiliente dà la competenza e la scheda lo sa", () => {
  const X = calcola(rombosogliola, con(rombosogliola, { asi: [{ feat: "resiliente", scelta: "sag", level: 4 }] }));
  assert.equal(X.tsComp.sag, true);
});

test("il grado di un'abilità si corregge a mano: niente, metà, competenza, maestria", () => {
  const S = g => con(rombosogliola, { mano: { ab: { "Furtività": g } } }), f = g => { const X = calcola(rombosogliola, S(g)); return X.skills.find(s => s.n === "Furtività"); };
  const M = calcola(rombosogliola, rombosogliola.def).M.des, P = 3;
  assert.deepEqual([0, 0.5, 1, 2].map(g => f(g).v), [M, M + 1, M + P, M + 2 * P]);
  assert.deepEqual([0, 0.5, 1, 2].map(g => f(g).grado), [0, 0.5, 1, 2]);
  assert.deepEqual([f(1).p, f(1).m, f(2).m, f(0).p], [true, false, true, false]);
});

/* ---------- gli attacchi ---------- */
test("un'arma senza competenza non la somma; i dadi in più stanno accanto a quelli dell'arma", () => {
  const w = [{ id: "a", n: "Ascia", ab: "for", dice: [1, 8], t: "Taglienti" }], X = calcola(rombosogliola, con(rombosogliola, { weapons: [{ ...w[0], comp: false }] }));
  const con_ = calcola(rombosogliola, con(rombosogliola, { weapons: w }));
  assert.equal(X.atk[0].hit, con_.atk[0].hit - 3); assert.equal(X.atk[0].mod, con_.atk[0].mod);
  const Y = calcola(rombosogliola, con(rombosogliola, { weapons: [{ ...w[0], altri: [{ n: 1, f: 6, t: "Fuoco" }] }] }));
  assert.deepEqual(Y.atk[0].altri, [{ n: 1, f: 6, t: "Fuoco" }]);
});

/* ---------- la velocità che dà la classe: prima si doveva aggiungere a mano ---------- */
test("la velocità in più di barbaro, monaco e paladino conta da sola, e solo con addosso ciò che permette", () => {
  const nuovo = (classe, L, extra = {}) => { const P = { id: "x", name: "X", classe, stemma: "P", tags: [], kv: [], skills: [], def: { level: L, maxhp: 10, hp: 10, ca: 13, speed: "9 m",
    scores: { for: 16, des: 14, cos: 14, int: 12, sag: 15, car: 17 }, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: ["Scudo", "Cotta di maglia", "Armatura di cuoio"], conds: [], indossati: [], ...extra } };
    return metri(calcola(componi(P, CLASSI, () => ({ tasha: true })), P.def).vel); };
  assert.deepEqual([nuovo("barbaro", 4), nuovo("barbaro", 5)], [9, 12]);
  assert.equal(nuovo("barbaro", 5, { indossati: ["armatura di cuoio", "scudo"] }), 12, "leggera e scudo vanno bene");
  assert.equal(nuovo("barbaro", 5, { indossati: ["cotta di maglia"] }), 9, "pesante no");
  assert.deepEqual([nuovo("monaco", 1), nuovo("monaco", 2), nuovo("monaco", 6)], [9, 12, 13.5]);
  assert.equal(nuovo("monaco", 6, { indossati: ["scudo"] }), 9, "il monaco con lo scudo la perde");
  assert.equal(nuovo("paladino", 7, { sottoclassi: { paladino: "gloria" } }), 12);
  assert.equal(nuovo("ranger", 6, { scelte: [{ livello: 1, classe: "ranger", id: "esploratore-abile", valore: "si" }] }), 10.5);
});
