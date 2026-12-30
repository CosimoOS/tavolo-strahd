/* A che cosa serve ogni abilità, e ogni tiro salvezza: una riga da leggere mentre si sceglie, o quando non ce lo si ricorda. */
import test from "node:test";
import assert from "node:assert/strict";
import { AB, SK, SERVE, SERVE_TS } from "../js/regole/abilita.js";

test("ogni abilità dice a che cosa serve, e nessuna è in più", () => {
  assert.deepEqual(Object.keys(SERVE).sort(), SK.map(s => s[0]).sort());
});
test("ogni tiro salvezza dice da che cosa difende", () => {
  assert.deepEqual(Object.keys(SERVE_TS), AB);
});
test("sono righe da leggere in un colpo d'occhio: una frase breve, e mai la stessa due volte", () => {
  const righe = [...Object.values(SERVE), ...Object.values(SERVE_TS)];
  righe.forEach(t => assert.ok(/^[A-ZÈ].*[^.]\.$/.test(t) && t.length <= 90, `${t.length} caratteri: ${t}`));
  assert.equal(new Set(righe).size, righe.length);
});
