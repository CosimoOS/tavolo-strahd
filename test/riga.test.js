import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.document ??= { addEventListener() {}, createElement: () => ({ getContext: () => null, set textContent(v) { this.innerHTML = String(v); } }) };
const { riga } = await import("../js/disegno/pezzi.js");

/* v57: sul telefono il master non poteva uscire. «Cambia profilo o campagna» era scritto con il solo nome del comando (data-conto), e la riga
   lo prendeva per il nome di una cosa da aprire: il pulsante si vedeva, ma toccarlo non faceva niente. */
test("una riga con un comando senza valore porta il comando", () => {
  const h = riga({ apre: "data-conto", n: "Cambia profilo" });
  assert.match(h, / data-conto[ >]/);
  assert.doesNotMatch(h, /data-apri/);
});
test("una riga con un comando e il suo valore lo porta com'è, e una cosa da aprire resta una cosa da aprire", () => {
  assert.match(riga({ apre: `data-gr="persona"`, n: "x" }), / data-gr="persona"[ >]/);
  assert.match(riga({ apre: "temp@rex", n: "x" }), / data-apri="temp@rex"[ >]/);
});
