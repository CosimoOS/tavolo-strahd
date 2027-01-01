/* Lo zaino a sezioni: node --test test/ */
import test from "node:test";
import assert from "node:assert/strict";
import { SEZIONI, sezioniDi, zainoASezioni, mettiIn, nuovaSezione, rinominaSezione, spostaSezione, togliSezione, dueColonne } from "../js/regole/sezioni.js";
import { rinominaOggetto } from "../js/regole/zaino.js";
const S0 = { inv: ["Cotta di maglia", "Scudo", "Spada lunga", "Torce ×10", "Lettera misteriosa"], attuned: [], weapons: [{ id: "w1", n: "Ascia di zio Piero" }] };
const nomi = S => zainoASezioni(S).map(s => [s.id, s.righe.map(r => r.nome)]);

test("si parte da quattro sezioni, e ogni cosa sta in quella del suo tipo", () => {
  assert.deepEqual(sezioniDi(S0).map(s => s.nome), ["Armatura", "Armi", "Nello zaino", "Altro"]);
  assert.deepEqual(nomi(S0), [["armatura", ["Cotta di maglia", "Scudo"]], ["armi", ["Spada lunga", "Ascia di zio Piero"]], ["zaino", ["Torce"]], ["altro", ["Lettera misteriosa"]]]);
});
test("le frecce stanno con le armi, anche se nessuno le conta", () => { assert.deepEqual(nomi({ inv: ["30 frecce"] })[1], ["armi", ["Frecce"]]); });
test("una cosa scritta a mano che è tra gli attacchi sta con le armi", () => {
  assert.deepEqual(nomi({ ...S0, inv: ["Ascia di zio Piero"] })[1], ["armi", ["Ascia di zio Piero"]]);
});
test("una cosa si sposta, e resta dov'è anche cambiando quantità o nome", () => {
  let S = mettiIn(S0, "Torce ×10", "altro"); assert.deepEqual(nomi(S)[3][1], ["Torce", "Lettera misteriosa"]);
  S = { ...S, inv: S.inv.map(t => t === "Torce ×10" ? "Torce ×9" : t) }; assert.ok(nomi(S)[3][1].includes("Torce"));
  S = rinominaOggetto(S, 3, "Fiaccole"); assert.ok(nomi(S)[3][1].includes("Fiaccole"));
});
test("rimetterla al suo posto non lascia niente di scritto", () => {
  assert.deepEqual(mettiIn(mettiIn(S0, "Scudo", "altro"), "Scudo", "armatura").dove, {});
});
test("le sezioni si aggiungono, si rinominano e si spostano", () => {
  let S = nuovaSezione(S0, "  Pozioni  "); const id = sezioniDi(S).at(-1).id;
  assert.equal(sezioniDi(S).at(-1).nome, "Pozioni"); assert.equal(sezioniDi(S).length, 5);
  S = mettiIn(S, "Lettera misteriosa", id); S = rinominaSezione(S, id, "Carte"); assert.deepEqual(zainoASezioni(S).at(-1).righe.map(r => r.nome), ["Lettera misteriosa"]);
  S = spostaSezione(S, id, -1); assert.equal(sezioniDi(S)[3].id, id); assert.equal(sezioniDi(spostaSezione(S0, "armatura", -1))[0].id, "armatura");
  assert.equal(nuovaSezione(S0, "   "), S0); assert.equal(rinominaSezione(S0, "armi", " "), S0);
  assert.notEqual(sezioniDi(nuovaSezione(S, "Pozioni")).at(-1).id, id);
});
test("tolta una sezione le sue cose non spariscono: tornano nel posto del loro tipo, o nella prima rimasta", () => {
  let S = nuovaSezione(S0, "Pozioni"); const id = sezioniDi(S).at(-1).id; S = togliSezione(mettiIn(S, "Scudo", id), id);
  assert.ok(nomi(S)[0][1].includes("Scudo"));
  S = togliSezione(S, "armi"); assert.equal(zainoASezioni(S).flatMap(s => s.righe).length, 6); assert.deepEqual(sezioniDi(S).map(s => s.id), ["armatura", "zaino", "altro"]);
  S = togliSezione(togliSezione(S, "zaino"), "altro"); assert.equal(zainoASezioni(S)[0].righe.length, 6);
  assert.equal(togliSezione(S, "armatura"), S, "l'ultima resta");
});
test("dati scritti male non rompono lo zaino", () => {
  for (const x of [{ sezioni: "no" }, { sezioni: [] }, { sezioni: [null, { id: "a" }] }, { dove: { "torce": "non c'è" } }, { dove: "x" }]) assert.equal(zainoASezioni({ ...S0, ...x }).flatMap(s => s.righe).length, 6);
  assert.equal(zainoASezioni({}).length, SEZIONI.length);
});
test("sul computer le sezioni si dividono in due colonne alte più o meno uguali, senza cambiare ordine", () => {
  const c = dueColonne(zainoASezioni({ inv: Array.from({ length: 12 }, (_, i) => `Cosa ${i}`) }));
  assert.equal(c.length, 2); assert.deepEqual(c.flat().map(s => s.id), ["armatura", "armi", "zaino", "altro"]);
});
test("le righe con un interruttore, o con la riga piccola, sono più alte: contano di più", () => {
  const s = (id, n, r) => ({ id, nome: id, righe: Array.from({ length: n }, () => r) }), alta = { comando: "pronta", detto: "+8" }, bassa = { comando: "", detto: "" };
  const divise = r => dueColonne([s("a", 7, r), s("b", 4, bassa), s("c", 8, bassa)]).map(c => c.map(x => x.id));
  assert.deepEqual(divise(bassa), [["a", "b"], ["c"]]); assert.deepEqual(divise(alta), [["a"], ["b", "c"]]);
});
