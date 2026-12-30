/* I tasti rapidi della versione per computer: quale tasto, in quale momento, che cosa fa. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cifra, elencoTasti, tasto } from "../js/regole/tastiera.js";

const premi = (key, altro = {}) => ({ key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, repeat: false, ...altro });
const scheda = { scrive: false, finestra: false, sezioni: 4, scheda: true, turni: false, annullabile: false };
const master = { scrive: false, finestra: false, sezioni: 3, scheda: false, turni: true, annullabile: false };

test("i numeri aprono le sezioni della barra, solo quelle che ci sono", () => {
  assert.deepEqual(tasto(premi("1"), scheda), { fa: "sezione", n: 1 });
  assert.deepEqual(tasto(premi("4"), scheda), { fa: "sezione", n: 4 });
  assert.equal(tasto(premi("5"), scheda), null);
  assert.equal(tasto(premi("0"), scheda), null);
});
test("D, C e T segnano danno, cura e punti ferita temporanei, anche con le maiuscole bloccate", () => {
  assert.deepEqual(tasto(premi("d"), scheda), { fa: "danno" });
  assert.deepEqual(tasto(premi("C"), scheda), { fa: "cura" });
  assert.deepEqual(tasto(premi("t"), scheda), { fa: "temp" });
});
test("senza una scheda davanti D, C e T non fanno niente", () => {
  for (const x of ["d", "c", "t"]) assert.equal(tasto(premi(x), { ...scheda, scheda: false }), null);
});
test("mentre si scrive in un campo le lettere restano lettere", () => {
  for (const x of ["d", "1", "/", "?", "n"]) assert.equal(tasto(premi(x), { ...master, scheda: true, scrive: true }), null, x);
});
test("la ricerca si apre con ⌘K, Ctrl+K o /; con ⌘K anche mentre si scrive", () => {
  assert.deepEqual(tasto(premi("k", { metaKey: true }), scheda), { fa: "cerca" });
  assert.deepEqual(tasto(premi("K", { ctrlKey: true }), scheda), { fa: "cerca" });
  assert.deepEqual(tasto(premi("/", { shiftKey: true }), scheda), { fa: "cerca" });
  assert.deepEqual(tasto(premi("k", { metaKey: true }), { ...scheda, scrive: true }), { fa: "cerca" });
});
test("il punto interrogativo apre l'elenco dei tasti", () => {
  assert.deepEqual(tasto(premi("?", { shiftKey: true }), scheda), { fa: "aiuto" });
});
test("con una finestra aperta vale solo Esc, che la chiude", () => {
  const f = { ...master, scheda: true, finestra: true, annullabile: true };
  assert.deepEqual(tasto(premi("Escape"), f), { fa: "chiudi" });
  assert.deepEqual(tasto(premi("Escape"), { ...f, scrive: true }), { fa: "chiudi" });
  for (const x of ["d", "1", "n", "/", "?"]) assert.equal(tasto(premi(x), f), null, x);
  assert.equal(tasto(premi("k", { metaKey: true }), f), null);
  assert.equal(tasto(premi("z", { metaKey: true }), f), null);
});
test("Esc senza finestre aperte non fa niente", () => {
  assert.equal(tasto(premi("Escape"), scheda), null);
});
test("⌘Z annulla l'ultimo movimento dei PF, solo quando c'è e non si sta scrivendo", () => {
  const si = { ...scheda, annullabile: true };
  assert.deepEqual(tasto(premi("z", { metaKey: true }), si), { fa: "annulla" });
  assert.deepEqual(tasto(premi("z", { ctrlKey: true }), si), { fa: "annulla" });
  assert.equal(tasto(premi("z", { metaKey: true, shiftKey: true }), si), null);
  assert.equal(tasto(premi("z", { metaKey: true }), scheda), null);
  assert.equal(tasto(premi("z", { metaKey: true }), { ...si, scrive: true }), null);
});
test("N e P passano da un turno all'altro, solo quando i turni sono davanti", () => {
  assert.deepEqual(tasto(premi("n"), master), { fa: "avanti" });
  assert.deepEqual(tasto(premi("p"), master), { fa: "indietro" });
  assert.equal(tasto(premi("n"), { ...master, turni: false }), null);
  assert.equal(tasto(premi("p"), scheda), null);
});
test("un tasto tenuto premuto vale una volta sola", () => {
  assert.equal(tasto(premi("n", { repeat: true }), master), null);
  assert.equal(tasto(premi("d", { repeat: true }), scheda), null);
});
test("le altre combinazioni sono del browser", () => {
  assert.equal(tasto(premi("d", { ctrlKey: true }), scheda), null);
  assert.equal(tasto(premi("1", { metaKey: true }), scheda), null);
  assert.equal(tasto(premi("c", { altKey: true }), scheda), null);
});

test("il numero di un dado si scrive cifra per cifra, senza superare le facce", () => {
  assert.equal(cifra(null, 1, 20), 1);
  assert.equal(cifra(1, 4, 20), 14);
  assert.equal(cifra(2, 0, 20), 20);
  assert.equal(cifra(14, 7, 20), 7, "dopo 14 non può venire 147: comincia un numero nuovo");
  assert.equal(cifra(2, 5, 20), 5);
  assert.equal(cifra(null, 0, 20), null, "nessun dado ha lo zero");
  assert.equal(cifra(14, 0, 20), 14);
});

test("l'elenco dei tasti di un giocatore: le sezioni con il loro numero, i punti ferita, la ricerca, niente turni", () => {
  const e = elencoTasti({ sezioni: ["Azioni", "Magia"], master: false, mac: true });
  const tutte = e.flatMap(g => g.voci), di = t => tutte.find(v => v.testo === t);
  assert.deepEqual(di("Azioni").tasti, ["1"]);
  assert.deepEqual(di("Magia").tasti, ["2"]);
  assert.deepEqual(di("Danno").tasti, ["D"]);
  assert.ok(tutte.some(v => v.tasti.join(" ") === "⌘ K"));
  assert.ok(!tutte.some(v => v.tasti.includes("N")));
});
test("il master ha anche i tasti dello scontro; senza Mac al posto di ⌘ c'è Ctrl", () => {
  const e = elencoTasti({ sezioni: ["Tavolo", "Bestiario", "Campagna"], master: true, mac: false });
  const tutte = e.flatMap(g => g.voci);
  assert.ok(tutte.some(v => v.tasti.includes("N")));
  assert.ok(tutte.some(v => v.tasti.includes("P")));
  assert.ok(tutte.some(v => v.tasti.join(" ") === "Ctrl K"));
  assert.ok(!tutte.some(v => v.tasti.includes("⌘")));
});

test("l'elenco spiega come si segnano i punti ferita e come si gira per la scheda senza il mouse", () => {
  const e = elencoTasti({ sezioni: ["Azioni"], master: false, mac: true }), di = t => e.flatMap(g => g.voci).find(v => v.testo === t);
  assert.deepEqual(di("Segna il numero scritto").tasti, ["Invio"]);
  assert.deepEqual(di("Da una riga all'altra").tasti, ["↑", "↓"]);
  assert.deepEqual(di("Apri la riga").tasti, ["Invio"]);
  assert.deepEqual(di("Chiudi la pagina aperta").tasti, ["Esc"]);
});
test("il master segna danni e cure con gli stessi tasti su un personaggio e su una creatura", () => {
  const tutte = elencoTasti({ sezioni: ["Tavolo"], master: true, mac: true }).flatMap(g => g.voci), di = t => tutte.filter(v => v.testo === t).map(v => v.tasti);
  assert.deepEqual(di("Danno"), [["D"]]);
  assert.deepEqual(di("Cura"), [["C"]]);
  assert.deepEqual(di("Segna il numero scritto"), [["Invio"]]);
  assert.ok(!tutte.some(v => v.tasti.includes("Maiusc")));
});
test("nell'elenco nessun gruppo ripete la stessa voce due volte", () => {
  for (const master of [true, false]) for (const g of elencoTasti({ sezioni: ["Azioni", "Zaino"], master, mac: true })) assert.equal(new Set(g.voci.map(v => v.testo)).size, g.voci.length, g.titolo);
});

/* ---------- la pagina di una cosa, aperta accanto alla scheda: non copre niente, quindi la tastiera continua a valere ---------- */
test("con una pagina aperta di fianco i tasti valgono come prima, e Esc la chiude", () => {
  const p = { ...scheda, pannello: true };
  assert.deepEqual(tasto(premi("Escape"), p), { fa: "chiudi" });
  assert.deepEqual(tasto(premi("d"), p), { fa: "danno" });
  assert.deepEqual(tasto(premi("2"), p), { fa: "sezione", n: 2 });
  assert.deepEqual(tasto(premi("k", { metaKey: true }), p), { fa: "cerca" });
});
test("se nella pagina di fianco si sta scrivendo, le lettere restano lettere e Esc la chiude lo stesso", () => {
  const p = { ...scheda, pannello: true, scrive: true };
  assert.equal(tasto(premi("d"), p), null);
  assert.deepEqual(tasto(premi("Escape"), p), { fa: "chiudi" });
});
