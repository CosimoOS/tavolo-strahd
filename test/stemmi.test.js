/* Prove degli stemmi: node --test test/ */
import test from "node:test";
import assert from "node:assert/strict";
import { stemma, avatar, stemmaDi, vociStemma, smalti, rombo, medaglio, tinte, COLORI_STEMMA, FIGURE_STEMMA } from "../js/stemmi.js";
import { FIGURE } from "../js/disegno/figure.js";

test("uno stemma si scrive con figura e colore, e si rilegge", () => {
  assert.equal(stemmaDi("lupo", "viola"), "F-lupo-viola");
  assert.deepEqual(vociStemma("F-lupo-viola"), { figura: "lupo", colore: "viola" });
  assert.deepEqual(vociStemma(stemmaDi("fiocco di neve", "blu")), { figura: "fiocco di neve", colore: "blu" });
});
test("chi non ha scelto una figura tiene la sua iniziale: lo stemma non inventa niente", () => {
  assert.equal(stemmaDi("Lia", "grigio"), "L-grigio-scudo");
  assert.equal(stemmaDi("  Élan", "verde"), "É-verde-scudo");
  assert.equal(stemmaDi("", "colore-che-non-c'è"), `?-${COLORI_STEMMA[0]}-scudo`);
  assert.deepEqual(vociStemma("L-viola-rombo"), { lettera: "L", colore: "viola" });
});
test("gli stemmi di sempre hanno la loro figura", () => {
  assert.deepEqual(vociStemma("pesce"), { figura: "pesce", colore: "cremisi" });
  assert.deepEqual(vociStemma("I"), { figura: "rosa", colore: "ruggine" });
  assert.deepEqual(vociStemma("P"), { figura: "arco", colore: "verde" });
  assert.deepEqual(vociStemma("R"), { figura: "corona", colore: "blu" });
  assert.equal(vociStemma("dm").luna, true);
});
test("ogni figura che si può scegliere è disegnata, e ce ne sono trentasei", () => {
  assert.equal(FIGURE_STEMMA.length, 36); assert.ok(COLORI_STEMMA.length >= 8);
  for (const f of FIGURE_STEMMA) assert.match(FIGURE[f], /<(path|g|circle)/, f);
});
test("lo stemma disegnato porta la figura o la lettera, e ogni colore è diverso", () => {
  assert.ok(stemma("F-lupo-viola", { piena: true }).includes(FIGURE.lupo));
  assert.match(stemma("L-viola-scudo", { piena: true }), />L<\/text>/);
  assert.notEqual(stemma("F-lupo-viola"), stemma("F-lupo-verde"));
  assert.match(avatar("F-lupo-viola", { classe: "av" }), /class="ste av"/);
});
test("uno stemma scritto male non rompe la pagina: diventa neutro, senza testo estraneo", () => {
  for (const t of ["<-viola-scudo", "L-<b>-scudo", "F-<b>-viola", "F-lupo-<b>", "F-constructor-viola", "nonesiste", "", null, "LL-viola-scudo"]) {
    const s = stemma(t, { piena: true });
    assert.match(s, /^<svg/); assert.equal(/<b>|&lt;|undefined/.test(s), false, String(t));
  }
});
test("una creatura è un rombo con una o due lettere, e niente altro", () => {
  assert.match(rombo("G"), />G<\/text>/); assert.match(rombo("Gn"), />Gn<\/text>/);
  assert.equal(/<b>/.test(rombo("<b>")), false);
});
test("un medaglione dice quanti usi restano, da zero a uno", () => {
  assert.match(medaglio("sole", "blu", { usi: .5 }), /--usi:0\.500/);
  assert.equal(/--usi/.test(medaglio("sole", "blu")), false);
  assert.match(medaglio("sole", "blu", { poi: true }), /class="med poi/);
  assert.match(medaglio("non c'è", "nemmeno"), /<svg/);
});

/* ---------- i colori dello stendardo ---------- */
const luce = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const TUTTI = ["pesce", "I", "P", "R", "dm", ...COLORI_STEMMA.map(c => `F-lupo-${c}`)];

test("lo stendardo ha i colori dello stemma, dal più chiaro al più scuro", () => {
  assert.deepEqual(smalti("P"), { chiaro: "#3f7a4d", campo: "#24502f", scuro: "#173521" });
  assert.equal(tinte("P"), "--chiaro:#3f7a4d;--campo:#24502f;--scuro:#173521");
  for (const t of TUTTI) { const s = smalti(t); assert.ok(luce(s.chiaro) > luce(s.campo) && luce(s.campo) > luce(s.scuro), t); }
});
test("il testo avorio si legge sul campo di ogni stendardo", () => {
  for (const t of TUTTI) for (const k of ["campo", "scuro"]) assert.ok(contrasto("#f3ebde", smalti(t)[k]) >= 6, `${t} ${k}: ${contrasto("#f3ebde", smalti(t)[k]).toFixed(2)}`);
});
test("uno stemma scritto male ha comunque uno stendardo", () => {
  for (const t of ["nonesiste", "", null, "LL-viola-scudo"]) assert.match(smalti(t).campo, /^#[0-9a-f]{6}$/, String(t));
});
