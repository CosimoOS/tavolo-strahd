/* Test degli stemmi dei personaggi nati nell'app: una lettera, un colore e una forma scritti come "L-viola-scudo". */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stemma, avatar, stemmaDi, COLORI_STEMMA, FORME_STEMMA } from "../js/stemmi.js";

test("uno stemma nuovo si scrive con iniziale, colore e forma", () => {
  assert.equal(stemmaDi("lia", "viola", "scudo"), "L-viola-scudo");
  assert.equal(stemmaDi("  Élan", "verde", "rombo"), "É-verde-rombo");
  assert.equal(stemmaDi("", "colore-che-non-c'è", "forma-strana"), `?-${COLORI_STEMMA[0]}-${FORME_STEMMA[0]}`);
  assert.ok(COLORI_STEMMA.length >= 6); assert.deepEqual(FORME_STEMMA, ["scudo", "rombo"]);
});

test("lo stemma disegnato porta la lettera, e ogni colore è diverso", () => {
  const s = stemma("L-viola-scudo", { piena: true });
  assert.match(s, /<svg/); assert.match(s, />L<\/text>/);
  assert.notEqual(stemma("L-viola-scudo"), stemma("L-verde-scudo"));
  assert.notEqual(stemma("L-viola-scudo"), stemma("L-viola-rombo"));
  assert.match(avatar("L-viola-scudo"), />L<\/text>/);
  /* gli stemmi di sempre non cambiano */
  assert.match(stemma("R"), />R<\/text>/);
});

test("uno stemma scritto male non rompe la pagina: diventa quello neutro, senza testo estraneo", () => {
  for (const t of ["<-viola-scudo", "L-<b>-scudo", "nonesiste", "", null, "LL-viola-scudo"]) {
    const s = stemma(t, { piena: true });
    assert.match(s, /^<svg/); assert.equal(/<b>|&lt;/.test(s), false, String(t));
  }
});
