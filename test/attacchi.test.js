/* Gli attacchi scritti e corretti a mano: ogni voce di un'arma si cambia, e quello che si scrive conta nei numeri. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { attacchiOrdinati, calcola, clone, normalizza } from "../js/regole/base.js";
import { conArma, danniScritti, togliArma, valoriArma } from "../js/regole/attacchi.js";
import { cambiaScorta, togliScorta } from "../js/regole/munizioni.js";
import { conResistenze } from "../js/regole/attacco.js";
import { conMano, nascosti } from "../js/regole/aMano.js";
import { datiTurno } from "../js/regole/datiTurno.js";

const { rombosogliola } = PERSONAGGI;
const di = (extra = {}) => normalizza(rombosogliola.def, extra);
const gelo = o => { Object.values(o).forEach(v => v && typeof v === "object" && gelo(v)); return Object.freeze(o); };
const atk = (S, n) => calcola(rombosogliola, S).atk.find(a => a.n === n);

test("un'arma dell'elenco: basta il nome, e il modulo si riempie da solo", () => {
  const v = valoriArma("spada lunga");
  assert.deepEqual([v.nome, v.quanti, v.facce, v.t, v.ab, v.mani, v.ranged, v.comp], ["Spada lunga", 1, 8, "Taglienti", "for", 1, false, true]);
  const s = valoriArma("Spadone"); assert.deepEqual([s.quanti, s.facce, s.mani], [2, 6, 2]);
  const a = valoriArma("Arco lungo"); assert.deepEqual([a.ranged, a.mun, a.ab], [true, "comuni", "des"]);
  assert.equal(valoriArma("Falce di Marta"), null, "una che non c'è si scrive a mano");
  assert.equal(valoriArma().nome, "");
});

test("si aggiunge un attacco: entra tra gli altri con i suoi numeri", () => {
  const S = gelo(di()), N = conArma(S, { ...valoriArma("Spada lunga"), magic: 1 });
  assert.equal(N.weapons.length, S.weapons.length + 1);
  const a = atk(N, "Spada lunga"); assert.equal(a.hit, 5 + 3 + 1); assert.equal(a.mod, 5 + 1);
  assert.equal(new Set(N.weapons.map(w => w.id)).size, N.weapons.length, "ognuna con la sua chiave");
  assert.equal(conArma(S, { ...valoriArma(), nome: "  " }), null, "senza nome non si aggiunge");
});

test("si corregge un attacco: cambia solo quello, e ciò che il modulo non mostra resta", () => {
  const S = gelo(di()), w3 = S.weapons.find(w => w.id === "w3"), v = valoriArma(w3);
  assert.deepEqual([v.adjHit, v.adjDmg, v.note], [-1, -3, "ne porta 2"]);
  assert.deepEqual(conArma(S, v, "w3").weapons.map(w => atk({ ...clone(S), weapons: [w] }, w.n).hit), S.weapons.map(w => atk({ ...clone(S), weapons: [w] }, w.n).hit), "salvare senza cambiare niente non cambia niente");
  const N = conArma({ ...clone(S), weapons: S.weapons.map(w => w.id === "w3" ? { ...w, lancio: true } : w) }, { ...v, nome: "Lancia di Eva", adjHit: 0, adjDmg: 0 }, "w3");
  const w = N.weapons.find(x => x.id === "w3"); assert.equal(w.n, "Lancia di Eva"); assert.equal(w.lancio, true); assert.ok(!("adjHit" in w));
  assert.equal(atk(N, "Lancia di Eva").hit, 8); assert.equal(N.weapons.length, S.weapons.length);
});

test("dadi in più di un altro tipo: si leggono sulla scheda e arrivano nello scontro", () => {
  const N = conArma(di(), { ...valoriArma("Spada lunga"), altroN: 2, altroF: 6, altroT: "Fuoco" });
  const a = atk(N, "Spada lunga"); assert.deepEqual(a.altri, [{ n: 2, f: 6, t: "Fuoco" }]);
  assert.equal(danniScritti(a), "1d8+5"); assert.match(a.d, /\+2d6 fuoco/);
  const d = datiTurno(rombosogliola, N).attacchi.find(x => x.n === "Spada lunga");
  assert.deepEqual(d.parti, [{ n: 1, f: 8, mod: 5, t: "taglienti" }, { n: 2, f: 6, mod: 0, t: "fuoco" }]);
  assert.equal(attacchiOrdinati(calcola(rombosogliola, N))[0].n, "Spada lunga", "contano anche nell'ordine, dal più forte");
  assert.ok(!("altri" in conArma(N, { ...valoriArma(a), altroN: 0 }, a.id).weapons.at(-1)), "a zero spariscono");
});

test("una caratteristica qualunque, o nessuna; competenza e mani si scelgono", () => {
  const con = v => atk(conArma(di(), { ...valoriArma("Spada lunga"), ...v }), "Spada lunga");
  assert.equal(con({ ab: "car" }).hit, 2 + 3); assert.equal(con({ ab: "" }).hit, 3); assert.equal(con({ ab: "" }).mod, 0);
  assert.equal(con({ comp: false }).hit, 5);
  const S = di({ styles: ["Duellare"] }), mod = mani => atk(conArma(S, { ...valoriArma("Spada lunga"), mani }), "Spada lunga").mod;
  assert.equal(mod(1), 5 + 2); assert.equal(mod(2), 5); assert.equal(mod("coppia"), 5);
});

test("munizioni: comuni, speciali già in tasca, o nuove scritte insieme all'arma", () => {
  const S = gelo(di({ munizioni: [{ id: "argento", nome: "Frecce d'argento", n: 4 }] })), arco = valoriArma("Arco lungo");
  assert.equal(conArma(S, arco).weapons.at(-1).ammo, true);
  const w = conArma(S, { ...arco, mun: "argento" }).weapons.at(-1); assert.equal(w.mun, "argento"); assert.ok(!w.ammo);
  assert.equal(valoriArma(w).mun, "argento");
  const N = conArma(S, { ...arco, mun: "+", munNome: "Frecce di Lia", munN: 6 });
  assert.deepEqual(N.munizioni.at(-1), { id: "frecce-di-lia", nome: "Frecce di Lia", n: 6 }); assert.equal(N.weapons.at(-1).mun, "frecce-di-lia");
  const senza = conArma(S, { ...arco, mun: "" }).weapons.at(-1); assert.ok(!senza.ammo && !senza.mun && senza.ranged);
});

test("una scorta di munizioni si rinomina, si conta e si toglie: chi la usava torna a quelle comuni", () => {
  const S = gelo(di({ munizioni: [{ id: "argento", nome: "Frecce d'argento", n: 4 }], weapons: [{ id: "w1", n: "Arco", t: "Perforanti", note: "", ab: "des", dice: [1, 8], magic: 0, ranged: true, mun: "argento" }] }));
  assert.deepEqual(cambiaScorta(S, "argento", { nome: " Quadrelli ", n: 9 }).munizioni, [{ id: "argento", nome: "Quadrelli", n: 9 }]);
  assert.deepEqual(cambiaScorta(S, "argento", { nome: " " }).munizioni[0].nome, "Frecce d'argento", "senza nome resta quello di prima");
  assert.equal(cambiaScorta(S, "comuni", { n: 12 }).ammo, 12);
  const N = togliScorta(S, "argento"); assert.deepEqual(N.munizioni, []); assert.equal(N.weapons[0].ammo, true); assert.ok(!("mun" in N.weapons[0]));
});

test("un attacco si toglie; quello che dà la sottoclasse si nasconde e si può rimettere", () => {
  const S = gelo(di()); assert.deepEqual(togliArma(S, "w1").weapons.map(w => w.id), ["w2", "w3", "w4"]);
  const P = componi({ id: "x", name: "X", classe: "ladro", sottoclasse: "lama-spirituale", stemma: "P", tags: [], kv: [], skills: [], def: { level: 3, maxhp: 20, hp: 20, ca: 13, speed: "9 m",
    scores: { for: 10, des: 16, cos: 12, int: 12, sag: 12, car: 12 }, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [] } }, CLASSI, () => ({ tasha: true }));
  const sue = calcola(P, P.def).atk; assert.ok(sue.length, "la sottoclasse dà una lama");
  const N = conMano(P.def, "atk", sue[0].n, { via: true });
  assert.equal(calcola(P, N).atk.length, sue.length - 1);
  assert.deepEqual(nascosti(P, N).filter(x => x.tipo === "atk"), [{ tipo: "atk", chiave: sue[0].n, nome: sue[0].n }]);
});

test("una resistenza vale comunque sia scritto il danno: tagliente, taglienti, radioso, radianti", () => {
  assert.deepEqual(conResistenze({ taglienti: 9, necrotici: 7, radianti: 5, fuoco: 4 }, ["Tagliente", "Necrotico", "Radioso"]), { tot: 4 + 3 + 2 + 4, dimezzati: ["taglienti", "necrotici", "radianti"] });
  assert.deepEqual(conResistenze({ forza: 8, contundenti: 8 }, ["Forza", "Contundente"]).tot, 8);
});
