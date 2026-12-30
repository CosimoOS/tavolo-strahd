/* I file che un giocatore manda al master: che cosa c'è dentro (solo i numeri), come arrivano, dove stanno. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { leggiConsegna, detto, percorso, ripulito, prossima } from "../js/regole/consegne.js";

const mostri = n => JSON.stringify({ versione: 1, creature: Array.from({ length: n }, (_, i) => ({ id: `mostro-${i}`, nome: `Mostro ${i}`, ca: 12, pf: 9 })), gruppi: [] });

test("un file di creature: quante sono, e nient'altro che si possa leggere per sbaglio", () => {
  const c = leggiConsegna(mostri(3));
  assert.deepEqual([c.tipo, c.quanti, c.gruppi], ["bestiario", 3, 0]);
  assert.equal(detto(c), "3 creature"); assert.equal(detto({ ...c, quanti: 1, gruppi: 2 }), "1 creatura e 2 gruppi");
  assert.doesNotMatch(detto(c), /Mostro/);
});

test("un file di oggetti: sia in elenco sia con le chiavi; arrivano tutti nascosti", () => {
  for (const oggetti of [[{ n: "Corno", noto: true }, { n: "Lettera" }], { corno: { n: "Corno", noto: true }, lettera: { n: "Lettera" } }]) {
    const c = leggiConsegna(JSON.stringify({ tipo: "oggetti", oggetti }));
    assert.deepEqual([c.tipo, c.quanti, detto(c)], ["oggetti", 2, "2 oggetti"]);
    assert.ok(Object.values(c.dati.oggetti).every(o => !o.noto), "li fa conoscere solo il master");
  }
});

test("un file che non c'entra dice perché, senza rompersi", () => {
  for (const t of ["", "ciao", "null", "[]", "{}", JSON.stringify({ creature: [] }), JSON.stringify({ oggetti: [] }), JSON.stringify({ creature: [{ ca: 3 }] })]) assert.ok(leggiConsegna(t).errore, t);
  assert.match(leggiConsegna(JSON.stringify({ app: "tavolo", documenti: {} })).errore, /copia/);
  assert.match(leggiConsegna(JSON.stringify({ creature: [{ id: "a", nome: "A", tana: "x".repeat(950_000) }] })).errore, /grande/);
});

test("quello che arriva non può portare pezzi di pagina: né nei testi, né nei nomi tecnici, né al posto dei numeri", () => {
  const c = leggiConsegna(JSON.stringify({ creature: [{ id: 'x"><img', nome: "<b>Orco</b>", ca: "<script>", pf: "15", ini: 2, car: { for: "18", '"><i': 3 }, azioni: [{ nome: "Ascia", colpire: "5", danni: '1d6 "taglienti"' }] }], gruppi: [{ id: "g<", nome: "G", membri: [{ id: 'x"><img', quanti: "2" }] }] }));
  const o = c.dati.creature[0];
  assert.doesNotMatch(JSON.stringify(c.dati), /[<>]|\\"/);
  assert.match(o.id, /^[a-z0-9-]+$/); assert.equal(c.dati.gruppi[0].membri[0].id, o.id, "il gruppo trova ancora la sua creatura");
  assert.deepEqual([o.ca, o.pf, o.ini, o.car.for, o.azioni[0].colpire, c.dati.gruppi[0].membri[0].quanti], [10, 15, 2, 18, 5, 2]);
});

test("ripulire un file buono non cambia niente", () => {
  const d = { versione: 1, creature: [{ id: "lupo-antico", nome: "Lupo d'ombra", tipo: "nemico", gs: "1/2", ca: 13, pf: 11, ini: 2, vel: "12 m", car: { for: 12, des: 15 }, slot: { 1: 4 }, pfVisibili: false, tratti: [{ nome: "Fiuto", testo: "Vantaggio a Percezione & olfatto." }], azioni: [{ nome: "Morso", colpire: 4, danni: "2d4+2 perforanti", medio: 7 }], leggendarie: { quante: 3, voci: [{ nome: "Balzo" }] } }], gruppi: [] };
  assert.deepEqual(ripulito(d), d);
});

test("le consegne di una scheda stanno in fila: si legge sempre quella dopo l'ultima vista", () => {
  assert.equal(percorso("lia", 1), "storico/lia/versioni/consegna-1");
  assert.equal(prossima(null, "lia"), 1); assert.equal(prossima({ viste: { lia: 2 } }, "lia"), 3); assert.equal(prossima({ viste: { lia: 2 } }, "tor"), 1);
});
