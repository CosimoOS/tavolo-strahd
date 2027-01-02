import test from "node:test";
import assert from "node:assert/strict";
import { battuta, dadoDiCura, presi, segnaPf } from "../js/regole/segnaPf.js";

/* ---------- il tastierino ---------- */
const scrivi = (...tasti) => tasti.reduce(battuta, "");

test("il tastierino scrive le cifre in fila, al massimo tre", () => {
  assert.equal(scrivi("1", "2"), "12");
  assert.equal(scrivi("1", "2", "3", "4"), "123");
});
test("uno zero davanti non resta: 0 e poi 7 fa 7", () => {
  assert.equal(scrivi("0", "7"), "7");
  assert.equal(scrivi("0"), "0");
  assert.equal(scrivi("0", "0"), "0");
});
test("si toglie l'ultima cifra o si ricomincia da capo", () => {
  assert.equal(scrivi("1", "2", "x"), "1");
  assert.equal(scrivi("x"), "");
  assert.equal(scrivi("1", "2", "c"), "");
});
test("un tasto che non è una cifra non cambia niente", () => {
  assert.equal(battuta("12", "a"), "12");
});

/* ---------- segnare ---------- */
const pg = (altro = {}) => ({ hp: 40, maxhp: 52, temp: 0, riduzione: 0, deathS: 0, deathF: 0, conc: "", ...altro });

test("danno: prima i temporanei, poi i punti ferita, e l'avviso dice quanti", () => {
  const r = segnaPf(pg({ temp: 3 }), "danno", 7);
  assert.deepEqual({ hp: r.cambia.hp, temp: r.cambia.temp }, { hp: 36, temp: 0 });
  assert.equal(r.detto, "−7 PF");
  assert.equal(r.tiro, false);
});
test("danno mentre ci si concentra: resta un tiro da fare", () => {
  const r = segnaPf(pg({ conc: "Benedizione" }), "danno", 7);
  assert.equal(r.tiro, true);
  assert.equal("conc" in r.cambia, false);
});
test("danno che porta a terra: la concentrazione finisce da sola, e lo si dice", () => {
  const r = segnaPf(pg({ hp: 5, conc: "Benedizione" }), "danno", 7);
  assert.equal(r.cambia.hp, 0);
  assert.equal(r.cambia.conc, "");
  assert.equal(r.tiro, false);
  assert.match(r.detto, /sei a terra.*concentrazione su Benedizione persa/);
});
test("danno quando si è già a terra: un fallimento contro la morte", () => {
  const r = segnaPf(pg({ hp: 0, deathF: 1 }), "danno", 4);
  assert.equal(r.cambia.deathF, 2);
  assert.match(r.detto, /un fallimento contro la morte \(2 su 3\)/);
});
test("cura: fino al massimo; da terra ci si rialza e i tiri contro la morte ripartono", () => {
  assert.deepEqual(segnaPf(pg(), "cura", 30).cambia, { hp: 52 });
  assert.deepEqual(segnaPf(pg({ hp: 0, deathS: 2, deathF: 1 }), "cura", 8).cambia, { hp: 8, deathS: 0, deathF: 0 });
  assert.equal(segnaPf(pg(), "cura", 5).detto, "+5 PF");
});
test("cura quando si è già al massimo: non c'è niente da segnare", () => {
  assert.equal(segnaPf(pg({ hp: 52 }), "cura", 5), null);
});
test("temporanei: il numero scritto prende il posto di quello che c'era, zero li toglie", () => {
  assert.deepEqual(segnaPf(pg({ temp: 3 }), "temp", 8), { cambia: { temp: 8 }, detto: "8 PF temporanei", tiro: false });
  assert.deepEqual(segnaPf(pg({ temp: 3 }), "temp", 0), { cambia: { temp: 0 }, detto: "PF temporanei tolti", tiro: false });
  assert.equal(segnaPf(pg({ temp: 1 }), "temp", 1), null);
  assert.equal(segnaPf(pg(), "temp", 1).detto, "1 PF temporaneo");
});
test("massimo ridotto: di quanto, e se finisce con il riposo lungo", () => {
  const r = segnaPf(pg({ hp: 52 }), "massimo", 6, { fino: "riposo" });
  assert.deepEqual(r.cambia, { hp: 46, riduzione: 6, riduzioneFino: "riposo" });
  assert.equal(r.detto, "Massimo ridotto di 6, fino al riposo lungo");
  assert.equal(segnaPf(pg({ riduzione: 6, riduzioneFino: "riposo" }), "massimo", 0).detto, "Massimo tornato normale");
  assert.equal(segnaPf(pg({ riduzione: 6, riduzioneFino: "riposo" }), "massimo", 0).cambia.riduzioneFino, "");
});
test("senza un numero danno e cura non segnano niente", () => {
  assert.equal(segnaPf(pg(), "danno", 0), null);
  assert.equal(segnaPf(pg(), "cura", 0), null);
});

/* ---------- un potere che cura chi lo usa ---------- */
test("Recuperare energie: si tira un d10 e si aggiunge il livello da guerriero; le altre risorse non curano", () => {
  const C = { energie: L => L }, S = { level: 6 };
  assert.deepEqual(dadoDiCura(C, S, "re"), { detto: "Tira 1d10 e aggiungi 6" });
  assert.equal(dadoDiCura(C, S, "ai"), null);
  assert.equal(dadoDiCura({}, S, "re"), null);
});

/* ---------- la resistenza ---------- */
test("52 PF e 10 danni: 42; con la resistenza 47, arrotondando per difetto", () => {
  const S = { hp: 52, maxhp: 52, temp: 0 }, dopo = n => segnaPf(S, "danno", n).cambia.hp;
  assert.equal(dopo(presi(10, false)), 42);
  assert.equal(dopo(presi(10, true)), 47);
  assert.equal(presi(11, true), 5);
  assert.equal(S.hp, 52);                                          // l'anteprima non tocca la scheda
});
