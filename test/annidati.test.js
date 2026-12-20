import { test } from "node:test";
import assert from "node:assert/strict";
import { incarta, scarta } from "../js/regole/annidati.js";

/* Firestore rifiuta un elenco messo direttamente dentro un altro elenco: [[a, b]] → «Nested arrays are not supported».
   Le righe «titolo, testo» di Modifica scheda (S.chi.kv) sono fatte proprio così. */
const annidato = v => Array.isArray(v) ? v.some(x => Array.isArray(x) || annidato(x)) : !!v && typeof v === "object" && Object.values(v).some(annidato);

test("un elenco dentro un elenco viene incartato, e scartandolo torna identico", () => {
  const scheda = { level: 6, chi: { name: "Ireena", kv: [["Lingue", "Comune"], ["Armi", "Semplici e da guerra"]] }, privilegi: [["Fortunato", "Ritira gli 1."]] };
  const dentro = incarta(scheda);
  assert.equal(annidato(dentro), false);
  assert.deepEqual(scarta(dentro), scheda);
});

test("chi non ha elenchi annidati resta identico: i documenti già salvati non cambiano", () => {
  const scheda = { hp: 12, weapons: [{ n: "Spada lunga", dice: [1, 8] }], inv: ["Corda", "Torcia"], coins: { mo: 3 }, conc: "", note: null, scelte: [{ id: "maestria", valore: ["Furtività", "Inganno"] }] };
  assert.deepEqual(incarta(scheda), scheda);
  assert.deepEqual(scarta(scheda), scheda);
});

test("vale a ogni profondità, anche per elenchi di elenchi di elenchi", () => {
  const v = { a: [[1, [2, 3]], []], b: [{ c: [[4]] }] };
  assert.equal(annidato(incarta(v)), false);
  assert.deepEqual(scarta(incarta(v)), v);
});

test("non tocca l'originale e lascia stare ciò che non è un dato semplice", () => {
  const data = new Date(0), v = { kv: [["a", "b"]], quando: data };
  const prima = JSON.stringify(v), dentro = incarta(v);
  assert.equal(JSON.stringify(v), prima);
  assert.equal(dentro.quando, data);
  assert.equal(scarta(dentro).quando, data);
  assert.equal(incarta(null), null);
  assert.equal(scarta(7), 7);
});
