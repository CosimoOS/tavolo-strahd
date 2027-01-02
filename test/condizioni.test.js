/* Test delle spiegazioni: ogni condizione dice in due righe che cosa comporta, l'indebolimento somma i suoi livelli. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONDS } from "../js/regole/base.js";
import { COSA_FA, conCondizione, conDurata, dettoConcentrazione, spiega, velocitaOra, vociDurata } from "../js/regole/condizioni.js";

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

test("accendere una condizione la segna senza durata; spegnerla toglie anche la durata", () => {
  const S = { conds: ["Prono"], durate: { Prono: 1 } };
  assert.deepEqual(conCondizione(S, "Accecato"), { conds: ["Prono", "Accecato"], durate: { Prono: 1 } });
  assert.deepEqual(conCondizione(S, "Prono"), { conds: [], durate: {} });
  assert.deepEqual(conCondizione({}, "Accecato"), { conds: ["Accecato"], durate: {} });
  assert.deepEqual(S, { conds: ["Prono"], durate: { Prono: 1 } }, "la scheda di partenza non si tocca");
});
test("la durata si sceglie tra tre, e se ne sono passati dei round si legge quanti ne restano", () => {
  assert.deepEqual(conDurata({ conds: ["Prono"], durate: {} }, "Prono", 10), { durate: { Prono: 10 } });
  assert.deepEqual(conDurata({ conds: ["Prono"], durate: { Prono: 10 } }, "Prono", 0), { durate: {} });
  assert.deepEqual(vociDurata(0).map(v => v[1]), ["Senza durata", "1 round", "1 minuto"]);
  assert.deepEqual(vociDurata(10), vociDurata(0)); assert.deepEqual(vociDurata(1), vociDurata(0));
  assert.deepEqual(vociDurata(7), [[0, "Senza durata"], [1, "1 round"], [7, "7 round"]]);
});

test("chi non può più agire perde la concentrazione, senza tirare niente", () => {
  for (const c of ["Incapacitato", "Paralizzato", "Pietrificato", "Stordito"])
    assert.deepEqual(conCondizione({ conds: ["Prono"], durate: {}, conc: "Benedizione" }, c), { conds: ["Prono", c], durate: {}, conc: "" }, c);
  assert.match(COSA_FA.Incapacitato, /concentrazione/);
});

test("le altre condizioni la lasciano com'è, e togliere «Stordito» non la riaccende", () => {
  assert.equal("conc" in conCondizione({ conds: [], conc: "Benedizione" }, "Prono"), false);
  assert.equal("conc" in conCondizione({ conds: [], conc: "" }, "Stordito"), false);
  assert.equal("conc" in conCondizione({ conds: ["Stordito"], conc: "Benedizione" }, "Stordito"), false);
});

test("quando la concentrazione finisce così, l'avviso dice quale incantesimo e perché", () => {
  const S = { conds: [], conc: "Marchio del cacciatore" };
  assert.equal(dettoConcentrazione(S, conCondizione(S, "Stordito"), "Stordito"), "Stordito: finisce la concentrazione su Marchio del cacciatore");
  assert.equal(dettoConcentrazione(S, conCondizione(S, "Prono"), "Prono"), "");
});

/* ---------- la velocità di adesso ---------- */
test("la velocità di adesso: indebolimento 0, 2 e 5, e chi è afferrato", () => {
  const v = (exh, conds = []) => velocitaOra({ vel: "9 m", conds, exh });
  assert.deepEqual(v(0), { metri: "9 m", per: "", che: "" });
  assert.equal(v(1).metri, "9 m");
  assert.deepEqual(v(2), { metri: "4,5 m", per: "Indebolimento 2", che: "Velocità a metà" });
  assert.deepEqual(v(5), { metri: "0 m", per: "Indebolimento 5", che: "Velocità 0" });
  assert.deepEqual(v(0, ["Afferrato"]), { metri: "0 m", per: "Afferrato", che: "Velocità 0" });
  assert.equal(v(2, ["Prono", "Trattenuto"]).per, "Trattenuto");
  assert.equal(v(0, ["Prono"]).metri, "9 m");
});
