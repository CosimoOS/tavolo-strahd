/* Prove degli stemmi: node --test test/ */
import test from "node:test";
import assert from "node:assert/strict";
import { stemma, avatar, stemmaDi, vociStemma, smalti, rombo, medaglio, medaglioNumero, medaglioUsi, postoLibero, figura, cuore, gemma, scudo, tinte, COLORI_STEMMA, FIGURE_STEMMA } from "../js/stemmi.js";
import { FIGURE } from "../js/disegno/figure.js";
import { impostaRitratti } from "../js/disegno/ritratti.js";

test("il master ha i medaglioni d'argento, tutti gli altri d'oro", () => {
  assert.match(medaglio("luna", "luna"), /t-argento/); assert.doesNotMatch(medaglio("luna", "luna"), /t-oro/); assert.match(medaglio("luna", "luna", { piatto: true }), /#aeb9ee/);
  assert.match(medaglio("spada", "blu"), /t-oro/); assert.doesNotMatch(medaglio("spada", "blu"), /t-argento/);
});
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

const quante = (t, r) => (t.match(r) || []).length;
test("il cuore è pieno quanto i punti ferita, e porta il numero che gli si dà", () => {
  const meta = cuore(.5, "26");
  assert.match(meta, /--vita:0\.500/); assert.match(meta, /<b>26<\/b>/); assert.equal(/ pari/.test(meta), false);
  assert.match(cuore(0, "0"), / pari vuoto/); assert.match(cuore(1, "52"), / pari"/);
  assert.match(cuore(3, "9"), /--vita:1\.000/); assert.match(cuore(-1, "0"), /--vita:0\.000/);
  assert.equal(/<b>/.test(cuore(1)), false, "senza numero non lascia un posto vuoto");
});
test("cuore e scudo hanno la versione semplice per quando sono piccoli: niente sfumature", () => {
  for (const s of [cuore(.4, "3", { piatto: true }), scudo("18", { piatto: true })]) { assert.equal(/url\(#t-(oro|pietra|lume)/.test(s), false); assert.match(s, /class="fig [a-z]+ piatto/); }
  assert.match(scudo("18"), /<b>18<\/b>/);
});
test("il medaglione di una creatura è rosso come il suo rombo, non d'oro come quello di un personaggio", () => {
  const c = medaglio("zampa", "ferro", { piatto: true }), p = medaglio("zampa", "blu", { piatto: true });
  assert.match(c, /#e98a96/); assert.equal(/#d4ad5f/.test(c), false);
  assert.match(p, /#d4ad5f/); assert.equal(/#e98a96/.test(p), false);
});
test("un medaglione con le gemme: una per ogni uso, piena quella spesa, e il colore dice quanti ne restano", () => {
  const m = medaglioUsi("battito", "cremisi", { max: 4, spesi: [0, 3] });
  assert.equal(quante(m, /<path class="g/g), 4); assert.equal(quante(m, /<path class="g on"/g), 2); assert.match(m, /--usi:0\.500/);
  assert.match(m, /<path class="g on"[^>]*><path class="g"[^>]*><path class="g"[^>]*><path class="g on"/, "la prima e l'ultima, non due qualsiasi");
});
test("se gli usi sono tanti, o sono punti da spendere, al posto delle gemme c'è il numero", () => {
  const m = medaglioUsi("mano", "blu", { max: 30, restano: 18 });
  assert.equal(quante(m, /<path class="g/g), 0); assert.match(m, /18<span>\/30<\/span>/); assert.match(m, /--usi:0\.600/);
  const p = medaglioUsi("libro", "blu", { max: 5, restano: 5, numeri: true });
  assert.equal(quante(p, /<path class="g/g), 0); assert.match(p, /5<span>\/5<\/span>/);
});
test("il medaglione con un numero al posto della figura, del colore del personaggio", () => {
  const m = medaglioNumero("+5", "cremisi"); assert.match(m, /class="med numero"/); assert.match(m, /<b>\+5<\/b>/); assert.match(m, /url\(#t-cremisi\)/);
  assert.match(medaglioNumero("+1", "nonesiste"), /url\(#t-grigio\)/);
});
test("un posto libero è una cornice tratteggiata, senza figura dentro", () => {
  const v = postoLibero(); assert.match(v, /class="med poi/); assert.match(v, /stroke-dasharray/); assert.equal(/<g /.test(v), false);
});
test("una figura da sola prende il colore da dove sta; se non esiste è uno scudo", () => {
  const f = figura("torre"); assert.match(f, /^<svg class="figu" viewBox="0 0 100 100" aria-hidden="true">/); assert.equal(/fill="#/.test(f), false);
  assert.equal(figura("nonesiste"), figura("scudo"));
});

/* ---------- i colori dello stendardo ---------- */
const luce = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const TUTTI = ["pesce", "I", "P", "R", "dm", ...COLORI_STEMMA.map(c => `F-lupo-${c}`)];

test("uno stemma con un ritratto mostra l'immagine nel suo scudo, e tiene i colori di prima", () => {
  const FOTO = `data:image/jpeg;base64,${"AbC9+/".repeat(20)}==`; impostaRitratti("prova", { rex: FOTO });
  for (const piena of [true, false]) { const s = stemma("F-lupo-viola@rex", { piena, classe: "av" }); assert.ok(s.includes(`href="${FOTO}"`)); assert.ok(!s.includes(FIGURE.lupo)); assert.match(s, /class="ste foto av"/); assert.match(s, /viewBox="0 0 100 118"/); }
  assert.deepEqual(vociStemma("F-lupo-viola@rex"), { figura: "lupo", colore: "viola" }); assert.equal(tinte("pesce@rex"), tinte("pesce"));
  impostaRitratti("prova", {}); assert.equal(stemma("F-lupo-viola@rex"), stemma("F-lupo-viola"), "tolto il ritratto torna lo stemma");
});
test("una creatura con un ritratto sta nella gemma, non nello scudo", () => {
  const FOTO = `data:image/jpeg;base64,${"AbC9+/".repeat(20)}==`;
  assert.match(gemma(FOTO), /t-brace/); assert.match(gemma(FOTO), /viewBox="0 0 100 118"/); assert.ok(gemma(FOTO, { piatto: true }).includes(FOTO)); assert.doesNotMatch(gemma(FOTO), /t-oro/);
});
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
