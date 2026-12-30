/* I testi piccoli della scheda: dove vanno a capo. */
import test from "node:test";
import assert from "node:assert/strict";
import { aiPunti, cariche, neRestaAncora } from "../js/regole/testo.js";

const N = "\u00a0";

test("una riga di dati va a capo solo tra un dato e l'altro, mai dentro; il punto resta in fondo alla riga, non apre quella dopo", () => {
  assert.equal(aiPunti("1 azione · CD 13 · +5 per colpire"), `1${N}azione${N}· CD${N}13${N}· +5${N}per${N}colpire`);
});

test("un dato lungo può andare a capo, ma non tra il numero e la sua unità", () => {
  assert.equal(aiPunti("a una creatura che vedi entro 9 m da te · CD 13"), `a una creatura che vedi entro 9${N}m da te${N}· CD${N}13`);
  assert.equal(aiPunti("dura 10 minuti, o finché non perdi la concentrazione"), `dura 10${N}minuti, o finché non perdi la concentrazione`);
});

test("una carica, due cariche, e quante ne restano: si dice com'è, anche quando è l'ultima", () => {
  assert.deepEqual([0, 1, 2].map(n => cariche(n)), ["0 cariche", "1 carica", "2 cariche"]);
  assert.equal(cariche(1, 3), "1 carica su 3"); assert.equal(cariche(3, 3), "3 cariche su 3");
  assert.deepEqual([0, 1, 2].map(neRestaAncora), ["non ne restano", "ne resta 1", "ne restano 2"]);
});

test("senza testo non scrive niente", () => {
  assert.equal(aiPunti(""), "");
  assert.equal(aiPunti(undefined), "");
});
