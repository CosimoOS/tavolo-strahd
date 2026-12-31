import { test } from "node:test";
import assert from "node:assert/strict";
import { afferra, chiude } from "../js/regole/trascina.js";

test("Il foglio si afferra solo tirando in giù, e solo se quello che c'è dentro è già in cima", () => {
  assert.equal(afferra({ dx: 0, dy: 9, scorso: 0 }), true);
  assert.equal(afferra({ dx: 0, dy: 9, scorso: 40 }), false, "sta scorrendo il contenuto verso l'alto");
  assert.equal(afferra({ dx: 0, dy: -9, scorso: 0 }), false, "sta leggendo più in basso");
  assert.equal(afferra({ dx: 12, dy: 9, scorso: 0 }), false, "si muove di lato");
});
test("Dalla maniglia si afferra sempre", () => assert.equal(afferra({ dx: 0, dy: 9, scorso: 40, maniglia: true }), true));
test("Lasciandolo si chiude se è sceso abbastanza o se il gesto è veloce; altrimenti torna su", () => {
  assert.equal(chiude({ giu: 200, alto: 500, velocita: 0 }), true);
  assert.equal(chiude({ giu: 60, alto: 500, velocita: 0 }), false);
  assert.equal(chiude({ giu: 60, alto: 500, velocita: 0.9 }), true);
  assert.equal(chiude({ giu: 8, alto: 500, velocita: 0.9 }), false, "un tocco tremolante non chiude niente");
  assert.equal(chiude({ giu: 260, alto: 500, velocita: -0.6 }), false, "stava tornando su");
});
