/* «Modifica scheda»: il nome, le classi e i numeri di base scritti a mano, tutti insieme. Cambia solo ciò che si è toccato. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { conChi, mancaChi, valoriChi } from "../js/regole/chi.js";
import { maxIspirazione } from "../js/regole/aMano.js";
import { maxSintonia } from "../js/regole/zaino.js";

const { rombosogliola, petrus, ireena } = PERSONAGGI;
const di = (P, extra = {}) => { const S = normalizza(P.def, extra); calcola(P, S); return S; };
const gelo = o => { Object.values(o).forEach(v => v && typeof v === "object" && gelo(v)); return Object.freeze(o); };

test("aprire e salvare senza toccare niente non cambia niente", () => {
  for (const P of [rombosogliola, petrus, ireena]) { const S = gelo(di(P)); assert.deepEqual(conChi(P, S, valoriChi(P, S)), S, P.id); }
});

test("le classi che ha si trovano già scritte, con il loro livello", () => {
  const v = valoriChi(petrus, di(petrus));
  assert.deepEqual([v.c0, v.l0, v.c1, v.l1, v.c2], ["ranger", 5, "druido", 1, ""]);
  const r = valoriChi(rombosogliola, di(rombosogliola)); assert.deepEqual([r.c0, r.l0, r.c1], ["guerriero", 6, ""]);
});

test("nome ed etichette", () => {
  const S = gelo(di(rombosogliola)), N = conChi(rombosogliola, S, { ...valoriChi(rombosogliola, S), nome: "  Sir Rombo ", tags: "Umano, , Cavaliere" });
  assert.deepEqual(N.chi, { name: "Sir Rombo", tags: ["Umano", "Cavaliere"] });
  assert.match(mancaChi(rombosogliola, S, { ...valoriChi(rombosogliola, S), nome: "  " }), /nome/);
});

test("una classe in più: i livelli si sommano e i PF la seguono, se non si dice di no", () => {
  const S = gelo(di(rombosogliola)), v = { ...valoriChi(rombosogliola, S), c1: "paladino", l1: 1 };
  const N = conChi(rombosogliola, S, v);
  assert.equal(N.level, 7); assert.deepEqual(N.livelli, { guerriero: 6, paladino: 1 }); assert.equal(N.maxhp, S.maxhp + 8);
  assert.equal(conChi(rombosogliola, S, { ...v, segue: false }).maxhp, S.maxhp);
  assert.equal(conChi(rombosogliola, S, { ...v, maxhp: 70 }).maxhp, 70, "se il numero è scritto a mano vale quello");
  calcola(rombosogliola, S);
});

test("le stesse classi scritte due volte si sommano; nessuna, o più di venti livelli, si dice", () => {
  const S = gelo(di(rombosogliola)), v = valoriChi(rombosogliola, S);
  assert.deepEqual(conChi(rombosogliola, S, { ...v, c1: "guerriero", l1: 2 }).level, 8);
  assert.match(mancaChi(rombosogliola, S, { ...v, c0: "" }), /classe/);
  assert.match(mancaChi(rombosogliola, S, { ...v, l0: 15, c1: "paladino", l1: 6 }), /20/);
  assert.equal(mancaChi(rombosogliola, S, v), "");
  calcola(rombosogliola, S);
});

test("punteggi, CA, velocità, PF massimi", () => {
  const S = gelo(di(rombosogliola)), N = conChi(rombosogliola, S, { ...valoriChi(rombosogliola, S), for: 18, ca: 15, vel: 10.5, maxhp: 40 });
  assert.equal(N.scores.for, 18); assert.equal(N.ca, 15); assert.equal(N.speed, "10,5 m"); assert.equal(N.maxhp, 40); assert.ok(N.hp <= 40);
});

test("quanti oggetti in sintonia e quante ispirazioni al massimo", () => {
  const S = gelo(di(rombosogliola)), v = valoriChi(rombosogliola, S); assert.deepEqual([v.sintonia, v.insp], [3, 4]);
  const N = conChi(rombosogliola, S, { ...v, sintonia: 4, insp: 1 });
  assert.equal(maxSintonia(N), 4); assert.equal(maxIspirazione(rombosogliola, N), 1);
  assert.deepEqual(conChi(rombosogliola, N, { ...valoriChi(rombosogliola, N), sintonia: 3, insp: 4 }).mano, {}, "tornati com'erano non resta traccia");
  const I = di(ireena); assert.equal(maxIspirazione(ireena, I), 0); assert.equal(maxIspirazione(ireena, conChi(ireena, I, { ...valoriChi(ireena, I), insp: 1 })), 1);
});
