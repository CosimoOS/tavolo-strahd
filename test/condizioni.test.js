/* Test delle spiegazioni: ogni condizione dice in due righe che cosa comporta, l'indebolimento somma i suoi livelli. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONDS } from "../js/regole/base.js";
import { COSA_FA, spiega } from "../js/regole/condizioni.js";

test("ogni condizione della scheda ha la sua spiegazione", () => {
  for (const c of CONDS) assert.ok((COSA_FA[c] || "").length > 10, `manca la spiegazione di ${c}`);
});

test("spiega solo le condizioni che hai, nell'ordine della scheda", () => {
  const r = spiega({ conds: ["Prono", "Accecato"], exh: 0 });
  assert.deepEqual(r.map(x => x.nome), ["Accecato", "Prono"]);
  assert.equal(r[1].testo, COSA_FA.Prono);
});

test("senza condizioni e senza indebolimento non c'è niente da spiegare", () => {
  assert.deepEqual(spiega({ conds: [], exh: 0 }), []);
  assert.deepEqual(spiega({}), []);
});

test("una condizione sconosciuta non rompe niente: si salta", () => {
  assert.deepEqual(spiega({ conds: ["Inventata"], exh: 0 }), []);
});

test("l'indebolimento somma gli effetti dei livelli raggiunti", () => {
  const [uno] = spiega({ conds: [], exh: 1 });
  assert.equal(uno.nome, "Indebolimento 1");
  assert.match(uno.testo, /prove di caratteristica/);
  assert.doesNotMatch(uno.testo, /dimezzata/);
  const [tre] = spiega({ conds: [], exh: 3 });
  assert.equal(tre.nome, "Indebolimento 3");
  assert.match(tre.testo, /prove di caratteristica/);
  assert.match(tre.testo, /velocità dimezzata/i);
  assert.match(tre.testo, /tiri per colpire e ai tiri salvezza/);
  assert.doesNotMatch(tre.testo, /punti ferita massimi/i);
});

test("al quinto livello la velocità a 0 prende il posto di quella dimezzata; al sesto si muore", () => {
  const [cinque] = spiega({ conds: [], exh: 5 });
  assert.match(cinque.testo, /velocità 0/i);
  assert.doesNotMatch(cinque.testo, /velocità dimezzata/i);
  assert.match(cinque.testo, /punti ferita massimi dimezzati/i);
  const [sei] = spiega({ conds: [], exh: 6 });
  assert.match(sei.testo, /muor/i);
});

test("le condizioni vengono prima, l'indebolimento in fondo", () => {
  const r = spiega({ conds: ["Avvelenato"], exh: 2 });
  assert.deepEqual(r.map(x => x.nome), ["Avvelenato", "Indebolimento 2"]);
});
