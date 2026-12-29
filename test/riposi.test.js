/* Che cosa torna con un riposo: gli slot, le risorse e le riserve di ogni classe, ognuna con il suo riposo. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { normalizza, calcola } from "../js/regole/base.js";

const pg = (classi, level, extra = {}) => {
  const P = { id: "prova", name: "Prova", classi, stemma: "P", tags: [], kv: [], skills: [],
    def: { level, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: { for: 14, des: 14, cos: 14, int: 14, sag: 14, car: 14 },
      styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [] } };
  const C = componi(P, CLASSI, () => ({ tasha: true })), S = normalizza(P.def, extra);
  return { C, S, torna: r => C.tornaCon(r, S.level, calcola(C, S), S) };
};

test("il ki del monaco torna anche con un riposo breve", () => {
  const { C, torna } = pg([{ classe: "monaco" }], 5), k = C.riserva(5).k;
  assert.ok(torna("breve").includes(k)); assert.ok(torna("lungo").includes(k));
});
test("il paladino: l'imposizione delle mani e gli slot solo con il riposo lungo", () => {
  const { C, torna } = pg([{ classe: "paladino", sottoclasse: "vendetta" }], 5), k = C.riserva(5).k;
  assert.ok(!torna("breve").includes(k)); assert.ok(torna("lungo").includes(k));
  assert.ok(!torna("breve").includes("slot1")); assert.ok(torna("lungo").includes("slot1"));
});
test("chi ha due riserve le recupera tutte e due (paladino e druido del Sogno)", () => {
  const { C, torna } = pg([{ classe: "paladino", sottoclasse: "vendetta" }, { classe: "druido" }], 7, { livelli: { paladino: 5, druido: 2 }, sottoclassi: { druido: "sogni" } });
  const lungo = torna("lungo"); assert.equal(C.riserve(7).length, 2);
  C.riserve(7).forEach(r => assert.ok(lungo.includes(r.k), r.k));
});
test("le riserve dicono con quale riposo tornano", () => {
  for (const id of Object.keys(CLASSI)) for (const cl of [CLASSI[id], ...Object.values(CLASSI[id].sottoclassi || {})]) for (const L of [1, 2, 5, 11, 20]) {
    const r = cl.riserva && cl.riserva(L); if (r) assert.ok(["breve", "lungo"].includes(r.riposo), `${id} ${r.k}`);
  }
});
