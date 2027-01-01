/* Le armi dell'inventario pronte o riposte: node --test test/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcola, clone } from "../js/regole/base.js";
import { armaDellInventario, attacchiDellInventario, conPronta, oggettoDellAttacco } from "../js/regole/attacchi.js";
import { mettiDaParte, riprendi, righeZaino, togliDalloZaino } from "../js/regole/zaino.js";
import { sezioniDi, zainoASezioni } from "../js/regole/sezioni.js";
import { armiDi } from "../js/regole/oggetti.js";
import { PERSONAGGI } from "../js/personaggi/index.js";

const { rombosogliola: C, petrus, ireena, rex } = PERSONAGGI, S0 = () => { const S = clone(C.def); S.inv = ["Ascia da battaglia", "Lancia", "Torce ×10", "Pugnale"]; S.weapons = [
  { id: "w1", n: "Ascia da battaglia", t: "Taglienti", note: "", ab: "for", dice: [1, 8], magic: 0 }, { id: "w2", n: "Lancia", t: "Perforanti", note: "la lancia del nonno", ab: "for", dice: [1, 6], magic: 0, adjHit: 1 }, { id: "w3", n: "Colpo senz'armi", t: "Contundenti", note: "", ab: "for", dice: [1, 1], magic: 0 }]; return S; };
const nomi = S => calcola(C, S).atk.map(a => a.n);

test("riporre un'arma la toglie dagli attacchi senza perdere niente di quello che c'era scritto", () => {
  const S = S0(), N = conPronta(S, "Lancia", false);
  assert.deepEqual(nomi(S), ["Ascia da battaglia", "Lancia", "Colpo senz'armi"]); assert.deepEqual(nomi(N), ["Ascia da battaglia", "Colpo senz'armi"]);
  assert.deepEqual(nomi(conPronta(N, "Lancia", true)), nomi(S), "torna al suo posto");
  assert.deepEqual(conPronta(N, "Lancia", true).weapons, S.weapons, "e com'era scritta");
  assert.deepEqual(S, S0(), "la scheda di partenza non si tocca");
});
test("un'arma dell'inventario dice se è pronta, e con che numeri", () => {
  const S = S0(), X = calcola(C, S), a = armaDellInventario(S, X, "Lancia");
  assert.equal(a.pronta, true); assert.equal(a.n.hit, X.atk[1].hit);
  const N = conPronta(S, "Lancia", false), b = armaDellInventario(N, calcola(C, N), "Lancia");
  assert.equal(b.pronta, false); assert.equal(b.n.hit, X.atk[1].hit, "riposta si leggono gli stessi numeri");
  const c = armaDellInventario(S, X, "Pugnale"); assert.deepEqual([c.pronta, c.n], [false, null], "un'arma mai messa tra gli attacchi è riposta");
  assert.equal(armaDellInventario(S, X, "Torce ×10"), null, "una torcia non è un'arma");
});
test("accendere un'arma mai usata la mette tra gli attacchi con i suoi numeri", () => {
  const N = conPronta(S0(), "Pugnale", true); assert.ok(nomi(N).includes("Pugnale")); assert.deepEqual(N.weapons.at(-1).dice, [1, 4]);
  assert.equal(conPronta(N, "Pugnale", true).weapons.length, N.weapons.length, "una volta sola");
});
test("un'arma inventata che l'app conosce solo come attacco si ripone lo stesso", () => {
  const S = S0(); S.inv.push("Dente del lupo"); S.weapons.push({ id: "w4", n: "Dente del lupo", t: "Perforanti", note: "", ab: "des", dice: [1, 6], magic: 0 });
  const X = calcola(C, S); assert.equal(armaDellInventario(S, X, "Dente del lupo").pronta, true);
  assert.ok(!nomi(conPronta(S, "Dente del lupo", false)).includes("Dente del lupo"));
});
test("tolta dall'inventario, un'arma se ne va anche dagli attacchi, pronta o riposta", () => {
  const S = conPronta(S0(), "Lancia", false), i = S.inv.indexOf("Lancia"), N = { ...S, ...togliDalloZaino(S, i).campi };
  assert.ok(!N.weapons.some(w => w.n === "Lancia"));
  const T = S0(), M = { ...T, ...togliDalloZaino(T, T.inv.indexOf("Lancia")).campi }; assert.deepEqual(M.weapons.map(w => w.n), ["Ascia da battaglia", "Colpo senz'armi"]);
  assert.ok(!("weapons" in togliDalloZaino(T, T.inv.indexOf("Torce ×10")).campi), "togliendo le torce gli attacchi non si toccano");
  const due = { ...S, inv: [...S.inv, "Lancia"] }; assert.ok({ ...due, ...togliDalloZaino(due, i).campi }.weapons.some(w => w.n === "Lancia"), "se ne resta un'altra uguale non si perde");
});
test("messa da parte e ripresa, un'arma riposta torna riposta", () => {
  const S = conPronta(S0(), "Lancia", false), N = { ...S, ...mettiDaParte(S, { i: S.inv.indexOf("Lancia") }).campi }, T = { ...N, ...riprendi(N, N.daParte[0].id, C).campi };
  assert.ok(!N.weapons.some(w => w.n === "Lancia")); assert.deepEqual(T.weapons, S.weapons); assert.ok(!nomi(T).includes("Lancia"));
});
test("la riga dell'inventario sa se è un'arma", () => {
  const S = S0(), r = Object.fromEntries(righeZaino(S).map(x => [x.nome, x.arma])); assert.deepEqual(r, { "Ascia da battaglia": true, Lancia: true, Torce: false, Pugnale: true });
});

/* ---------- le armi che stanno solo tra gli attacchi ---------- */
const armi = S => zainoASezioni(S).find(s => s.id === "armi").righe;
test("un'arma con cui si attacca sta nell'inventario anche se nessuno l'ha mai scritta lì; un pugno e un morso no", () => {
  const S = clone(C.def), r = armi(S); assert.deepEqual(r.map(x => x.nome), ["Ascia d'argento", "Ascia da battaglia", "Lancia", "Balestra leggera"]);
  assert.deepEqual(r.map(x => x.atk || ""), ["", "w1", "w3", "w4"], "si apre il suo attacco: un oggetto non c'è"); assert.ok(r.slice(1).every(x => x.i === -1 && x.arma));
  const T = { ...S, weapons: [...S.weapons, { id: "w8", n: "Colpo senz'armi", ab: "for", dice: [1, 1] }, { id: "w9", n: "Morso", ab: "for", dice: [1, 6] }] }; assert.equal(armi(T).length, 4);
  assert.deepEqual(armi(conPronta(S, "Lancia", false)).map(x => x.nome), r.map(x => x.nome), "riposta resta nell'inventario");
});
test("lo stesso arco con frecce diverse è un oggetto solo: si ripongono insieme tutti i suoi attacchi", () => {
  const S = clone(petrus.def), r = armi(S); assert.deepEqual(r.filter(x => x.arma).map(x => [x.nome, x.n]), [["Arco lungo", 1], ["Spada corta", 2], ["Pugnale +1", 1]]);
  assert.deepEqual(armiDi(S, "Arco lungo").map(w => w.id), ["w1", "w2"]);
  const X = calcola(petrus, conPronta(S, "Arco lungo", false)); assert.deepEqual(X.atk.map(a => a.n), ["Spada corta", "Pugnale +1"]);
});
test("un'arma con un nome che comincia allo stesso modo è un'altra arma", () => {
  const S = { inv: ["Ascia", "Spada lunga"], weapons: [{ id: "a", n: "Ascia d'argento" }, { id: "b", n: "Spada lunga +1" }, { id: "c", n: "Spada lunga (a due mani)" }] };
  assert.deepEqual(armiDi(S, "Ascia"), []); assert.deepEqual(armiDi(S, "Spada lunga").map(w => w.id), ["c"]);
});
test("le munizioni stanno con le armi ma non si impugnano", () => {
  const r = armi(clone(petrus.def)).filter(x => !x.arma).map(x => [x.nome, x.n]); assert.deepEqual(r, [["Frecce d'argento", 18], ["Freccia incantata +1", 1]]);
  assert.ok(armi(clone(ireena.def)).some(x => x.nome === "Frecce" && !x.arma)); assert.deepEqual(armi(clone(rex.def)).map(x => x.nome), ["Spada lunga"]);
});
test("tolta la sezione delle armi, quelle che stanno solo tra gli attacchi vanno con il resto", () => {
  const S = { ...clone(C.def), sezioni: [{ id: "zaino", nome: "Nello zaino" }] }; assert.equal(sezioniDi(S).length, 1); assert.ok(zainoASezioni(S)[0].righe.some(r => r.atk === "w1"));
});
test("di un oggetto si vedono tutti gli attacchi, pronti o riposti", () => {
  const S = clone(petrus.def); S.inv = ["Arco lungo", "Corda"]; S.weapons = [
    { id: "w1", n: "Arco lungo", t: "Perforanti", note: "", ab: "des", dice: [1, 8], magic: 0, ranged: true }, { id: "w2", n: "Arco lungo · freccia +1", t: "Perforanti", note: "", ab: "des", dice: [1, 8], magic: 1, ranged: true }];
  const di = S => attacchiDellInventario(S, calcola(petrus, S), "Arco lungo").map(a => a.id);
  assert.deepEqual(di(S), ["w1", "w2"]); assert.deepEqual(di(conPronta(S, "Arco lungo", false)), ["w1", "w2"], "anche riposto");
  assert.deepEqual(attacchiDellInventario(S, calcola(petrus, S), "Corda"), []);
});
test("da un attacco si risale alla cosa con cui si fa, se è una cosa", () => {
  const S = S0(); S.weapons.push({ id: "w4", n: "Balestra leggera", t: "Perforanti", note: "", ab: "des", dice: [1, 8], magic: 0, ranged: true });
  assert.equal(oggettoDellAttacco(S, "w2"), "Lancia"); assert.equal(oggettoDellAttacco(S, "w4"), "Balestra leggera", "anche se nell'inventario non è scritta");
  assert.equal(oggettoDellAttacco(S, "w3"), null, "un pugno non si ripone"); assert.equal(oggettoDellAttacco(S, "boh"), null);
  assert.equal(oggettoDellAttacco(conPronta(S, "Lancia", false), "w2"), "Lancia", "anche riposta");
});
