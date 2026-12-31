import { test } from "node:test";
import assert from "node:assert/strict";
import { ricaricaOra } from "../js/regole/aggiornamento.js";

test("Una versione nuova si carica subito solo se l'app è appena aperta e nessuno l'ha toccata", () => {
  assert.equal(ricaricaOra({ aperta: 2000, toccata: false, occupata: false }), true);
  assert.equal(ricaricaOra({ aperta: 2000, toccata: true, occupata: false }), false);
  assert.equal(ricaricaOra({ aperta: 60000, toccata: false, occupata: false }), false);
});
test("Altrimenti quando l'app torna davanti, ma mai con una finestra aperta o mentre si scrive", () => {
  assert.equal(ricaricaOra({ aperta: 60000, tornata: true, toccata: true, occupata: false }), true);
  assert.equal(ricaricaOra({ aperta: 60000, tornata: true, toccata: true, occupata: true }), false);
});
