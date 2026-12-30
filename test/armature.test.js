/* Test dell'equipaggiamento che conta: armature e scudi riconosciuti dal nome, CA calcolata da ciò che si indossa,
   effetti legati a un oggetto (valgono solo finché lo porti). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caScritta, riconosci, caCalcolata, indossa, chiave, portati, dedotti } from "../js/regole/armature.js";
import { conModifiche } from "../js/regole/modifiche.js";
import { calcola } from "../js/regole/base.js";
import { PERSONAGGI } from "../js/personaggi/index.js";

test("riconosce le armature del manuale dal nome, anche con altre parole attorno", () => {
  assert.deepEqual(riconosci("Armatura completa Cremesi"), { tipo: "armatura", nome: "Armatura completa", base: 18, des: "no", bonus: 0 });
  assert.deepEqual(riconosci("cotta di maglia"), { tipo: "armatura", nome: "Cotta di maglia", base: 16, des: "no", bonus: 0 });
  assert.equal(riconosci("Armatura di cuoio borchiato").base, 12);
  assert.equal(riconosci("Armatura di cuoio").base, 11);
  assert.equal(riconosci("Corazza di piastre").des, "max2");
  assert.equal(riconosci("Mezza armatura").base, 15);
  assert.equal(riconosci("Giaco di maglia ×1").base, 13);
});

test("riconosce lo scudo e il bonus magico scritto nel nome", () => {
  assert.deepEqual(riconosci("Scudo"), { tipo: "scudo", nome: "Scudo", base: 2, des: "no", bonus: 0 });
  assert.equal(riconosci("Scudo +1").bonus, 1);
  assert.equal(riconosci("Cotta di maglia +2").bonus, 2);
});

test("ciò che non è un'armatura non viene riconosciuto", () => {
  assert.equal(riconosci("Torcia"), null);
  assert.equal(riconosci("Abito pregiato"), null);
  assert.equal(riconosci("Scudiero di pezza"), null, "scudo deve essere una parola intera");
});

test("senza armatura: 10 più la Destrezza", () => {
  assert.deepEqual(caCalcolata({ indossati: [], des: 2, stili: [] }), { ca: 12, voci: [["Senza armatura", 10], ["Destrezza", 2]] });
});

test("armatura leggera: tutta la Destrezza; media: al massimo 2; pesante: niente", () => {
  assert.equal(caCalcolata({ indossati: ["Armatura di cuoio"], des: 4, stili: [] }).ca, 15);
  assert.equal(caCalcolata({ indossati: ["Corazza di scaglie"], des: 4, stili: [] }).ca, 16);
  assert.equal(caCalcolata({ indossati: ["Cotta di maglia"], des: 4, stili: [] }).ca, 16);
  assert.equal(caCalcolata({ indossati: ["Cotta di maglia"], des: -1, stili: [] }).ca, 16, "la pesante ignora anche una Destrezza negativa");
  assert.equal(caCalcolata({ indossati: ["Corazza di scaglie"], des: -1, stili: [] }).ca, 13);
});

test("scudo: +2; stile Difesa: +1 solo con un'armatura addosso; bonus magici sommati", () => {
  const r = caCalcolata({ indossati: ["Cotta di maglia +1", "Scudo"], des: 2, stili: ["Difesa"] });
  assert.equal(r.ca, 20);
  assert.deepEqual(r.voci, [["Cotta di maglia +1", 17], ["Scudo", 2], ["Stile Difesa", 1]]);
  assert.equal(caCalcolata({ indossati: ["Scudo"], des: 2, stili: ["Difesa"] }).ca, 14, "senza armatura lo stile Difesa non vale");
});

test("indossare: un'armatura nuova prende il posto di quella di prima; toccarla di nuovo la toglie", () => {
  assert.deepEqual(indossa([], "Cotta di maglia"), ["cotta di maglia"]);
  assert.deepEqual(indossa(["cotta di maglia", "scudo"], "Armatura completa Cremesi"), ["scudo", "armatura completa cremesi"]);
  assert.deepEqual(indossa(["cotta di maglia", "scudo"], "Scudo"), ["cotta di maglia"]);
  assert.deepEqual(indossa(["scudo"], "Scudo +1"), ["scudo +1"], "uno scudo solo");
  assert.deepEqual(indossa(["scudo"], "Mantello"), ["scudo", "mantello"], "il resto si somma");
});

test("la chiave di un oggetto non cambia con la quantità o le maiuscole", () => {
  assert.equal(chiave("Torce ×10"), "torce"); assert.equal(chiave("10 torce"), "torce"); assert.equal(chiave("  Scudo "), "scudo");
});

test("portati: ciò che è indossato o in sintonia, ma solo se è ancora nello zaino", () => {
  const S = { inv: ["Scudo", "Anello ×1", "Torcia"], indossati: ["scudo", "cotta di maglia"], attuned: ["Anello ×1", "Spada persa"] };
  assert.deepEqual(portati(S), ["scudo", "anello"]);
});

/* ---- dentro la scheda ---- */
const S0 = { level: 6, ca: 21, speed: "9 m", scores: { for: 20, des: 14, cos: 14, int: 11, sag: 10, car: 14 }, res: [], effetti: [], styles: ["Difesa"], asi: [], weapons: [],
  inv: ["Cotta di maglia", "Scudo", "Armatura completa Cremesi"], attuned: [] };
const C = { athlete: () => false, saves: [], skills: [], roleHit: 0, caBonus: () => 0 };

test("scheda: finché non si indossa niente dallo zaino, la CA resta quella scritta", () => {
  assert.equal(calcola(C, S0).ca, 21);
});

test("scheda: indossato qualcosa, la CA la calcola l'app e segue ciò che si cambia", () => {
  assert.equal(calcola(C, { ...S0, indossati: ["cotta di maglia", "scudo"] }).ca, 19);
  assert.equal(calcola(C, { ...S0, indossati: ["armatura completa cremesi", "scudo"] }).ca, 21);
  assert.equal(calcola(C, { ...S0, indossati: [] }).ca, 12, "tolto tutto: 10 + Destrezza");
});

test("scheda: un'armatura tolta dallo zaino non conta più, anche se era segnata come indossata", () => {
  assert.equal(calcola(C, { ...S0, inv: ["Scudo"], indossati: ["cotta di maglia", "scudo"] }).ca, 14);
});

test("scheda: una Destrezza cambiata da un effetto cambia la CA senza armatura; gli effetti sulla CA si sommano sopra", () => {
  const S = { ...S0, indossati: [], effetti: [{ id: "a", cosa: "des", come: "fisso", n: 18 }, { id: "b", cosa: "ca", come: "piu", n: 2 }] };
  assert.equal(calcola(C, S).ca, 16);
});

test("effetto di un oggetto: vale solo finché l'oggetto è indossato o in sintonia", () => {
  const eff = [{ id: "a", nome: "Armatura Cremesi", cosa: "res", testo: "Fulmine", dura: "oggetto", oggetto: "armatura completa cremesi" }];
  const base = { ...S0, effetti: eff };
  assert.deepEqual(conModifiche(base, 0).res, [], "nello zaino ma non addosso: non vale");
  assert.deepEqual(conModifiche({ ...base, attuned: ["Armatura completa Cremesi"] }, 0).res, ["Fulmine"]);
  assert.deepEqual(conModifiche({ ...base, indossati: ["armatura completa cremesi"] }, 0).res, ["Fulmine"]);
  assert.deepEqual(conModifiche({ ...base, inv: ["Scudo"], attuned: ["Armatura completa Cremesi"] }, 0).res, [], "persa: non vale");
});

/* ---------- la resistenza che viene da un oggetto, e la CA scritta a mano ---------- */
test("una resistenza che viene da un oggetto vale solo finché l'oggetto si porta addosso", () => {
  const S = { ca: 21, speed: "9 m", scores: { for: 20, des: 14, cos: 14, int: 11, sag: 10, car: 14 }, res: ["Fuoco"], inv: ["Armatura completa Cremesi"], attuned: ["Armatura completa Cremesi"] };
  assert.deepEqual(conModifiche(S, 0).res, ["Fuoco", "Fulmine"]);
  assert.deepEqual(conModifiche({ ...S, attuned: [] }, 0).res, ["Fuoco"], "nello zaino ma non addosso");
  assert.deepEqual(conModifiche({ ...S, inv: [], attuned: [] }, 0).res, ["Fuoco"], "messa da parte");
  assert.deepEqual(conModifiche({ ...S, inv: [], attuned: [], effetti: [{ id: "e1", cosa: "res", testo: "Fulmine", dura: "riposo" }] }, 0).res, ["Fuoco", "Fulmine"], "se arriva da altro, vale");
});
test("Rombosogliola: tolta la Cremesi non resiste più al fulmine", () => {
  const C = PERSONAGGI.rombosogliola, S = JSON.parse(JSON.stringify(C.def));
  assert.deepEqual(calcola(C, S).res, ["Fulmine"]); assert.deepEqual(calcola(C, { ...S, attuned: [], inv: S.inv.filter(t => !/cremesi/i.test(t)) }).res, []);
});
test("CA scritta a mano: se il numero torna con ciò che è nello zaino, si sa che cosa indossa", () => {
  const S = { inv: ["Zaino", "Armatura completa Cremesi", "Scudo", "Cotta di maglia"], ca: 21, des: 2, stili: ["Difesa"] };
  assert.deepEqual(dedotti(S), ["armatura completa cremesi", "scudo"]);
  assert.deepEqual(dedotti({ ...S, ca: 19 }), ["armatura completa cremesi"], "senza scudo");
  assert.deepEqual(dedotti({ ...S, ca: 17 }), ["cotta di maglia"]);
  assert.deepEqual(dedotti({ ...S, ca: 14 }), ["scudo"]);
  assert.equal(dedotti({ ...S, ca: 23 }), null, "un numero che non torna: non si indovina"); assert.equal(dedotti({ ...S, inv: [], ca: 12 }), null);
});

test("alla CA scritta a mano si torna solo se è un altro numero", () => {
  const { voci } = caCalcolata({ indossati: ["corazza di scaglie", "scudo"], des: 1, stili: [] });
  assert.equal(caScritta({ ca: 18 }, voci), 18);
  assert.equal(caScritta({ ca: 17 }, voci), null, "è già quella: tornarci non cambia niente");
  assert.equal(caScritta({ ca: 15 }, null), null, "la CA è già quella scritta a mano");
});
