/* A che cosa appartiene un privilegio: i gruppi della pagina «Privilegi», «Altro» solo quando serve, ciò che nel manuale c'è già. */
import test from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, clone } from "../js/regole/base.js";
import { danniDi } from "../js/regole/base.js";
import { cambiaPrivilegio, nascosti } from "../js/regole/aMano.js";
import { riconosci, conManuale, aggiungiPrivilegio, postiPrivilegi } from "../js/regole/privilegi.js";

const { rombosogliola, petrus } = PERSONAGGI;
const di = (P, x = {}) => ({ ...clone(P.def), ...x }), X = (P, S) => { P.vediStato(S); return calcola(P, S); };
const gruppi = (P, S) => P.gruppiPrivilegi(null, X(P, S), S), titoli = (P, S) => gruppi(P, S).map(g => g.titolo);
const nel = (P, S, id) => (gruppi(P, S).find(g => g.id === id) || { voci: [] }).voci.map(v => v[0]);
const voce = (P, S, n) => gruppi(P, S).flatMap(g => g.voci).find(v => v[0] === n);
const crea = (classe, level, x = {}, sottoclasse) => componi({ id: "p", name: "P", classe, sottoclasse, tags: [], skills: [], kv: [], privilegi: [],
  def: { ...clone(rombosogliola.def), level, livelli: undefined, styles: [], asi: [], scelte: [], privilegi: [], ...x } }, CLASSI, () => ({ tasha: true }));

test("un privilegio scritto a mano sta nel gruppo a cui appartiene", () => {
  const S = di(rombosogliola, { privilegi: [["Dono", "x", "razza"], ["Colpo", "x", "guerriero"], ["Segno", "x", "guerriero.campione"], ["Patto", "x", "t:Doni oscuri"], ["Cosa", "x", "altro"]] });
  assert.ok(nel(rombosogliola, S, "razza").includes("Dono")); assert.ok(nel(rombosogliola, S, "guerriero").includes("Colpo"));
  assert.ok(nel(rombosogliola, S, "guerriero.campione").includes("Segno"));
  assert.deepEqual(nel(rombosogliola, S, "t:Doni oscuri"), ["Patto"]); assert.deepEqual(titoli(rombosogliola, S).slice(-2), ["Doni oscuri", "Altro"]);
});

test("«Altro» c'è solo se c'è qualcosa dentro, ed è l'ultimo", () => {
  assert.ok(!titoli(rombosogliola, di(rombosogliola)).includes("Altro"));
  const S = di(rombosogliola, { privilegi: [["Mah", "x"]] });
  assert.equal(titoli(rombosogliola, S).at(-1), "Altro", "uno scritto prima, di cui non si sa niente");
  assert.ok(!titoli(rombosogliola, cambiaPrivilegio(S, voce(rombosogliola, S, "Mah")[2], null)).includes("Altro"));
});

test("una classe che non si ha più: la voce non si perde", () => {
  const S = di(rombosogliola, { privilegi: [["A", "x", "mago"], ["B", "x", "guerriero.maestro"]] });
  assert.deepEqual(nel(rombosogliola, S, "altro"), ["A"]); assert.ok(nel(rombosogliola, S, "guerriero").includes("B"));
});

test("razza e background sono due gruppi", () => {
  assert.deepEqual(nel(rombosogliola, di(rombosogliola), "background"), ["Posizione privilegiata"]);
  assert.ok(nel(petrus, di(petrus), "razza").includes("Scurovisione")); assert.ok(!titoli(petrus, di(petrus)).includes("Background"));
});

test("il Duellare scritto a mano, senza dire dove, va da solo tra gli stili, ma nei numeri entra solo quando lo si dice", () => {
  const S = di(rombosogliola, { styles: ["Difesa"], privilegi: [["Duellare", "Le parole del master"]] });
  assert.deepEqual(nel(rombosogliola, S, "stile"), ["Difesa", "Duellare"]); assert.ok(titoli(rombosogliola, S).includes("Stili di combattimento"));
  const r = riconosci(rombosogliola, S, "duellare "); assert.equal(r.gruppo, "stile"); assert.ok(r.conta);
  const N = conManuale(rombosogliola, S, r, "Le parole del master", voce(rombosogliola, S, "Duellare")[2]);
  assert.deepEqual([N.styles, N.privilegi], [["Difesa", "Duellare"], []]);
  assert.equal(voce(rombosogliola, N, "Duellare")[1], "Le parole del master");
  const danni = S => X(rombosogliola, S).atk.map(a => JSON.stringify(danniDi(a)));
  assert.notDeepEqual(danni(N), danni(S)); assert.deepEqual(nel(rombosogliola, N, "stile"), ["Difesa", "Duellare"]);
  assert.equal(riconosci(rombosogliola, N, "Duellare").gia, true, "ce l'ha già: non si raddoppia");
});

test("aggiungendolo adesso conta subito; se lo si mette altrove resta com'è scritto", () => {
  const S = di(rombosogliola, { styles: ["Difesa"], privilegi: [] });
  const N = aggiungiPrivilegio(rombosogliola, S, { n: "Duellare", t: "", dove: "stile" }); assert.deepEqual([N.styles, N.privilegi], [["Difesa", "Duellare"], []]);
  const A = aggiungiPrivilegio(rombosogliola, S, { n: "Duellare", t: "mio", dove: "altro" }); assert.deepEqual([A.styles, A.privilegi], [["Difesa"], [["Duellare", "mio", "altro"]]]);
  const U = aggiungiPrivilegio(rombosogliola, S, { n: "Dono", t: "x", dove: "t:Doni", max: 2, riposo: "breve" }); assert.equal(U.risorseMie[0].max, 2); assert.deepEqual(U.privilegi, [["Dono", "x", "t:Doni"]]);
  assert.equal(aggiungiPrivilegio(rombosogliola, S, { n: " ", dove: "altro" }), null);
});

test("un talento che non chiede niente conta subito; uno che chiede una scelta aspetta", () => {
  const S = di(rombosogliola, { privilegi: [], asi: [] });
  const A = aggiungiPrivilegio(rombosogliola, S, { n: "Allerta", t: "", dove: "talento" }); assert.equal(A.asi.at(-1).feat, "allerta"); assert.equal(X(rombosogliola, A).ini, X(rombosogliola, S).ini + 5);
  const R = aggiungiPrivilegio(rombosogliola, S, { n: "Resiliente", t: "", dove: "talento" }); assert.deepEqual([R.asi, R.privilegi], [[], [["Resiliente", "", "talento"]]]);
  assert.equal(riconosci(rombosogliola, S, "Resiliente").pronto, false);
});

test("un'opzione della propria classe si riconosce e sta sotto la classe", () => {
  const C = crea("ranger", 5, {}, "cacciatore"), r = riconosci(C, C.def, "Uccisore di colossi"); assert.equal(r.gruppo, "ranger");
  const N = aggiungiPrivilegio(C, C.def, { n: "Uccisore di colossi", t: "", dove: "ranger" }); assert.equal(N.scelte.at(-1).valore, "colosso"); assert.ok(N.scelte.at(-1).mano);
  assert.equal(gruppi(C, N).flatMap(g => g.voci).filter(v => v[0] === "Uccisore di colossi").length, 1);
});

test("una voce si sposta, anche una della classe, e torna dov'era", () => {
  const S = di(rombosogliola, { privilegi: [["Dono", "x", "altro"]] }), v = voce(rombosogliola, S, "Dono");
  assert.deepEqual(cambiaPrivilegio(S, v[2], { n: "Dono", t: "x", dove: "razza" }).privilegi, [["Dono", "x", "razza"]]);
  assert.deepEqual(cambiaPrivilegio(S, v[2], { n: "Dono", t: "y" }).privilegi, [["Dono", "y", "altro"]], "senza dirlo resta dov'è");
  const p = voce(rombosogliola, S, "Posizione privilegiata"), N = cambiaPrivilegio(S, p[2], { n: p[0], t: p[1], dove: "altro" });
  assert.ok(nel(rombosogliola, N, "altro").includes("Posizione privilegiata")); const q = voce(rombosogliola, N, "Posizione privilegiata"); assert.ok(q[2].cambiata);
  assert.deepEqual(cambiaPrivilegio(N, q[2], { n: q[2].n0, t: q[2].t0, dove: q[2].d0 }).mano, {});
  assert.equal(nascosti(rombosogliola, cambiaPrivilegio(N, q[2], null)).length, 1);
});

test("dove si può mettere: le proprie classi, le cose del personaggio, i titoli già scritti, Altro", () => {
  const id = postiPrivilegi(petrus, di(petrus, { privilegi: [["A", "", "t:Doni oscuri"]] })).flatMap(g => g[1]).map(o => o[0]);
  assert.deepEqual(id, ["ranger.cacciatore", "ranger", "druido", "stile", "talento", "razza", "background", "t:Doni oscuri", "titolo", "altro"]);
});

test("ciò che un paladino, un bardo, un ranger e uno stregone hanno per manuale si legge tra i privilegi", () => {
  const ha = (c, l, sub) => { const C = crea(c, l, {}, sub); return gruppi(C, C.def).flatMap(g => g.voci).map(v => v[0]); };
  const P = ha("paladino", 11); for (const n of ["Percezione del divino", "Imposizione delle mani", "Incantesimi da paladino", "Punizione divina", "Punizione divina migliorata"]) assert.ok(P.includes(n), n);
  assert.ok(!ha("paladino", 1).includes("Punizione divina"));
  assert.ok(ha("bardo", 1).includes("Incantesimi da bardo")); assert.ok(ha("bardo", 3, "sapienza").includes("Competenze bonus"));
  assert.ok(ha("ranger", 2).includes("Incantesimi da ranger")); assert.ok(!ha("ranger", 1).includes("Incantesimi da ranger")); assert.ok(ha("stregone", 1).includes("Incantesimi da stregone"));
});
