import { test } from "node:test";
import assert from "node:assert/strict";
import { entro } from "../js/regole/base.js";

/* senza rete Firestore tiene il salvataggio in coda sul telefono e la sua promessa non finisce: uscire non deve restare ad aspettarla */
test("un'attesa che non finisce mai si lascia andare", async () => {
  const t = Date.now(); await entro(new Promise(() => {}), 30);
  assert.ok(Date.now() - t < 1000);
});
test("se finisce prima si va avanti subito, anche se è andata male", async () => {
  const t = Date.now(); await entro(Promise.resolve(), 5000); await entro(Promise.reject(new Error("no")), 5000);
  assert.ok(Date.now() - t < 1000);
});
