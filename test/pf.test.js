/* Test dei punti ferita: massimo ridotto (maledizioni, morsi), temporanei, danni e cure, barra. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { massimo, danno, cura, riduci, dopoRiposoLungo, segmentiBarra, seguiMassimo } from "../js/regole/pf.js";

test("massimo ridotto: il massimo vero meno la riduzione, mai sotto 1", () => {
  assert.equal(massimo({ maxhp: 51 }), 51);
  assert.equal(massimo({ maxhp: 51, riduzione: 3 }), 48);
  assert.equal(massimo({ maxhp: 10, riduzione: 40 }), 1);
});

test("la cura non supera il massimo ridotto", () => {
  assert.deepEqual(cura({ maxhp: 51, riduzione: 3, hp: 40 }, 20), { hp: 48 });
  assert.deepEqual(cura({ maxhp: 51, hp: 40 }, 5), { hp: 45 });
});

test("il danno toglie prima i PF temporanei, poi quelli veri, mai sotto zero", () => {
  assert.deepEqual(danno({ hp: 40, temp: 5 }, 8), { hp: 37, temp: 0 });
  assert.deepEqual(danno({ hp: 40, temp: 5 }, 3), { hp: 40, temp: 2 });
  assert.deepEqual(danno({ hp: 4, temp: 0 }, 10), { hp: 0, temp: 0 });
});

test("ridurre il massimo abbassa i PF che lo superano; zero toglie la riduzione", () => {
  assert.deepEqual(riduci({ maxhp: 51, hp: 51 }, 3), { riduzione: 3, hp: 48 });
  assert.deepEqual(riduci({ maxhp: 51, hp: 30 }, 3), { riduzione: 3, hp: 30 });
  assert.deepEqual(riduci({ maxhp: 51, hp: 48, riduzione: 3 }, 0), { riduzione: 0, hp: 48 });
  assert.deepEqual(riduci({ maxhp: 51, hp: 51 }, 80), { riduzione: 50, hp: 1 }, "resta almeno 1 PF di massimo");
});

test("il riposo lungo riempie fino al massimo ridotto e non toglie la riduzione (es. una maledizione)", () => {
  const S = { maxhp: 51, riduzione: 3, hp: 10, temp: 4 };
  assert.deepEqual(dopoRiposoLungo(S), { hp: 48, temp: 0 });
  assert.equal(S.riduzione, 3);
});

test("barra: vita, temporanei, vuoto e massimo perso, in percentuale del massimo vero", () => {
  const b = segmentiBarra({ maxhp: 50, riduzione: 5, hp: 30, temp: 5 });
  assert.deepEqual(b, { vita: 60, temp: 10, vuoto: 20, perso: 10 });
});

test("barra: con i temporanei oltre il massimo la barra si allunga e tutto resta in proporzione", () => {
  const b = segmentiBarra({ maxhp: 40, hp: 40, temp: 10 });
  assert.deepEqual(b, { vita: 80, temp: 20, vuoto: 0, perso: 0 });
});

test("massimo ridotto 'fino al riposo lungo': il riposo lungo lo toglie e i PF tornano pieni", () => {
  assert.deepEqual(dopoRiposoLungo({ maxhp: 51, hp: 20, temp: 4, riduzione: 8, riduzioneFino: "riposo" }), { hp: 51, temp: 0, riduzione: 0, riduzioneFino: "" });
});

test("massimo ridotto senza scadenza (una maledizione): il riposo lungo non lo toglie", () => {
  assert.deepEqual(dopoRiposoLungo({ maxhp: 51, hp: 20, temp: 4, riduzione: 8, riduzioneFino: "" }), { hp: 43, temp: 0 });
});

/* ---------- un effetto sui PF massimi (Aiuto, un banchetto degli eroi, un oggetto) ---------- */
const aiuto = { id: "e1", nome: "Aiuto", cosa: "pf", come: "piu", n: 5, dura: "riposo" }, amuleto = { id: "e2", nome: "Amuleto", cosa: "pf", come: "piu", n: 3, dura: "sempre" };

test("un effetto sui PF massimi alza il massimo, insieme a una riduzione se c'è", () => {
  assert.equal(massimo({ maxhp: 51, effetti: [aiuto] }), 56);
  assert.equal(massimo({ maxhp: 51, riduzione: 3, effetti: [aiuto, amuleto] }), 56);
  assert.deepEqual(cura({ maxhp: 51, hp: 50, effetti: [aiuto] }, 20), { hp: 56 });
  assert.deepEqual(riduci({ maxhp: 51, hp: 56, effetti: [aiuto] }, 4), { riduzione: 4, hp: 52 });
  assert.equal(massimo({ maxhp: 3, effetti: [{ ...aiuto, n: -20 }] }), 1, "mai sotto 1");
});

test("la barra con un effetto sui PF massimi misura il massimo di adesso", () => {
  assert.deepEqual(segmentiBarra({ maxhp: 50, hp: 60, effetti: [{ ...aiuto, n: 10 }] }), { vita: 100, temp: 0, vuoto: 0, perso: 0 });
});

test("il riposo lungo riempie fino al massimo che resta: ciò che finiva col riposo non conta più, il resto sì", () => {
  assert.equal(dopoRiposoLungo({ maxhp: 51, hp: 20, effetti: [aiuto, amuleto] }).hp, 54);
  assert.equal(dopoRiposoLungo({ maxhp: 51, hp: 20, riduzione: 8, riduzioneFino: "riposo", effetti: [aiuto, amuleto] }).hp, 54);
});

test("quando il massimo sale salgono anche i PF, quando scende si fermano al massimo nuovo", () => {
  const S = { maxhp: 51, hp: 40, effetti: [] }, con = { ...S, effetti: [aiuto] };
  assert.equal(seguiMassimo(S, con), 45, "Aiuto dà 5 PF anche subito");
  assert.equal(seguiMassimo(con, { ...S, hp: 45 }), 45, "finito, chi è sotto il massimo non perde niente");
  assert.equal(seguiMassimo({ ...con, hp: 56 }, { ...S, hp: 56 }), 51);
});
