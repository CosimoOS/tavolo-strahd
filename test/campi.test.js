/* Test dei campi con il percorso a punti ("personaggi.lia"): cambiare un pezzo di un documento senza riscriverlo tutto.
   La modalità di prova deve comportarsi come l'archivio vero (updateDoc di Firestore). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CANCELLA, conCampi } from "../js/regole/campi.js";

test("un campo semplice si sostituisce, gli altri restano", () => {
  const d = { a: 1, b: 2 };
  assert.deepEqual(conCampi(d, { b: 3 }), { a: 1, b: 3 });
  assert.deepEqual(d, { a: 1, b: 2 }, "il documento di prima non cambia");
});
test("un percorso a punti entra nel documento e tocca solo quella voce", () => {
  const d = { personaggi: { rex: { di: "rex" }, ireena: { di: "x" } } };
  const n = conCampi(d, { "personaggi.rex": { di: "marta" }, "nomi.rex": "Dario" });
  assert.deepEqual(n, { personaggi: { rex: { di: "marta" }, ireena: { di: "x" } }, nomi: { rex: "Dario" } });
  assert.equal(n.personaggi.ireena, d.personaggi.ireena);
  assert.equal(d.personaggi.rex.di, "rex");
});
test("CANCELLA toglie la voce, a qualunque profondità", () => {
  assert.deepEqual(conCampi({ a: 1, m: { x: 1, y: 2 } }, { a: CANCELLA, "m.x": CANCELLA }), { m: { y: 2 } });
  assert.deepEqual(conCampi({ a: 1 }, { "m.x": CANCELLA }), { a: 1 }, "togliere una voce che non c'è non cambia niente");
});
