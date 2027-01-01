/* L'inventario come si legge: node --test test/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcola, clone } from "../js/regole/base.js";
import { conPosti, conSintonia, inventario } from "../js/regole/inventario.js";
import { maxSintonia } from "../js/regole/zaino.js";
import { conPronta } from "../js/regole/attacchi.js";
import { mettiIn, nuovaSezione, rinominaSezione } from "../js/regole/sezioni.js";
import { PERSONAGGI } from "../js/personaggi/index.js";

const { rombosogliola: C, petrus } = PERSONAGGI;
const S0 = (x = {}) => ({ ...clone(C.def), inv: ["Cotta di maglia", "Scudo", "Lancia", "Torce ×10", "Anello di protezione", "Lettera di zia Rosa"], attuned: [], indossati: ["cotta di maglia"], weapons: [{ id: "w1", n: "Lancia", t: "Perforanti", note: "", ab: "for", dice: [1, 6], magic: 0 }], ...x });
const apri = (S, x) => inventario(C, S, calcola(C, S), x), sezione = (S, id, x) => apri(S, x).sezioni.find(s => s.id === id), riga = (S, nome, x) => apri(S, x).sezioni.flatMap(s => s.righe).find(r => r.nome === nome);

test("un'armatura dice che cosa dà, e il suo interruttore se è addosso", () => {
  const S = S0(), a = riga(S, "Cotta di maglia"), b = riga(S, "Scudo");
  assert.deepEqual([a.comando, a.acceso, a.detto, a.figura], ["addosso", true, "CA 16", "corazza"]);
  assert.deepEqual([b.comando, b.acceso, b.detto, b.figura], ["addosso", false, "+2 alla CA", "scudo"]);
});
test("un'arma dice i suoi numeri, pronta o no, e l'interruttore la mette tra gli attacchi", () => {
  const S = S0(), a = riga(S, "Lancia"), atk = calcola(C, S).atk[0];
  assert.deepEqual([a.comando, a.acceso, a.figura], ["pronta", true, "lancia"]); assert.match(a.detto, new RegExp(`^\\+${atk.hit}, 1d6\\+\\d+ perforanti$`));
  const b = riga(conPronta(S, "Lancia", false), "Lancia"); assert.deepEqual([b.acceso, b.detto], [false, a.detto]);
});
test("tutto il resto si legge e basta: niente interruttore, e niente da dire se il nome basta", () => {
  const t = riga(S0(), "Torce"); assert.deepEqual([t.comando, t.detto, t.n, t.figura], ["", "", 10, "fiamma"]);
  assert.equal(riga(S0(), "Lettera di zia Rosa").detto, "da descrivere");
  assert.equal(riga(S0(), "Lettera di zia Rosa", { tenuto: r => /Rosa/.test(r.nome) }).detto, "il gruppo non sa che cos'è");
});
test("che cosa vuol dire l'interruttore si scrive una volta sola, accanto al titolo della sezione", () => {
  assert.deepEqual(apri(S0()).sezioni.map(s => [s.id, s.parola]), [["armatura", "addosso"], ["armi", "pronta"], ["zaino", ""], ["altro", ""]]);
  assert.equal(sezione(S0({ inv: ["Stivali elfici"] }), "zaino").parola, "addosso", "degli stivali contano solo ai piedi");
  /* uno scudo messo tra le armi: due interruttori che vogliono dire due cose, e lo dice ogni riga */
  const S = mettiIn(S0({ indossati: ["cotta di maglia", "scudo"] }), "Scudo", "armi"), armi = sezione(S, "armi"); assert.equal(armi.parola, "");
  assert.deepEqual(armi.righe.map(r => r.detto.split(", ").at(-1)), ["addosso", "pronta"]);
});
test("una sezione di partenza senza niente dentro non si vede; quelle fatte o chiamate da chi gioca sì, anche vuote", () => {
  const nomi = S => apri(S).sezioni.map(s => s.nome), S = S0({ inv: ["Torce ×10"], weapons: [], indossati: [] });
  assert.deepEqual(nomi(S), ["Nello zaino"]); assert.deepEqual(nomi({ ...S, inv: [] }), []);
  assert.deepEqual(nomi(nuovaSezione(S, "Sul cavallo")), ["Nello zaino", "Sul cavallo"]);
  assert.deepEqual(nomi(rinominaSezione(S, "altro", "Ricordi")), ["Nello zaino", "Ricordi"]);
});
test("quello che chiede la sintonia lo dice finché non ce l'ha, poi dice che è in sintonia", () => {
  const S = S0(); assert.match(riga(S, "Anello di protezione").detto, /richiede sintonia$/);
  const N = { ...S, attuned: ["Anello di protezione"] }; assert.match(riga(N, "Anello di protezione").detto, /in sintonia$/); assert.doesNotMatch(riga(N, "Anello di protezione").detto, /richiede/);
});
test("i posti della sintonia: chi c'è, e quanti sono liberi", () => {
  const s = apri(S0()).sintonia; assert.deepEqual([s.n, s.max, s.troppe, s.detto], [0, 3, false, "tre posti liberi"]); assert.deepEqual(s.posti, [null, null, null]);
  const u = apri(S0({ attuned: ["Anello di protezione"] })).sintonia; assert.deepEqual([u.n, u.detto], [1, "Anello di protezione"]); assert.deepEqual(u.posti, [{ nome: "Anello di protezione", figura: "anello" }, null, null]);
});
test("se le cose in sintonia sono più dei posti si vedono tutte, e lo si dice", () => {
  const S = S0({ inv: ["Anello di protezione", "Mantello di protezione"], attuned: ["Anello di protezione", "Mantello di protezione"], mano: { sintonia: { max: 1 } } }), s = apri(S).sintonia;
  assert.equal(s.troppe, true); assert.equal(s.posti.length, 2); assert.equal(s.detto, "una di troppo: il posto è uno");
  assert.equal(apri({ ...S, inv: [...S.inv, "Amuleto della salute"], attuned: [...S.attuned, "Amuleto della salute"], mano: { sintonia: { max: 1 } } }).sintonia.detto, "due di troppo: il posto è uno");
  assert.equal(apri(S0({ mano: { sintonia: { max: 1 } } })).sintonia.detto, "un posto libero"); assert.equal(apri(S0({ mano: { sintonia: { max: 0 } } })).sintonia.detto, "nessun posto");
});
test("le cose che si possono mettere in sintonia, con chi può farlo", () => {
  const S = S0({ inv: ["Torce", "Anello di protezione", "Cotta di maglia", "Bacchetta delle palle di fuoco"], attuned: ["Anello di protezione"] }), l = conSintonia(S);
  assert.deepEqual(l.map(r => [r.i, r.nome, r.sintonia]), [[1, "Anello di protezione", true], [3, "Bacchetta delle palle di fuoco", false]]);
  assert.deepEqual(l.map(r => r.detto), ["raro", "raro, solo chi lancia incantesimi"]);
  assert.deepEqual(conSintonia(S0({ inv: ["Torce"] })), []);
});
test("un'arma scritta solo tra gli attacchi apre il suo attacco; due uguali sono una riga sola", () => {
  const S = clone(petrus.def), X = calcola(petrus, S), armi = inventario(petrus, S, X).sezioni.find(s => s.id === "armi");
  assert.deepEqual(armi.righe.filter(r => r.comando).map(r => [r.nome, r.n, /^(ogg|atk):/.test(r.apri)]), [["Arco lungo", 1, true], ["Spada corta", 2, true], ["Pugnale +1", 1, true]]);
  assert.ok(armi.righe.filter(r => !r.comando).every(r => r.figura === "freccia"));
  const R = clone(C.def), w = inventario(C, R, calcola(C, R)).sezioni.find(s => s.id === "armi").righe; assert.deepEqual(w.map(r => r.apri.slice(0, 4)), ["ogg:", "atk:", "atk:", "atk:"]);
});
test("se la CA è ancora quella scritta a mano lo si sa; accesa la prima armatura, il conto passa all'app", () => {
  assert.equal(apri(S0({ indossati: undefined, ca: 17 })).caAMano, 17); assert.equal(apri(S0({ indossati: null, ca: 17 })).caAMano, 17);
  assert.equal(apri(S0({ ca: 17 })).caAMano, null);
});
test("i posti della sintonia si correggono a mano, e rimessi com'erano la correzione sparisce", () => {
  const S = S0(), N = conPosti(S, C, 4); assert.equal(maxSintonia(N, C), 4); assert.equal(maxSintonia(S, C), 3, "la scheda di partenza non si tocca");
  assert.equal(maxSintonia(conPosti(N, C, 3), C), 3); assert.equal(((conPosti(N, C, 3).mano || {}).sintonia || {}).max, undefined);
  assert.equal(maxSintonia(conPosti(S, C, -1), C), 0, "mai meno di zero");
});
