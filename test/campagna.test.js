/* Le regole del tavolo quando il master non ha ancora deciso niente, e quando decide. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { opzioni, impostaOpzioni } from "../js/campagna.js";

test("di partenza: Tasha accesa, munizioni comuni infinite, i livelli li concede il master", () => {
  impostaOpzioni(null);
  assert.deepEqual([opzioni().tasha, opzioni().munizioniInfinite, opzioni().salitaLibera], [true, true, false]);
});
test("ciò che il master ha spento resta spento", () => {
  impostaOpzioni({ tasha: false }); assert.equal(opzioni().tasha, false);
  impostaOpzioni({ scontroLeggero: true }); assert.deepEqual([opzioni().tasha, opzioni().scontroLeggero], [true, true]);
  impostaOpzioni(null);
});
