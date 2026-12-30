/* Test degli stemmi dei personaggi nati nell'app: una lettera, un colore e una forma scritti come "L-viola-scudo". */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stemma, avatar, stemmaDi, smalti, COLORI_STEMMA, FORME_STEMMA } from "../js/stemmi.js";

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

/* ---------- i colori dello stendardo, in cima alla scheda del computer ---------- */
const luce = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const TUTTI = ["pesce", "I", "P", "R", "dm", ...COLORI_STEMMA.map(c => `L-${c}-scudo`)];

test("lo stendardo ha i colori dello stemma, dal più chiaro al più scuro", () => {
  assert.deepEqual(smalti("P"), { chiaro: "#3f7a4d", campo: "#24502f", scuro: "#173521" });
  assert.notDeepEqual(smalti("L-viola-scudo"), smalti("L-verde-scudo"));
  for (const t of TUTTI) { const s = smalti(t); assert.ok(luce(s.chiaro) > luce(s.campo) && luce(s.campo) > luce(s.scuro), t); }
});
test("il testo avorio si legge sul campo di ogni stendardo", () => {
  for (const t of TUTTI) for (const k of ["campo", "scuro"]) assert.ok(contrasto("#f3ebde", smalti(t)[k]) >= 6, `${t} ${k}: ${contrasto("#f3ebde", smalti(t)[k]).toFixed(2)}`);
});
test("uno stemma scritto male ha comunque uno stendardo", () => {
  for (const t of ["nonesiste", "", null, "LL-viola-scudo"]) assert.match(smalti(t).campo, /^#[0-9a-f]{6}$/, String(t));
});
