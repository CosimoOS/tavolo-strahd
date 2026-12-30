/* Cambiare un numero della scheda toccandolo: vale quello che si è scritto, la scheda sa perché, e salendo di livello la correzione resta. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { caScritta } from "../js/regole/armature.js";
import { confronta } from "../js/regole/confronta.js";
import { COSE } from "../js/regole/modifiche.js";
import { conAddosso, numero, conNumero } from "../js/regole/numeri.js";
import { indossaOggetto } from "../js/regole/zaino.js";

const { rombosogliola, ireena, petrus, rex } = PERSONAGGI, TUTTI = [rombosogliola, ireena, petrus, rex];
const di = (P, extra = {}) => normalizza(P.def, extra);
const gelo = o => { Object.values(o).forEach(v => v && typeof v === "object" && gelo(v)); return Object.freeze(o); };
const num = (P, S, cosa, classe) => numero(P, S, calcola(P, S), cosa, classe);
const somma = p => Math.round(p.reduce((t, x) => t + x[1], 0) * 10) / 10;
const CONTATE = COSE.filter(c => !c.testo).map(c => c.id);
const eff = (cosa, come, n) => ({ id: "e" + cosa + n, nome: "Prova", cosa, come, n, dura: "sempre" });

test("ogni numero dice quanto vale e da dove viene, e i pezzi tornano", () => {
  for (const P of TUTTI) for (const S of [di(P), di(P, { effetti: [eff("ca", "piu", 2), eff("for", "fisso", 21), eff("cd", "piu", 1), eff("pf", "piu", 5)], riduzione: 3 })])
    for (const cosa of CONTATE) {
      const v = num(P, S, cosa); if (!v) { assert.ok(["cd", "magia"].includes(cosa), `${P.name}: ${cosa}`); continue; }
      assert.equal(somma(v.voci), v.valore, `${P.name}: ${cosa} vale ${v.valore}, i pezzi ${JSON.stringify(v.voci)}`);
      assert.ok(v.nome && v.testo, cosa);
    }
});
test("si porta il numero dove si vuole, e la scheda di partenza non si tocca", () => {
  for (const P of TUTTI) {
    const S = gelo(di(P));
    for (const cosa of CONTATE) {
      const v = num(P, S, cosa); if (!v) continue;
      [v.passo, -v.passo].forEach(d => {
        const vuole = v.valore + d; if (vuole < v.min || vuole > v.max) return;
        assert.equal(num(P, conNumero(P, S, cosa, vuole), cosa).valore, vuole, `${P.name}: ${cosa} da ${v.valore} a ${vuole}`);
      });
    }
  }
});
test("i numeri di partenza si cambiano loro: niente correzioni in giro", () => {
  const S = di(rombosogliola), N = conNumero(rombosogliola, S, "for", S.scores.for + 1);
  assert.equal(N.scores.for, S.scores.for + 1); assert.deepEqual(N.effetti || [], S.effetti || []);
  assert.equal(conNumero(rombosogliola, di(rombosogliola, { speed: "9 m" }), "vel", 10.5).speed, "10,5 m");
  assert.equal(num(rombosogliola, S, "for").scritto, true); assert.equal(num(rombosogliola, S, "ab:Furtività").scritto, false);
});
test("un numero calcolato tiene la differenza: una sola correzione, che a zero sparisce", () => {
  const S = di(rombosogliola), v = num(rombosogliola, S, "ab:Furtività").valore;
  const N = conNumero(rombosogliola, conNumero(rombosogliola, S, "ab:Furtività", v + 1), "ab:Furtività", v + 3);
  assert.equal(num(rombosogliola, N, "ab:Furtività").corretto, 3); assert.equal(N.effetti.filter(e => e.mano).length, 1);
  assert.equal(num(rombosogliola, { ...N, level: N.level + 4 }, "ab:Furtività").corretto, 3, "salendo di livello resta");
  assert.equal(conNumero(rombosogliola, N, "ab:Furtività", v).effetti.filter(e => e.mano).length, 0);
});
test("la CA: scritta a mano si riscrive, calcolata da ciò che si indossa si corregge", () => {
  const scritta = di(rombosogliola, { indossati: undefined, ca: 18 }), a = conNumero(rombosogliola, scritta, "ca", num(rombosogliola, scritta, "ca").valore + 1);
  assert.equal(a.ca, 19); assert.equal((a.effetti || []).length, (scritta.effetti || []).length);
  const vestita = di(rombosogliola, { inv: ["Cotta di maglia"], indossati: ["cotta di maglia"], attuned: [] }), b = conNumero(rombosogliola, vestita, "ca", num(rombosogliola, vestita, "ca").valore + 1);
  assert.equal(b.ca, vestita.ca); assert.equal(num(rombosogliola, b, "ca").corretto, 1);
});
/* ---------- la CA scritta a mano che è proprio quella di ciò che porta ---------- */
const aMano = (P, extra = {}) => di(P, { indossati: undefined, ...extra });
test("una CA scritta che è proprio quella dell'armatura e dello scudo nello zaino: li ha addosso, e nessun numero cambia", () => {
  for (const [P, addosso] of [[rombosogliola, ["armatura completa cremesi", "scudo"]], [petrus, ["armatura di cuoio borchiato"]], [rex, ["cotta di maglia", "scudo con simbolo sacro"]]]) {
    const S = gelo(aMano(P)), N = conAddosso(P, S);
    assert.deepEqual(N.indossati, addosso, P.name); assert.deepEqual(confronta(P, S, N), [], P.name); assert.equal(calcola(P, N).ca, S.ca, P.name);
  }
});
test("da lì in poi la CA segue la scheda: lo stile, la Destrezza, ciò che si toglie di dosso", () => {
  const ca = (P, S) => calcola(P, S).ca, R = conAddosso(rombosogliola, aMano(rombosogliola)), T = conAddosso(petrus, aMano(petrus)), X = conAddosso(rex, aMano(rex));
  assert.equal(ca(rombosogliola, { ...R, styles: ["Duellare"] }), R.ca - 1, "senza lo stile Difesa");
  assert.equal(ca(petrus, { ...T, scores: { ...T.scores, des: T.scores.des + 2 } }), T.ca + 1, "con due punti di Destrezza");
  const senza = indossaOggetto(X, X.inv.indexOf("Cotta di maglia")); assert.equal(senza.messo, false); assert.deepEqual(senza.campi.indossati, ["scudo con simbolo sacro"], "tolta l'armatura, lo scudo resta");
});
test("se il numero scritto non torna, la scheda resta com'è; torna quando nello zaino c'è l'armatura giusta", () => {
  const I = aMano(ireena); assert.equal(conAddosso(ireena, I), I);
  const N = conAddosso(ireena, { ...I, inv: [...I.inv, "Corazza di scaglie"] }); assert.deepEqual(N.indossati, ["corazza di scaglie", "scudo legno di metallo"]); assert.equal(calcola(ireena, N).ca, I.ca);
  const strana = aMano(rombosogliola, { ca: 23 }); assert.equal(conAddosso(rombosogliola, strana), strana);
});
test("anche chi non porta né armatura né scudo: 10 più la Destrezza lo conta l'app", () => {
  const S = aMano(rombosogliola, { inv: ["Corda"], attuned: [], ca: 12 }), N = conAddosso(rombosogliola, S);
  assert.deepEqual(N.indossati, []); assert.equal(calcola(rombosogliola, { ...N, scores: { ...N.scores, des: 16 } }).ca, 13);
});
test("non prende il conto se cambierebbe anche un solo altro numero", () => {
  /* due armature che danno la stessa CA, e una sola con una resistenza: finché non dice quale porta valgono tutte e due */
  const oggetti = { "corazza del drago": { n: "Corazza del drago", tipo: "armatura", difesa: { base: 18, des: "no", bonus: 0 }, eff: [{ cosa: "res", testo: "Freddo" }] } };
  const S = aMano(rombosogliola, { inv: ["Armatura completa", "Corazza del drago"], attuned: [], styles: [], ca: 18, oggetti });
  assert.deepEqual(calcola(rombosogliola, S).res, ["Freddo"]); assert.equal(conAddosso(rombosogliola, S), S);
});
test("al numero scritto si può tornare solo se è una scelta: non a quello che contava già l'app", () => {
  const voci = (P, S) => calcola(P, S).voci, X = conAddosso(rex, aMano(rex)), tolto = { ...X, ...indossaOggetto(X, X.inv.indexOf("Cotta di maglia")).campi };
  assert.notEqual(calcola(rex, tolto).ca, tolto.ca); assert.equal(caScritta(tolto, voci(rex, tolto)), null, "si rimette l'armatura, non il numero");
  const I = aMano(ireena), su = { ...I, ...indossaOggetto(I, I.inv.indexOf("Scudo legno di metallo")).campi }; assert.equal(caScritta(su, voci(ireena, su)), I.ca, "il 17 l'aveva scritto qualcuno: resta la via per tornarci");
  const dopo = conAddosso(ireena, su); assert.equal(caScritta(dopo, voci(ireena, dopo)), I.ca);
});
test("chi è nato con l'app non ha un numero scritto: cambiando armatura non gli si propone di tornarci", () => {
  const S = di(rombosogliola, { inv: ["Cotta di maglia", "Armatura completa"], attuned: [], styles: [], indossati: ["cotta di maglia"], ca: 16 }), N = conAddosso(rombosogliola, S);
  const dopo = { ...N, ...indossaOggetto(N, 1).campi }; assert.equal(calcola(rombosogliola, dopo).ca, 18); assert.equal(caScritta(dopo, calcola(rombosogliola, dopo).voci), null);
  assert.equal(conAddosso(rombosogliola, dopo), dopo, "e una volta visto non c'è altro da fare");
});
test("un telefono rimasto alla versione di prima torna alla CA scritta a mano e lascia il segno: non vale più", () => {
  const I = { ...aMano(ireena), caContata: true }, N = conAddosso(ireena, I), su = { ...N, ...indossaOggetto(N, N.inv.indexOf("Scudo legno di metallo")).campi };
  assert.ok(!N.indossati); assert.equal(caScritta(su, calcola(ireena, su).voci), I.ca, "resta la via per tornare al numero scritto");
  const R = conAddosso(rombosogliola, { ...aMano(rombosogliola), caContata: true }); assert.deepEqual(R.indossati, ["armatura completa cremesi", "scudo"], "e se il numero torna si riprende a contare");
});
test("un effetto che fissa il numero non lo blocca: la correzione gli si somma", () => {
  const S = di(rombosogliola, { effetti: [eff("for", "fisso", 21)] }), N = conNumero(rombosogliola, S, "for", 23);
  assert.equal(num(rombosogliola, N, "for").valore, 23); assert.equal(N.scores.for, S.scores.for);
});
test("i PF massimi: chi era al pieno resta al pieno, chi era ferito resta ferito", () => {
  const pieno = di(rombosogliola, { maxhp: 40, hp: 40, riduzione: 0, effetti: [] }), ferito = { ...pieno, hp: 12 };
  assert.deepEqual([44, 44], (N => [N.maxhp, N.hp])(conNumero(rombosogliola, pieno, "pf", 44)));
  assert.deepEqual([44, 12], (N => [N.maxhp, N.hp])(conNumero(rombosogliola, ferito, "pf", 44)));
  assert.deepEqual([10, 10], (N => [N.maxhp, N.hp])(conNumero(rombosogliola, ferito, "pf", 10)));
});
test("i limiti: fuori non si va, e un numero che non è un numero non cambia niente", () => {
  const S = di(rombosogliola);
  assert.equal(num(rombosogliola, conNumero(rombosogliola, S, "critico", 1), "critico").valore, 2);
  assert.equal(num(rombosogliola, conNumero(rombosogliola, S, "attacchi", 0), "attacchi").valore, 1);
  assert.equal(num(rombosogliola, conNumero(rombosogliola, S, "for", 99), "for").valore, 30);
  assert.deepEqual(conNumero(rombosogliola, S, "for", NaN), S);
});
test("come si leggono", () => {
  const S = di(rombosogliola);
  assert.match(num(rombosogliola, S, "ini").testo, /^[+−]\d/); assert.match(num(rombosogliola, S, "vel").testo, / m$/);
  assert.equal(num(rombosogliola, { ...S, effetti: [eff("critico", "fisso", 18)] }, "critico").testo, "18–20");
});
