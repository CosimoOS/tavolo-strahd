/* Guida di Xanathar: incantesimi, talenti delle razze, sottoclassi. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ELENCO, incantesimiDi, trucchettiDi } from "../js/classi/incantesimi.js";
import { XANATHAR } from "../js/classi/incantesimiXanathar.js";
import { cercaIncantesimi } from "../js/regole/magieScelte.js";
import { CLASSI } from "../js/classi/index.js";
import { INCANTESIMI_ATTACCO, chiedeTiro, comeSiLancia } from "../js/regole/magia.js";

test("gli incantesimi della Guida di Xanathar: novantacinque, brevi, senza doppioni", () => {
  assert.equal(XANATHAR.length, 95); assert.equal(new Set(ELENCO.map(i => i.n)).size, ELENCO.length);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => XANATHAR.filter(i => i.liv === l).length), [12, 10, 12, 12, 10, 16, 12, 4, 4, 3]);
  const classi = ["artefice", "bardo", "chierico", "druido", "mago", "paladino", "ranger", "stregone", "warlock"];
  for (const i of XANATHAR) {
    assert.equal(i.fonte, "Xanathar", i.n); assert.ok(i.en, i.n); assert.ok(i.classi.length && i.classi.every(c => classi.includes(c)), i.n);
    assert.ok(i.t.length >= 30 && i.t.length <= 260, `${i.n}: ${i.t.length} caratteri`); assert.ok(ELENCO.some(x => x.n === i.n), i.n);
  }
});
test("ogni classe trova i suoi, anche senza le opzioni di Tasha", () => {
  const ha = (c, n) => [...trucchettiDi(c), ...(CLASSI[c].incantesimiClasse ? CLASSI[c].incantesimiClasse({}) : incantesimiDi(c))].some(i => i.n === n);
  for (const [c, nomi] of Object.entries({ bardo: ["Rombo di tuono", "Sonnellino", "Nemici in abbondanza"], chierico: ["Rintocco dei morti", "Alba", "Arma sacra", "Trasferimento di vita"], druido: ["Ferocia primordiale", "Spirito guaritore", "Ossa della terra"],
    mago: ["Lama d'ombra", "Sfera al vetriolo", "Invulnerabilità"], paladino: ["Cerimonia", "Trova cavalcatura superiore"], ranger: ["Colpo dello zefiro", "Assorbire elementi", "Colpo del vento d'acciaio"], stregone: ["Dardo di caos", "Passo del tuono"], warlock: ["Ombra di Moil", "Incuti paura"],
    artefice: ["Pietra magica", "Assorbire elementi", "Catapulta", "Trabocchetto", "Creare falò", "Morsa del gelo", "Rombo di tuono", "Pirotecnica", "Scritta celeste", "Frecce infuocate", "Sonnellino", "Servitore minuscolo", "Anatema elementale", "Abilità potenziata", "Trasmutare roccia"] })) for (const n of nomi) assert.ok(ha(c, n), `${c}: ${n}`);
  assert.ok(!ha("mago", "Pietra magica")); assert.ok(!ha("chierico", "Lama d'ombra"));
});
test("quelli che fanno danni si tirano nello scontro, e chiedono il tiro giusto", () => {
  const a = n => INCANTESIMI_ATTACCO[n];
  assert.deepEqual([a("Rintocco dei morti").ts, a("Rintocco dei morti").parti[0].f, a("Rintocco dei morti").trucchetto], ["sag", 8, true]);
  assert.equal(a("Ferocia primordiale").tipo, "attacco"); assert.deepEqual(a("Sfera al vetriolo").parti, [{ n: 10, f: 4, t: "acido" }]); assert.equal(a("Alba").slot, 5);
  for (const i of XANATHAR) { const x = a(i.n); if (!x) continue; const q = chiedeTiro(i); assert.ok(x.tipo === "ts" ? q.cd : q.colpire, `${i.n}: il testo non dice come si tira`); if (i.liv) assert.equal(x.slot, i.liv, i.n); else assert.ok(x.trucchetto, i.n); }
  assert.equal(comeSiLancia(ELENCO.find(i => i.n === "Assorbire elementi")), "Reazione"); assert.equal(comeSiLancia(ELENCO.find(i => i.n === "Colpo dello zefiro")), "Azione bonus"); assert.equal(comeSiLancia(ELENCO.find(i => i.n === "Cerimonia")), "1 ora");
});
test("si trovano anche con il nome inglese, che è quello dei siti", () => {
  assert.equal(cercaIncantesimi(ELENCO, "toll the dead")[0].n, "Rintocco dei morti"); assert.equal(cercaIncantesimi(ELENCO, "Shadow blade")[0].n, "Lama d'ombra");
});
