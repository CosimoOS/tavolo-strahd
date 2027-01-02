/* I comandi di una pagina: un elenco solo, con l'icona davanti (js/disegno/pezzi.js). Prima erano pulsanti sparsi, tutti grigi e tutti uguali. */
import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.document ??= { addEventListener() {}, createElement: () => ({ getContext: () => null, set textContent(v) { this.innerHTML = String(v); } }) };
const { comandi } = await import("../js/disegno/pezzi.js");

const VOCI = [[`data-nz="lato"`, "scambia", "Passa con il gruppo"], "", null, [`data-az="chiudi"`, "bandiera", "Chiudi lo scontro", "male"]];
test("ogni comando è una riga con la sua icona e il suo nome; quelli che adesso non servono si saltano", () => {
  const h = comandi(VOCI);
  assert.equal((h.match(/<li>/g) || []).length, 2);
  assert.equal((h.match(/<svg/g) || []).length, 2);
  assert.match(h, / data-nz="lato"[ >]/); assert.match(h, /Passa con il gruppo/);
});
test("quello che chiude o toglie si riconosce dal colore, gli altri no", () => {
  const [, primo, ultimo] = comandi(VOCI).split("<li>");
  assert.match(ultimo, /class="b male"/); assert.match(primo, /class="b"/);
});
test("senza comandi non resta un riquadro vuoto", () => { assert.equal(comandi([]), ""); assert.equal(comandi(["", null]), ""); });
