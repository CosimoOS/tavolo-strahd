/* La ricerca della versione per computer: scrivi due lettere e trovi abilità, incantesimi, oggetti, mostri. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cerca, semplice } from "../js/regole/cerca.js";

const V = (nome, tipo = "", anche = []) => ({ nome, tipo, anche });
const nomi = l => l.map(v => v.nome);

test("accenti, maiuscole e segni non contano", () => {
  assert.equal(semplice("  Furtività, d'Ombra! "), "furtivita d ombra");
  assert.deepEqual(nomi(cerca([V("Furtività"), V("Atletica")], "FURTIVITA")), ["Furtività"]);
  assert.deepEqual(nomi(cerca([V("Spada d'argento")], "dargento")), ["Spada d'argento"]);
});
test("bastano le prime lettere", () => {
  assert.deepEqual(nomi(cerca([V("Percezione"), V("Persuasione"), V("Storia")], "perc")), ["Percezione"]);
});
test("più parole si trovano anche staccate e in un altro ordine", () => {
  const v = [V("Palla di fuoco"), V("Muro di fuoco"), V("Dardo incantato")];
  assert.deepEqual(nomi(cerca(v, "palla fuoco")), ["Palla di fuoco"]);
  assert.deepEqual(nomi(cerca(v, "fuoco muro")), ["Muro di fuoco"]);
});
test("se una parola non c'è da nessuna parte, la voce non esce", () => {
  assert.deepEqual(cerca([V("Palla di fuoco")], "palla ghiaccio"), []);
});
test("prima il nome uguale, poi chi comincia così, poi chi ha una parola che comincia così, poi chi la contiene", () => {
  const v = [V("Incantare"), V("Il cantastorie"), V("Cantastorie"), V("Canto")];
  assert.deepEqual(nomi(cerca(v, "canto")), ["Canto"]);
  assert.deepEqual(nomi(cerca(v, "cant")), ["Cantastorie", "Canto", "Il cantastorie", "Incantare"]);
});
test("si trova anche per una parola collegata, dopo chi la porta nel nome", () => {
  const v = [V("Furtività", "Abilità", ["Destrezza"]), V("Destrezza", "Caratteristica")];
  assert.deepEqual(nomi(cerca(v, "destrezza")), ["Destrezza", "Furtività"]);
});
test("a pari merito resta l'ordine di partenza", () => {
  assert.deepEqual(nomi(cerca([V("Pozione di cura"), V("Pozione di forza")], "pozione")), ["Pozione di cura", "Pozione di forza"]);
});
test("senza niente da cercare non esce niente, e l'elenco si ferma dove si vuole", () => {
  assert.deepEqual(cerca([V("Atletica")], "   "), []);
  assert.equal(cerca(Array.from({ length: 40 }, (_, i) => V("Lupo " + i)), "lupo", 12).length, 12);
});
