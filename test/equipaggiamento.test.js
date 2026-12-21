/* Test delle armi e delle dotazioni di partenza (regole libere). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARMI, arma, voceArma } from "../js/regole/armi.js";
import { DOTAZIONI, espandi } from "../js/regole/equipaggiamento.js";

test("armi: si trovano per nome, senza badare alle maiuscole", () => {
  assert.deepEqual(arma("spada LUNGA").dice, [1, 8]);
  assert.equal(arma("Spada lunga").t, "Taglienti");
  assert.equal(arma("Bacchetta delle meraviglie"), null);
});

test("armi: ogni voce ha dadi, tipo di danno e la caratteristica giusta", () => {
  assert.ok(ARMI.length >= 35);
  for (const a of ARMI) {
    assert.ok(a.n && Array.isArray(a.dice) && a.dice.length === 2 && a.dice[0] >= 1 && a.dice[1] >= 1, a.n);
    assert.ok(["Taglienti", "Perforanti", "Contundenti"].includes(a.t), a.n);
    assert.ok(["for", "des", "fin"].includes(a.ab), a.n);
    assert.ok(["semplice", "da guerra"].includes(a.cat), a.n);
  }
  assert.equal(new Set(ARMI.map(a => a.n)).size, ARMI.length, "nessun doppione");
});

test("armi: la riga che finisce tra gli attacchi della scheda", () => {
  const arco = voceArma("Arco lungo", "w1");
  assert.deepEqual([arco.id, arco.n, arco.ab, arco.ranged, arco.ammo, arco.magic], ["w1", "Arco lungo", "des", true, true, 0]);
  const pugnale = voceArma("Pugnale", "w2");
  assert.equal(pugnale.ab, "fin");
  assert.equal(pugnale.ranged, undefined, "un'arma da mischia che si può lanciare resta da mischia");
  assert.match(pugnale.note, /lancio/);
  assert.equal(voceArma("Spadone", "w3").dice[0], 2);
  assert.equal(voceArma("Cosa inventata", "w4"), null);
});

test("dotazioni: il nome diventa l'elenco degli oggetti, il resto resta com'è", () => {
  assert.ok(DOTAZIONI["Dotazione da esploratore"].includes("Razioni ×10"));
  const zaino = espandi(["Dotazione da esploratore", "Giavellotto ×4"]);
  assert.ok(zaino.includes("Zaino") && zaino.includes("Razioni ×10") && zaino.includes("Giavellotto ×4"));
  assert.equal(zaino.includes("Dotazione da esploratore"), false);
});
