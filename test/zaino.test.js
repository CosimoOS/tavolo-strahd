/* Test dello zaino: sintonia (al massimo tre oggetti), quantità, togliere un oggetto, cosa mostra una riga. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambiaSintonia, cambiaQuantita, togliOggetto, rigaZaino, mettiDaParte, riprendi, ritrova, scorda } from "../js/regole/zaino.js";

test("mettere un oggetto in sintonia", () => {
  assert.deepEqual(cambiaSintonia([], "Armatura Cremesi"), { inSintonia: ["Armatura Cremesi"], esito: "messa" });
});

test("toccare di nuovo un oggetto in sintonia la toglie", () => {
  assert.deepEqual(cambiaSintonia(["Anello", "Armatura Cremesi"], "Anello"), { inSintonia: ["Armatura Cremesi"], esito: "tolta" });
});

test("con tre oggetti già in sintonia il quarto non entra, e l'esito lo dice", () => {
  const tre = ["Anello", "Mantello", "Spada"];
  assert.deepEqual(cambiaSintonia(tre, "Bastone"), { inSintonia: tre, esito: "piena" });
});

test("cambiare la quantità tiene la sintonia sullo stesso oggetto", () => {
  assert.deepEqual(cambiaQuantita({ inv: ["Torce ×10", "Scudo"], inSintonia: ["Torce ×10"] }, 0, -1),
    { inv: ["Torce ×9", "Scudo"], inSintonia: ["Torce ×9"] });
});

test("la quantità non scende sotto uno: per togliere l'oggetto c'è il suo comando", () => {
  assert.deepEqual(cambiaQuantita({ inv: ["Scudo"], inSintonia: [] }, 0, -1), { inv: ["Scudo"], inSintonia: [] });
});

test("da uno a due l'oggetto prende il numero", () => {
  assert.deepEqual(cambiaQuantita({ inv: ["Acciarino"], inSintonia: [] }, 0, 1), { inv: ["Acciarino ×2"], inSintonia: [] });
});

test("togliere un oggetto toglie anche la sua sintonia e dice che cosa è uscito", () => {
  assert.deepEqual(togliOggetto({ inv: ["Anello", "Scudo"], inSintonia: ["Anello"] }, 0),
    { inv: ["Scudo"], inSintonia: [], tolto: "Anello" });
});

test("due oggetti uguali: toglierne uno non tocca la sintonia dell'altro", () => {
  assert.deepEqual(togliOggetto({ inv: ["Anello", "Anello"], inSintonia: ["Anello"] }, 1),
    { inv: ["Anello"], inSintonia: ["Anello"], tolto: "Anello" });
});

test("riga dello zaino: nome con la maiuscola, quantità e sintonia", () => {
  assert.deepEqual(rigaZaino("torce ×10", ["torce ×10"]), { nome: "Torce", n: 10, sintonia: true });
  assert.deepEqual(rigaZaino("Acciarino e pietra focaia", []), { nome: "Acciarino e pietra focaia", n: 1, sintonia: false });
});

/* ---------- da parte: un oggetto perso, rubato o prestato che può tornare ---------- */
const CREMESI = "Armatura completa Cremesi";
const scheda = () => ({ inv: ["Zaino", CREMESI, "Scudo", "Ascia d'argento"], attuned: [CREMESI], indossati: ["armatura completa cremesi", "scudo"],
  weapons: [{ id: "w1", n: "Ascia da battaglia", dice: [1, 8] }, { id: "w2", n: "Ascia d'argento", dice: [1, 8], magic: 1 }] });
const dopo = (S, r) => ({ ...S, ...r.campi });

test("mettere da parte un oggetto: esce dallo zaino, e si ricorda che era addosso e in sintonia", () => {
  const r = mettiDaParte(scheda(), { i: 1 }, 1766966400000);
  assert.equal(r.nome, CREMESI);
  assert.deepEqual(r.campi, { inv: ["Zaino", "Scudo", "Ascia d'argento"], attuned: [], indossati: ["scudo"], weapons: scheda().weapons,
    daParte: [{ id: "p1", t: CREMESI, posto: 1, sintonia: true, indossato: true, armi: [], dal: 1766966400000 }] });
});
test("riprenderlo rimette tutto com'era", () => {
  const S = scheda(), via = dopo(S, mettiDaParte(S, { i: 1 })), r = riprendi(via, "p1"), torna = dopo(via, r);
  assert.deepEqual({ ...torna, indossati: [...torna.indossati].sort() }, { ...S, daParte: [] });
  assert.equal(r.sintoniaPiena, false); assert.equal(r.indossato, true); assert.equal(r.sintonia, true);
});
test("l'attacco con lo stesso nome se ne va e torna con l'oggetto, al suo posto", () => {
  const S = scheda(), r = mettiDaParte(S, { i: 3 }), via = dopo(S, r);
  assert.deepEqual(via.weapons.map(w => w.id), ["w1"]); assert.deepEqual(r.campi.daParte[0].armi, [{ posto: 1, a: S.weapons[1] }]);
  assert.deepEqual(dopo(via, riprendi(via, "p1")).weapons, S.weapons);
});
test("un'arma si mette da parte anche dagli attacchi: da sola, o con il suo oggetto se è nello zaino", () => {
  const S = scheda(), sola = dopo(S, mettiDaParte(S, { arma: "w1" }));
  assert.deepEqual(sola.inv, S.inv); assert.deepEqual(sola.weapons.map(w => w.id), ["w2"]); assert.equal(sola.daParte[0].t, "Ascia da battaglia"); assert.equal(sola.daParte[0].posto, -1);
  assert.deepEqual({ ...dopo(sola, riprendi(sola, "p1")) }, { ...S, daParte: [] }, "non finisce nello zaino, se non c'era");
  const con = dopo(S, mettiDaParte(S, { arma: "w2" }));
  assert.deepEqual(con.inv, ["Zaino", CREMESI, "Scudo"]); assert.deepEqual(con.weapons.map(w => w.id), ["w1"]);
});
test("se ne resta uno uguale, sintonia, armatura e attacco restano a quello", () => {
  const S = { inv: ["Scudo", "Scudo"], attuned: ["Scudo"], indossati: ["scudo"], weapons: [{ id: "w1", n: "Scudo" }] }, r = mettiDaParte(S, { i: 0 });
  assert.deepEqual(r.campi, { inv: ["Scudo"], attuned: ["Scudo"], indossati: ["scudo"], weapons: S.weapons, daParte: [{ id: "p1", t: "Scudo", posto: 0, sintonia: false, indossato: false, armi: [], dal: 0 }] });
});
test("con tre oggetti già in sintonia torna senza, e l'esito lo dice", () => {
  const S = scheda(), via = { ...dopo(S, mettiDaParte(S, { i: 1 })), attuned: ["A", "B", "C"] }, r = riprendi(via, "p1");
  assert.deepEqual(r.campi.attuned, ["A", "B", "C"]); assert.equal(r.sintoniaPiena, true); assert.equal(r.sintonia, false);
});
test("se intanto indossi un'altra armatura, quella ripresa ne prende il posto", () => {
  const S = scheda(), via = { ...dopo(S, mettiDaParte(S, { i: 1 })), indossati: ["scudo", "cotta di maglia"] };
  assert.deepEqual(riprendi(via, "p1").campi.indossati, ["scudo", "armatura completa cremesi"]);
});
test("con la CA scritta a mano (mai usato «Indossa») non nasce l'elenco di ciò che si indossa", () => {
  const { indossati, ...S } = scheda(), r = mettiDaParte(S, { i: 1 });
  assert.equal("indossati" in r.campi, false); assert.equal(r.campi.daParte[0].indossato, false); assert.equal("indossati" in riprendi(dopo(S, r), "p1").campi, false);
});
test("più oggetti da parte, uno dimenticato per sempre, uno che non c'è", () => {
  let S = scheda(); S = dopo(S, mettiDaParte(S, { i: 1 })); S = dopo(S, mettiDaParte(S, { i: 1 }));
  assert.deepEqual(S.daParte.map(x => [x.id, x.t]), [["p1", CREMESI], ["p2", "Scudo"]]);
  S = { ...S, daParte: scorda(S, "p1") }; assert.deepEqual(S.daParte.map(x => x.id), ["p2"]); assert.equal(mettiDaParte(S, { i: 0 }).campi.daParte[1].id, "p3");
  assert.equal(riprendi(S, "p9"), null); assert.deepEqual(scorda({}, "p1"), []);
});

test("la pagina di un oggetto lo ritrova anche se nel frattempo lo zaino è cambiato", () => {
  const inv = ["Torcia ×5", "Corda", "Pozione di guarigione ×2"];
  assert.equal(ritrova(inv, 2, "Pozione di guarigione ×2"), 2);
  assert.equal(ritrova(inv.slice(1), 2, "Pozione di guarigione ×2"), 1, "ne è sparito uno sopra");
  assert.equal(ritrova(["Torcia ×5", "Corda", "Pozione di guarigione"], 2, "Pozione di guarigione ×2"), 2, "ne è rimasta una: è la stessa cosa");
  assert.equal(ritrova(["Corda", "Pozione di guarigione"], 2, "Pozione di guarigione ×2"), 1);
  assert.equal(ritrova(["Torcia ×5", "Corda"], 2, "Pozione di guarigione ×2"), -1, "non c'è più");
  assert.equal(ritrova(["Corda", "Corda"], 1, "Corda"), 1, "due uguali: resta il suo posto");
});
