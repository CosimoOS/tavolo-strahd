/* L'artefice (Calderone di Tasha) con le sue quattro specializzazioni, e le due sottoclassi della Guida del Dungeon Master:
   il Dominio della Morte e il Paladino spergiuro. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { maxSintonia, riprendi } from "../js/regole/zaino.js";
import { competenzeInPiu, requisitiClasse } from "../js/regole/multiclasse.js";
import { origineGruppo } from "../js/regole/origine.js";
import { valoriChi, conChi } from "../js/regole/chi.js";
import { definizione } from "../js/regole/oggetti.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import { mancanti } from "../js/regole/percorso.js";

const SCORES = { for: 10, des: 14, cos: 14, int: 18, sag: 12, car: 16 };
const P = classe => ({ id: "prova", name: "Prova", classe, stemma: "P", tags: [], kv: [], skills: [],
  def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: SCORES, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } });
const pg = (classe, L, sotto, extra = {}) => {
  const C = componi(P(classe), CLASSI, () => ({ tasha: true })), S = normalizza(P(classe).def, { level: L, ...(sotto ? { sottoclassi: { [classe]: sotto } } : {}), ...extra });
  const X = calcola(C, S), ris = () => C.risorse(L, X, S);
  return { C, S, X, magia: C.magie(L, X, S)[0], risorsa: k => ris().find(r => r.k === k), slot: ris().filter(r => /^slot\d$/.test(r.k)).map(r => r.max),
    testo: n => (C.feats(L, X, S).find(f => f[0] === n) || [])[1], pronti: (C.magie(L, X, S)[0] || { fissi: [] }).fissi.map(i => i.n), atk: n => X.atk.find(a => a.n === n) };
};
const fatta = (livello, id, valore) => ({ livello, classe: "artefice", id, valore, al: livello });

test("artefice: i numeri della tabella", () => {
  const SLOT = { 1: [2], 2: [2], 3: [3], 5: [4, 2], 9: [4, 3, 2], 13: [4, 3, 3, 1], 17: [4, 3, 3, 3, 1], 20: [4, 3, 3, 3, 2] };
  for (const [L, v] of Object.entries(SLOT)) assert.deepEqual(pg("artefice", +L).slot, v, `slot ${L}`);
  assert.deepEqual([1, 9, 10, 13, 14, 20].map(L => pg("artefice", L).magia.trucchetti.limite), [2, 2, 3, 3, 4, 4]);
  assert.deepEqual([1, 2, 5, 20].map(L => pg("artefice", L).magia.limite), [4, 5, 6, 14], "Intelligenza più metà livello, per difetto");
  assert.deepEqual([1, 4, 5, 9, 13, 17].map(L => pg("artefice", L).magia.max), [1, 1, 2, 3, 4, 5]);
  const v = pg("artefice", 1); assert.deepEqual([v.magia.cd, v.magia.colpire, v.magia.preparati, v.C.saves], [14, 6, true, ["cos", "int"]]);
  assert.equal(pg("artefice", 7).risorsa("lampo").max, 4); assert.equal(pg("artefice", 6).risorsa("lampo"), undefined);
  assert.equal(pg("artefice", 11).risorsa("custodito").max, 8);
});

test("artefice in multiclasse: metà dei livelli, ma per eccesso", () => {
  const due = livelli => pg("artefice", Object.values(livelli).reduce((a, b) => a + b, 0), null, { livelli }).slot;
  assert.deepEqual(due({ artefice: 1, mago: 1 }), [3], "1/2 per eccesso fa 1, più 1");
  assert.deepEqual(due({ artefice: 3, mago: 2 }), [4, 3], "2 più 2");
  assert.deepEqual(due({ artefice: 3, paladino: 3 }), [4, 2], "2 più 1");
  assert.equal(requisitiClasse("artefice"), "Intelligenza 13");
  assert.deepEqual(competenzeInPiu(["mago"], "artefice"), ["armature leggere", "armature medie", "scudi", "arnesi da scasso", "strumenti da inventore"]);
});

test("infusioni: quattro al 2° livello, poi due alla volta; ognuna mai due volte, e solo se si ha il livello", () => {
  const { C, S } = pg("artefice", 1), id = c => c.id === "infusioni", passo = (L, scelte = []) => { const v = pg("artefice", L, "alchimista", { scelte }); return v.C.passo(v.S, "artefice").scelte.find(id); };
  assert.equal(C.passo(S, "artefice").scelte.find(id).quante, 4);
  assert.deepEqual([5, 9, 13, 17].map(L => passo(L).quante), [2, 2, 2, 2]); assert.equal(passo(3), undefined);
  const nomi = c => c.opzioni.map(o => o.nome);
  assert.ok(nomi(passo(1)).includes("Arma migliorata") && !nomi(passo(1)).includes("Arma splendente"));
  assert.ok(nomi(passo(1)).includes("Replicare: Borsa conservante") && nomi(passo(5)).includes("Arma splendente"));
  assert.ok(!nomi(passo(5, [fatta(2, "infusioni", ["arma-migliorata", "difesa-migliorata", "mente-acuta", "servo-omuncolo"])])).includes("Arma migliorata"));
  const v = pg("artefice", 10, null, { scelte: [fatta(2, "infusioni", ["arma-migliorata", "difesa-migliorata", "mente-acuta", "servo-omuncolo"])] });
  assert.match(v.testo("Infusione: Arma migliorata"), /\+2/); assert.match(v.testo("Infondere negli oggetti"), /4 oggetti/);
  assert.match(v.testo("Infusione: Servo omuncolo"), /15 PF/);
  assert.ok(mancanti(pg("artefice", 2).C.percorso(pg("artefice", 2).S)).some(r => r.def.id === "infusioni"));
});

test("ogni oggetto da replicare è tra quelli che l'app conosce", () => {
  const tutti = [2, 6, 10, 14].flatMap(l => { const v = pg("artefice", l - 1, "alchimista"); return v.C.passo(v.S, "artefice").scelte.find(c => c.id === "infusioni").opzioni; });
  const repliche = [...new Set(tutti.map(o => o.nome).filter(n => n.startsWith("Replicare: ") && !/comune/.test(n)).map(n => n.slice(11)))];
  assert.ok(repliche.length >= 45, `sono ${repliche.length}`);
  repliche.forEach(n => { const d = definizione({}, n); assert.ok(d && d.raro, n); });
});

test("oggetti in sintonia: quattro dal 10° livello, cinque dal 14°, sei dal 18°; a mano vince", () => {
  const m = (L, extra) => { const v = pg("artefice", L, null, extra); return maxSintonia(v.S, v.C); };
  assert.deepEqual([1, 9, 10, 14, 18].map(L => m(L)), [3, 3, 4, 5, 6]);
  assert.equal(m(18, { mano: { sintonia: { max: 2 } } }), 2); assert.equal(maxSintonia({}), 3);
  const v = pg("artefice", 10, null, { attuned: ["a", "b", "c"], daParte: [{ id: "p1", t: "Anello di protezione", posto: 0, sintonia: true, indossato: false, armi: [] }] });
  assert.equal(riprendi(v.S, "p1", v.C).sintonia, true); assert.equal(riprendi(v.S, "p1").sintonia, false);
  /* «Modifica scheda» senza toccarla non la scrive a mano; riportarla al numero della classe toglie la correzione */
  const q = valoriChi(v.C, v.S); assert.equal(q.sintonia, 4);
  assert.equal(((conChi(v.C, v.S, q).mano || {}).sintonia || {}).max, undefined);
});

test("Anima dell'artificio: +1 ai tiri salvezza per ogni oggetto in sintonia", () => {
  const senza = pg("artefice", 20).X.saves.sag, v = pg("artefice", 20, null, { attuned: ["a", "b"] });
  assert.equal(v.X.saves.sag, senza + 2); assert.ok(v.X.da["ts:sag"].some(([n, x]) => n === "Anima dell'artificio" && x === 2));
  assert.ok(pg("paladino", 6, "devozione").X.da["ts:sag"].some(([n]) => n === "Aura di protezione"));
});

test("Alchimista: elisir, reagenti, resistenze", () => {
  assert.deepEqual([3, 6, 15].map(L => pg("artefice", L, "alchimista").risorsa("elisir").max), [1, 2, 3]);
  assert.deepEqual(pg("artefice", 5, "alchimista").pronti, ["Parola guaritrice", "Raggio di infermità", "Freccia acida", "Sfera infuocata"]);
  const v = pg("artefice", 15, "alchimista"); assert.deepEqual(v.X.res.slice().sort(), ["Acido", "Veleno"]);
  assert.equal(pg("artefice", 9, "alchimista").risorsa("reagenti").max, 4);
});

test("Armaiolo: armature pesanti, due attacchi, le armi dell'armatura con l'Intelligenza", () => {
  const v = pg("artefice", 5, "armaiolo"); assert.ok(v.C.armature.includes("pesante")); assert.equal(v.C.attacks(5), 2); assert.equal(v.C.attacks(4), 1);
  assert.deepEqual([v.atk("Guanti del tuono").hit, v.atk("Guanti del tuono").mod], [7, 4]); assert.deepEqual(v.atk("Lanciatore di fulmini").dice, [1, 6]);
  const con = m => pg("artefice", 5, "armaiolo", { scelte: [fatta(3, "modello-armatura", m)] });
  assert.equal(con("infiltrato").X.vel, "10,5 m"); assert.equal(con("guardiano").X.vel, "9 m");
  assert.equal(con("infiltrato").atk("Guanti del tuono"), undefined); assert.equal(con("guardiano").risorsa("campoDifensivo").max, 3); assert.equal(con("infiltrato").risorsa("campoDifensivo"), undefined);
});

test("Artigliere: il cannone occulto con i suoi PF", () => {
  const v = pg("artefice", 9, "artigliere"), r = v.C.riserve(9, v.X, v.S).find(r => r.k === "cannone"); assert.equal(r.max, 45);
  assert.match(v.testo("Cannone occulto"), /3d8/); assert.match(pg("artefice", 3, "artigliere").testo("Cannone occulto"), /2d8/);
});

test("Fabbro da battaglia: l'Intelligenza con le armi magiche, il difensore d'acciaio", () => {
  const W = [{ id: "w1", n: "Martello da guerra +1", t: "Contundenti", ab: "for", dice: [1, 8], magic: 1 }, { id: "w2", n: "Mazza", t: "Contundenti", ab: "for", dice: [1, 6], magic: 0 }];
  const v = pg("artefice", 3, "fabbro", { weapons: W }); assert.deepEqual([v.atk("Martello da guerra +1").hit, v.atk("Mazza").hit], [2 + 4 + 1, 2]);
  assert.equal(pg("artefice", 3, "alchimista", { weapons: W }).atk("Martello da guerra +1").hit, 3);
  assert.equal(v.C.riserve(3, v.X, v.S).find(r => r.k === "difensore").max, 2 + 4 + 15);
  assert.match(pg("artefice", 15, "fabbro").testo("Difensore d'acciaio"), /CA 17/); assert.equal(pg("artefice", 9, "fabbro").risorsa("scossaArcana").max, 4);
});

test("ogni incantesimo sempre pronto esiste, e l'elenco da artefice arriva da Tasha", () => {
  for (const s of ["alchimista", "armaiolo", "artigliere", "fabbro"]) assert.equal(pg("artefice", 17, s).pronti.length, 10, s);
  const suoi = ELENCO.filter(i => i.classi.includes("artefice")); assert.ok(suoi.length >= 80, `sono ${suoi.length}`);
  assert.ok(suoi.some(i => i.n === "Evoca costrutto") && !suoi.some(i => i.n === "Palla di fuoco"));
  const v = pg("artefice", 3, "fabbro"); assert.equal(origineGruppo(v.C, v.S, "artefice").fonte, "Calderone di Tasha"); assert.equal(origineGruppo(v.C, v.S, "artefice.fabbro").fonte, "Calderone di Tasha");
});

/* ---------- Guida del Dungeon Master ---------- */
test("Dominio della Morte: incantesimi, un trucchetto di necromanzia, il colpo divino necrotico", () => {
  const v = pg("chierico", 9, "morte"); assert.deepEqual(v.pronti.length, 10); assert.ok(v.pronti.includes("Nube mortale"));
  assert.equal(origineGruppo(v.C, v.S, "chierico.morte").fonte, "Guida del Dungeon Master");
  const q = pg("chierico", 1).C.percorso(pg("chierico", 1, "morte").S).find(r => r.def.id === "trucchetto-morte"); assert.ok(q.def.opzioni.some(o => o.id === "Tocco gelido"));
  assert.ok(pg("chierico", 1, "morte", { scelte: [{ livello: 1, classe: "chierico", id: "trucchetto-morte", valore: "Tocco gelido", al: 1 }] }).pronti.includes("Tocco gelido"));
  assert.match(v.testo("Incanalare divinità: Tocco di morte"), /23/); assert.match(v.testo("Colpo divino"), /necrotici/);
});

test("Paladino spergiuro: gli incantesimi, l'aura che fa più danni in mischia, la resistenza", () => {
  const W = [{ id: "w1", n: "Mazza", t: "Contundenti", ab: "for", dice: [1, 6], magic: 0 }, { id: "w2", n: "Arco corto", t: "Perforanti", ab: "des", dice: [1, 6], magic: 0, ranged: true }];
  const v = pg("paladino", 7, "spergiuro", { weapons: W }), prima = pg("paladino", 6, "spergiuro", { weapons: W });
  assert.equal(v.atk("Mazza").mod, 3); assert.equal(prima.atk("Mazza").mod, 0); assert.equal(v.atk("Arco corto").mod, 2);
  assert.equal(pg("paladino", 17, "spergiuro").pronti.length, 10); assert.equal(origineGruppo(v.C, v.S, "paladino.spergiuro").fonte, "Guida del Dungeon Master");
  assert.equal(pg("paladino", 20, "spergiuro").risorsa("signoreTerrore").max, 1);
});
