/* I testi piccoli della scheda: dove vanno a capo. */
import test from "node:test";
import assert from "node:assert/strict";
import { aiPunti } from "../js/regole/testo.js";

const N = "\u00a0";

test("una riga di dati va a capo solo tra un dato e l'altro, mai dentro", () => {
  assert.equal(aiPunti("1 azione · CD 13 · +5 per colpire"), `1${N}azione · CD${N}13 · +5${N}per${N}colpire`);
});

test("un dato lungo può andare a capo, ma non tra il numero e la sua unità", () => {
  assert.equal(aiPunti("a una creatura che vedi entro 9 m da te · CD 13"), `a una creatura che vedi entro 9${N}m da te · CD${N}13`);
  assert.equal(aiPunti("dura 10 minuti, o finché non perdi la concentrazione"), `dura 10${N}minuti, o finché non perdi la concentrazione`);
});

test("senza testo non scrive niente", () => {
  assert.equal(aiPunti(""), "");
  assert.equal(aiPunti(undefined), "");
});
