/* Test dei tocchi: ogni tocco deve avere una risposta, anche quello su un comando spento. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { toccato, avvisoSpento, perMouse } from "../js/regole/tocchi.js";

const r = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height });

test("il tocco dentro un comando lo trova", () => {
  assert.equal(toccato([r(10, 10, 100, 44), r(10, 80, 100, 44)], 50, 100), 1);
});

test("il tocco fuori da tutti i comandi non trova niente", () => {
  assert.equal(toccato([r(10, 10, 100, 44)], 200, 30), -1);
});

test("un comando nascosto (senza misure) non si può toccare", () => {
  assert.equal(toccato([r(0, 0, 0, 0)], 0, 0), -1);
});

test("un comando spento dice il suo perché, se ne ha uno", () => {
  assert.equal(avvisoSpento({ perche: "Scrivi prima il numero uscito sul d20" }), "Scrivi prima il numero uscito sul d20");
});

test("l'opzione già scelta non ha niente da dire: è accesa, non spenta", () => {
  assert.equal(avvisoSpento({ scelto: true }), null);
});

test("il pulsante di conferma in fondo a una finestra: manca qualcosa sopra", () => {
  assert.equal(avvisoSpento({ conferma: true }), "Prima completa quello che manca qui sopra");
});

test("senza altre notizie, almeno si dice che adesso non si può", () => {
  assert.equal(avvisoSpento({}), "Adesso non si può usare");
});

test("con il mouse le istruzioni dicono «clicca», non «tocca»", () => {
  assert.equal(perMouse("Tocca di nuovo per eliminare"), "Clicca di nuovo per eliminare");
  assert.equal(perMouse("Il gruppo: tocca per aprire la scheda"), "Il gruppo: clicca per aprire la scheda");
});

test("con il mouse si clicca SU qualcosa", () => {
  assert.equal(perMouse("Per chi non può, tocca Tira accanto al suo nome"), "Per chi non può, clicca su Tira accanto al suo nome");
  assert.equal(perMouse("Tocca una scheda per vedere le sue copie."), "Clicca su una scheda per vedere le sue copie.");
  assert.equal(perMouse("Ne hai già scelte due: toccane una per toglierla."), "Ne hai già scelte due: clicca su una per toglierla.");
  assert.equal(perMouse("tocca"), "clicca su");   // il nome del comando segue a parte
  assert.equal(perMouse("Tocca l'arma ogni volta che attacchi."), "Clicca sull'arma ogni volta che attacchi.");
  assert.equal(perMouse("Tocca il nome"), "Clicca sul nome");
  assert.equal(perMouse("tocca le voci"), "clicca sulle voci");
});

test("«tocca a te» non è un'istruzione: resta com'è", () => {
  assert.equal(perMouse("Ada, tocca a te. Tocca Fine turno"), "Ada, tocca a te. Clicca su Fine turno");
  assert.equal(perMouse("Round 2 · tocca a Bruno"), "Round 2 · tocca a Bruno");
});
