/* Test dei tiri salvezza contro la morte (Manuale del giocatore): tiro a inizio turno, danni mentre si è a terra,
   morte sul colpo, stabilizzazione. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { statoMorte, tiroMorte, colpo, puoTirareMorte, avvisoMorte, notaDanno, anteprimaPf } from "../js/regole/morte.js";
import { testoColpito } from "../js/regole/battaglia.js";

const aTerra = (altro = {}) => ({ hp: 0, maxhp: 40, temp: 0, deathS: 0, deathF: 0, ...altro });

test("stato: in piedi, a terra, stabile (tre successi), morto (tre fallimenti)", () => {
  assert.equal(statoMorte({ hp: 12, maxhp: 40 }), "in-piedi");
  assert.equal(statoMorte(aTerra()), "a-terra");
  assert.equal(statoMorte(aTerra({ deathS: 3 })), "stabile");
  assert.equal(statoMorte(aTerra({ deathF: 3 })), "morto");
});

test("tiro da 10 in su: un successo", () => {
  assert.deepEqual(tiroMorte(aTerra({ deathS: 1 }), 10), { esito: "successo", cambia: { deathS: 2, deathF: 0 } });
});

test("tiro sotto 10: un fallimento", () => {
  assert.deepEqual(tiroMorte(aTerra({ deathF: 1 }), 9), { esito: "fallimento", cambia: { deathS: 0, deathF: 2 } });
});

test("1 naturale: due fallimenti", () => {
  assert.deepEqual(tiroMorte(aTerra(), 1), { esito: "due-fallimenti", cambia: { deathS: 0, deathF: 2 } });
});

test("20 naturale: ti rialzi con 1 PF e i tiri si azzerano", () => {
  assert.deepEqual(tiroMorte(aTerra({ deathS: 1, deathF: 2 }), 20), { esito: "in-piedi", cambia: { hp: 1, deathS: 0, deathF: 0 } });
});

test("terzo successo: stabile", () => {
  assert.equal(tiroMorte(aTerra({ deathS: 2 }), 15).esito, "stabile");
});

test("terzo fallimento: morto; i fallimenti non superano tre", () => {
  assert.deepEqual(tiroMorte(aTerra({ deathF: 2 }), 1), { esito: "morto", cambia: { deathS: 0, deathF: 3 } });
});

test("colpo a chi è in piedi: solo PF tolti, niente fallimenti", () => {
  assert.deepEqual(colpo({ hp: 30, maxhp: 40, temp: 5, deathS: 0, deathF: 0 }, 12), { cambia: { hp: 23, temp: 0 }, fallimenti: 0, morto: false });
});

test("colpo che porta a 0 PF: a terra, senza fallimenti", () => {
  assert.deepEqual(colpo({ hp: 8, maxhp: 40, temp: 0 }, 20), { cambia: { hp: 0, temp: 0, deathS: 0, deathF: 0 }, fallimenti: 0, morto: false });
});

test("morte sul colpo: i danni che avanzano dopo lo 0 arrivano al massimo dei PF", () => {
  const r = colpo({ hp: 8, maxhp: 40, temp: 0 }, 48);
  assert.equal(r.morto, true); assert.equal(r.cambia.deathF, 3);
  assert.equal(colpo({ hp: 8, maxhp: 40, temp: 0 }, 47).morto, false, "un danno in meno non basta");
});

test("morte sul colpo con il massimo ridotto da una maledizione: conta il massimo ridotto", () => {
  assert.equal(colpo({ hp: 5, maxhp: 40, riduzione: 10, temp: 0 }, 35).morto, true);
});

test("danni mentre sei a terra: un fallimento", () => {
  assert.deepEqual(colpo(aTerra({ deathS: 2, deathF: 1 }), 6), { cambia: { hp: 0, temp: 0, deathS: 2, deathF: 2 }, fallimenti: 1, morto: false });
});

test("colpo critico mentre sei a terra: due fallimenti", () => {
  const r = colpo(aTerra(), 6, { critico: true });
  assert.equal(r.fallimenti, 2); assert.equal(r.cambia.deathF, 2); assert.equal(r.morto, false);
});

test("danni a terra che portano al terzo fallimento: morto", () => {
  assert.equal(colpo(aTerra({ deathF: 2 }), 3).morto, true);
});

test("danni a terra pari al massimo dei PF: morte sul colpo", () => {
  const r = colpo(aTerra(), 40);
  assert.equal(r.morto, true); assert.equal(r.cambia.deathF, 3);
});

test("chi era stabile e subisce danni ricomincia i tiri: successi azzerati, un fallimento", () => {
  assert.deepEqual(colpo(aTerra({ deathS: 3 }), 4).cambia, { hp: 0, temp: 0, deathS: 0, deathF: 1 });
});

test("danni a terra assorbiti tutti dai PF temporanei: nessun fallimento", () => {
  assert.deepEqual(colpo(aTerra({ temp: 10 }), 6), { cambia: { hp: 0, temp: 4, deathS: 0, deathF: 0 }, fallimenti: 0, morto: false });
});

test("un tiro per turno: si tira solo a terra, e non due volte nello stesso turno", () => {
  assert.equal(puoTirareMorte(aTerra(), "s1:2:0"), true);
  assert.equal(puoTirareMorte(aTerra({ morteTurno: "s1:2:0" }), "s1:2:0"), false);
  assert.equal(puoTirareMorte(aTerra({ morteTurno: "s1:1:0" }), "s1:2:0"), true, "il turno dopo si tira di nuovo");
  assert.equal(puoTirareMorte(aTerra({ deathS: 3 }), "s1:2:0"), false, "stabile: niente tiro");
  assert.equal(puoTirareMorte({ hp: 5, maxhp: 40 }, "s1:2:0"), false);
});

test("finestra 'ti hanno colpito' a terra: dice i fallimenti presi e a quanti sei", () => {
  assert.equal(testoColpito({ da: "Lupo 1", n: 6, restano: 0, massimo: 40, fallimenti: 1, totFallimenti: 2 }).sotto, "Eri a terra: un fallimento contro la morte (2 su 3)");
  assert.equal(testoColpito({ da: "Lupo 1", n: 6, restano: 0, massimo: 40, fallimenti: 2, totFallimenti: 2 }).sotto, "Eri a terra, colpo critico: due fallimenti contro la morte (2 su 3)");
  assert.equal(testoColpito({ da: "Lupo 1", n: 60, restano: 0, massimo: 40, morto: true }).sotto, "Il colpo è mortale");
  assert.equal(testoColpito({ da: "Lupo 1", n: 6, restano: 0, massimo: 40 }).sotto, "Sei a terra: 0 PF");
});

/* La carta dei PF a 0 PF: una scritta di stato e una riga che dice che cosa fare. */
test("carta dei PF: in piedi non c'è niente da dire", () => {
  assert.deepEqual(avvisoMorte({ hp: 12, deathS: 0, deathF: 0 }), { etichetta: "", nota: "" });
});

test("carta dei PF: a terra, la scritta 'A terra' e come si tira contro la morte", () => {
  const a = avvisoMorte({ hp: 0, deathS: 1, deathF: 1 });
  assert.equal(a.etichetta, "A terra");
  assert.match(a.nota, /d20/);
  assert.match(a.nota, /10 o più/);
});

test("carta dei PF: tre successi, 'Stabile' ma ancora a 0 PF", () => {
  const a = avvisoMorte({ hp: 0, deathS: 3, deathF: 2 });
  assert.equal(a.etichetta, "Stabile");
  assert.match(a.nota, /0 PF/);
});

test("carta dei PF: tre fallimenti, 'Morto'", () => {
  const a = avvisoMorte({ hp: 0, deathS: 2, deathF: 3 });
  assert.equal(a.etichetta, "Morto");
  assert.match(a.nota, /tre fallimenti/i);
});

/* L'avviso dopo un danno segnato a mano: una riga sola, che resta accanto ad "Annulla". */
test("avviso del danno: in piedi dice solo i PF tolti", () => {
  assert.equal(notaDanno({ n: 7 }), "−7 PF");
});

test("avviso del danno: il colpo che porta a 0 PF dice che sei a terra", () => {
  assert.equal(notaDanno({ n: 30, aTerra: true }), "−30 PF · sei a terra");
});

test("avviso del danno: danni presi a terra, i fallimenti e a quanti sei", () => {
  assert.equal(notaDanno({ n: 5, fallimenti: 1, totFallimenti: 2 }), "−5 PF · un fallimento contro la morte (2 su 3)");
  assert.equal(notaDanno({ n: 5, fallimenti: 2, totFallimenti: 2 }), "−5 PF · due fallimenti contro la morte (2 su 3)");
});

test("avviso del danno: danni mortali", () => {
  assert.equal(notaDanno({ n: 90, morto: true }), "−90 PF · danni mortali: tre fallimenti contro la morte");
});

test("avviso del danno: la concentrazione persa a 0 PF sta nella stessa riga", () => {
  assert.equal(notaDanno({ n: 30, aTerra: true, concentrazione: "Benedizione" }), "−30 PF · sei a terra · concentrazione su Benedizione persa");
});

/* ---- il tastierino dei PF dice che cosa succede prima di confermare ---- */
const inPiedi = (altro = {}) => ({ hp: 52, maxhp: 52, temp: 0, deathS: 0, deathF: 0, ...altro });

test("anteprima: senza numero non dice niente", () => {
  assert.deepEqual(anteprimaPf(inPiedi(), "danno", 0), { testo: "", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 30 }), "cura", 0), { testo: "", tono: "" });
});

test("anteprima del danno: da quanti a quanti PF", () => {
  assert.deepEqual(anteprimaPf(inPiedi(), "danno", 7), { testo: "Da 52 a 45 PF", tono: "" });
});

test("anteprima del danno: i temporanei si tolgono per primi", () => {
  assert.deepEqual(anteprimaPf(inPiedi({ temp: 5 }), "danno", 3), { testo: "Li assorbono i PF temporanei: ne restano 2", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi({ temp: 5 }), "danno", 8), { testo: "Da 52 a 49 PF, tolti i 5 temporanei", tono: "" });
});

test("anteprima del danno: se arrivi a zero dice che vai a terra", () => {
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 12 }), "danno", 20), { testo: "Da 12 a 0 PF: a terra", tono: "male" });
});

test("anteprima del danno: danni mortali (avanzano quanto il massimo)", () => {
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 12 }), "danno", 64), { testo: "Da 12 a 0 PF: danni mortali", tono: "male" });
});

test("anteprima del danno a chi è già a terra: un fallimento contro la morte", () => {
  assert.deepEqual(anteprimaPf(aTerra(), "danno", 5), { testo: "Sei a terra: un fallimento contro la morte", tono: "male" });
  assert.deepEqual(anteprimaPf(aTerra(), "danno", 40), { testo: "Sei a terra: danni mortali", tono: "male" });
});

test("anteprima della cura: fino al massimo, e da terra ti rialzi", () => {
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 12 }), "cura", 18), { testo: "Da 12 a 30 PF", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 45 }), "cura", 20), { testo: "Da 45 a 52 PF: il massimo", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi(), "cura", 5), { testo: "Sei già al massimo", tono: "" });
  assert.deepEqual(anteprimaPf(aTerra(), "cura", 8), { testo: "Da 0 a 8 PF: ti rialzi", tono: "" });
});

test("anteprima della cura: il massimo è quello ridotto", () => {
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 40, riduzione: 6 }), "cura", 20), { testo: "Da 40 a 46 PF: il massimo", tono: "" });
});

test("anteprima dei temporanei: non si sommano, prendono il posto di quelli che hai", () => {
  assert.deepEqual(anteprimaPf(inPiedi(), "temp", 5), { testo: "", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi({ temp: 3 }), "temp", 5), { testo: "Prendono il posto dei 3 che hai", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi({ temp: 3 }), "temp", 0), { testo: "Toglie i 3 che hai", tono: "" });
});

test("anteprima del massimo ridotto: il nuovo massimo, e i PF se scendono con lui", () => {
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 40 }), "massimo", 5), { testo: "Massimo da 52 a 47 PF", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi(), "massimo", 5), { testo: "Massimo e PF scendono a 47", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi({ hp: 40, riduzione: 5 }), "massimo", 0), { testo: "Il massimo torna a 52 PF", tono: "" });
  assert.deepEqual(anteprimaPf(inPiedi(), "massimo", 0), { testo: "", tono: "" });
});
