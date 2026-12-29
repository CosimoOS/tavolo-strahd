/* I riposi: che cosa torna, che cosa finisce, e che cosa si dice. js/regole/riposo.js */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { clone } from "../js/regole/base.js";
import { riposo } from "../js/regole/riposo.js";
import { massimo } from "../js/regole/pf.js";

const C = PERSONAGGI.rombosogliola;
const scheda = (altro = {}, inv = []) => { const S = { ...clone(C.def), ...altro }; S.inv = [...S.inv, ...inv]; C.vediStato(S); return S; };
const dopo = (S, quale, tira) => { const r = riposo(C, S, quale, tira); return { ...r, S: { ...S, ...r.campi } }; };

test("riposo breve: tornano le risorse che lo dicono, e si legge quali", () => {
  const S = scheda({ level: 9, ai: 1, re: 1, ind: 1, dv: 3, hp: 20 }), r = dopo(S, "breve");
  assert.deepEqual([r.S.ai, r.S.re, r.S.ind, r.S.dv, r.S.hp], [0, 0, 1, 3, 20], "l'Indomito torna con quello lungo; i dadi vita e i PF li decide chi gioca");
  assert.match(r.testo, /^Riposo breve: tornano /); assert.match(r.testo, /Azione impetuosa/); assert.match(r.testo, /Recuperare energie/);
  assert.equal(S.ai, 1, "la scheda di prima non si tocca");
});
test("riposo breve senza niente di speso: lo dice, invece di fingere di aver ricaricato qualcosa", () => {
  const r = riposo(C, scheda(), "breve"); assert.equal(r.testo, "Riposo breve: non c'era niente da ricaricare"); assert.deepEqual(r.campi, {});
});
test("riposo lungo: PF pieni, metà dei dadi vita, un livello di indebolimento in meno, finiscono concentrazione ed effetti a tempo", () => {
  const S = scheda({ hp: 0, temp: 6, dv: 5, exh: 2, conc: "Benedizione", deathS: 1, deathF: 2, ind: 1, dardo: 3, fulmine: 1, level: 9,
    effetti: [{ id: "e1", cosa: "ca", come: "piu", n: 2, dura: "riposo" }, { id: "e2", cosa: "for", come: "piu", n: 1, dura: "sempre" }] }), r = dopo(S, "lungo");
  assert.deepEqual([r.S.hp, r.S.temp, r.S.dv, r.S.exh, r.S.conc, r.S.deathS, r.S.deathF], [massimo(r.S), 0, 1, 1, "", 0, 0]);
  assert.deepEqual([r.S.ind, r.S.dardo, r.S.fulmine], [0, 0, 0], "le sue risorse e quelle dell'armatura"); assert.deepEqual(r.S.effetti.map(e => e.id), ["e2"]);
  assert.match(r.testo, /^Riposo lungo: PF pieni/); assert.match(r.testo, /4 dadi vita/);
});
test("riposo lungo: i dadi vita recuperati sono quelli che servivano davvero", () => {
  const r = dopo(scheda({ dv: 1, level: 7 }), "lungo"); assert.equal(r.S.dv, 0); assert.match(r.testo, /1 dado vita/); assert.ok(!/dad[oi] vita/.test(riposo(C, scheda({ dv: 0 }), "lungo").testo));
});
test("il massimo ridotto che dura fino al riposo finisce; quello che resta si dice", () => {
  const a = dopo(scheda({ hp: 5, riduzione: 10, riduzioneFino: "riposo" }), "lungo"); assert.equal(a.S.riduzione, 0); assert.ok(!/ridotto/.test(a.testo));
  const b = dopo(scheda({ hp: 5, riduzione: 10, riduzioneFino: "" }), "lungo"); assert.equal(b.S.riduzione, 10); assert.equal(b.S.hp, massimo(b.S)); assert.match(b.testo, /il massimo resta ridotto di 10/);
});
test("all'alba gli oggetti con le cariche tirano i loro dadi, e si legge quante ne sono tornate", () => {
  const S = scheda({ "og_bacchetta-dei-dardi-incantati": 6 }, ["Bacchetta dei dardi incantati"]), r = dopo(S, "lungo", () => 4);
  assert.equal(r.S["og_bacchetta-dei-dardi-incantati"], 2); assert.match(r.testo, /Bacchetta dei dardi incantati: tornano 4 cariche/);
  assert.equal(dopo(S, "breve", () => 4).S["og_bacchetta-dei-dardi-incantati"], 6, "con un riposo breve no");
});
test("gli slot tornano insieme, detti una volta sola", () => {
  const P = PERSONAGGI.petrus, S = { ...clone(P.def), slot1: 2, slot2: 1 }; P.vediStato(S); const r = riposo(P, S, "lungo");
  assert.deepEqual([r.campi.slot1, r.campi.slot2], [0, 0]);
});
