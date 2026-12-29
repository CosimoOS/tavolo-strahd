/* «Annulla» dopo una modifica a mano: torna indietro solo ciò che si è toccato, non il resto della scheda. */
import test from "node:test";
import assert from "node:assert/strict";
import { differenze, rimetti } from "../js/regole/annulla.js";

test("differenze: solo le cose cambiate, con il valore che avevano", () => {
  const d = differenze({ hp: 20, styles: ["Difesa"], inv: ["Corda"] }, { hp: 20, styles: ["Difesa", "Duellare"], inv: ["Corda"] });
  assert.deepEqual(d, { era: { styles: ["Difesa"] }, nuove: [] });
});
test("differenze: ciò che prima non c'era si ricorda a parte", () => {
  assert.deepEqual(differenze({ hp: 20 }, { hp: 20, mano: { ts: { sag: true } } }), { era: {}, nuove: ["mano"] });
});
test("differenze: ciò che si è tolto torna", () => {
  assert.deepEqual(differenze({ conc: "Benedizione", hp: 1 }, { hp: 1 }), { era: { conc: "Benedizione" }, nuove: [] });
});
test("rimetti: torna com'era, e ciò che è cambiato nel frattempo resta", () => {
  const prima = { hp: 20, styles: ["Difesa"] }, dopo = { hp: 20, styles: ["Difesa", "Duellare"], mano: { ts: { sag: true } } };
  const d = differenze(prima, dopo), S = { ...dopo, hp: 12 };          // intanto il master ha tolto 8 PF
  assert.equal(rimetti(S, d), S);                                       // è la scheda viva: si cambia lei
  assert.deepEqual(S, { hp: 12, styles: ["Difesa"] });
});
test("rimetti: i valori ripresi sono copie, non gli stessi elenchi", () => {
  const prima = { styles: ["Difesa"] }, d = differenze(prima, { styles: [] }), S = { styles: [] };
  rimetti(S, d); S.styles.push("Tiro");
  assert.deepEqual(prima.styles, ["Difesa"]); assert.deepEqual(d.era.styles, ["Difesa"]);
});
