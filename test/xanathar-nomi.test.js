/* I nomi del manuale italiano di Xanathar: le schede salvate con i nomi di prima li prendono da sole; le suppliche del warlock. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizza, calcola } from "../js/regole/base.js";
import { NOMI_NUOVI } from "../js/regole/nomiVecchi.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import { componi } from "../js/classi/componi.js";
import { CLASSI } from "../js/classi/index.js";

const P = { id: "prova", name: "Prova", classe: "warlock", stemma: "P", tags: [], kv: [], skills: [],
  def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: { for: 10, des: 14, cos: 14, int: 10, sag: 10, car: 16 },
    styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } };
const con = (L, prese = [], dono) => {
  const C = componi(P, CLASSI, () => ({ tasha: true })), S = normalizza(P.def, { level: L, sottoclassi: { warlock: "immondo" },
    scelte: [...(dono ? [{ livello: 3, classe: "warlock", id: "dono-patto", valore: dono }] : []), ...(prese.length ? [{ livello: 2, classe: "warlock", id: "suppliche", valore: prese }] : [])] });
  return { C, S, X: calcola(C, S) };
};
const proposte = (l, dono) => { const { C, S } = con(l - 1, [], dono); return C.passo(S, "warlock").scelte.find(c => c.id === "suppliche").opzioni; };

test("ogni nome di prima porta a un incantesimo che c'è, e nessuno dei vecchi è rimasto nell'elenco", () => {
  const nomi = new Set(ELENCO.map(i => i.n));
  assert.ok(Object.keys(NOMI_NUOVI).length >= 37);
  for (const [prima, ora] of Object.entries(NOMI_NUOVI)) { assert.ok(nomi.has(ora), ora); assert.ok(!nomi.has(prima), prima); }
});

test("una scheda salvata con i nomi di prima li cambia da sola: elenchi, concentrazione, scelte e versioni proprie", () => {
  const S = normalizza(P.def, { conosciuti: ["Colpo di zefiro", "Scudo"], preparati_paladino: ["Punizione ardente"], trucchetti_mago: ["Presa della terra"], conc: "Colpo di zefiro",
    scelte: [{ livello: 11, id: "arcanum-6", valore: "Investitura del fuoco" }, { livello: 3, id: "trucchetti-tomo", valore: ["Modellare l'acqua", "Guida"] }],
    incantesimiMiei: [{ n: "Snervare", liv: 5, t: "a modo mio" }], notes: "Colpo di zefiro è forte" });
  assert.deepEqual(S.conosciuti, ["Colpo dello zefiro", "Scudo"]); assert.deepEqual(S.preparati_paladino, ["Punizione incandescente"]);
  assert.deepEqual(S.trucchetti_mago, ["Stretta della terra di Maximilian"]); assert.equal(S.conc, "Colpo dello zefiro");
  assert.deepEqual(S.scelte.map(s => s.valore), ["Investitura della fiamma", ["Modellare acqua", "Guida"]]);
  assert.equal(S.incantesimiMiei[0].n, "Debilitazione"); assert.equal(S.incantesimiMiei[0].t, "a modo mio");
  assert.equal(S.notes, "Colpo di zefiro è forte", "quello che uno ha scritto non si tocca");
});

test("dopo il cambio di nome lo stesso incantesimo non compare due volte", () =>
  assert.deepEqual(normalizza(P.def, { conosciuti: ["Colpo di zefiro", "Colpo dello zefiro"] }).conosciuti, ["Colpo dello zefiro"]));

test("le quattordici suppliche della Guida di Xanathar arrivano al livello giusto e con il dono giusto", () => {
  const LIVELLI = { "aspetto-luna": [5, "tomo"], "dono-imperituri": [5, "catena"], "arma-migliorata": [5, "lama"], "dono-profondita": [5], "fuga-ingannatore": [7], "lancia-letargia": [2], "mantello-mosche": [5],
    "punizione-occulta": [5, "lama"], "sguardo-fantasma": [7], "sortilegio-pazzia": [5], "sortilegio-implacabile": [7], "stretta-hadar": [2], "sudario-ombre": [15], "tomba-levistus": [5] };
  assert.equal(Object.keys(LIVELLI).length, 14);
  for (const [id, [liv, dono]] of Object.entries(LIVELLI)) {
    assert.ok(proposte(liv, dono).some(o => o.id === id), `${id} al ${liv}°`);
    if (dono) assert.ok(!proposte(liv, dono === "lama" ? "tomo" : "lama").some(o => o.id === id), `${id} solo con il suo dono`);
    const prima = { 5: 2, 7: 5, 15: 12 }[liv];
    if (prima && !dono) assert.ok(!proposte(prima).some(o => o.id === id), `${id} non prima`);
  }
});

test("le suppliche con usi contati hanno la losanga, con il riposo del manuale", () => {
  const prese = ["dono-profondita", "fuga-ingannatore", "mantello-mosche", "sguardo-fantasma", "tomba-levistus"], { C, S, X } = con(9, prese);
  const r = Object.fromEntries(C.risorse(9, X, S).map(x => [x.k, x]));
  assert.deepEqual(["donoProfondita", "fugaIngannatore", "mantelloMosche", "sguardoFantasma", "tombaLevistus"].map(k => [r[k].max, r[k].riposo]), [[1, "lungo"], [1, "lungo"], [1, "breve"], [1, "breve"], [1, "breve"]]);
  assert.match(r.tombaLevistus.testo, /riposo breve/); assert.match(r.donoProfondita.testo, /riposo lungo/);
  const testo = n => CLASSI.warlock.privilegi(9, X, S, {}).find(f => f[0] === `Supplica: ${n}`)[1];
  assert.match(testo("Tomba di Levistus"), /90 PF temporanei/); assert.match(testo("Mantello di mosche"), /3 danni da veleno/);
});

test("chierico della Tomba, Custode delle anime: 18 metri, come nel manuale", () => {
  const C = componi({ ...P, classe: "chierico" }, CLASSI, () => ({})), S = normalizza(P.def, { level: 17, sottoclassi: { chierico: "tomba" } }), X = calcola(C, S);
  const t = CLASSI.chierico.sottoclassi.tomba.privilegi(17, X, S, {}).find(f => f[0] === "Custode delle anime")[1];
  assert.equal((t.match(/18 m/g) || []).length, 2); assert.doesNotMatch(t, /\b9 m/);
});
