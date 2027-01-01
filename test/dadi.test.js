/* Test dei dadi disegnati: ognuno ha la sua forma, e il numero uscito ci sta scritto dentro. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dado, sagoma } from "../js/disegno/dadi.js";

test("i sei dadi del gioco hanno ognuno la sua forma", () => {
  const forme = [4, 6, 8, 10, 12, 20].map(f => sagoma(f).fuori);
  assert.equal(new Set(forme).size, 6);
});

test("il dado delle percentuali ha la forma del d10; una misura che non è un dado vero resta una tessera", () => {
  assert.equal(sagoma(100).fuori, sagoma(10).fuori);
  assert.equal(sagoma(30).fuori, sagoma(6).fuori);
});

test("un dado da tirare è di pietra e non ha numero; quello che tocca adesso ha il filo d'oro", () => {
  const fermo = dado(20), ora = dado(20, null, { ora: true });
  assert.match(fermo, /fill="url\(#t-pietra\)"/);
  assert.doesNotMatch(fermo, /<b>/);
  assert.doesNotMatch(fermo, /stroke="url\(#t-oro\)"/);
  assert.match(ora, /stroke="url\(#t-oro\)"/);
});

test("un dado tirato prende il colore di chi tira e porta il numero uscito", () => {
  const d = dado(8, 7, { colore: "petrolio" });
  assert.match(d, /fill="url\(#t-petrolio\)"/);
  assert.match(d, /<b>7<\/b>/);
});

test("con due dadi, quello che non conta si riconosce", () => {
  assert.match(dado(20, 4, { scartato: true }), /class="dado scartato"/);
  assert.doesNotMatch(dado(20, 4), /scartato/);
});
